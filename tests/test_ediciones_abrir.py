"""tests/test_ediciones_abrir.py — abrir una pieza no la sella ni la vuelve a guardar (2026-12-16).

Al abrir, el historial empezaba con una pila vacía (o con la página de otra pieza) y marcaba TODAS las capas con la
hora de ese momento; luego autoguardaba. Una pestaña que abría la pieza mientras otra tenía un cambio en camino
mandaba su copia vieja con marcas más nuevas y la fusión por capa le daba la razón: el cambio de la otra se perdía y
volvía atrás solo. Medido en producción el 2026-12-16: abrir el flyer del magisterio selló sus 31 capas y lo volvió a
guardar sin que nadie tocara nada. Aquí corren el E.Store, el E.Ediciones y el E.History REALES (tests/js/abrir.cjs).
"""
import pytest

from test_ediciones_dos_pestanas import correr, levantar_estudio


@pytest.fixture(scope="module")
def vio(tmp_path_factory):
    with levantar_estudio(tmp_path_factory.mktemp("abrir")) as base:
        yield correr("abrir.cjs", base)


def test_abrir_no_guarda_ni_sella(vio):
    assert vio["posts_al_abrir"] == 0
    assert vio["marcas_iguales"] is True and vio["marcas_en_b"] is True


def test_quien_abre_tarde_no_pisa_un_cambio_en_camino(vio):
    assert vio["color_de_a"] == "#FFFFFF"
    assert vio["mover_de_c"] == 9


def test_lo_ajeno_no_se_sella_como_propio(vio):
    assert vio["ajeno_sin_sellar"] is True
