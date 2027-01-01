"""tests/test_ediciones_recientes.py — mirar una pieza no la sube en «Recientes» ni la abre sola en otra pantalla (2026-12-18).

Edison: «esa pieza siempre se ve adelante y además siempre se abre sola, a veces otra». Dos causas: al ocultar o cerrar
la pestaña el editor guardaba la pieza abierta aunque nada hubiera cambiado (y `persistir` le pone la fecha de ahora),
y la pieza en que se trabajaba iba al almacén del EQUIPO, así que cada pantalla abría la última que tocó cualquiera.
Aquí corren el E.Store, el E.Ediciones y el E.History REALES (tests/js/recientes.cjs).
"""
import pytest

from test_ediciones_dos_pestanas import correr, levantar_estudio


@pytest.fixture(scope="module")
def vio(tmp_path_factory):
    with levantar_estudio(tmp_path_factory.mktemp("recientes")) as base:
        yield correr("recientes.cjs", base)


def test_abrir_y_mirar_no_cambia_la_fecha(vio):
    assert vio["pendiente_tras_abrir"] is False
    assert vio["fecha_igual_tras_abrir"] is True


def test_un_cambio_queda_pendiente_hasta_guardarse(vio):
    assert vio["pendiente_tras_cambio"] is True
    assert vio["pendiente_tras_guardar"] is False
    assert vio["fecha_sube_al_cambiar"] is True


def test_la_pieza_actual_es_de_cada_navegador(vio):
    assert vio["actual_en_este_navegador"] is True
    assert vio["actual_no_viaja"] is True
    assert vio["otro_navegador_sin_actual"] is True
