"""tests/test_pieza_geometria.py — las cuentas de PiezaGeo y que los tres pintores usen esas y no otras (2027-01-01).

Degradados de varias paradas, encaje y anclaje de la foto, viñeta, letra al ancho y ediciones en .json. Las pruebas
están en tests/js/pieza_geometria.cjs, que ejecuta el bloque REAL de paginas/editor.html sin DOM.
"""
import re
import shutil
import subprocess
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
EDITOR = RAIZ / "paginas" / "editor.html"


def test_las_cuentas():
    if not shutil.which("node"):
        pytest.skip("sin node")
    r = subprocess.run(["node", str(RAIZ / "tests" / "js" / "pieza_geometria.cjs"), str(EDITOR)],
                       capture_output=True, text=True, timeout=30)
    assert r.returncode == 0, r.stdout + r.stderr
    assert "todo en orden" in r.stdout


def _sin_modulo() -> str:
    html = EDITOR.read_text(encoding="utf-8")
    return re.sub(r'<script id="pieza-geometria">.*?</script>', "", html, flags=re.S)


def test_ningun_pintor_hace_su_propia_cuenta():
    resto = _sin_modulo()
    for suelto in ("addColorStop(0,o.fill", "addColorStop(0,doc.bg", "addColorStop(0,st.doc.bg", "cubreGiro(", "object-fit:cover;${"):
        assert suelto not in resto, "editor.html pinta por su cuenta: %s" % suelto


def test_cada_pintor_usa_el_modulo():
    resto = _sin_modulo()
    for funcion in ("cssFoto", "encaje", "cssVineta", "pintarVineta", "cssDegradado", "svgDegradado", "canvasDegradado"):
        assert "PiezaGeo.%s(" % funcion in resto, "nadie usa PiezaGeo.%s" % funcion
    assert resto.count("PiezaGeo.encaje(") >= 3      # canvas, SVG editable e importación del SVG
