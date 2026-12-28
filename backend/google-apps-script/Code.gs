/**
 * Obrt Vanna Style — Google pohrana (Tablice + Kalendar + Apps Script, 0 EUR/mj.)
 * Namijenjeno za pokretanje isključivo na Google računu vlasnice (Ivana Hrešć).
 *
 * VAŽNO (GDPR): Ne objavljuj web aplikaciju za stvarne osobne podatke prije
 * potpisanog ugovora o obradi podataka (DPA) i odobrenja vlasnice.
 */

const CONFIG = {
  TIMEZONE: "Europe/Zagreb",
  CALENDAR_ID: "primary",
  OWNER_EMAIL: "hrescivana@gmail.com",
  SALON_NAME: "Obrt Vanna Style",
  VOUCHER_PREFIX: "VS-BON-",
  SHEETS: {
    BOOKINGS: "Rezervacije",
    VOUCHERS: "PoklonBonovi",
    VOUCHER_TX: "BonTransakcije",
    CUSTOM_HOURS: "UpitiPoDogovoru",
  },
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Vanna Style")
    .addItem("Inicijaliziraj tablice", "initSheets")
    .addSeparator()
    .addItem("Aktiviraj odabrani poklon-bon (Čeka uplatu -> Aktivan)", "activateSelectedVoucher")
    .addItem("Evidentiraj potrošnju odabranog poklon-bona", "recordVoucherSpend")
    .addToUi();
}

function initSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(ss, CONFIG.SHEETS.BOOKINGS, [
    "ID", "Kreirano", "Datum", "Početak", "Kraj", "TrajanjeMin",
    "Usluga", "DuljinaKose", "OkvirnaCijenaEUR", "Klijent", "Kontakt",
    "Napomena", "Status", "CalendarEventId", "OtkazniToken"
  ]);
  ensureSheet_(ss, CONFIG.SHEETS.VOUCHERS, [
    "Kod", "Kreirano", "Status", "UslugaIliOpis", "UkupnoEUR",
    "PotrosenoEUR", "PreostaloEUR", "Primatelj", "Kupac", "KontaktKupca",
    "Posveta", "AktiviranoDatum"
  ]);
  ensureSheet_(ss, CONFIG.SHEETS.VOUCHER_TX, [
    "TxID", "Datum", "Kod", "IznosEUR", "Napomena"
  ]);
  ensureSheet_(ss, CONFIG.SHEETS.CUSTOM_HOURS, [
    "ID", "Kreirano", "Vrsta", "ZeljeniDatum", "ZeljenoVrijeme",
    "BrojOsoba", "Klijent", "Kontakt", "Napomena", "Status"
  ]);
  SpreadsheetApp.getUi().alert("Tablice za Obrt Vanna Style su spremne.");
}

/**
 * Ime i prezime: najmanje dva dijela odvojena razmakom, a barem dva dijela
 * imaju po najmanje 2 slova (spojnica i apostrof dopušteni unutar imena).
 * ES5 zapis bez Unicode zastavica, kompatibilan s Apps Scriptom.
 */
function isValidFullName_(val) {
  var normalized = String(val == null ? "" : val).replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
  if (!normalized) return false;
  var parts = normalized.split(" ");
  if (parts.length < 2) return false;
  var letters = "A-Za-z\u010C\u0106\u0110\u0160\u017D\u010D\u0107\u0111\u0161\u017E\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF";
  var partRe = new RegExp("^[" + letters + "]+(?:[-'\u2019\u2018][" + letters + "]+)*$");
  var sepRe = new RegExp("[^" + letters + "]", "g");
  var good = 0;
  for (var i = 0; i < parts.length; i++) {
    if (partRe.test(parts[i]) && parts[i].replace(sepRe, "").length >= 2) good++;
  }
  return good >= 2;
}

function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}

/**
 * Vlasnica jednim klikom aktivira odabrani poklon-bon: Čeka uplatu -> Aktivan.
 * Klijent na webu nikada ne može sam aktivirati bon.
 */
function activateSelectedVoucher() {
  const ui = SpreadsheetApp.getUi();
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEETS.VOUCHERS);
  if (!sh) return ui.alert("Prvo pokrenite 'Inicijaliziraj tablice'.");
  const row = sh.getActiveRange().getRow();
  if (row < 2) return ui.alert("Odaberite redak poklon-bona (redak 2 ili niže).");

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const code = String(sh.getRange(row, 1).getValue() || "").trim();
    const status = String(sh.getRange(row, 3).getValue() || "").trim();
    if (!code) return ui.alert("Odabrani redak nema kod poklon-bona.");
    if (status === "Aktivan") return ui.alert("Bon " + code + " je već Aktivan.");
    if (status === "Iskorišten") return ui.alert("Bon " + code + " je već Iskorišten.");

    const now = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, "yyyy-MM-dd HH:mm");
    sh.getRange(row, 3).setValue("Aktivan");
    sh.getRange(row, 12).setValue(now);

    const contact = String(sh.getRange(row, 10).getValue() || "").trim();
    const total = Number(sh.getRange(row, 5).getValue() || 0);
    if (contact.indexOf("@") > 0) {
      MailApp.sendEmail({
        to: contact,
        subject: CONFIG.SALON_NAME + " — Poklon-bon " + code + " je aktiviran",
        body: "Poštovani,\n\nvaš poklon-bon " + code + " (vrijednost: " + total.toFixed(2).replace(".", ",") + " EUR) sada ima status AKTIVAN i spreman je za korištenje u salonu " + CONFIG.SALON_NAME + " uz prethodnu rezervaciju termina.\n\nSrdačan pozdrav,\n" + CONFIG.SALON_NAME
      });
    }
    ui.alert("Poklon-bon " + code + " je aktiviran (Čeka uplatu -> Aktivan).");
  } finally {
    lock.releaseLock();
  }
}

/**
 * Evidentira potrošnju poklon-bona uz zaštitu od negativnog salda i dvostrukog iskorištenja.
 */
function recordVoucherSpend() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONFIG.SHEETS.VOUCHERS);
  const txSh = ss.getSheetByName(CONFIG.SHEETS.VOUCHER_TX);
  if (!sh || !txSh) return ui.alert("Prvo pokrenite 'Inicijaliziraj tablice'.");
  const row = sh.getActiveRange().getRow();
  if (row < 2) return ui.alert("Odaberite redak poklon-bona u tablici PoklonBonovi.");

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const code = String(sh.getRange(row, 1).getValue() || "").trim();
    const status = String(sh.getRange(row, 3).getValue() || "").trim();
    const total = Number(sh.getRange(row, 5).getValue() || 0);
    const spent = Number(sh.getRange(row, 6).getValue() || 0);
    const remaining = Math.round((total - spent) * 100) / 100;

    if (!code) return ui.alert("Odabrani redak nema kod bona.");
    if (status !== "Aktivan") return ui.alert("Potrošnja se može evidentirati samo za bon sa statusom 'Aktivan' (trenutno: " + status + ").");
    if (remaining <= 0) return ui.alert("Bon " + code + " nema preostalog salda.");

    const resp = ui.prompt(
      "Evidentiraj potrošnju — " + code,
      "Preostali saldo: " + remaining.toFixed(2).replace(".", ",") + " EUR.\nUpišite potrošeni iznos u EUR (npr. 20 ili 15.50):",
      ui.ButtonSet.OK_CANCEL
    );
    if (resp.getSelectedButton() !== ui.Button.OK) return;

    const amount = Number(String(resp.getResponseText() || "").replace(",", ".").trim());
    if (!Number.isFinite(amount) || amount <= 0) return ui.alert("Neispravan iznos.");
    if (amount > remaining + 0.0001) {
      return ui.alert("Iznos (" + amount.toFixed(2) + " EUR) prelazi preostali saldo (" + remaining.toFixed(2) + " EUR). Negativan saldo nije dopušten.");
    }

    const newSpent = Math.round((spent + amount) * 100) / 100;
    const newRemaining = Math.max(0, Math.round((total - newSpent) * 100) / 100);
    const newStatus = newRemaining <= 0 ? "Iskorišten" : "Aktivan";
    const now = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, "yyyy-MM-dd HH:mm");

    txSh.appendRow(["TX-" + Date.now(), now, code, amount, "Evidentirano u salonu"]);
    sh.getRange(row, 6).setValue(newSpent);
    sh.getRange(row, 7).setValue(newRemaining);
    sh.getRange(row, 3).setValue(newStatus);

    ui.alert("Evidentirano " + amount.toFixed(2).replace(".", ",") + " EUR. Preostalo: " + newRemaining.toFixed(2).replace(".", ",") + " EUR (status: " + newStatus + ").");
  } finally {
    lock.releaseLock();
  }
}

/**
 * Javni GET endpoint:
 * - ?action=voucher_status&code=VS-BON-XXXXXX -> vraća SAMO kod, status, opis, ukupno, potrošeno i preostalo (NIKAD osobne podatke!).
 * - ?action=busy&date=YYYY-MM-DD -> vraća zauzete vremenske blokove iz Google Kalendara (bez imena klijenata!).
 */
function doGet(e) {
  const params = (e && e.parameter) || {};
  const action = String(params.action || "").trim();

  if (action === "voucher_status") {
    const code = String(params.code || "").trim().toUpperCase();
    if (!code) return jsonOut_({ ok: false, error: "Nedostaje kod bona." });
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEETS.VOUCHERS);
    if (!sh) return jsonOut_({ ok: false, error: "Evidencija bonova nije inicijalizirana." });
    const values = sh.getDataRange().getValues();
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0] || "").trim().toUpperCase() === code) {
        const total = Number(values[i][4] || 0);
        const spent = Number(values[i][5] || 0);
        const remaining = Math.max(0, Math.round((total - spent) * 100) / 100);
        return jsonOut_({
          ok: true,
          voucher: {
            code: String(values[i][0]),
            status: String(values[i][2]),
            label: String(values[i][3]),
            total: total,
            spent: spent,
            remaining: remaining,
          },
        });
      }
    }
    return jsonOut_({ ok: false, error: "Poklon-bon nije pronađen." });
  }

  if (action === "busy") {
    const dateStr = String(params.date || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return jsonOut_({ ok: false, error: "Neispravan datum." });
    const cal = CalendarApp.getCalendarById(CONFIG.CALENDAR_ID);
    const start = new Date(dateStr + "T00:00:00");
    const end = new Date(dateStr + "T23:59:59");
    const events = cal.getEvents(start, end);
    const busy = events.map(function (ev) {
      return {
        start: Utilities.formatDate(ev.getStartTime(), CONFIG.TIMEZONE, "HH:mm"),
        end: Utilities.formatDate(ev.getEndTime(), CONFIG.TIMEZONE, "HH:mm"),
      };
    });
    return jsonOut_({ ok: true, date: dateStr, busy: busy });
  }

  return jsonOut_({ ok: true, service: CONFIG.SALON_NAME + " Google Apps Script" });
}

/**
 * Javni POST endpoint (zaštićen LockService-om protiv dvostrukih rezervacija i kolizija kodova):
 * - action="create_voucher": uvijek stvara bon sa statusom "Čeka uplatu" (nikad "Aktivan").
 * - action="create_custom_hours": sprema upit za termin po dogovoru i šalje obavijest vlasnici.
 * - action="create_booking": provjerava kalendar pod LockService-om, upisuje termin i šalje potvrdu.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const action = String(body.action || "").trim();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, "yyyy-MM-dd HH:mm");

    if (action === "create_voucher") {
      const sh = ss.getSheetByName(CONFIG.SHEETS.VOUCHERS);
      const total = Math.round(Number(body.total || 0) * 100) / 100;
      if (!Number.isFinite(total) || total < 10 || total > 500) {
        return jsonOut_({ ok: false, error: "Iznos poklon-bona mora biti između 10 i 500 EUR." });
      }
      const code = generateUniqueCode_(sh);
      sh.appendRow([
        code, now, "Čeka uplatu", String(body.label || ""),
        total, 0, total,
        String(body.recipient || ""), String(body.buyer || ""),
        String(body.contact || ""), String(body.message || ""), ""
      ]);
      MailApp.sendEmail({
        to: CONFIG.OWNER_EMAIL,
        subject: "Nova narudžba poklon-bona (" + code + ") — Čeka uplatu",
        body: "Kod: " + code + "\nStatus: Čeka uplatu\nIznos: " + total.toFixed(2) + " EUR\nOpis: " + String(body.label || "") + "\nPrimatelj: " + String(body.recipient || "") + "\nKupac: " + String(body.buyer || "") + " (" + String(body.contact || "") + ")\n\nZa aktivaciju otvorite Google tablicu PoklonBonovi i kliknite Vanna Style -> Aktiviraj odabrani poklon-bon."
      });
      return jsonOut_({ ok: true, code: code, status: "Čeka uplatu", total: total, spent: 0, remaining: total });
    }

    if (action === "create_custom_hours") {
      if (!isValidFullName_(body.name)) {
        return jsonOut_({ ok: false, error: "Molimo upišite i ime i prezime (npr. Ana Kovač)." });
      }
      const sh = ss.getSheetByName(CONFIG.SHEETS.CUSTOM_HOURS);
      const id = "UPIT-" + Date.now();
      sh.appendRow([
        id, now, String(body.type || ""), String(body.date || ""),
        String(body.time || ""), String(body.people || ""),
        String(body.name || ""), String(body.contact || ""),
        String(body.note || ""), "Novo"
      ]);
      MailApp.sendEmail({
        to: CONFIG.OWNER_EMAIL,
        subject: "Novi upit za termin po dogovoru — " + String(body.type || ""),
        body: "Vrsta: " + String(body.type || "") + "\nDatum: " + String(body.date || "") + "\nVrijeme: " + String(body.time || "") + "\nBroj osoba: " + String(body.people || "-") + "\nKlijent: " + String(body.name || "") + " (" + String(body.contact || "") + ")\nNapomena: " + String(body.note || "-")
      });
      return jsonOut_({ ok: true, id: id });
    }

    if (action === "create_booking") {
      const sh = ss.getSheetByName(CONFIG.SHEETS.BOOKINGS);
      if (!sh) return jsonOut_({ ok: false, error: "Tablica Rezervacije nije inicijalizirana." });
      const dateStr = String(body.date || "").trim();
      const startStr = String(body.start || "").trim();
      const durMin = Math.round(Number(body.durationMin || 0));
      const service = String(body.service || "").trim();
      const approxPrice = String(body.approxPrice || "").trim();
      const client = String(body.name || "").trim();
      const contact = String(body.contact || "").trim();
      const note = String(body.note || "").trim();

      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(startStr)) {
        return jsonOut_({ ok: false, error: "Neispravan datum ili vrijeme početka termina." });
      }
      if (!Number.isFinite(durMin) || durMin < 15 || durMin > 480) {
        return jsonOut_({ ok: false, error: "Neispravno trajanje usluge." });
      }
      if (!service || !client || !contact) {
        return jsonOut_({ ok: false, error: "Nedostaju obvezni podaci za rezervaciju." });
      }
      if (!isValidFullName_(client)) {
        return jsonOut_({ ok: false, error: "Molimo upišite i ime i prezime (npr. Ana Kovač)." });
      }

      const startDt = new Date(dateStr + "T" + startStr + ":00");
      const endDt = new Date(startDt.getTime() + durMin * 60000);
      if (isNaN(startDt.getTime()) || startDt.getTime() < Date.now() + 2 * 3600000) {
        return jsonOut_({ ok: false, error: "Termin mora biti najmanje 2 sata u budućnosti." });
      }

      const cal = CalendarApp.getCalendarById(CONFIG.CALENDAR_ID);
      const conflicts = cal.getEvents(startDt, endDt);
      if (conflicts && conflicts.length > 0) {
        return jsonOut_({ ok: false, error: "Odabrani termin je u međuvremenu zauzet. Molimo odaberite drugi slobodan termin." });
      }

      const endStr = Utilities.formatDate(endDt, CONFIG.TIMEZONE, "HH:mm");
      const id = "REZ-" + Date.now();
      const cancelToken = "OTK-" + Utilities.getUuid().slice(0, 8).toUpperCase();
      const ev = cal.createEvent(
        service + " — " + client,
        startDt,
        endDt,
        {
          description: "ID: " + id + "\nUsluga: " + service + "\nOkvirna cijena: " + approxPrice + "\nKlijent: " + client + "\nKontakt: " + contact + "\nNapomena: " + (note || "-")
        }
      );

      sh.appendRow([
        id, now, dateStr, startStr, endStr, durMin,
        service, "", approxPrice, client, contact,
        note, "Potvrđeno", ev.getId(), cancelToken
      ]);

      MailApp.sendEmail({
        to: CONFIG.OWNER_EMAIL,
        subject: "Nova rezervacija (" + dateStr + " " + startStr + ") — " + client,
        body: "ID: " + id + "\nDatum: " + dateStr + " (" + startStr + "–" + endStr + ")\nUsluga: " + service + "\nOkvirna cijena: " + approxPrice + "\nKlijent: " + client + " (" + contact + ")\nNapomena: " + (note || "-")
      });

      if (contact.indexOf("@") > 0) {
        MailApp.sendEmail({
          to: contact,
          subject: CONFIG.SALON_NAME + " — Potvrda rezervacije (" + dateStr + " u " + startStr + ")",
          body: "Poštovani " + client + ",\n\nvaš termin u salonu " + CONFIG.SALON_NAME + " je potvrđen:\n- Datum: " + dateStr + "\n- Vrijeme: " + startStr + "–" + endStr + "\n- Usluga: " + service + "\n- Okvirna cijena: " + approxPrice + "\n- Oznaka za otkazivanje (najkasnije 24 h ranije): " + cancelToken + "\n\nAdresa: Koprivnička 28, Ludbreg | Tel: 042 810 586\n\nSrdačan pozdrav,\n" + CONFIG.SALON_NAME
        });
      }

      return jsonOut_({ ok: true, id: id, calendarEventId: ev.getId(), cancelToken: cancelToken, end: endStr });
    }

    return jsonOut_({ ok: false, error: "Nepoznata radnja." });
  } finally {
    lock.releaseLock();
  }
}

function generateUniqueCode_(sh) {
  const existing = {};
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) existing[String(vals[i][0] || "").trim().toUpperCase()] = true;
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 50; attempt++) {
    let s = "";
    for (let j = 0; j < 6; j++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
    const candidate = CONFIG.VOUCHER_PREFIX + s;
    if (!existing[candidate]) return candidate;
  }
  throw new Error("Nije moguće generirati jedinstveni kod poklon-bona.");
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
