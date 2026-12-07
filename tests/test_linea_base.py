"""tests/test_linea_base.py — la exportación pone el texto a la altura del lienzo (2026-11-23).

El lienzo pinta el texto con CSS: cada línea mide size·lh y el área de la fuente (ascendente + descendente) va centrada
en ella. La exportación (canvas) ponía la línea base a size·0,8 sin mirar el interlineado: en Inter el texto salía de
5 a 10 px más arriba y se despegaba de las cajas de resaltado. Aquí corre la función REAL de paginas/editor.html.
"""
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

EDITOR = Path(__file__).resolve().parents[1] / "paginas" / "editor.html"
INTER_A, INTER_D = 0.96875, 0.2421875   # métricas de Inter (hhea), por unidad de tamaño


def _base(casos):
    if not shutil.which("node"):
        pytest.skip("sin node")
    fuente = re.search(r"function lineaBase\(.*?\}", EDITOR.read_text(encoding="utf-8"), re.S)
    assert fuente, "editor.html no tiene lineaBase"
    js = fuente.group(0) + "\nconsole.log(JSON.stringify(%s.map(c => Math.round(lineaBase(...c) * 100) / 100)));" % json.dumps(casos)
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True, timeout=30)
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout)


def test_primera_linea_como_css():
    # 32 px, lh 1.4688: la línea mide 47 px; el área de la fuente, 38,75; medio interlineado 4,13 + ascendente 31
    assert _base([[32, 1.4688, 32 * INTER_A, 32 * INTER_D, 0]]) == [35.13]


def test_las_lineas_siguientes_avanzan_un_paso():
    a, b = _base([[50, 1.16, 50 * INTER_A, 50 * INTER_D, 0], [50, 1.16, 50 * INTER_A, 50 * INTER_D, 1]])
    assert round(b - a, 2) == 58.0


def test_no_es_el_ochenta_por_ciento():
    # con el interlineado justo de la fuente, la base cae en el ascendente, no en 0,8·size
    assert _base([[100, INTER_A + INTER_D, 100 * INTER_A, 100 * INTER_D, 0]]) == [96.88]
