"""tests/test_ediciones_colores.py — un relleno guardado en `c` se corrige al arrancar (2026-12-16).

Un guion cargó el 29/11 las alternativas de Quispillaccta con el relleno en `c` ({type:"solid", c:…}); todo pintor del
editor lee `c1`, así que el panel crema salía NEGRO. Se notó al unirlas por tema, cuando la miniatura la pintó el editor.
Corre el E.Store y el E.Ediciones reales (tests/js/colores.cjs) contra el servidor del estudio.
"""
from test_ediciones_dos_pestanas import correr, estudio  # noqa: F401  (el fixture del servidor del estudio)


def test_el_relleno_en_c_pasa_a_c1_y_se_guarda(estudio):
    vio = correr("colores.cjs", estudio)
    assert vio["piezas"] == 1 and vio["otra"] == 0
    assert vio["bg"] == {"type": "solid", "c1": "#F2EDE4", "c2": "#F2EDE4"}
    assert vio["fill"] == {"type": "solid", "c1": "#F2EDE4", "c2": "#F2EDE4"}
    assert vio["stroke"] == {"c": "#F2EDE4", "w": 0}          # el borde sí usa `c`: no se toca
    assert vio["marcada"] and vio["intacta"]                   # viaja solo la pieza corregida
