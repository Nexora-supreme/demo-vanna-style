#!/usr/bin/env node
/*
 * Automatski test kalendara Vanna Style sa simuliranim satom (Europe/Zagreb).
 *
 * Pokreće lokalni statički poslužitelj i headless Google Chrome preko Chrome DevTools
 * Protocola (bez vanjskih npm paketa; potreban je Node >= 22 zbog ugrađenog WebSocketa).
 * Sat preglednika zamjenjuje se lažnim satom (Date / Date.now) koji test može pomicati,
 * a vremenska zona preglednika namjerno se postavlja na zone različite od Zagreba.
 *
 *   node tests/kalendar.test.mjs [direktorij-za-snimke]
 *
 * Varijable okoline: CHROME_BIN (zadano: google-chrome).
 */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHOT_DIR = path.resolve(process.argv[2] || path.join(ROOT, "tests", "snimke"));
const CHROME = process.env.CHROME_BIN || "google-chrome";
const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844, mobile: true, dpr: 2 },
  { name: "1440x900", width: 1440, height: 900, mobile: false, dpr: 1 },
];

/* ---------- Zagrebačko zidno vrijeme → UTC ms (neovisno o zoni stroja) ---------- */
const zgFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Zagreb", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
function zg(str) {
  // "2027-01-05 12:00[:ss]" u Europe/Zagreb
  const [d, t] = str.split(" ");
  const [y, mo, da] = d.split("-").map(Number);
  const [h, mi, s = 0] = t.split(":").map(Number);
  const wall = Date.UTC(y, mo - 1, da, h, mi, s);
  const off = (ms) => {
    const p = Object.fromEntries(zgFmt.formatToParts(new Date(ms)).filter((x) => x.type !== "literal").map((x) => [x.type, Number(x.value)]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - ms;
  };
  return wall - off(wall - off(wall));
}

/* ---------- Statički poslužitelj ---------- */
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp4": "video/mp4", ".csv": "text/csv; charset=utf-8" };
function startServer() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    if (path.extname(f) === ".mp4") { res.writeHead(204); res.end(); return; } // video nije potreban za test
    res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => srv.listen(0, "127.0.0.1", () => r(srv)));
}

/* ---------- Minimalni CDP klijent ---------- */
async function launchChrome() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vanna-chrome-"));
  const proc = spawn(CHROME, [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--disable-extensions", "--hide-scrollbars", "--mute-audio", "--remote-debugging-port=0",
    "--user-data-dir=" + dir, "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = "";
    const to = setTimeout(() => reject(new Error("Chrome se nije pokrenuo")), 20000);
    proc.stderr.on("data", (c) => {
      buf += c;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(to); resolve(m[1]); }
    });
    proc.on("exit", (code) => reject(new Error("Chrome izašao: " + code + "\n" + buf)));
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
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
  });
  return {
    send, listeners,
    async close() { try { await send("Browser.close"); } catch {} proc.kill("SIGKILL"); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {} },
  };
}

const FAKE_CLOCK = (startMs) => `(() => {
  const RealDate = Date;
  let fakeNow = ${startMs};
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(fakeNow); else super(...a); }
    static now() { return fakeNow; }
  }
  window.Date = FakeDate;
  window.__setNow = (ms) => { fakeNow = ms; };
})();`;

async function openPage(browser, { vp, now, tz }) {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const s = (m, p) => browser.send(m, p, sessionId);
  await s("Page.enable");
  await s("Runtime.enable");
  const errors = [];
  browser.listeners.push((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
  });
  await s("Emulation.setDeviceMetricsOverride", { width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile });
  if (tz) await s("Emulation.setTimezoneOverride", { timezoneId: tz });
  if (now !== null) await s("Page.addScriptToEvaluateOnNewDocument", { source: FAKE_CLOCK(now) });
  const page = {
    sessionId, targetId, errors,
    async eval(expr) {
      const r = await s("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error("eval: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async goto(url) {
      await s("Page.navigate", { url });
      await page.waitFor("document.querySelectorAll('#cal-days .cal-day').length > 0 && document.getElementById('sum-slot').textContent !== '—'");
      await page.eval(HELPERS);
    },
    async waitFor(expr, ms = 10000) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        try { if (await page.eval(expr)) return; } catch {}
        await new Promise((r) => setTimeout(r, 50));
      }
      throw new Error("Timeout: " + expr);
    },
    async setNow(ms) { await page.eval(`window.__setNow(${ms})`); },
    async shot(file, selector = "#rezervacija") {
      await page.eval(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:"start"})`);
      await new Promise((r) => setTimeout(r, 150));
      const rect = await page.eval(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; })()`);
      const { data } = await s("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...rect, scale: 1 } });
      fs.writeFileSync(path.join(SHOT_DIR, file), Buffer.from(data, "base64"));
    },
    async close() { await browser.send("Target.closeTarget", { targetId }); },
  };
  return page;
}

/* Pomoćne funkcije unutar stranice (rade samo preko DOM-a, kao korisnik). */
const HELPERS = `(() => {
  const $ = (q) => document.querySelector(q);
  window.T = {
    selectedDate: () => $("#cal-days .cal-day.selected")?.dataset.date || null,
    month: () => $("#cal-month").textContent,
    prevDisabled: () => $("#cal-prev").disabled,
    nextDisabled: () => $("#cal-next").disabled,
    day: (iso) => { const b = $('#cal-days [data-date="' + iso + '"]'); return b ? { disabled: b.disabled, cls: b.className, label: b.getAttribute("aria-label") } : null; },
    enabledDays: () => [...document.querySelectorAll("#cal-days .cal-day:not(.empty)")].filter((b) => !b.disabled).map((b) => b.dataset.date),
    slots: () => [...document.querySelectorAll("#slots-grid .slot-btn")].map((b) => ({ t: b.textContent.slice(0, 5), busy: b.disabled, sel: b.classList.contains("selected") })),
    freeTimes: () => T.slots().filter((s) => !s.busy).map((s) => s.t),
    selectedSlot: () => T.slots().find((s) => s.sel)?.t || null,
    slotsText: () => $("#slots-grid").textContent.trim(),
    ruleNote: () => ($("#slots-rule-note").hidden ? "" : $("#slots-rule-note").textContent),
    clickDay: (iso) => $('#cal-days [data-date="' + iso + '"]').click(),
    clickSlot: (t) => [...document.querySelectorAll("#slots-grid .slot-btn")].find((b) => b.textContent.startsWith(t)).click(),
    clickPrev: () => $("#cal-prev").click(),
    clickNext: () => $("#cal-next").click(),
    service: (cat, id) => {
      const c = $("#book-category"); c.value = cat; c.dispatchEvent(new Event("change"));
      const s = $("#book-service"); s.value = id; s.dispatchEvent(new Event("change"));
    },
    submit: () => { $("#book-name").value = "Ana Testić"; $("#book-contact").value = "091 000 0000"; $("#btn-submit-booking").click(); },
    error: () => $("#booking-error").textContent.trim(),
    formHidden: () => $("#booking-form").hidden,
    confirmText: () => ($("#booking-confirm").hidden ? "" : $("#booking-confirm").textContent.replace(/\\s+/g, " ").trim()),
    policy: () => $("#booking-policy")?.textContent.replace(/\\s+/g, " ").trim() || "",
    editBtn: () => $("#btn-edit-booking"),
    cancelBtn: () => $("#btn-cancel-booking"),
    clickEdit: () => $("#btn-edit-booking").click(),
    clickCancel: () => $("#btn-cancel-booking").click(),
    clickAnother: () => $("#btn-another-booking").click(),
    blocks: () => JSON.parse(sessionStorage.getItem("vanna-style-demo-v4-blocks") || "[]"),
    editNotice: () => ($("#edit-notice").hidden ? "" : $("#edit-notice").textContent),
    sumDate: () => $("#sum-date").textContent,
    sumSlot: () => $("#sum-slot").textContent,
    weddingMin: () => $("#wedding-date").min,
    setWedding: (v) => { const w = $("#wedding-date"); w.value = v; w.dispatchEvent(new Event("input")); },
    tick: () => document.dispatchEvent(new Event("visibilitychange")),
  };
})()`;

/* ---------- Mini okvir za testove ---------- */
const results = [];
let current = null;
function check(cond, msg, detail) {
  current.checks.push({ ok: Boolean(cond), msg, detail: cond ? undefined : detail });
}
const eq = (a, b, msg) => check(JSON.stringify(a) === JSON.stringify(b), msg, "očekivano " + JSON.stringify(b) + ", dobiveno " + JSON.stringify(a));
const has = (s, sub, msg) => check(String(s).includes(sub), msg, "nema „" + sub + "” u: " + String(s).slice(0, 300));

const SCENARIOS = [];
const scenario = (name, opts, fn) => SCENARIOS.push({ name, opts, fn });

/* 1. Danas (27. 12. 2026.), preglednik u New Yorku. */
scenario("01-danas-27-12-2026", { now: zg("2026-12-27 22:30"), tz: "America/New_York" }, async (p) => {
  eq(await p.eval("T.selectedDate()"), "2027-01-04", "početno odabran prvi dan sa slobodnim terminom (4. 1. 2027.)");
  eq(await p.eval("T.month()"), "siječanj 2027.", "prikazan siječanj 2027.");
  eq(await p.eval("T.prevDisabled()"), true, "prethodni mjesec onemogućen");
  await p.eval("T.clickPrev()");
  eq(await p.eval("T.month()"), "siječanj 2027.", "klik na ‹ ne vodi u prosinac 2026.");
  eq(await p.eval("T.selectedSlot()"), "09:00", "prvi termin 09:00");
  eq(await p.eval("T.day('2027-01-02').disabled"), true, "2. 1. 2027. (prije početka) onemogućen");
  eq(await p.eval("T.day('2027-01-06').disabled"), true, "6. 1. 2027. blagdan onemogućen");
  eq(await p.eval("T.ruleNote()"), "", "nema napomene o 2 sata (sve je u budućnosti)");
});

/* 1b. Stvarni sat stroja (bez simulacije) — danas je 27. 12. 2026. */
scenario("01b-stvarni-sat", { now: null, tz: "Europe/Zagreb" }, async (p) => {
  const realIso = await p.eval("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Zagreb'}).format(new Date())");
  current.note = "stvarni datum u Zagrebu: " + realIso;
  if (realIso < "2027-01-04") eq(await p.eval("T.selectedDate()"), "2027-01-04", "uz stvarni sat početno odabran 4. 1. 2027.");
  else check(await p.eval("T.selectedDate()") >= realIso, "uz stvarni sat odabran dan nije u prošlosti");
});

/* 2. 5. 1. 2027. u 12:00, preglednik u UTC+14 (lokalno je već 6. 1.). */
scenario("02-5-1-2027-1200", { now: zg("2027-01-05 12:00"), tz: "Pacific/Kiritimati" }, async (p) => {
  eq(await p.eval("T.selectedDate()"), "2027-01-05", "početno odabran 5. 1. 2027. (ne 4. 1., ne 6. 1.)");
  eq(await p.eval("T.day('2027-01-04').disabled"), true, "4. 1. 2027. (prošli dan) onemogućen");
  has(await p.eval("T.day('2027-01-04').label"), "prošli datum", "4. 1. označen kao prošli datum");
  eq(await p.eval("T.day('2027-01-05').disabled"), false, "5. 1. dostupan");
  const free = await p.eval("T.freeTimes()");
  eq(free[0], "14:00", "prvi slobodni početak 14:00 (12:00 + 2 h)");
  check(!free.some((t) => t < "14:00"), "nema termina prije 14:00 (09:00–13:45 skriveni)", free.join(","));
  has(await p.eval("T.ruleNote()"), "najmanje 2 sata", "prikazana napomena o najavi od 2 sata");
  eq(await p.eval("T.prevDisabled()"), true, "navigacija u prosinac 2026. onemogućena");
  await p.eval("T.clickDay('2027-01-04')");
  eq(await p.eval("T.selectedDate()"), "2027-01-05", "klik na 4. 1. ne mijenja odabir");
  await p.eval("T.submit()");
  const b = await p.eval("T.blocks()");
  eq(b.map((x) => x.dateISO), ["2027-01-05"], "rezervacija spremljena za 5. 1., ne za 4. 1.");
  eq(b[0]?.startMin, 14 * 60, "rezervirano u 14:00");
});

/* 3. Točno 2 sata prije: 12:00:00 → 14:00 dopušten; 12:00:01 → 14:00 više nije. */
scenario("03-tocno-2-sata", { now: zg("2027-01-05 12:00:00"), tz: "Asia/Tokyo" }, async (p) => {
  eq(await p.eval("T.selectedSlot()"), "14:00", "u 12:00:00 odabran 14:00 (točno 2 h)");
  await p.eval("T.submit()");
  has(await p.eval("T.confirmText()"), "Demo termin je zabilježen", "potvrda uspješna točno 2 h prije");
  has(await p.eval("T.confirmText()"), "14:00 – 14:45", "potvrđen termin 14:00–14:45");
  eq(await p.eval("T.editBtn().disabled && T.cancelBtn().disabled"), true, "termin < 24 h: izmjena/otkaz online odmah onemogućeni");
  has(await p.eval("T.policy()"), "042 810 586", "uputa na telefon salona");
  await p.setNow(zg("2027-01-05 12:00:01"));
  await p.eval("T.clickAnother()");
  eq(await p.eval("T.slots()[0]"), { t: "14:15", busy: true, sel: false }, "u 12:00:01 početak 14:00 skriven; 14:15 prikazan kao zauzet (preklapa 14:00–14:45)");
  eq(await p.eval("T.freeTimes()[0]"), "14:45", "prvi slobodni početak 14:45");
});

/* 4. Potvrda nakon isteka: stranica otvorena, odabran 14:00 u 11:59, potvrda u 12:00:01. */
scenario("04-potvrda-nakon-isteka", { now: zg("2027-01-05 11:59"), tz: "America/Los_Angeles" }, async (p) => {
  eq(await p.eval("T.selectedSlot()"), "14:00", "u 11:59 odabran 14:00");
  await p.setNow(zg("2027-01-05 12:00:01"));
  await p.eval("T.submit()");
  has(await p.eval("T.error()"), "najmanje 2 sata unaprijed", "potvrda odbijena uz jasnu poruku");
  eq(await p.eval("T.blocks().length"), 0, "ništa nije spremljeno");
  eq(await p.eval("T.formHidden()"), false, "obrazac ostaje otvoren");
  eq(await p.eval("T.selectedSlot()"), "14:15", "automatski ponuđen sljedeći valjan termin 14:15");
  await p.eval("T.submit()");
  has(await p.eval("T.confirmText()"), "14:15 – 15:00", "ponovna potvrda uspijeva za 14:15");
});

/* 4b. Kraj dana: stranica otvorena do zatvaranja → dan se zatvara i odabire sljedeći radni dan. */
scenario("04b-kraj-dana-osvjezavanje", { now: zg("2027-01-05 14:00"), tz: "Europe/Zagreb" }, async (p) => {
  eq(await p.eval("T.selectedSlot()"), "16:00", "u 14:00 odabran zadnji početak 16:00");
  await p.setNow(zg("2027-01-05 14:30"));
  await p.eval("T.tick()");
  eq(await p.eval("T.day('2027-01-05').disabled"), true, "5. 1. više nema termina → onemogućen");
  eq(await p.eval("T.selectedDate()"), "2027-01-07", "odabran 7. 1. (6. 1. je blagdan)");
  has(await p.eval("T.error()"), "više nije dostupan", "korisnik je obaviješten o promjeni");
});

/* 5. Izmjena i otkaz prije 24 sata. */
scenario("05-izmjena-otkaz-prije-24h", { now: zg("2027-01-05 12:00"), tz: "Europe/London" }, async (p) => {
  await p.eval("T.clickDay('2027-01-07'); T.clickSlot('09:00'); T.submit()");
  has(await p.eval("T.confirmText()"), "07. 01. 2027. · 09:00 – 09:45", "rezervirano 7. 1. u 09:00");
  has(await p.eval("T.policy()"), "do 06. 01. 2027. u 09:00", "prikazan rok za besplatnu izmjenu/otkaz");
  eq(await p.eval("T.editBtn().disabled || T.cancelBtn().disabled"), false, "izmjena i otkaz dostupni");
  await p.eval("T.clickEdit()");
  has(await p.eval("T.editNotice()"), "ostaje rezerviran", "obavijest o izmjeni");
  eq(await p.eval("T.blocks().length"), 1, "stari termin ostaje rezerviran tijekom izmjene");
  eq(await p.eval("T.selectedSlot()"), "09:00", "vlastiti stari termin se ne prikazuje kao zauzet");
  await p.eval("T.clickSlot('10:00'); T.submit()");
  has(await p.eval("T.confirmText()"), "Demo termin je izmijenjen", "izmjena potvrđena");
  eq(await p.eval("T.blocks().map(b=>[b.dateISO,b.startMin])"), [["2027-01-07", 600]], "u kalendaru je samo novi termin 10:00");
  await p.shot("05-izmjena-prije-24h-{vp}.png");
  // točno 24 h prije još vrijedi
  await p.setNow(zg("2027-01-06 10:00:00"));
  await p.eval("T.tick()");
  eq(await p.eval("T.cancelBtn().disabled"), false, "točno 24 h prije otkaz je još dopušten");
  await p.eval("T.clickCancel()");
  has(await p.eval("T.confirmText()"), "otkazan", "otkaz potvrđen");
  eq(await p.eval("T.blocks().length"), 0, "blok oslobođen");
});

/* 6. Izmjena i otkaz nakon isteka 24 sata (stranica ostala otvorena). */
scenario("06-izmjena-otkaz-poslije-24h", { now: zg("2027-01-05 12:00"), tz: "Europe/Zagreb" }, async (p) => {
  await p.eval("T.clickDay('2027-01-07'); T.clickSlot('09:00'); T.submit()");
  eq(await p.eval("T.editBtn().disabled"), false, "isprva izmjena dopuštena");
  await p.setNow(zg("2027-01-06 09:00:01"));
  await p.eval("T.clickCancel()"); // gumbi još izgledaju aktivno – provjera u trenutku klika
  eq(await p.eval("T.blocks().length"), 1, "otkaz odbijen: termin ostaje rezerviran");
  eq(await p.eval("T.editBtn().disabled && T.cancelBtn().disabled"), true, "gumbi izmjene i otkaza onemogućeni");
  const pol = await p.eval("T.policy()");
  has(pol, "Online izmjena i otkazivanje više nisu mogući", "jasna poruka o isteku roka");
  has(pol, "042 810 586", "uputa na fiksni telefon");
  has(pol, "+385 95 658 0070", "uputa na mobitel");
  await p.eval("T.clickEdit()");
  eq(await p.eval("T.formHidden()"), true, "izmjena se ne otvara");
  await p.shot("06-poslije-24h-{vp}.png");
});

/* 6b. Izmjena započeta prije roka, potvrđena nakon roka. */
scenario("06b-izmjena-istekla-tijekom-uredivanja", { now: zg("2027-01-05 12:00"), tz: "Europe/Zagreb" }, async (p) => {
  await p.eval("T.clickDay('2027-01-07'); T.clickSlot('09:00'); T.submit()");
  await p.setNow(zg("2027-01-06 08:59"));
  await p.eval("T.clickEdit()");
  eq(await p.eval("T.formHidden()"), false, "u 08:59 izmjena se otvara");
  await p.eval("T.clickSlot('11:00')");
  await p.setNow(zg("2027-01-06 09:00:01"));
  await p.eval("T.submit()");
  has(await p.eval("T.error()"), "Rok za online izmjenu je istekao", "potvrda izmjene odbijena");
  has(await p.eval("T.error()"), "042 810 586", "uputa na telefon");
  eq(await p.eval("T.blocks().map(b=>b.startMin)"), [540], "izvorni termin 09:00 ostaje");
});

/* 7. Zaštita od preklapanja (i nakon ponovnog učitavanja stranice). */
scenario("07-preklapanje", { now: zg("2027-01-05 12:00"), tz: "Europe/Zagreb" }, async (p) => {
  await p.eval("T.service('Frizura','frizura-pranje-sisanje'); T.clickDay('2027-01-07'); T.clickSlot('10:00'); T.submit()");
  has(await p.eval("T.confirmText()"), "10:00 – 11:00", "rezervirano 10:00–11:00");
  await p.goto(await p.eval("location.href"));
  await p.eval("T.service('Frizura','frizura-pranje-sisanje'); T.clickDay('2027-01-07')");
  const s = await p.eval("T.slots()");
  const st = Object.fromEntries(s.map((x) => [x.t, x.busy]));
  eq([st["09:00"], st["09:15"], st["10:00"], st["10:45"], st["11:00"]], [false, true, true, true, false], "09:15–10:45 zauzeti (60 min), 09:00 i 11:00 slobodni");
  await p.eval("T.clickSlot('09:00'); T.service('Bojanje','bojanje-sisanje-frizura-njega')"); // 135 min ne stane prije 10:00
  check((await p.eval("T.selectedSlot()")) !== "09:00", "duža usluga ne smije ostati na 09:00 (preklapanje)", await p.eval("T.selectedSlot()"));
  eq(await p.eval("T.slots().find(x=>x.t==='09:00').busy"), true, "09:00 zauzet za 135-min uslugu");
  await p.shot("07-preklapanje-{vp}.png");
});

/* 8. Vjenčana frizura: prošli datumi. */
scenario("08-vjencana-prosli-datumi", { now: zg("2027-01-05 12:00"), tz: "America/New_York" }, async (p) => {
  await p.eval("T.service('Svečane frizure','vjencana-frizura')");
  eq(await p.eval("T.weddingMin()"), "2027-01-05", "min datuma = današnji dan u Zagrebu");
  await p.eval("T.setWedding('2027-01-04'); T.submit()");
  has(await p.eval("T.error()"), "u prošlosti", "prošli datum odbijen");
  eq(await p.eval("T.confirmText()"), "", "zahtjev nije poslan");
  await p.shot("08-vjencana-prosli-datum-{vp}.png");
  await p.eval("T.setWedding('2027-01-07')");
  await p.setNow(zg("2027-01-08 09:00")); // stranica ostala otvorena
  await p.eval("T.submit()");
  has(await p.eval("T.error()"), "u prošlosti", "datum koji je u međuvremenu prošao odbijen pri potvrdi");
  await p.eval("T.setWedding('2027-06-12'); T.submit()");
  has(await p.eval("T.confirmText()"), "12. 06. 2027.", "valjan budući datum prihvaćen");
});

/* 9. Ljetno vrijeme (CEST) i povratak na zimsko (CET), preglednik u UTC. */
scenario("09-ljetno-zimsko-vrijeme", { now: zg("2027-03-30 09:30"), tz: "UTC" }, async (p) => {
  eq(await p.eval("T.selectedDate()"), "2027-03-30", "30. 3. 2027. (CEST) odabran");
  eq(await p.eval("T.freeTimes()[0]"), "11:30", "CEST: 09:30 + 2 h = 11:30 (ne 12:30/10:30)");
  eq(await p.eval("T.day('2027-03-29').disabled"), true, "Uskrsni ponedjeljak zatvoren");
  await p.setNow(zg("2027-11-02 10:00"));
  await p.eval("T.tick()");
  eq(await p.eval("T.selectedDate()"), "2027-11-02", "2. 11. 2027. (CET) odabran nakon osvježavanja");
  eq(await p.eval("T.freeTimes()[0]"), "12:00", "CET: 10:00 + 2 h = 12:00");
  eq(await p.eval("T.month()"), "studeni 2027.", "mjesec se pomaknuo, prošli mjeseci nedostupni");
  eq(await p.eval("T.prevDisabled()"), true, "‹ onemogućen u studenom");
});

/* 10. Nema slobodnih dana (kraj razdoblja rezervacija). */
scenario("10-nema-slobodnih-dana", { now: zg("2027-12-31 16:00"), tz: "Europe/Zagreb" }, async (p) => {
  eq(await p.eval("T.selectedDate()"), null, "nijedan dan nije odabran");
  eq(await p.eval("T.enabledDays()"), [], "svi dani onemogućeni");
  has(await p.eval("T.slotsText()"), "Trenutačno nema slobodnih online termina", "jasna poruka");
  has(await p.eval("T.slotsText()"), "042 810 586", "poruka upućuje na telefon");
  eq(await p.eval("T.sumSlot()"), "Nema slobodnog termina", "sažetak bez termina");
  await p.eval("T.submit()");
  has(await p.eval("T.error()"), "Odaberite slobodan datum", "potvrda nije moguća");
  eq(await p.eval("T.blocks().length"), 0, "ništa spremljeno");
});

/* ---------- Pokretanje ---------- */
/* 11. Poruke o pogrešci s klikabilnim telefonskim brojevima. */
scenario("11-poruke-pogresaka-telefoni", { now: zg("2027-01-05 12:00"), tz: "Europe/Zagreb" }, async (p) => {
  const readError = () => p.eval("(() => { const e = document.getElementById('booking-error'); return { text: e.textContent.trim(), links: [...e.querySelectorAll('a')].map(a => ({ text: a.textContent, href: a.getAttribute('href') })), other: [...e.children].filter(c => c.tagName !== 'A').length, visible: !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length) }; })()");
  const verify = async (label, expected) => {
    const e = await readError();
    has(e.text, expected, label + ": opis pogreške");
    check(!/[<>]|&lt;|&gt;|href=/i.test(e.text), label + ": nema sirovog HTML koda", e.text);
    eq(e.links, [
      { text: "042 810 586", href: "tel:+38542810586" },
      { text: "+385 95 658 0070", href: "tel:+385956580070" }
    ], label + ": klikabilni telefonski brojevi");
    eq(e.other, 0, label + ": nema drugih HTML elemenata");
    check(e.visible, label + ": poruka je vidljiva");
  };

  await p.eval("T.service('Svečane frizure','vjencana-frizura'); T.setWedding('2028-01-05'); T.submit()");
  await verify("vjenčana frizura nakon 2027.", "Zahtjevi se primaju za datume do 31. 12. 2027.");
  eq(await p.eval("T.confirmText()"), "", "vjenčana frizura: zahtjev nije poslan");
  await p.shot("11-greska-vjencanje-{vp}.png");

  await p.eval("T.service('Frizura','frizura-pranje'); T.clickDay('2027-01-07'); T.clickSlot('09:00'); T.submit()");
  await p.setNow(zg("2027-01-06 08:59"));
  await p.eval("T.clickEdit(); T.clickSlot('11:00')");
  await p.setNow(zg("2027-01-06 09:00:01"));
  await p.eval("T.submit()");
  await verify("izmjena nakon isteka roka", "Rok za online izmjenu je istekao");
  eq(await p.eval("T.blocks().map(b => b.startMin)"), [540], "izmjena odbijena: postojeći termin ostaje");
  await p.shot("11-greska-izmjena-{vp}.png");

  // Sljedeća poruka bez telefona ne smije zadržati prethodne poveznice.
  await p.eval("document.getElementById('book-contact').value = ''; document.getElementById('btn-submit-booking').click();");
  has(await p.eval("T.error()"), "Unesite broj telefona", "provjera kontakta i dalje radi");
  eq(await p.eval("document.querySelectorAll('#booking-error a').length"), 0, "nova poruka ne zadržava stare poveznice");
  await p.eval("document.getElementById('btn-abort-edit').click()");
});

const SHOTS_ALWAYS = ["01-danas-27-12-2026", "02-5-1-2027-1200", "03-tocno-2-sata", "04-potvrda-nakon-isteka", "09-ljetno-zimsko-vrijeme", "10-nema-slobodnih-dana", "11-poruke-pogresaka-telefoni"];

async function main() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const server = await startServer();
  const base = "http://127.0.0.1:" + server.address().port + "/index.html";
  const browser = await launchChrome();
  try {
    for (const vp of VIEWPORTS) {
      for (const sc of SCENARIOS) {
        current = { name: sc.name + " @ " + vp.name, checks: [], note: "" };
        results.push(current);
        const page = await openPage(browser, { vp, now: sc.opts.now, tz: sc.opts.tz });
        const origShot = page.shot;
        page.shot = (file, sel) => origShot(file.replace("{vp}", vp.name), sel);
        try {
          await page.goto(base);
          await sc.fn(page);
          if (SHOTS_ALWAYS.includes(sc.name)) await page.shot(sc.name + "-" + vp.name + ".png");
        } catch (e) {
          check(false, "iznimka u scenariju", e.stack || String(e));
          try { await page.shot("GRESKA-" + sc.name + "-" + vp.name + ".png"); } catch {}
        }
        check(page.errors.length === 0, "nema JS grešaka u konzoli", page.errors.join("\n"));
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  let failed = 0;
  const lines = [];
  for (const r of results) {
    const bad = r.checks.filter((c) => !c.ok);
    failed += bad.length;
    lines.push((bad.length ? "✗ " : "✓ ") + r.name + " (" + r.checks.length + " provjera)" + (r.note ? " — " + r.note : ""));
    for (const c of r.checks) lines.push("    " + (c.ok ? "ok  " : "FAIL") + " " + c.msg + (c.detail ? "\n         " + c.detail : ""));
  }
  const total = results.reduce((n, r) => n + r.checks.length, 0);
  lines.push("", "Ukupno provjera: " + total + ", neuspjelih: " + failed);
  const report = lines.join("\n");
  console.log(report);
  fs.writeFileSync(path.join(SHOT_DIR, "rezultat-testa.txt"), "Pokrenuto: " + new Date().toISOString() + " · Chrome headless · " + VIEWPORTS.map((v) => v.name).join(", ") + "\n\n" + report + "\n");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(2); });
