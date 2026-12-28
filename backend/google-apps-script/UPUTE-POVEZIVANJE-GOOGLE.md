# Povezivanje Google pohrane za Obrt Vanna Style (0 EUR/mj.)

Ove upute služe za brzo spajanje web stranice na **Google račun vlasnice** (Google Tablice + Google Kalendar + Google Apps Script, 0 EUR/mj.).

> **Obvezno prije aktivacije (GDPR):** Prije unosa URL-a u produkcijsku stranicu i prikupljanja stvarnih osobnih podataka mora biti potpisan ugovor o obradi podataka (DPA, vidjeti `04-UGOVORI.md`, odjeljci 3.3 i 9).

## Koraci za postavljanje (5 minuta)
1. Prijavite se na **Google račun vlasnice** i otvorite [Google Tablice](https://sheets.google.com).
2. Stvorite novu praznu tablicu naziva `Vanna Style — Evidencija (rezervacije i poklon-bonovi)` (privatna, bez javnog dijeljenja).
3. U izborniku otvorite **Proširenja → Apps Script**, obrišite početni kod i zalijepite cijeli sadržaj datoteke `Code.gs`.
4. Spremite projekt, osvježite Google tablicu i u novom izborniku **Vanna Style** kliknite **Inicijaliziraj tablice** (automatski stvara listove `Rezervacije`, `PoklonBonovi`, `BonTransakcije` i `UpitiPoDogovoru`).
5. U Apps Scriptu kliknite **Implementiraj → Nova implementacija → Web aplikacija**:
   - Izvršava se kao: **Ja** (račun vlasnice)
   - Tko ima pristup: **Svi** (omogućuje web stranici slanje upita i provjeru statusa koda bez otkrivanja tablice)
6. Kopirajte dobiveni URL web aplikacije i upišite ga u `data/config.json` pod `googlePohrana.appsScriptUrl` (te promijenite `nacinRada` iz `"demo"` u `"produkcija"`).

## Kako vlasnica upravlja poklon-bonovima (1 klik)
- **Aktivacija bona:** Kada uplata sjedne (u salonu ili na račun), vlasnica u listu `PoklonBonovi` označi redak bona i klikne **Vanna Style → Aktiviraj odabrani poklon-bon (Čeka uplatu → Aktivan)**. Status prelazi u `Aktivan` i kupcu s e-mail adresom automatski odlazi potvrda.
- **Evidencija potrošnje:** Pri korištenju bona vlasnica označi redak i klikne **Vanna Style → Evidentiraj potrošnju odabranog poklon-bona**, upiše iznos (sustav blokira negativan saldo i dvostruko iskorištenje), a `PotrosenoEUR`, `PreostaloEUR` i status (`Iskorišten` kad saldo dođe do `0,00 EUR`) ažuriraju se automatski.
- **Privatnost javne provjere:** Javni upit po kodu (`?action=voucher_status&code=...`) vraća isključivo kod, status, opis usluge i saldo — nikada imena kupca, primatelja niti kontakte.
