"""tests/test_ediciones_guardado_por_edicion.py — «Mis ediciones» se guarda por edición (2026-12-10).

El 2026-12-10 el almacén del despacho llegó a 113 MB (cada pieza lleva sus fotos incrustadas, de 1 a 3,7 MB) y el
servidor rechazó 186 guardados con 413: el editor mandaba la lista ENTERA en cada guardado y el tope del cuerpo es de
80 MB. Quien editaba perdió lo que acomodó a mano, y el aviso decía «revisa que el servidor siga encendido», que no
era la causa. Ahora cada guardado manda solo las ediciones que cambiaron (el servidor ya conservaba lo que no viene) y
recibe solo lo que la pestaña no tiene; un guardado que no entra dice por qué.

Aquí corren el E.Store y el E.Ediciones REALES de paginas/editor.html (tests/js/guardado_por_edicion.cjs) contra el
servidor del estudio de verdad, con el tope del cuerpo en 1 MB y un almacén que lo pasa.
"""
import pytest
from test_ediciones_dos_pestanas import correr, levantar_estudio

MB = 1024 * 1024


@pytest.fixture(scope="module")
def vio(tmp_path_factory):
    with levantar_estudio(tmp_path_factory.mktemp("estudio"), IDENTIDAD_MAX_JSON_MB="1") as base:
        yield correr("guardado_por_edicion.cjs", base)


def test_el_almacen_pasa_el_tope_y_una_edicion_igual_se_guarda(vio):
    assert vio["almacen_bytes"] > MB                              # el almacén entero ya no cabe en un envío…
    assert len(vio["creadas"]) == 6                               # …y aun así entraron las seis
    assert vio["acomodo_guardado"] == 40                          # lo acomodado a mano llegó al disco
    assert vio["estados"] == [200] and vio["aviso_tras_acomodar"] is None
    # viajó UNA edición (300 kB), no las seis (1,8 MB), y la vuelta no trae la lista
    assert vio["acomodo_posts"] == 1 and vio["acomodo_bytes"] < 400_000 and vio["acomodo_vuelta"] < 5_000
    assert vio["sin_cambios_posts"] == 0                          # sin cambios no se manda nada


def test_dos_personas_siguen_sin_pisarse(vio):
    assert vio["capas_servidor"] == ["capa-de-a", "capa-de-b", "foto3"]
    assert vio["capas_espejo_a"] == ["capa-de-a", "capa-de-b", "foto3"]
    # lo que agregó la otra llega en la vuelta del guardado (su pieza, no el almacén) y en el mismo orden
    assert vio["a_ve_la_de_b"] and vio["a_vuelta_bytes"] < 20_000
    assert vio["orden_a"] == vio["orden_servidor"] and vio["orden_servidor"][0] == "de B"
    assert vio["tras_borrar_servidor"] is False and vio["tras_borrar_b"] is False


def test_una_pieza_que_sola_pasa_el_tope_lo_dice_y_no_detiene_a_las_demas(vio):
    assert "«enorme»" in vio["aviso_enorme"] and "tope de 1 MB" in vio["aviso_enorme"]
    assert "encendido" not in vio["aviso_enorme"] and "no responde" not in vio["aviso_enorme"]
    assert vio["enorme_posts_413"] == 0                           # conoce el tope: no insiste contra el servidor
    assert vio["chica_guardada"] and not vio["enorme_guardada"]
    assert "«enorme»" in vio["aviso_sigue"]                       # lo que no entró sigue avisado


def test_el_servidor_caido_se_dice_distinto_y_el_aviso_se_retira_al_volver(vio):
    assert "no responde" in vio["aviso_caido"] and "tope" not in vio["aviso_caido"]
    assert vio["tras_volver_guardada"] and vio["aviso_tras_volver"] is None


def test_con_un_servidor_de_antes_tambien_viaja_solo_lo_cambiado(vio):
    assert vio["viejo_estados"] == [200] and vio["viejo_bytes"] < 20_000
    assert vio["viejo_no_borra"] and vio["viejo_espejo"]
