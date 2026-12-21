#!/usr/bin/env python3
"""
Jednostavna sinkronizacija cjenika Obrta Vanna Style.
Uredi data/usluge.json (i po potrebi data/config.json), pa pokreni:
    python3 scripts/sync_cjenik.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

config = json.loads((DATA / "config.json").read_text(encoding="utf-8"))
usluge_data = json.loads((DATA / "usluge.json").read_text(encoding="utf-8"))
usluge = usluge_data["usluge"]

meta = config["cjenikMeta"]
datum = meta["datumVazenja"]
propisani = meta["propisaniCsvNaziv"]

def fmt_eur(val: float) -> str:
    return f"{float(val):.2f}".replace(".", ",")

lines = [
    "Naziv usluge;Maloprodajna cijena (EUR);Posebni oblik prodaje;Bazna cijena 10.09.2026. (EUR);Datum važenja"
]
for u in usluge:
    naziv = u["naziv"].replace(";", ",")
    cijena = fmt_eur(u["cijena_eur"])
    posebni = u.get("posebni_oblik_prodaje", "NE")
    bazna = fmt_eur(u.get("bazna_cijena_eur", u["cijena_eur"]))
    lines.append(f"{naziv};{cijena};{posebni};{bazna};{datum}")

csv_content = "\ufeff" + "\r\n".join(lines) + "\r\n"

(ROOT / "cjenik.csv").write_text(csv_content, encoding="utf-8")
(ROOT / propisani).write_text(csv_content, encoding="utf-8")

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
