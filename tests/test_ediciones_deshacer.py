"""tests/test_ediciones_deshacer.py — lo deshecho se queda deshecho (2026-12-16).

Edison cambió la consigna de un flyer por su versión en blanco y negro, apretó Ctrl+Z y, al rato, la pieza volvió sola
a blanco y negro; pasaba con todo (texto, colores, mover). Deshacer restauraba la instantánea con la marca `mod` de
entonces y no guardaba: el siguiente guardado llegaba al servidor del estudio, que en la fusión por capa se queda con la
marca más reciente, la de lo deshecho, y la «fusión del guardado» la pintaba otra vez. Aquí corren el E.Store, el
E.Ediciones y el E.History REALES de paginas/editor.html (tests/js/deshacer.cjs) contra el servidor de verdad.
"""
import pytest

from test_ediciones_dos_pestanas import correr, levantar_estudio


@pytest.fixture(scope="module")
def vio(tmp_path_factory):
    with levantar_estudio(tmp_path_factory.mktemp("deshacer")) as base:
        yield correr("deshacer.cjs", base)


def test_deshacer_un_color_aguanta_el_siguiente_guardado(vio):
    assert vio["color_cambiado"] == "#FFFFFF|REUNIÓN"
    assert vio["color_deshecho"] == "#000000|REUNIÓN"            # deshacer también guarda
    assert vio["color_tras_otro_cambio"] == "#000000|REUNIÓN"    # y otro cambio no lo devuelve
    assert vio["color_local"] == "#000000"


def test_rehacer_guarda(vio):
    assert vio["mover_deshecho"] == 50 and vio["mover_rehecho"] == 55


def test_deshacer_texto_y_foto(vio):
    assert vio["texto"] == "#000000|REUNIÓN"
    assert vio["foto_cambiada"] == "bn"
    assert vio["foto_deshecha"] == "color"     # la versión en blanco y negro mide lo mismo: se compara entera


def test_dos_deshacer_seguidos(vio):
    assert vio["dos_deshacer"] == ["#000000|REUNIÓN", "color"]


def test_deshacer_anadir_y_eliminar(vio):
    assert vio["anadida"] == 7 and vio["anadir_deshecho"] is None and vio["anadir_rehecho"] == 7
    assert vio["eliminada"] is None and vio["eliminar_deshecho"] == 7


def test_una_pestana_vieja_no_devuelve_lo_deshecho(vio):
    assert vio["pestana_vieja"] == "#000000|REUNIÓN"


def test_deshacer_no_cruza_a_otra_edicion(vio):
    assert vio["no_cruza"] == {"idx_igual": True, "abierta": True, "capas_de_la_otra": 0}
