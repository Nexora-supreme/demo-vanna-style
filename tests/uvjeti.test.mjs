#!/usr/bin/env node
/*
 * Test uvjeta rezervacije Vanna Style u headless Chromeu (CDP, bez npm paketa, Node >= 22).
 * Provjerava: rečenicu o prihvaćanju iznad gumba (16 px, kontrast), demo napomene prije slanja
 * i u potvrdi, stalnu stranicu uvjeta (ispis, preuzimanje, oznaka prijedloga, sadržaj prema 8.2),
 * jednaku verziju teksta u prozoru i na stranici te da otvaranje uvjeta ne briše obrazac.
 *
 *   node tests/uvjeti.test.mjs [direktorij-za-snimke]
 */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHOT_DIR = path.resolve(process.argv[2] || path.join(ROOT, "tests", "snimke-uvjeti"));
const CHROME = process.env.CHROME_BIN || "google-chrome";
const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844, mobile: true, dpr: 2 },
  { name: "1440x900", width: 1440, height: 900, mobile: false, dpr: 1 },
];
// Fiksni simulirani sat (5. 1. 2027. 12:00 Europe/Zagreb = 11:00 UTC) radi ponovljivosti.
const NOW = Date.UTC(2027, 0, 5, 11, 0, 0);

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".csv": "text/csv; charset=utf-8" };
const requested = [];
function startServer() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    requested.push(p);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    if (path.extname(f) === ".mp4") { res.writeHead(204); res.end(); return; }
    res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => srv.listen(0, "127.0.0.1", () => r(srv)));
}

async function launchChrome() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vanna-uvjeti-"));
  const proc = spawn(CHROME, ["--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--disable-extensions", "--hide-scrollbars", "--mute-audio", "--remote-debugging-port=0", "--user-data-dir=" + dir, "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"] });
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = "";
    const to = setTimeout(() => reject(new Error("Chrome se nije pokrenuo")), 20000);
    proc.stderr.on("data", (c) => { buf += c; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(to); resolve(m[1]); } });
    proc.on("exit", (code) => reject(new Error("Chrome izašao: " + code)));
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    } else if (msg.method) listeners.forEach((l) => l(msg));
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const mid = ++id; pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
  });
  return { send, listeners, async close() { try { await send("Browser.close"); } catch {} proc.kill("SIGKILL"); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {} } };
}

const FAKE_CLOCK = `(() => { const R = Date; const n = ${NOW};
  class F extends R { constructor(...a) { if (a.length === 0) super(n); else super(...a); } static now() { return n; } }
  window.Date = F; })();`;

async function openPage(browser, vp) {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const s = (m, p) => browser.send(m, p, sessionId);
  await s("Page.enable"); await s("Runtime.enable");
  const errors = [];
  browser.listeners.push((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
  });
  await s("Emulation.setDeviceMetricsOverride", { width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile });
  await s("Emulation.setTimezoneOverride", { timezoneId: "Europe/Zagreb" });
  await s("Page.addScriptToEvaluateOnNewDocument", { source: FAKE_CLOCK });
  const page = {
    s, errors, targetId,
    async eval(expr) {
      const r = await s("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error("eval: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async waitFor(expr, ms = 10000) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) { try { if (await page.eval(expr)) return; } catch {} await new Promise((r) => setTimeout(r, 50)); }
      throw new Error("Timeout: " + expr);
    },
    async goto(url, ready) { await s("Page.navigate", { url }); await page.waitFor(ready); },
    async clickReal(selector) {
      await page.eval(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:"center", behavior:"instant"})`);
      await new Promise((r) => setTimeout(r, 100));
      const c = await page.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); const r = el.getClientRects()[0]; const x = r.left + Math.min(10, r.width / 2), y = r.top + r.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, hitOk: el === hit || el.contains(hit) }; })()`);
      if (!c.hitOk) throw new Error("Element " + selector + " nije pod točkom klika");
      for (const type of ["mousePressed", "mouseReleased"]) await s("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 });
      await new Promise((r) => setTimeout(r, 300));
    },
    async shot(file, selector) {
      let clip;
      if (selector) {
        await page.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); const h = el === document.body ? 0 : (document.querySelector('.site-header')?.getBoundingClientRect().height || 0);
          window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - h - 8), behavior: "instant" }); })()`);
        await new Promise((r) => setTimeout(r, 150));
        const r = await page.eval(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; })()`);
        clip = { ...r, scale: 1 };
      }
      const { data } = await s("Page.captureScreenshot", { format: "png", captureBeyondViewport: Boolean(clip), ...(clip ? { clip } : {}) });
      fs.writeFileSync(path.join(SHOT_DIR, file), Buffer.from(data, "base64"));
    },
    async close() { await browser.send("Target.closeTarget", { targetId }); },
  };
  return page;
}

/* Kontrast prema WCAG 2.x; pozadina = prva neprozirna pozadina prema gore. */
const CONTRAST_JS = (sel) => `(() => {
  const el = document.querySelector(${JSON.stringify(sel)});
  const parse = (c) => (c.match(/[\\d.]+/g) || []).map(Number);
  let bg = null, n = el;
  while (n && n.nodeType === 1) { const c = parse(getComputedStyle(n).backgroundColor); if (c.length === 3 || (c[3] ?? 1) > 0.99) { bg = c; break; } n = n.parentElement; }
  bg = bg || [255, 255, 255];
  const fg = parse(getComputedStyle(el).color);
  const L = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const a = L(fg), b = L(bg);
  return { ratio: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100, fontSize: getComputedStyle(el).fontSize };
})()`;

const results = [];
let current = null;
const check = (cond, msg, detail) => current.checks.push({ ok: Boolean(cond), msg, detail: cond ? undefined : detail });
const has = (s, sub, msg) => check(String(s).includes(sub), msg, "nema „" + sub + "” u: " + String(s).slice(0, 400));
const hasNot = (s, re, msg) => check(!re.test(String(s)), msg, "pronađeno " + re + " u: " + String(s).slice(0, 400));
const norm = (t) => String(t).replace(/\s+/g, " ").trim();
const FULL_URL = "https://nexora-supreme.github.io/demo-vanna-style/uvjeti/";
/* Svaki broj telefona u zadanom području mora biti u jednom retku (bez loma unutar broja). */
const PHONES_JS = (scope) => `(() => {
  const root = document.querySelector(${JSON.stringify(scope)});
  if (!root) return { count: 0, broken: ["nema " + ${JSON.stringify(scope)}] };
  const els = [...root.querySelectorAll('.tel, a[href^="tel:"]')];
  const broken = els.filter((e) => { const r = [...e.getClientRects()].filter((x) => x.width > 0); return r.length !== 1; }).map((e) => e.textContent);
  const loose = (root.innerText.match(/\\+385 95 658 0070|042 810 586/g) || []).length;
  return { count: els.length, loose, broken };
})()`;
async function phonesOneLine(p, scope, label) {
  const r = await p.eval(PHONES_JS(scope));
  check(r.count > 0 && r.broken.length === 0 && r.count >= r.loose, label + ": " + r.count + " brojeva telefona, svaki u jednom retku", JSON.stringify(r));
}

async function main() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const server = await startServer();
  const origin = "http://127.0.0.1:" + server.address().port;
  const browser = await launchChrome();
  const READY = "document.getElementById('sum-slot') && document.getElementById('sum-slot').textContent !== '—' && document.querySelector('#terms-modal-body[data-loaded]')";
  const pageFile = fs.readFileSync(path.join(ROOT, "uvjeti", "index.html"), "utf8");

  try {
    for (const vp of VIEWPORTS) {
      /* A. Obrazac, prozor uvjeta, očuvanje unosa */
      current = { name: "A-obrazac-i-prozor @ " + vp.name, checks: [] }; results.push(current);
      let p = await openPage(browser, vp);
      try {
        await p.goto(origin + "/index.html", READY);
        const order = await p.eval(`(() => { const a = document.getElementById('terms-accept'), b = document.getElementById('btn-submit-booking'), d = document.getElementById('booking-demo-note');
          return { acceptBefore: Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING), demoBefore: Boolean(d.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING),
                   acceptAbove: a.getBoundingClientRect().bottom <= b.getBoundingClientRect().top, sameForm: a.closest('form') === b.closest('form') }; })()`);
        check(order.acceptBefore && order.acceptAbove && order.sameForm, "rečenica o prihvaćanju uvjeta je iznad gumba za potvrdu", JSON.stringify(order));
        check(order.demoBefore, "demo napomena je prije gumba za potvrdu", JSON.stringify(order));
        const c = await p.eval(CONTRAST_JS("#terms-accept"));
        check(c.fontSize === "16px", "rečenica o prihvaćanju ima 16 px", c.fontSize);
        check(c.ratio >= 7, "kontrast rečenice ≥ 7:1 (WCAG AAA)", "kontrast " + c.ratio);
        const cl = await p.eval(CONTRAST_JS("#terms-accept a[data-terms-modal]"));
        check(cl.ratio >= 4.5 && cl.fontSize === "16px", "poveznica na uvjete 16 px, kontrast ≥ 4,5:1", JSON.stringify(cl));
        const cd = await p.eval(CONTRAST_JS("#booking-demo-note"));
        check(cd.ratio >= 4.5, "kontrast demo napomene ≥ 4,5:1", "kontrast " + cd.ratio);
        const formText = norm(await p.eval("document.getElementById('booking-form').textContent"));
        hasNot(formText, /Rezervacijom prihvaćate/, "stara sitna rečenica ispod gumba je uklonjena");
        has(formText, "ne stvara stvarna rezervacija", "prije slanja: demo ne stvara stvarnu rezervaciju");
        has(formText, "salon ovaj termin ne prima", "prije slanja: salon termin ne prima");
        has(formText, "prihvaćanje uvjeta nije privola", "privatnost odvojena od prihvaćanja uvjeta");
        hasNot(formText, /točna cijena potvrđuje se u salonu/, "obrazac ne sugerira cijenu iznad istaknute");
        has(formText, "konačnu cijenu potvrđujete s vlasnicom salona prije početka usluge", "obrazac: konačna cijena potvrđuje se prije usluge");
        has(formText, "ne prelazi tako dogovorenu cijenu", "obrazac: cijena ne prelazi dogovorenu");
        check(await p.eval("document.querySelector('#terms-accept a[data-terms-modal]').getAttribute('target') === '_blank'"), "poveznica na uvjete bez JS-a otvara novu karticu");

        // unos podataka, zatim otvaranje uvjeta u prozoru
        await p.eval(`(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); };
          set('book-name', 'Ana Testić'); set('book-contact', '091 000 0000'); set('book-note', 'Test napomena'); document.querySelector('#cal-days [data-date="2027-01-07"]').click(); })()`);
        const before = await p.eval("JSON.stringify(['book-name','book-contact','book-note'].map(i=>document.getElementById(i).value).concat([document.getElementById('sum-date').textContent, document.getElementById('sum-slot').textContent]))");
        await p.clickReal("#terms-accept a[data-terms-modal]");
        check(await p.eval("document.getElementById('modal-terms').classList.contains('open')"), "klik na uvjete otvara prozor");
        const modalText = norm(await p.eval("document.getElementById('terms-modal-body').textContent"));
        const pageArticle = norm(await p.eval(`(async () => { const h = await (await fetch('uvjeti/index.html')).text(); const d = new DOMParser().parseFromString(h, 'text/html'); const a = d.getElementById('uvjeti-tekst'); a.querySelectorAll('h1,.eyebrow').forEach(e=>e.remove()); return a.textContent; })()`));
        check(modalText === pageArticle && modalText.length > 1500, "prozor prikazuje isti tekst kao stalna stranica (jedna verzija)", "duljina prozor " + modalText.length + ", stranica " + pageArticle.length);
        has(modalText, "PRIJEDLOG — NIJE ODOBRENO", "prozor: oznaka prijedloga");
        has(modalText, FULL_URL, "prozor: puna stalna adresa uvjeta");
        await phonesOneLine(p, "#terms-modal-body", "prozor uvjeta");
        await p.shot("A1-prozor-uvjeta-" + vp.name + ".png");
        await p.eval("document.querySelector('#modal-terms [data-close-modal]').click()");
        const afterModal = await p.eval("JSON.stringify(['book-name','book-contact','book-note'].map(i=>document.getElementById(i).value).concat([document.getElementById('sum-date').textContent, document.getElementById('sum-slot').textContent]))");
        check(afterModal === before, "nakon zatvaranja prozora uneseni podaci i odabrani termin ostaju", before + " ≠ " + afterModal);

        // stalna stranica iz obrasca → nova kartica, obrazac ostaje
        const targetsBefore = (await browser.send("Target.getTargets")).targetInfos.filter((t) => t.type === "page").length;
        await p.clickReal("#link-terms-page");
        await new Promise((r) => setTimeout(r, 500));
        const pages = (await browser.send("Target.getTargets")).targetInfos.filter((t) => t.type === "page");
        const opened = pages.find((t) => t.url.endsWith("/uvjeti/index.html"));
        check(pages.length === targetsBefore + 1 && opened, "„Stalna stranica uvjeta” otvara se u novoj kartici", JSON.stringify(pages.map((t) => t.url)));
        if (opened) await browser.send("Target.closeTarget", { targetId: opened.targetId });
        const afterLink = await p.eval("JSON.stringify(['book-name','book-contact','book-note'].map(i=>document.getElementById(i).value).concat([document.getElementById('sum-date').textContent, document.getElementById('sum-slot').textContent]))");
        check(afterLink === before && (await p.eval("location.pathname")) === "/index.html", "nakon otvaranja stalne stranice obrazac i dalje sadrži unesene podatke", afterLink);
        await p.shot("A2-obrazac-prihvacanje-uvjeta-" + vp.name + ".png", "#booking-form");
        await phonesOneLine(p, "#booking-demo-note", "demo napomena (termin)");
        await phonesOneLine(p, ".legal-footer", "podnožje");

        // podnožje
        const foot = await p.eval(`(() => { const a = document.getElementById('footer-terms-link'); const d = document.querySelector('.legal-links a[download][href="uvjeti/index.html"]'); return { href: a && a.getAttribute('href'), target: a && a.target, dl: d && d.getAttribute('download') }; })()`);
        check(foot.href === "uvjeti/index.html" && foot.target === "_blank" && foot.dl, "podnožje: poveznica na stalnu stranicu i preuzimanje kopije", JSON.stringify(foot));
        await p.shot("A3-podnozje-" + vp.name + ".png", ".legal-footer");

        /* B. Potvrda demo termina */
        await p.eval("document.getElementById('book-name').value='Ana Testić'; document.getElementById('book-contact').value='091 000 0000'; document.getElementById('btn-submit-booking').click()");
        const conf = norm(await p.eval("document.getElementById('booking-confirm').textContent"));
        has(conf, "Ovo nije stvarna rezervacija", "potvrda: nije stvarna rezervacija");
        has(conf, "salon ga nije primio", "potvrda: salon termin nije primio");
        has(conf, "E-mail se ne šalje", "potvrda: e-mail se ne šalje");
        hasNot(conf, /e-mail(om)? (je )?(poslan|šaljemo|stiže)|potvrda je poslana/i, "potvrda ne tvrdi da je e-mail poslan");
        check(await p.eval("Boolean(document.querySelector('#booking-confirm a[href=\"uvjeti/index.html\"][target=\"_blank\"]') && document.querySelector('#booking-confirm a[href=\"uvjeti/index.html\"][download]'))"), "potvrda: poveznica na stalnu stranicu i preuzimanje uvjeta");
        await p.shot("B-potvrda-demo-termina-" + vp.name + ".png", "#booking-confirm");
        await phonesOneLine(p, "#booking-confirm .confirm-demo", "potvrda termina");
        // termin za manje od 24 h: pravilo izmjene/otkaza upućuje na telefon
        await p.eval("document.getElementById('btn-another-booking').click()");
        await p.eval("document.querySelector('#cal-days [data-date=\"2027-01-05\"]').click(); document.getElementById('book-name').value='Ana Testić'; document.getElementById('book-contact').value='091 000 0000'; document.getElementById('btn-submit-booking').click()");
        has(norm(await p.eval("document.getElementById('booking-policy').textContent")), "nazovite salon", "potvrda < 24 h upućuje na telefon");
        await phonesOneLine(p, "#booking-policy", "pravilo izmjene/otkaza (< 24 h)");
        await p.shot("B2-potvrda-manje-od-24h-" + vp.name + ".png", "#booking-confirm");

        /* C. Vjenčana frizura — demonstracijski zahtjev */
        await p.eval("document.getElementById('btn-another-booking').click()");
        await p.eval(`(() => { const c = document.getElementById('book-category'); c.value = 'Svečane frizure'; c.dispatchEvent(new Event('change'));
          const s = document.getElementById('book-service'); s.value = 'vjencana-frizura'; s.dispatchEvent(new Event('change')); })()`);
        const wNote = norm(await p.eval("document.getElementById('booking-demo-note').textContent"));
        has(wNote, "demonstracijski zahtjev", "prije slanja (vjenčana): demonstracijski zahtjev");
        has(wNote, "Salon ga ne prima", "prije slanja (vjenčana): salon ga ne prima");
        has(await p.eval("document.getElementById('btn-submit-booking').textContent"), "demonstracijski zahtjev", "gumb: „Pošalji demonstracijski zahtjev”");
        await p.shot("C1-vjencana-prije-slanja-" + vp.name + ".png", "#booking-form");
        await phonesOneLine(p, "#booking-demo-note", "demo napomena (vjenčana)");
        await p.eval("document.getElementById('book-name').value='Ana Testić'; document.getElementById('book-contact').value='091 000 0000'; document.getElementById('btn-submit-booking').click()");
        const wConf = norm(await p.eval("document.getElementById('booking-confirm').textContent"));
        has(wConf, "Demonstracijski zahtjev", "potvrda (vjenčana): demonstracijski zahtjev");
        has(wConf, "Salon ovaj zahtjev nije primio", "potvrda (vjenčana): salon ga nije primio");
        hasNot(wConf, /zaprimljen/i, "potvrda (vjenčana) ne kaže da je zahtjev zaprimljen");
        await phonesOneLine(p, "#booking-confirm .confirm-demo", "potvrda (vjenčana)");
        await p.shot("C2-vjencana-potvrda-" + vp.name + ".png", "#booking-confirm");
      } catch (e) { check(false, "iznimka", e.stack || String(e)); }
      check(p.errors.length === 0, "nema JS grešaka ni upozorenja u konzoli", p.errors.join("\n"));
      await p.close();

      /* D. Stalna stranica uvjeta */
      current = { name: "D-stalna-stranica @ " + vp.name, checks: [] }; results.push(current);
      p = await openPage(browser, vp);
      try {
        await p.goto(origin + "/uvjeti/", "document.getElementById('uvjeti-tekst')");
        const t = norm(await p.eval("document.body.textContent"));
        has(t, "PRIJEDLOG — NIJE ODOBRENO", "oznaka prijedloga na stalnoj stranici");
        check((t.split(FULL_URL).length - 1) === 2, "puna stalna adresa navedena na oba mjesta", String(t.split(FULL_URL).length - 1));
        check(await p.eval(`[...document.querySelectorAll('a.url')].length === 2 && [...document.querySelectorAll('a.url')].every((a) => a.href === ${JSON.stringify(FULL_URL)})`), "adresa je poveznica na točan URL");
        hasNot(await p.eval("document.body.innerHTML"), /<code>\/uvjeti\/<\/code>/, "nema više skraćene adrese /uvjeti/");
        check(await p.eval("document.documentElement.scrollWidth <= innerWidth"), "puna adresa ne širi stranicu (bez vodoravnog pomicanja)", await p.eval("document.documentElement.scrollWidth + ' > ' + innerWidth"));
        await phonesOneLine(p, "#uvjeti-tekst", "stalna stranica uvjeta");
        has(t, "čeka odobrenje vlasnice obrta", "oznaka prijedloga u podnožju stranice");
        has(t, "ne prelazi cijenu na koju je klijent pristao", "cijena ne prelazi cijenu na koju je klijent pristao");
        has(t, "utrošenom materijalu, vremenu te duljini i gustoći kose", "uvjeti objašnjavaju određivanje konačne cijene");
        hasNot(t, /doplat/i, "uvjeti ne navode doplate za duljinu i gustoću kose");
        has(t, "Svadbene i druge svečane frizure po dogovoru", "uvjeti: svadbene i druge svečane frizure po dogovoru");
        has(t, "samo ako klijent prije početka usluge izričito pristane", "druga/dodatna usluga samo uz izričit pristanak prije usluge");
        has(t, "ne predviđaju naknadu", "bez izmišljenih naknada");
        check((t.match(/naknad/gi) || []).length === 1, "riječ „naknada” javlja se samo u rečenici da je nema", String((t.match(/[^.]*naknad[^.]*\./gi) || []).join(" | ")));
        has(t, "Prihvaćanje ovih uvjeta nije privola", "privatnost odvojena od prihvaćanja uvjeta");
        has(t, "GDPR čl. 6. st. 1. t. b", "pravna osnova: izvršavanje ugovora");
        has(t, "Pon–Pet 09:00–17:00, Sub 09:00–14:00", "radno vrijeme nepromijenjeno");
        has(t, "najkasnije 24 sata prije", "rok za izmjenu/otkaz 24 h");
        has(t, "najmanje 2 sata unaprijed", "najava 2 h");
        has(t, "Ne stvaraju stvarnu rezervaciju ni zahtjev, salon ih ne prima", "demo napomena na stalnoj stranici");
        hasNot(t, /\d+[,.]\d{2}\s*(EUR|€)/, "stranica uvjeta ne navodi (ne mijenja) cijene");
        const self = await p.eval("({ css: document.querySelectorAll('link[rel=stylesheet]').length, js: document.querySelectorAll('script').length })");
        check(self.css === 0 && self.js === 0, "stranica je samostalna (bez vanjskih CSS/JS) — preuzeta kopija je potpuna", JSON.stringify(self));
        const dl = await p.eval("(() => { const a = document.getElementById('link-download-terms'); return { href: a.href, name: a.getAttribute('download') }; })()");
        const dlBody = await (await fetch(dl.href)).text();
        check(dl.name.endsWith(".html") && dlBody === pageFile, "„Preuzmi kopiju” preuzima identičnu kopiju stranice", JSON.stringify(dl.name));
        check(await p.eval("typeof document.getElementById('btn-print-terms').onclick === 'function'"), "gumb za ispis postoji");
        await p.shot("D1-stalna-stranica-" + vp.name + ".png", "body");
        await p.s("Emulation.setEmulatedMedia", { media: "print" });
        check(await p.eval("getComputedStyle(document.querySelector('.toolbar')).display === 'none' && getComputedStyle(document.querySelector('.demo-bar')).display === 'none'"), "pri ispisu skriveni su gumbi i traka");
        check(await p.eval("getComputedStyle(document.querySelector('.notice')).display !== 'none'"), "pri ispisu oznaka prijedloga ostaje vidljiva");
        await p.shot("D2-ispis-pregled-" + vp.name + ".png", "body");
        await p.s("Emulation.setEmulatedMedia", { media: "" });
        if (vp.name === "1440x900") {
          const { data } = await p.s("Page.printToPDF", { printBackground: true, paperWidth: 8.27, paperHeight: 11.69 });
          const buf = Buffer.from(data, "base64");
          fs.writeFileSync(path.join(SHOT_DIR, "D3-uvjeti-ispis-A4.pdf"), buf);
          check(buf.length > 10000 && buf.subarray(0, 5).toString() === "%PDF-", "ispis u PDF (A4) uspijeva", "veličina " + buf.length);
        }
      } catch (e) { check(false, "iznimka", e.stack || String(e)); }
      check(p.errors.length === 0, "nema JS grešaka u konzoli", p.errors.join("\n"));
      await p.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  current = { name: "E-mreža", checks: [] }; results.push(current);
  check(!requested.some((r) => /mail|send|api/i.test(r)), "nijedan zahtjev za slanje e-maila (samo statične datoteke)", requested.filter((r) => /mail|send|api/i.test(r)).join(","));

  let failed = 0;
  const lines = [];
  for (const r of results) {
    const bad = r.checks.filter((c) => !c.ok);
    failed += bad.length;
    lines.push((bad.length ? "✗ " : "✓ ") + r.name + " (" + r.checks.length + " provjera)");
    for (const c of r.checks) lines.push("    " + (c.ok ? "ok  " : "FAIL") + " " + c.msg + (c.detail ? "\n         " + c.detail : ""));
  }
  const total = results.reduce((n, r) => n + r.checks.length, 0);
  lines.push("", "Ukupno provjera: " + total + ", neuspjelih: " + failed);
  const report = lines.join("\n");
  console.log(report);
  fs.writeFileSync(path.join(SHOT_DIR, "rezultat-testa-uvjeti.txt"), "Pokrenuto: " + new Date().toISOString() + " · Chrome headless · " + VIEWPORTS.map((v) => v.name).join(", ") + "\n\n" + report + "\n");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(2); });
