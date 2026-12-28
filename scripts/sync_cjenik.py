#!/usr/bin/env python3
"""
Sinkronizacija obveznog B2C cjenika Obrta Vanna Style.
Uredi data/usluge.json (i po potrebi data/config.json), pa pokreni:
    python3 scripts/sync_cjenik.py

Sigurnosna pravila:
1. Svaka usluga mora imati izričitu `bazna_cijena_eur` (10. 9. 2026.) — skripta
   nikad ne zamjenjuje nedostajuću baznu cijenu trenutnom cijenom.
2. Prije prepisivanja postojećeg cjenika, ako se sadržaj promijenio, prethodni
   CSV se automatski sprema u `arhiva/` (15-dnevna javna arhiva).
"""
import hashlib
import json
import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
ARHIVA = ROOT / "arhiva"

config = json.loads((DATA / "config.json").read_text(encoding="utf-8"))
usluge_data = json.loads((DATA / "usluge.json").read_text(encoding="utf-8"))
usluge = usluge_data["usluge"]

meta = config["cjenikMeta"]
datum = meta["datumVazenja"]
propisani = meta["propisaniCsvNaziv"]


def fmt_eur(val: float) -> str:
    return f"{float(val):.2f}".replace(".", ",")


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


lines = [
    "Naziv usluge;Maloprodajna cijena (EUR);Posebni oblik prodaje;Bazna cijena 10.09.2026. (EUR);Datum važenja"
]

errors = []
for idx, u in enumerate(usluge, start=1):
    uid = u.get("id", f"#{idx}")
    if "cijena_eur" not in u or u["cijena_eur"] is None:
        errors.append(f"[{uid}] nedostaje cijena_eur")
        continue
    if "bazna_cijena_eur" not in u or u["bazna_cijena_eur"] is None:
        errors.append(f"[{uid}] nedostaje bazna_cijena_eur (nikad se ne smije automatski popuniti trenutnom cijenom)")
        continue
    tip = u.get("tip_cijene", "fiksna")
    if tip == "raspon" and (u.get("cijena_do_eur") is None or float(u["cijena_do_eur"]) < float(u["cijena_eur"])):
        errors.append(f"[{uid}] tip_cijene='raspon' traži valjan cijena_do_eur >= cijena_eur")
        continue

    naziv = u["naziv"].replace(";", ",")
    cijena = fmt_eur(u["cijena_eur"])
    posebni = u.get("posebni_oblik_prodaje", "NE")
    if posebni not in ("DA", "NE"):
        errors.append(f"[{uid}] posebni_oblik_prodaje mora biti DA ili NE, dobiveno: {posebni}")
        continue
    bazna = fmt_eur(u["bazna_cijena_eur"])
    lines.append(f"{naziv};{cijena};{posebni};{bazna};{datum}")

if errors:
    print("GREŠKA pri sinkronizaciji cjenika:", file=sys.stderr)
    for err in errors:
        print(" -", err, file=sys.stderr)
    sys.exit(1)

csv_content = "\ufeff" + "\r\n".join(lines) + "\r\n"
new_bytes = csv_content.encode("utf-8")

# Automatsko očuvanje prethodnog cjenika u arhiva/ ako se mijenja
ARHIVA.mkdir(exist_ok=True)
existing_propisani = ROOT / propisani
existing_short = ROOT / "cjenik.csv"
if existing_propisani.exists() and sha256_bytes(existing_propisani.read_bytes()) != sha256_bytes(new_bytes):
    backup_target = ARHIVA / existing_propisani.name
    if not backup_target.exists():
        shutil.copy2(existing_propisani, backup_target)
        print(f"Prethodni cjenik arhiviran -> arhiva/{existing_propisani.name}")
elif existing_short.exists() and sha256_bytes(existing_short.read_bytes()) != sha256_bytes(new_bytes):
    # Pronađi prethodni propisani CSV u korijenu ako naziv ima novi datum
    for old_csv in sorted(ROOT.glob("64885821404_ZA_SVA_PRODAJNA_MJESTA_USLUGE_*.csv")):
        if old_csv.name != propisani:
            backup_target = ARHIVA / old_csv.name
            if not backup_target.exists():
                shutil.copy2(old_csv, backup_target)
                print(f"Prethodni cjenik arhiviran -> arhiva/{old_csv.name}")

(ROOT / "cjenik.csv").write_bytes(new_bytes)
(ROOT / propisani).write_bytes(new_bytes)

robots = "\n".join([
    "User-agent: *",
    "Allow: /",
    "Allow: /cjenik.csv",
    f"Allow: /{propisani}",
    "Allow: /arhiva/",
    "",
])
(ROOT / "robots.txt").write_text(robots, encoding="utf-8")

print(f"Sinkronizirano {len(usluge)} usluga -> cjenik.csv i {propisani}")
