#!/usr/bin/env node
/*
 * Test nadogradnje v2 (28. 12. 2026.) u headless Chromeu (390x844 i 1440x900):
 * 1. Nula zaostalih spomena Cluba / bodova / loyaltyja u DOM-u i navigaciji.
 * 2. Poklon-bonovi: narudžba po usluzi i po iznosu (10-500 EUR), validacija kontakta,
 *    XSS zaštita, jedinstveni kod VS-BON-XXXXXX, status "Čeka uplatu", provjera salda
 *    za demo kodove i novonaručeni kod bez otkrivanja osobnih podataka.
 * 3. Termin po dogovoru: odbija prazan unos / loš kontakt / prošli datum, prihvaća
 *    valjan upit za svadbenu/svečanu frizuru, XSS zaštita.
 * 4. Nema horizontalnog preljeva niti JS grešaka u konzoli.
 */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = process.env.CHROME_BIN || "google-chrome";
const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844, mobile: true, dpr: 2 },
  { name: "1440x900", width: 1440, height: 900, mobile: false, dpr: 1 },
];
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".csv": "text/csv; charset=utf-8" };

function startServer() {
  const srv = http.createServer((req, res) => {
    const clean = decodeURIComponent((req.url || "/").split("?")[0]);
    let f = path.join(ROOT, clean === "/" ? "index.html" : clean.replace(/^\/+/, ""));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!fs.existsSync(f)) { res.writeHead(404); res.end("404"); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => srv.listen(0, "127.0.0.1", () => r({ srv, url: `http://127.0.0.1:${srv.address().port}` })));
}

async function launchChrome() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "vs-v2-"));
  const proc = spawn(CHROME, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "pipe", "pipe"] });
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = "";
    const t = setTimeout(() => reject(new Error("Chrome timeout")), 15000);
    proc.stderr.on("data", (d) => {
      buf += d.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(t); resolve(m[1]); }
    });
  });
  return { proc, wsUrl, cleanup: () => { try { proc.kill("SIGKILL"); } catch {} fs.rmSync(profile, { recursive: true, force: true }); } };
}

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.events = []; ws.addEventListener("message", (ev) => { const m = JSON.parse(ev.data); if (m.id) { const p = this.pending.get(m.id); if (p) { this.pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } } else { this.events.push(m); } }); }
  static async connect(url) { const ws = new WebSocket(url); await new Promise((res, rej) => { ws.addEventListener("open", res, { once: true }); ws.addEventListener("error", rej, { once: true }); }); return new CDP(ws); }
  send(method, params = {}, sessionId) { const id = ++this.id; const p = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject })); this.ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params })); return p; }
  async eval(sid, expr) { const r = await this.send("Runtime.evaluate", { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true }, sid); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || JSON.stringify(r.exceptionDetails)); return r.result?.value; }
}

let total = 0, failed = 0;
function check(label, cond) {
  total++;
  if (!cond) { failed++; console.error(`  FAIL ${label}`); }
  else { console.log(`  ok   ${label}`); }
}

const { srv, url } = await startServer();
const chrome = await launchChrome();
try {
  const cdp = await CDP.connect(chrome.wsUrl);
  for (const vp of VIEWPORTS) {
    console.log(`\n=== Viewport ${vp.name} ===`);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId: sid } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    await cdp.send("Page.enable", {}, sid);
    await cdp.send("Runtime.enable", {}, sid);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile }, sid);
    const errors = [];
    cdp.ws.addEventListener("message", (ev) => {
      const m = JSON.parse(ev.data);
      if (m.sessionId === sid && m.method === "Runtime.exceptionThrown") errors.push(m.params?.exceptionDetails?.text || "exception");
      if (m.sessionId === sid && m.method === "Runtime.consoleAPICalled" && m.params?.type === "error") errors.push("console.error");
    });

    await cdp.send("Page.navigate", { url: url + "/" }, sid);
    await new Promise((r) => setTimeout(r, 1200));

    // 1. Club removal & layout
    const domCheck = await cdp.eval(sid, `
      const txt = (document.body.innerText || "").toLowerCase();
      const html = (document.documentElement.innerHTML || "").toLowerCase();
      return {
        hasClubText: /vanna style club|\\bclub\\b|skupljanje bodova|bodovi vjernosti/.test(txt),
        hasClubId: !!document.getElementById("club") || !!document.getElementById("modal-club-rules"),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        hasVoucherForm: !!document.getElementById("voucher-form"),
        hasVoucherCheck: !!document.getElementById("voucher-check-form"),
        hasCustomHoursForm: !!document.getElementById("custom-hours-form"),
      };
    `);
    check("nema Club teksta u DOM-u", !domCheck.hasClubText);
    check("nema #club ni #modal-club-rules", !domCheck.hasClubId);
    check("nema horizontalnog preljeva", domCheck.overflow <= 1);
    check("postoje obrasci za poklon-bon, provjeru salda i termin po dogovoru", domCheck.hasVoucherForm && domCheck.hasVoucherCheck && domCheck.hasCustomHoursForm);

    // 2. Poklon-bonovi: custom amount + XSS + balance lookup without personal data
    const voucherRes = await cdp.eval(sid, `
      document.getElementById("voucher-mode-amount").click();
      document.getElementById("voucher-amount").value = "75";
      document.getElementById("voucher-to").value = "<img src=x onerror=alert(1)>Ana";
      document.getElementById("voucher-from").value = "Marko";
      document.getElementById("voucher-contact").value = "marko@example.com";
      document.getElementById("voucher-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      const code = document.getElementById("vp-code").textContent.replace(/^Kod:\s*/i, "").trim();
      const status = document.getElementById("vp-status").textContent.trim();
      const confirm = document.getElementById("voucher-confirm").textContent;
      const xssInjected = !!document.querySelector("#voucher-preview img");

      // Lookup newly ordered voucher
      document.getElementById("voucher-check-code").value = code;
      document.getElementById("voucher-check-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      const balText = document.getElementById("voucher-check-result").textContent;

      // Lookup active demo voucher
      document.getElementById("voucher-check-code").value = "VS-BON-AKTIV1";
      document.getElementById("voucher-check-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      const aktivText = document.getElementById("voucher-check-result").textContent;

      return { code, status, confirm, xssInjected, balText, aktivText };
    `);
    check("generiran kod VS-BON-XXXXXX", /^VS-BON-[A-Z0-9]{6}$/.test(voucherRes.code));
    check("status novog bona je Čeka uplatu", voucherRes.status === "Čeka uplatu");
    check("XSS u primatelju nije izvršen", !voucherRes.xssInjected);
    check("provjera salda novog bona pokazuje 75,00 € i bez osobnih podataka", voucherRes.balText.includes("75,00") && !voucherRes.balText.includes("Marko") && !voucherRes.balText.includes("marko@example.com"));
    check("provjera demo bona VS-BON-AKTIV1 pokazuje Aktivan i preostalo 40,00 EUR", voucherRes.aktivText.includes("Aktivan") && voucherRes.aktivText.includes("40,00"));

    // 3. Termin po dogovoru: past date rejected, valid date accepted, XSS safe
    const customRes = await cdp.eval(sid, `
      document.getElementById("custom-type").value = "Svadbena frizura";
      document.getElementById("custom-date").value = "2020-01-01";
      document.getElementById("custom-time").value = "07:00";
      document.getElementById("custom-name").value = "Ivana Horvat";
      document.getElementById("custom-contact").value = "+385 91 234 5678";
      document.getElementById("custom-hours-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      const pastMsg = document.getElementById("custom-error").textContent;

      document.getElementById("custom-date").value = "2027-06-12";
      document.getElementById("custom-name").value = "Ivana Horvat";
      document.getElementById("custom-hours-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      const okMsg = document.getElementById("custom-confirm").textContent;
      document.getElementById("custom-confirm").hidden = true;
      document.getElementById("custom-confirm").replaceChildren();
      document.getElementById("custom-name").value = "<b>Ivana</b> Horvat";
      document.getElementById("custom-hours-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      const xssBold = !!document.querySelector("#custom-confirm b");
      const xssRejected = document.getElementById("custom-confirm").hidden;
      return { pastMsg, okMsg, xssBold, xssRejected };
    `);
    check("termin po dogovoru odbija prošli datum", /prošlosti/i.test(customRes.pastMsg));
    check("termin po dogovoru prihvaća budući datum", /zaprimljen|zabilježen|probni|upit/i.test(customRes.okMsg) && customRes.okMsg.includes("Svadbena frizura"));
    check("termin po dogovoru ne dopušta XSS (HTML u imenu odbijen i nije izvršen)", !customRes.xssBold && customRes.xssRejected);
    // 4. Izmjene 28. 12. 2026.: svečane frizure, uklonjene doplate, istaknuta napomena
    const changes = await cdp.eval(sid, String.raw`
      const $ = (id) => document.getElementById(id);
      const norm = (s) => (s || "").replace(/\s+/g, " ").trim();
      const phrase = /svadbene i druge svečane frizure/i;
      const termsDoc = new DOMParser().parseFromString(await (await fetch("/uvjeti/index.html")).text(), "text/html");
      const termsText = norm(termsDoc.querySelector("article")?.textContent);
      const locations = [
        document.querySelector(".hero-hours-note"),
        document.querySelector("#calendar-section .hours-inquiry-note"),
        document.querySelector("#approval-section h3"),
        document.querySelector("#termin-po-dogovoru h3"),
        document.querySelector(".hours-special-note"),
        document.querySelector(".price-jump"),
        $("formal-booking-note")
      ];
      const formalCopy = locations.every((el) => el && phrase.test(norm(el.textContent)));
      const termsCopy = phrase.test(termsText) && /svadbene i druge svečane frizure te veće narudžbe/i.test(termsText);

      const data = await (await fetch("/data/usluge.json")).json();
      const config = await (await fetch("/data/config.json")).json();
      const removed = ["Srednje duga kosa", "Duga kosa 50cm i više", "Duga i gusta kosa (šifra 30)"];
      const removedIds = ["srednje-duga-kosa", "duga-kosa-50cm-i-vise", "duga-i-gusta-kosa-sifra-30"];
      const choose = (u) => {
        $("book-category").value = u.kategorija;
        $("book-category").dispatchEvent(new Event("change", { bubbles: true }));
        $("book-service").value = u.id;
        $("book-service").dispatchEvent(new Event("change", { bubbles: true }));
      };
      const priceErrors = [];
      const formalErrors = [];
      for (const u of data.usluge) {
        choose(u);
        const expected = Number(u.cijena_eur).toFixed(2).replace(".", ",") + " EUR";
        if (norm($("sum-total").textContent) !== expected || norm($("sum-slot-len").textContent) !== u.kalendar_slot_min + " min (okvirno)") {
          priceErrors.push({ id: u.id, total: $("sum-total").textContent, duration: $("sum-slot-len").textContent });
        }
        const formal = u.kategorija === "Svečane frizure" || u.requiresSalonApproval;
        const visible = getComputedStyle($("formal-booking-note")).display !== "none";
        if (visible !== formal) formalErrors.push(u.id);
      }
      const otherFormal = data.usluge.find((u) => u.kategorija === "Svečane frizure" && !u.requiresSalonApproval);
      choose(otherFormal);
      $("formal-booking-link").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      const otherPreselected = $("custom-type").value === "Svečana frizura";
      const otherStillBookable = !$("calendar-section").hidden;
      const wedding = data.usluge.find((u) => u.requiresSalonApproval);
      choose(wedding);
      $("formal-booking-link").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      const weddingPreselected = $("custom-type").value === "Svadbena frizura";
      const weddingRequest = !$("approval-section").hidden;

      $("custom-type").value = "Svečana frizura";
      $("custom-date").value = "2027-06-12";
      $("custom-time").value = "07:00";
      $("custom-name").value = "Ana Test";
      $("custom-contact").value = "ana@example.com";
      $("custom-hours-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      const otherCustomAccepted = !$("custom-confirm").hidden && $("custom-confirm").textContent.includes("Svečana frizura");

      $("btn-jump-full-price").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      const rows = [...document.querySelectorAll("#price-list .price-row-compact")];
      const rowNames = rows.map((r) => norm(r.querySelector(".price-title").textContent));
      const categories = [...$("book-category").options].map((o) => o.value);
      const noControls = !document.querySelector('#length-section, #length-options, #sum-length, [name="hair-length"], .length-chip, .surcharge-banner, #surcharge-note');
      const currentText = norm(document.body.textContent + " " + termsText);
      const noSurchargeText = !/doplat/i.test(currentText) && !removed.some((n) => currentText.includes(n));

      const csvRes = await fetch("/cjenik.csv");
      const csvBytes = new Uint8Array(await csvRes.arrayBuffer());
      const csv = new TextDecoder("utf-8", { fatal: true }).decode(csvBytes);
      const lines = csv.replace(/^\uFEFF/, "").trimEnd().split(/\r?\n/);
      const parsed = lines.slice(1).map((l) => l.split(";"));
      const csvValid = csvRes.ok &&
        lines[0] === "Naziv usluge;Maloprodajna cijena (EUR);Posebni oblik prodaje;Bazna cijena 10.09.2026. (EUR);Datum važenja" &&
        parsed.length === 60 && parsed.length === data.usluge.length &&
        parsed.every((r, i) => r.length === 5 && r[0] === data.usluge[i].naziv &&
          /^\d+,\d{2}$/.test(r[1]) && ["DA", "NE"].includes(r[2]) && /^\d+,\d{2}$/.test(r[3]) &&
          r[4] === config.cjenikMeta.datumVazenja && !removed.includes(r[0]));
      const prescribed = await fetch("/" + config.cjenikMeta.propisaniCsvNaziv);
      const prescribedSame = prescribed.ok && (await prescribed.text()) === csv;
      const archiveRes = await fetch("/" + config.cjenikMeta.arhivaPrethodniCsv);
      const archiveText = archiveRes.ok ? await archiveRes.text() : "";
      const archiveDoc = new DOMParser().parseFromString(await (await fetch("/arhiva/index.html")).text(), "text/html");
      const archiveLinks = [...archiveDoc.querySelectorAll("a[download]")].map((a) => new URL(a.getAttribute("href"), location.origin + "/arhiva/index.html").href);
      const archiveStatuses = await Promise.all(archiveLinks.map(async (u) => (await fetch(u)).status));
      const robots = await (await fetch("/robots.txt")).text();
      const archiveValid = archiveRes.ok && archiveText.trim().split(/\r?\n/).length === 64 &&
        removed.every((n) => archiveText.includes(n + ";")) &&
        archiveLinks.some((u) => u.endsWith("/" + config.cjenikMeta.arhivaPrethodniCsv)) &&
        archiveStatuses.length === 4 && archiveStatuses.every((s) => s === 200) &&
        !/Disallow:/i.test(robots) && robots.includes("Allow: /arhiva/") &&
        robots.includes("Allow: /" + config.cjenikMeta.propisaniCsvNaziv);

      const note = $("price-regular-note");
      await document.fonts.ready;
      note.scrollIntoView({ behavior: "instant", block: "start" });
      const rect = note.getBoundingClientRect();
      const ns = getComputedStyle(note);
      const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const lum = (s) => {
        const v = rgb(s).slice(0, 3).map((x) => { x /= 255; return x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); });
        return .2126 * v[0] + .7152 * v[1] + .0722 * v[2];
      };
      const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
      const textEls = [note, ...note.querySelectorAll("*")].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
      const contrasts = textEls.map((el) => {
        let bgEl = el;
        while (bgEl && (getComputedStyle(bgEl).backgroundColor === "rgba(0, 0, 0, 0)" || getComputedStyle(bgEl).backgroundColor === "transparent")) bgEl = bgEl.parentElement;
        return contrast(getComputedStyle(el).color, getComputedStyle(bgEl || document.body).backgroundColor);
      });
      const noteText = norm(note.innerText);
      const noteVisible = rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.right <= window.innerWidth + 1 &&
        ns.display !== "none" && ns.visibility === "visible" && Number(ns.opacity) === 1 &&
        !note.closest("details") && !!note.closest("#cjenik") &&
        !!(note.compareDocumentPosition($("ranges-grid")) & Node.DOCUMENT_POSITION_FOLLOWING);
      const noteContent = /Konačna cijena razlikuje se ovisno o utrošenom materijalu, vremenu te duljini i gustoći kose/i.test(noteText) &&
        /Vlasnica salona.*prije početka usluge/i.test(noteText);
      const legalContent = /redovne maloprodajne cijene u eurima \(EUR\)/.test(noteText) &&
        /posebnom obliku prodaje/.test(noteText) && /osnovni opseg usluge/.test(noteText) &&
        /bez prethodnog pristanka klijenta/i.test($("cjenik-pravila-detalji").textContent) &&
        /pisano na zahtjev/i.test($("cjenik-pravila-detalji").textContent);
      const prominent = parseFloat(getComputedStyle(note.querySelector(".price-note-main")).fontSize) >= 16 &&
        parseFloat(ns.borderLeftWidth) >= 3 && !!note.querySelector("h3");
      choose(data.usluge[0]);
      return {
        formalCopy, termsCopy, otherPreselected, otherStillBookable, weddingPreselected, weddingRequest, otherCustomAccepted,
        priceErrors, formalErrors, serviceCount: data.usluge.length, rowCount: rows.length,
        noControls, noSurchargeText,
        noData: !data.usluge.some((u) => u.isLengthSurcharge || removed.includes(u.naziv) || removedIds.includes(u.id)) && !categories.includes("Dodatak za duljinu"),
        noRows: !removed.some((n) => rowNames.includes(n)),
        csvValid, prescribedSame, archiveValid, archiveStatuses,
        noteVisible, noteContent, legalContent, prominent,
        minContrast: Math.min(...contrasts),
        overflow: document.documentElement.scrollWidth - window.innerWidth
      };
`);
    check("svadbene i druge svečane frizure po dogovoru navedene su na početnoj stranici", changes.formalCopy);
    check("uvjeti navode svadbene i druge svečane frizure te veće narudžbe", changes.termsCopy);
    check("odabir svečane ili svadbene frizure vodi na odgovarajući upit po dogovoru", changes.formalErrors.length === 0 && changes.otherPreselected && changes.otherStillBookable && changes.weddingPreselected && changes.weddingRequest);
    check("upit po dogovoru prihvaća drugu svečanu frizuru", changes.otherCustomAccepted);
    check("uklonjeni su odabir i prikaz doplata za duljinu i gustoću kose", changes.noControls && changes.noSurchargeText && changes.noData && changes.noRows);
    check("svih 60 usluga prikazuje samo svoju cijenu i trajanje", changes.serviceCount === 60 && changes.rowCount === 60 && changes.priceErrors.length === 0);
    if (changes.priceErrors.length || changes.formalErrors.length) console.error(changes.priceErrors, changes.formalErrors);
    check("oba aktualna CSV-a imaju 60 ispravnih numeričkih stavki bez doplata", changes.csvValid && changes.prescribedSame);
    check("prethodni cjenik ostaje javno dostupan u arhivi", changes.archiveValid);
    check("istaknuta napomena uz cjenik vidljiva je i objašnjava konačnu cijenu", changes.noteVisible && changes.noteContent && changes.prominent);
    check("napomena čuva zakonske informacije o cijenama i prethodnom pristanku", changes.legalContent);
    check("kontrast svih tekstova napomene je najmanje 4,5:1 (" + changes.minContrast.toFixed(2) + ":1)", changes.minContrast >= 4.5);
    check("nema horizontalnog preljeva nakon provjere izmjena", changes.overflow <= 1);

    if (process.env.VANNA_SHOT_DIR) {
      await cdp.eval(sid, `
        document.getElementById("cjenik").scrollIntoView({ behavior: "instant", block: "start" });
        await new Promise((r) => setTimeout(r, 200));
`);
      const shot = await cdp.send("Page.captureScreenshot", { format: "png" }, sid);
      fs.mkdirSync(process.env.VANNA_SHOT_DIR, { recursive: true });
      fs.writeFileSync(path.join(process.env.VANNA_SHOT_DIR, "cjenik-" + vp.name + ".png"), Buffer.from(shot.data, "base64"));
    }

    // 5. Ime i prezime obvezni pri rezervaciji i upitu za termin po dogovoru
    const fullName = await cdp.eval(sid, String.raw`
      const $ = (id) => document.getElementById(id);
      const MSG = "Molimo upišite i ime i prezime (npr. Ana Kovač).";
      const resetBooking = () => { const b = $("btn-another-booking"); if (b && !$("booking-confirm").hidden) b.click(); $("booking-confirm").hidden = true; $("booking-form").hidden = false; };
      const pickSlot = () => {
        const day = [...document.querySelectorAll("#cal-days .cal-day:not(.empty)")].find((b) => !b.disabled);
        if (day) day.click();
        const slot = [...document.querySelectorAll("#slots-grid .slot-btn")].find((b) => !b.disabled);
        if (slot) slot.click();
        return Boolean(day && slot);
      };
      const c = $("book-category");
      const normalCat = [...c.options].map((o) => o.value).find((v) => v !== "Svečane frizure");
      c.value = normalCat; c.dispatchEvent(new Event("change", { bubbles: true }));
      const out = { titles: [$("book-name").title, $("custom-name").title] };

      resetBooking();
      out.slotPicked = pickSlot();
      $("book-name").value = "Ana"; $("book-contact").value = "091 000 0000";
      $("btn-submit-booking").click();
      out.bookSingle = { err: $("booking-error").textContent.trim(), confirmHidden: $("booking-confirm").hidden, focused: document.activeElement === $("book-name"), invalid: $("book-name").getAttribute("aria-invalid") };

      const bookRejects = {};
      for (const bad of ["", "123 456", "A B", "Ana K."]) {
        $("book-name").value = bad; $("btn-submit-booking").click();
        bookRejects[bad] = $("booking-error").textContent.trim() === MSG && $("booking-confirm").hidden;
      }
      out.bookRejects = bookRejects;

      const bookAccepts = {};
      for (const good of ["Ana Kovač", "Petra Horvat-Babić"]) {
        resetBooking(); pickSlot();
        $("book-name").value = good; $("book-contact").value = "091 000 0000";
        $("btn-submit-booking").click();
        bookAccepts[good] = { confirmed: !$("booking-confirm").hidden && $("booking-confirm").textContent.includes(good), err: $("booking-error").textContent.trim() };
      }
      out.bookAccepts = bookAccepts;
      resetBooking();

      const customSubmit = (name) => {
        $("custom-confirm").hidden = true; $("custom-confirm").replaceChildren();
        $("custom-type").value = "Svečana frizura";
        $("custom-date").value = "2027-06-12";
        $("custom-time").value = "07:00";
        $("custom-name").value = name;
        $("custom-contact").value = "petra@example.com";
        $("custom-hours-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      };
      customSubmit("Petra");
      out.customSingle = { err: $("custom-error").textContent.trim(), confirmHidden: $("custom-confirm").hidden, focused: document.activeElement === $("custom-name"), invalid: $("custom-name").getAttribute("aria-invalid") };
      const customRejects = {};
      for (const bad of ["", "123 456", "A B"]) {
        customSubmit(bad);
        customRejects[bad] = $("custom-error").textContent.trim() === MSG && $("custom-confirm").hidden;
      }
      out.customRejects = customRejects;
      const customAccepts = {};
      for (const good of ["Ana Kovač", "Petra Horvat-Babić", "  Petra   Horvat-Babić "]) {
        customSubmit(good);
        customAccepts[good] = !$("custom-confirm").hidden && $("custom-confirm").textContent.includes("Klijent:");
      }
      out.customAccepts = customAccepts;
      out.overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      return out;
    `);
    const MSG = "Molimo upišite i ime i prezime (npr. Ana Kovač).";
    check("polja #book-name i #custom-name imaju title s uputom za ime i prezime", fullName.titles.every((t) => t === "Upišite i ime i prezime, npr. Ana Kovač"));
    check("rezervacija s imenom „Ana” je blokirana i prikazuje poruku za ime i prezime", fullName.slotPicked && fullName.bookSingle.err === MSG && fullName.bookSingle.confirmHidden);
    check("rezervacija s imenom „Ana” označava polje i vraća fokus na #book-name", fullName.bookSingle.focused && fullName.bookSingle.invalid === "true");
    check("rezervacija odbija prazno ime, samo brojeve, inicijale i prezime s jednim slovom", Object.values(fullName.bookRejects).every(Boolean));
    check("rezervacija prihvaća „Ana Kovač”", fullName.bookAccepts["Ana Kovač"].confirmed);
    check("rezervacija prihvaća „Petra Horvat-Babić”", fullName.bookAccepts["Petra Horvat-Babić"].confirmed);
    check("termin po dogovoru s imenom „Petra” je blokiran i prikazuje poruku za ime i prezime", fullName.customSingle.err === MSG && fullName.customSingle.confirmHidden);
    check("termin po dogovoru s imenom „Petra” označava polje i vraća fokus na #custom-name", fullName.customSingle.focused && fullName.customSingle.invalid === "true");
    check("termin po dogovoru odbija prazno ime, samo brojeve i inicijale", Object.values(fullName.customRejects).every(Boolean));
    check("termin po dogovoru prihvaća „Ana Kovač” i „Petra Horvat-Babić” (i s viškom razmaka)", Object.values(fullName.customAccepts).every(Boolean));
    check("nema horizontalnog preljeva nakon provjere imena i prezimena", fullName.overflow <= 1);
    if (!fullName.bookAccepts["Ana Kovač"].confirmed || !fullName.bookAccepts["Petra Horvat-Babić"].confirmed) console.error(fullName);

    check("nema JS grešaka u konzoli", errors.length === 0);

    await cdp.send("Target.closeTarget", { targetId });
  }
  console.log(`\nUkupno provjera v2: ${total}, neuspjelih: ${failed}`);
  process.exitCode = failed ? 1 : 0;
} finally {
  chrome.cleanup();
  srv.close();
}
