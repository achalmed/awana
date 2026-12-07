"""tests/test_degradados.py — la exportación pinta los degradados como el lienzo (2026-11-23).

El lienzo los pinta con linear-gradient de CSS; la exportación (canvas) medía la línea del degradado con el lado mayor
de la caja, y un velo vertical en una caja ancha salía como una franja con corte duro. Aquí corre la función REAL de
paginas/editor.html en Node y se compara con la regla de CSS: la línea pasa por el centro y mide |w·sen θ|+|h·cos θ|.
"""
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

EDITOR = Path(__file__).resolve().parents[1] / "paginas" / "editor.html"


def _linea(casos):
    if not shutil.which("node"):
        pytest.skip("sin node")
    fuente = re.search(r"function lineaGradiente\(.*?return \[[^\]]*\]; \}", EDITOR.read_text(encoding="utf-8"), re.S)
    assert fuente, "editor.html no tiene lineaGradiente"
    js = fuente.group(0) + "\nconsole.log(JSON.stringify(%s.map(c => lineaGradiente(...c).map(v => Math.round(v * 100) / 100))));" % json.dumps(casos)
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True, timeout=30)
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout)


def test_velo_vertical_en_caja_ancha_va_de_borde_a_borde():
    # 180° = hacia abajo: de arriba (y=0) a abajo (y=h), no estirado al ancho
    assert _linea([[1080, 470, 180]]) == [[540, 0, 540, 470]]


def test_horizontal_y_hacia_arriba():
    assert _linea([[1080, 470, 90], [200, 600, 0]]) == [[0, 235, 1080, 235], [100, 600, 100, 0]]


def test_diagonal_como_css():
    # 45° en 100×100: largo |100·sen45|+|100·cos45| = 141.42, de esquina a esquina
    assert _linea([[100, 100, 45]]) == [[0, 100, 100, 0]]


def test_respeta_el_origen():
    assert _linea([[100, 50, 180, 10, 20]]) == [[60, 20, 60, 70]]
