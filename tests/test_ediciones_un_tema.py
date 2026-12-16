"""tests/test_ediciones_un_tema.py — un tema, una pieza (Edison, 2026-12-15).

«Las piezas del mismo tema sean una sola pieza con diferentes páginas, y que sea una regla.» Recientes de Prensa tenía
nueve ediciones de la Batalla de Ayacucho, diez de Quispillaccta y dieciocho de Huanta, cada alternativa suelta. Ahora el
editor une las ediciones vivas del mismo tema en una sola, con una página por variante. Aquí corren el E.Store y el
E.Ediciones REALES de paginas/editor.html (tests/js/un_tema.cjs) contra el servidor del estudio de verdad, con una
pestaña vieja que sigue editando una edición ya unida y dos pestañas que unen a la vez.
"""
import json
import subprocess

from test_ediciones_dos_pestanas import RAIZ, estudio  # noqa: F401  (el fixture del servidor del estudio)


def _correr(base) -> dict:
    r = subprocess.run(["node", str(RAIZ / "tests" / "js" / "un_tema.cjs"), str(RAIZ / "paginas" / "editor.html"), base],
                       capture_output=True, text=True, timeout=90)
    assert r.returncode == 0, r.stderr[-2000:]
    return json.loads(r.stdout.strip().splitlines()[-1])


def test_un_tema_una_pieza(estudio):  # noqa: F811
    vio = _correr(estudio)
    # Cada tema es una pieza; las copias de plantilla («El Dato · 1,000») y las archivadas no se tocan.
    assert vio["nombres"] == sorted([
        "Batalla de Ayacucho · 202 años", "Saludo · 82 años de Quispillaccta", "Nota · agua para Vinchos",
        "El Dato · 1,000 · 13/11/2026",
        "El Dato · 1,000 · 14/11/2026", "Saludo · 82 años de Quispillaccta · archivada · 29/11/2026"])
    b = vio["batalla"]
    assert b["tema"] == "Batalla de Ayacucho · 202 años"
    # La más antigua se queda con su página en su lugar; las demás llegan detrás, con la variante como nombre.
    assert [p["nombre"] for p in b["paginas"]] == ["publicación 4:5", "alternativa B · papel",
                                                   "alternativa W · paso de vencedores"]
    assert b["paginas"][0]["origen"] is None and len(b["unidas"]) == 2
    # Una capa con el mismo id en dos páginas se renombra: una lápida no puede borrar las dos.
    capas = [c for p in b["paginas"] for c in p["capas"]]
    assert len(capas) == len(set(capas)) == 5 and "fondo" in b["paginas"][0]["capas"]
    assert vio["batalla_favorita"] is True
    assert [p["nombre"] for p in vio["quispillaccta"]["paginas"]] == ["cifra", "29/11/2026"]   # sin variante: su fecha
    # Dos versiones sin variante de un tema que no es una plantilla también son una pieza.
    assert [p["nombre"] for p in vio["nota"]["paginas"]] == ["20/11/2026", "21/11/2026"]
    assert "4 ediciones" in vio["aviso"] and "3 piezas" in vio["aviso"]
    # Un enlace viejo (#edicion=<id> de Recientes) abre la pieza en su página.
    assert vio["resolver_w"]["pag"] == 2 and vio["resolver_w"]["id"] == b["id"]
    assert vio["otra_vez"] == 0


def test_la_pestana_vieja_no_repite_paginas(estudio):  # noqa: F811
    vio = _correr(estudio)
    assert vio["resucitada"] is True                      # la pestaña vieja guardó su «W» después de la unión…
    b = vio["batalla_tras_vieja"]
    assert len(b["paginas"]) == 3 and vio["w_suelta"] is False   # …y la nueva unión la reemplaza, sin repetirla
    assert b["paginas"][2]["capas"] == ["w1", "w2"] and b["paginas"][2]["nombre"] == "alternativa W · paso de vencedores"
    # La pestaña vieja no le quitó a la página 1 el nombre que ella no conocía (gana la versión más reciente).
    assert b["paginas"][0]["nombre"] == "publicación 4:5"


def test_separar_y_dos_pestanas_a_la_vez(estudio):  # noqa: F811
    vio = _correr(estudio)
    s = vio["separada"]
    assert s["tema"] == "" and len(s["paginas"]) == 1 and s["nombre"].startswith(
        "Batalla de Ayacucho · 202 años · alternativa B · papel · ")
    # La regla no la vuelve a unir, y una pestaña que aún la tenía no la resucita al guardar (lápida de página).
    assert [p["nombre"] for p in vio["batalla_tras_separar"]["paginas"]] == [
        "publicación 4:5", "alternativa W · paso de vencedores"]
    h = vio["huanta"]
    assert vio["huanta_sueltas"] == 0 and len(h["paginas"]) == 3
    capas = [c for p in h["paginas"] for c in p["capas"]]
    assert len(capas) == len(set(capas)) == 6                        # las dos pestañas unieron lo mismo
    assert [p["nombre"] for p in vio["huanta_con_nueva"]["paginas"]][-1] == "versión 4"
