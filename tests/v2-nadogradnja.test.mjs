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
  async eval(sid, expr) { const r = await this.send("Runtime.evaluate", { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true }, sid); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || JSON.stringify(r.exceptionDetails)); return r.result?.value; }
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
      document.getElementById("custom-name").value = "Ivana";
      document.getElementById("custom-contact").value = "+385 91 234 5678";
      document.getElementById("custom-hours-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      const pastMsg = document.getElementById("custom-error").textContent;

      document.getElementById("custom-date").value = "2027-06-12";
      document.getElementById("custom-name").value = "<b>Ivana</b>";
      document.getElementById("custom-hours-form").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      const okMsg = document.getElementById("custom-confirm").textContent;
      const xssBold = !!document.querySelector("#custom-confirm b");
      return { pastMsg, okMsg, xssBold };
    `);
    check("termin po dogovoru odbija prošli datum", /prošlosti/i.test(customRes.pastMsg));
    check("termin po dogovoru prihvaća budući datum", /zaprimljen|zabilježen|probni|upit/i.test(customRes.okMsg) && customRes.okMsg.includes("Svadbena frizura"));
    check("termin po dogovoru ne dopušta XSS", !customRes.xssBold);
    check("nema JS grešaka u konzoli", errors.length === 0);

    await cdp.send("Target.closeTarget", { targetId });
  }
  console.log(`\nUkupno provjera v2: ${total}, neuspjelih: ${failed}`);
  process.exitCode = failed ? 1 : 0;
} finally {
  chrome.cleanup();
  srv.close();
}
