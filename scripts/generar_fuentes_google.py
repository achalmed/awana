#!/usr/bin/env python3
"""Genera paginas/fuentes-google.json, el catálogo de Google Fonts del selector de fuentes del editor de piezas.

Lee el catálogo público (https://fonts.google.com/metadata/fonts) y guarda, por familia con alfabeto latino:
[familia, categoría s|r|d|h|m|o, pesos, cursiva 0|1, peso variable 0|1, popularidad], ordenado por popularidad.
Las familias Noto de escrituras no latinas quedan fuera (Noto Sans y Noto Serif, dentro).

Uso:
    python3 scripts/generar_fuentes_google.py            # simula: dice cuántas familias saldrían
    python3 scripts/generar_fuentes_google.py --aplicar  # escribe paginas/fuentes-google.json
"""
import argparse
import datetime
import json
import pathlib
import urllib.request

URL = "https://fonts.google.com/metadata/fonts"
DESTINO = pathlib.Path(__file__).resolve().parents[1] / "paginas" / "fuentes-google.json"
CATEGORIAS = {"Sans Serif": "s", "Serif": "r", "Display": "d", "Handwriting": "h", "Monospace": "m"}


def familias(meta: dict) -> list:
    salida = []
    for f in meta.get("familyMetadataList", []):
        nombre = f["family"]
        if nombre.startswith("Noto") and nombre not in ("Noto Sans", "Noto Serif"):
            continue
        if "latin" not in (f.get("subsets") or []):
            continue
        estilos = (f.get("fonts") or {}).keys()
        pesos = sorted({int(e.rstrip("i")) for e in estilos if e.rstrip("i").isdigit()})
        cursiva = int(any(e.endswith("i") for e in estilos))
        variable = int("wght" in [a["tag"] for a in (f.get("axes") or [])])
        salida.append([nombre, CATEGORIAS.get(f.get("category"), "o"), pesos, cursiva, variable, f.get("popularity", 9999)])
    return sorted(salida, key=lambda r: r[5])


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--aplicar", action="store_true", help="escribe el archivo (sin esto, solo simula)")
    args = ap.parse_args()
    pedido = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(pedido, timeout=60) as r:
        texto = r.read().decode("utf-8")
    meta = json.loads(texto[texto.index("{"):])
    lista = familias(meta)
    print(f"{len(lista)} familias (de {len(meta.get('familyMetadataList', []))} en el catálogo)")
    if not args.aplicar:
        print("simulación: nada escrito (usa --aplicar)")
        return
    nota = (f"GENERADO por scripts/generar_fuentes_google.py desde {URL} ({datetime.date.today()}); no editar: se regenera. "
            "[familia, categoría s|r|d|h|m|o, pesos, cursiva, peso variable, popularidad]")
    DESTINO.write_text(json.dumps({"_": nota, "familias": lista}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("escrito", DESTINO)


if __name__ == "__main__":
    main()
