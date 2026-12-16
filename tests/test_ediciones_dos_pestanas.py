"""tests/test_ediciones_dos_pestanas.py — «Mis ediciones» con dos pestañas abiertas (2026-11-21).

El 2026-11-21 a las 09:36 una pestaña del editor abierta desde antes autoguardó su copia de la lista y borró diez
ediciones que otra persona había agregado. Ahora el editor manda la lista con `fusion` y el servidor del estudio (Ruray)
la une por id; lo borrado viaja como lápida. Aquí corren el E.Store y el E.Ediciones REALES de paginas/editor.html en dos
contextos de Node (tests/js/dos_pestanas.cjs), contra el servidor del estudio de verdad sobre un perfil temporal.
"""
import contextlib
import json
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import pytest
from ruray import comun
from ruray.pruebas import UNANCHA

RAIZ = Path(__file__).resolve().parents[1]
SERVIDOR = comun.ESTUDIO_POR_OMISION / "editor" / "servidor" / "servidor.py"


def _puerto_libre() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@contextlib.contextmanager
def levantar_estudio(tmp_path, **extra):
    """El servidor del estudio suelto, con su almacén en tmp_path y lo que se le añada al entorno. Da la URL base."""
    if not shutil.which("node"):
        pytest.skip("sin node")
    if not (UNANCHA / "tokens" / "colors.json").is_file():
        pytest.skip("sin Unancha en esta máquina")
    rutas = {k: str(tmp_path / k) for k in ("banco", "almacen", "exports", "proyectos_media", "proyectos_foto",
                                             "redes", "transmisiones")}
    (tmp_path / "banco").mkdir()
    (tmp_path / "perfil.json").write_text(json.dumps({"rutas": rutas}), encoding="utf-8")
    puerto = _puerto_libre()
    entorno = {**os.environ, "IDENTIDAD_PERFIL": str(tmp_path / "perfil.json"), "EDITOR_PUERTO": str(puerto),
               "UNANCHA_DIR": str(UNANCHA)}
    entorno.update(extra)
    entorno.pop("IDENTIDAD_BASE", None)
    proc = subprocess.Popen([sys.executable, str(SERVIDOR)], env=entorno, stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL)
    base = "http://127.0.0.1:%d/" % puerto
    try:
        for _ in range(100):
            try:
                with urllib.request.urlopen(base + "api/health", timeout=1):
                    break
            except OSError:
                time.sleep(0.1)
        yield base
    finally:
        proc.terminate()
        proc.wait(timeout=10)


@pytest.fixture
def estudio(tmp_path):
    with levantar_estudio(tmp_path) as base:
        yield base


def correr(guion: str, estudio: str) -> dict:
    r = subprocess.run(["node", str(RAIZ / "tests" / "js" / guion), str(RAIZ / "paginas" / "editor.html"),
                        estudio], capture_output=True, text=True, timeout=90)
    assert r.returncode == 0, r.stderr[-2000:]
    return json.loads(r.stdout.strip().splitlines()[-1])


def _correr(estudio) -> dict:
    return correr("dos_pestanas.cjs", estudio)


def test_la_pestana_vieja_no_borra_ni_resucita_ediciones(estudio):
    vio = _correr(estudio)
    assert vio["tras_b"] == ["tres", "dos", "uno"]
    # A solo conocía «uno» y autoguardó: las dos de B siguen ahí, y A ya las ve (y repintó su panel).
    assert sorted(vio["tras_a_vieja"]) == ["dos", "tres", "uno"]
    assert sorted(vio["a_al_dia"]) == ["dos", "tres", "uno"] and vio["a_repinto"] >= 1
    # Borrar sigue funcionando, y B (que aún tenía «dos») no la resucita al autoguardar.
    assert sorted(vio["tras_borrar"]) == ["tres", "uno"]
    assert sorted(vio["tras_b_vieja"]) == ["tres", "uno"]
    assert vio["lapidas_a"] in (None, "{}")                         # la lápida, confirmada por el servidor


def test_recientes_abre_una_edicion_de_otra_pestana(estudio):
    """«Recientes» abría otra edición (2026-11-23): con la lista pendiente en el navegador, el arranque usaba la copia
    local y no la del servidor, y la edición pedida (#edicion=<id>) no estaba. Ahora espera la lista unida."""
    vio = _correr(estudio)
    assert "de otra pestaña" in vio["pendiente_tras_arranque"]
    # Con la cuota llena no queda copia vieja en el navegador, y al arrancar manda la del servidor.
    assert vio["cuota_copia_local"] is False
    assert "con cuota llena" in vio["cuota_tras_arranque"] and "copia vieja" not in vio["cuota_tras_arranque"]
