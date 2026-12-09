"""tests/test_awana_contrato_bot.py — lo que «piezas.v1» responde y hace para el bot del chat y de Telegram
(2026-11-10), sin base de datos ni red: el listado con sus filtros (la misma consulta que la pantalla), la ficha con lo
que un editor exportó para la pieza (por «medios.v2», doblada) y el cambio de estado con la cuenta comprobada en
«identidad.v1» (doblada). Los datos son inventados.
"""
import asyncio
from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy.dialects import postgresql

from awana import api as awana_api
from awana import contrato as awana_contrato
from awana import piezas as svc
from awana.modelos import PiezaPrensa, SalidaAwana

V1 = awana_contrato.PIEZAS_V1
CUENTAS = [{"id": 3, "nombre_completo": "Persona Tres", "rol": "asesor", "activo": True},
           {"id": 4, "nombre_completo": "Persona Cuatro", "rol": "invitado", "activo": True},
           {"id": 5, "nombre_completo": "Persona Cinco", "rol": "asesor", "activo": False}]


class Resultado:
    def __init__(self, valor) -> None:
        self.valor = valor

    def scalars(self):
        return self

    def all(self):
        return list(self.valor)

    def scalar_one(self):
        return self.valor


class Sesion:
    """Lo que el contrato usa de una sesión: consultar (respuestas en cola), leer por id, guardar y refrescar."""

    def __init__(self, piezas: dict | None = None, respuestas: list | None = None) -> None:
        self.piezas, self.respuestas = dict(piezas or {}), list(respuestas or [])
        self.consultas, self.agregados, self.commits, self.refrescos, self.aperturas = [], [], 0, 0, 0

    def add(self, x) -> None:
        self.agregados.append(x)

    async def execute(self, consulta):
        self.consultas.append(consulta)
        return Resultado(self.respuestas.pop(0))

    async def get(self, _modelo, ident):
        return self.piezas.get(ident)

    async def commit(self) -> None:
        self.commits += 1

    async def refresh(self, p) -> None:
        self.refrescos += 1
        p.actualizado_en = datetime(2026, 11, 10, 15, 0, tzinfo=timezone.utc)

    async def __aenter__(self):
        self.aperturas += 1
        return self

    async def __aexit__(self, *_):
        return False


class Identidad:
    async def cuenta(self, usuario_id):
        return next((c for c in CUENTAS if c["id"] == usuario_id), None)

    async def cuentas(self):
        return CUENTAS


class Medios:
    """«medios.v2» de la Mediateca, lo que el contrato le pide."""

    def __init__(self, medios: list | None = None, falla: Exception | None = None) -> None:
        self.medios, self.falla, self.pedidos = list(medios or []), falla, []

    async def medios_de_uso(self, tipo, referencia, limite=10, ambito=""):
        self.pedidos.append((tipo, referencia, limite, ambito))
        if self.falla is not None:
            raise self.falla
        return self.medios


def pieza(ident: int, **kw) -> PiezaPrensa:
    base = {"clase": "nota_de_prensa", "titular": f"Pieza {ident}", "bajada": "", "cuerpo": "Cuerpo largo", "fuente": "",
            "enlace": "", "fecha": "2026-11-05", "ambito": "", "temas": ["agua"], "relevancia": "", "accion_sugerida": "",
            "cita": "Una cita", "estado": "registrada", "responsable_id": 3, "publicado_en": [], "origen": "persona",
            "creado_en": datetime(2026, 11, 5, 9, 30, tzinfo=timezone.utc)}
    return PiezaPrensa(id=ident, **{**base, **kw})


def montar(monkeypatch, sesion: Sesion, medios=None) -> Sesion:
    """El contrato sobre la sesión falsa, con «identidad.v1» y (si se da) «medios.v2» dobladas."""
    monkeypatch.setattr(awana_contrato, "SesionAwana", lambda: sesion)
    monkeypatch.setattr(svc, "capacidad", lambda _nombre: Identidad())
    monkeypatch.setattr(awana_contrato, "capacidad", lambda _nombre: Identidad())
    monkeypatch.setattr(awana_contrato, "opcional", lambda _nombre: medios)
    return sesion


def sql(consulta) -> str:
    return str(consulta.compile(dialect=postgresql.dialect(), compile_kwargs={"literal_binds": True}))


# --- el contrato ---------------------------------------------------------------------------------------------------


def test_piezas_v1_declara_lo_del_bot_y_nada_mas():
    assert dir(V1) == ["cambiar_estado", "ficha", "listar", "registrar"]
    for nombre in ("listar", "ficha", "cambiar_estado"):
        assert asyncio.iscoroutinefunction(getattr(V1, nombre))
    for ajeno in ("filtros", "resolver_pieza", "eliminar"):
        with pytest.raises(AttributeError):
            getattr(V1, ajeno)


# --- los filtros ---------------------------------------------------------------------------------------------------


def test_los_filtros_se_escriben_como_en_un_chat():
    f = awana_contrato.filtros("En trabajo", "Nota de prensa", "  agua potable ", "2026-11-01", "2026-11-09")
    assert f == {"estado": "en_trabajo", "clase": "nota_de_prensa", "q": "agua potable", "desde": "2026-11-01",
                 "hasta": "2026-11-09", "ambito": ""}
    assert awana_contrato.filtros(tipo="noticia-local", estado="ARCHIVADA")["clase"] == "noticia_local"
    assert awana_contrato.filtros() == {"estado": "", "clase": "", "q": "", "desde": "", "hasta": "", "ambito": ""}
    assert awana_contrato.filtros(ambito="  Huanta ")["ambito"] == "Huanta"   # 2026-11-12


@pytest.mark.parametrize("kw, mensaje", [
    ({"estado": "borrada"}, "No conozco el estado «borrada». Los que hay: registrada, en_trabajo, publicada, archivada."),
    ({"tipo": "chisme"}, "No conozco el tipo «chisme». Los que hay: noticia_local"),
    ({"desde": "ayer"}, "No entiendo la fecha «ayer»: escríbala como AAAA-MM-DD."),
    ({"hasta": "2026-13-40"}, "No entiendo la fecha «2026-13-40»"),
    ({"desde": "2026-11-09", "hasta": "2026-11-01"}, "El rango de fechas está al revés: va del 2026-11-09 al 2026-11-01."),
])
def test_un_filtro_mal_escrito_se_rechaza_con_un_mensaje_para_la_persona(kw, mensaje):
    with pytest.raises(ValueError) as e:
        awana_contrato.filtros(**kw)
    assert mensaje in str(e.value)


def test_las_condiciones_son_las_de_la_pantalla_mas_las_fechas():
    assert svc.condiciones() == []
    c = [sql(x) for x in svc.condiciones("publicada", "comunicado", " agua ", "2026-11-01", "2026-11-09")]
    assert c[0] == "prensa_piezas.estado = 'publicada'" and c[1] == "prensa_piezas.clase = 'comunicado'"
    # Por PRINCIPIO de palabra y sin tildes desde el 2026-12-09, en el titular o en el cuerpo (antes, la frase
    # entera dentro de un «%…%»). `literal_binds` duplica las barras al imprimir.
    assert "lower(prensa_piezas.titular)" in c[2] and "lower(prensa_piezas.cuerpo)" in c[2]
    assert c[2].count("'\\\\magua'") == 2 and "ILIKE" not in c[2]
    # La fecha de la pieza si está bien escrita; si no, el día en que se registró.
    # El día de registro, en la hora del despacho: la sesión de la base está en UTC.
    assert "prensa_piezas.fecha ~" in c[3]
    assert "to_char(timezone('America/Lima', prensa_piezas.creado_en), 'YYYY-MM-DD')" in c[3]
    assert c[3].endswith(">= '2026-11-01'") and c[4].endswith("<= '2026-11-09'")


def test_el_ambito_filtra_sin_distinguir_mayusculas():
    """Las piezas de un ámbito (2026-11-12): «Huanta» encuentra «Provincia de Huanta»."""
    assert sql(svc.condiciones(ambito=" Huanta ")[0]) == "prensa_piezas.ambito ILIKE '%%Huanta%%'"
    assert svc.condiciones(ambito="  ") == []


def test_el_dia_de_registro_va_en_la_zona_configurada_y_una_mal_escrita_es_utc(monkeypatch):
    from awana import config as cfg

    monkeypatch.setattr(cfg.config, "zona_horaria", "America/Bogota")
    assert "timezone('America/Bogota', prensa_piezas.creado_en)" in sql(svc.condiciones(desde="2026-11-09")[0])
    monkeypatch.setattr(cfg.config, "zona_horaria", "Zona/Inventada")
    assert "timezone('UTC', prensa_piezas.creado_en)" in sql(svc.condiciones(hasta="2026-11-09")[0])


# --- el listado ----------------------------------------------------------------------------------------------------


def test_listar_da_el_total_y_las_piezas_sin_el_texto_largo(monkeypatch):
    filas = [pieza(8, estado="en_trabajo"), pieza(7, responsable_id=None)]
    sesion = montar(monkeypatch, Sesion(respuestas=[12, filas]))
    r = asyncio.run(V1.listar(estado="en trabajo", texto="agua", limite=900))
    assert r["total"] == 12 and [p["id"] for p in r["piezas"]] == [8, 7] and sesion.commits == 0
    primera = r["piezas"][0]
    assert "cuerpo" not in primera and "cita" not in primera
    assert primera["titular"] == "Pieza 8" and primera["clase_texto"] == "Nota de prensa" and primera["fecha"] == "2026-11-05"
    assert primera["responsable"] == "Persona Tres" and r["piezas"][1]["responsable"] == ""
    # Primero cuenta y después lista, las dos con las mismas condiciones; la lista, la más nueva primero y con tope.
    cuenta, lista = (sql(c) for c in sesion.consultas)
    assert "count(prensa_piezas.id)" in cuenta and "LIMIT" not in cuenta
    for consulta in (cuenta, lista):
        assert "prensa_piezas.estado = 'en_trabajo'" in consulta and "'\\\\magua'" in consulta
    assert "ORDER BY prensa_piezas.id DESC" in lista and lista.rstrip().endswith("LIMIT 50")


def test_listar_sin_nada_que_mostrar_y_con_un_limite_mal_escrito(monkeypatch):
    sesion = montar(monkeypatch, Sesion(respuestas=[0, []]))
    assert asyncio.run(V1.listar(limite="muchas")) == {"total": 0, "piezas": []}
    assert sql(sesion.consultas[1]).rstrip().endswith("LIMIT 20")


def test_listar_rechaza_antes_de_abrir_la_base(monkeypatch):
    sesion = montar(monkeypatch, Sesion())
    with pytest.raises(ValueError):
        asyncio.run(V1.listar(estado="borrada"))
    assert sesion.aperturas == 0


def test_la_pantalla_lista_con_la_misma_consulta(monkeypatch):
    monkeypatch.setattr(svc, "capacidad", lambda _nombre: Identidad())
    sesion = Sesion(respuestas=[[pieza(7)]])
    r = asyncio.run(awana_api.listar_piezas(estado="registrada", clase="", q="", limite=9000, _=None, sesion=sesion))
    assert [p["id"] for p in r["piezas"]] == [7] and r["piezas"][0]["cuerpo"] == "Cuerpo largo"   # la pantalla, entera
    assert r["piezas"][0]["responsable"] == "Persona Tres"
    assert r["estados"] == list(svc.ESTADOS) and len(r["clases"]) == len(svc.CLASES)
    assert sql(sesion.consultas[0]).rstrip().endswith("LIMIT 500")


# --- la ficha ------------------------------------------------------------------------------------------------------


def test_la_ficha_trae_lo_exportado_y_su_adjunto(monkeypatch):
    exportados = [{"id": 31, "medio": "foto", "archivo": "pieza-7.png", "bytes": 2048, "ruta_original": "",
                   "ruta_liviana": "", "ambito": "prensa"},
                  {"id": 30, "medio": "foto", "archivo": "pieza-7-v1.png", "bytes": 1024, "ambito": "prensa",
                   "ruta_original": "/datos/originales/pieza-7-v1.png", "ruta_liviana": "/datos/vistas/30.jpg"}]
    medios = Medios(exportados)
    montar(monkeypatch, Sesion({7: pieza(7)}), medios)
    f = asyncio.run(V1.ficha("#7"))
    assert f["id"] == 7 and f["cuerpo"] == "Cuerpo largo" and f["cita"] == "Una cita" and f["responsable"] == "Persona Tres"
    assert f["actualizado_en"] is None and f["creado_en"].startswith("2026-11-05T09:30")
    assert medios.pedidos == [("prensa", "pieza:7", 5, "prensa")] and f["exportados"] == exportados
    # El más reciente no tiene archivo en el disco: se adjunta el siguiente.
    assert f["adjunto"] == {"ruta": "/datos/originales/pieza-7-v1.png", "ruta_liviana": "/datos/vistas/30.jpg",
                            "nombre": "pieza-7-v1.png", "tipo": "foto", "medio_id": 30, "bytes": 1024}


def test_la_foto_de_origen_no_es_lo_exportado_ni_se_adjunta(monkeypatch):
    """El uso «pieza:7» lo lleva también la foto de la que partió el editor (ámbito actividad, quizá reservada)."""
    origen = {"id": 12, "medio": "foto", "archivo": "2026/20261108_101500.jpg", "bytes": 4096, "ambito": "actividad",
              "estado": "reservada", "ruta_original": "/datos/originales/12.jpg", "ruta_liviana": "/datos/vistas/12.jpg"}
    post = {"id": 58, "medio": "foto", "archivo": "2026/20261109_183000.png", "bytes": 2048, "ambito": "prensa",
            "ruta_original": "", "ruta_liviana": ""}
    montar(monkeypatch, Sesion({7: pieza(7)}), Medios([post, origen]))
    f = asyncio.run(V1.ficha(7))
    assert f["exportados"] == [post] and f["adjunto"] is None


class MediosSinAmbito(Medios):
    """Una Mediateca anterior, sin el filtro de ámbito."""

    async def medios_de_uso(self, tipo, referencia, limite=10):
        return self.medios


@pytest.mark.parametrize("medios", [None, object(), Medios(falla=RuntimeError("sin base")), Medios([]),
                                    MediosSinAmbito([{"id": 12, "ambito": "actividad", "ruta_original": "/x.jpg"}])])
def test_la_ficha_sale_sin_adjunto_si_la_mediateca_no_responde(monkeypatch, medios):
    """Sin Mediateca, con una que aún no ofrece la consulta (o no filtra por ámbito), con una que falla o sin nada
    exportado."""
    montar(monkeypatch, Sesion({7: pieza(7)}), medios)
    f = asyncio.run(V1.ficha(7))
    assert f["titular"] == "Pieza 7" and f["exportados"] == [] and f["adjunto"] is None


@pytest.mark.parametrize("ident, mensaje", [(99, "La pieza n.º 99 no existe."), ("siete", "No entiendo el número de pieza «siete»."),
                                            (None, "No entiendo el número de pieza"), (True, "No entiendo el número de pieza")])
def test_la_ficha_de_una_pieza_que_no_hay(monkeypatch, ident, mensaje):
    montar(monkeypatch, Sesion({7: pieza(7)}))
    with pytest.raises(ValueError) as e:
        asyncio.run(V1.ficha(ident))
    assert mensaje in str(e.value)


# --- el cambio de estado -------------------------------------------------------------------------------------------


def test_el_servicio_cambia_el_estado_sin_restringir_el_paso():
    """Sin sesión, solo el paso (no hay dónde contarlo)."""
    p = pieza(7)
    assert svc.cambiar_estado(p, "publicada") is True and p.estado == "publicada"
    assert svc.cambiar_estado(p, "publicada") is False
    assert svc.cambiar_estado(p, "registrada") is True and p.estado == "registrada"   # se puede volver atrás
    with pytest.raises(ValueError) as e:
        svc.cambiar_estado(p, "borrada")
    assert "No conozco el estado «borrada»" in str(e.value) and p.estado == "registrada"


def test_cambiar_estado_guarda_y_devuelve_la_ficha(monkeypatch):
    sesion = montar(monkeypatch, Sesion({7: pieza(7)}), Medios([]))
    f = asyncio.run(V1.cambiar_estado("7", "En trabajo", 3))
    assert f["id"] == 7 and f["estado"] == "en_trabajo" and sesion.piezas[7].estado == "en_trabajo"
    assert sesion.commits == 1 and sesion.refrescos == 1 and f["actualizado_en"].startswith("2026-11-10T15:00")
    assert f["adjunto"] is None and f["exportados"] == []
    # Como en la pantalla, el cambio de estado se cuenta a las reglas (2026-11-12), en la misma transacción.
    (hecho,) = [x for x in sesion.agregados if isinstance(x, SalidaAwana)]
    assert hecho.tipo == "prensa.pieza_estado" and hecho.origen == "prensa"
    assert hecho.datos["entidad"] == "pieza:7" and hecho.datos["usuario_id"] == 3
    assert hecho.datos["datos"] == {"titular": "Pieza 7", "clase": "nota_de_prensa", "estado": "en_trabajo",
                                    "estado_anterior": "registrada", "estado_texto": "En trabajo", "responsable_id": 3}


def test_el_estado_que_va_y_vuelve_es_un_hecho_cada_vez():
    """La pieza no tiene versión: la clave lleva la hora, o Qillqa tomaría el segundo «en trabajo» por repetido."""
    class Anotador:
        def __init__(self):
            self.agregados = []

        def add(self, x):
            self.agregados.append(x)

    s, p = Anotador(), pieza(7)
    for estado in ("en_trabajo", "registrada", "en_trabajo"):
        assert svc.cambiar_estado(p, estado, s, 3) is True
    assert svc.cambiar_estado(p, "en_trabajo", s, 3) is False   # sin cambio, nada que contar
    claves = [x.datos["clave"] for x in s.agregados]
    assert len(claves) == 3 and len(set(claves)) == 3 and all(c.startswith("pieza:7:estado:") for c in claves)
    assert [x.datos["datos"]["estado_anterior"] for x in s.agregados] == ["registrada", "en_trabajo", "registrada"]


def test_marcar_publicada_solo_anota_el_estado(monkeypatch):
    sesion = montar(monkeypatch, Sesion({7: pieza(7, estado="en_trabajo")}))
    f = asyncio.run(V1.cambiar_estado(7, "publicada", 3))
    assert f["estado"] == "publicada" and f["publicado_en"] == [] and sesion.commits == 1


@pytest.mark.parametrize("usuario_id, mensaje", [(99, "No reconozco su cuenta de Qillqa o está desactivada."),
                                                 (5, "No reconozco su cuenta de Qillqa o está desactivada."),
                                                 (None, "No reconozco su cuenta de Qillqa o está desactivada."),
                                                 (4, "La cuenta de invitado solo puede consultar.")])
def test_cambiar_estado_exige_una_cuenta_que_pueda(monkeypatch, usuario_id, mensaje):
    sesion = montar(monkeypatch, Sesion({7: pieza(7)}))
    with pytest.raises(PermissionError) as e:
        asyncio.run(V1.cambiar_estado(7, "publicada", usuario_id))
    assert str(e.value) == mensaje
    assert sesion.aperturas == 0 and sesion.commits == 0 and sesion.piezas[7].estado == "registrada"


@pytest.mark.parametrize("ident, estado, mensaje", [
    (7, "borrada", "No conozco el estado «borrada». Los que hay: registrada, en_trabajo, publicada, archivada."),
    (7, "", "Falta el estado. Los que hay: registrada, en_trabajo, publicada, archivada."),
    (7, "Registrada", "La pieza n.º 7 ya está en «registrada»."),
    (99, "publicada", "La pieza n.º 99 no existe."),
    ("x", "publicada", "No entiendo el número de pieza «x»."),
])
def test_cambiar_estado_rechaza_lo_que_no_procede(monkeypatch, ident, estado, mensaje):
    sesion = montar(monkeypatch, Sesion({7: pieza(7)}))
    with pytest.raises(ValueError) as e:
        asyncio.run(V1.cambiar_estado(ident, estado, 3))
    assert str(e.value) == mensaje and sesion.commits == 0 and sesion.piezas[7].estado == "registrada"


def test_la_pantalla_cambia_el_estado_por_el_mismo_paso():
    sesion, usuario = Sesion({7: pieza(7)}), SimpleNamespace(id=3, rol="asesor")
    cambio = awana_api.PiezaCambio(estado="archivada", titular="Otro titular")
    f = asyncio.run(awana_api.cambiar_pieza(7, cambio, usuario, sesion))
    assert f["estado"] == "archivada" and f["titular"] == "Otro titular" and sesion.commits == 1
    # La web cuenta lo mismo que el bot, con el titular que quedó (2026-11-12); sin cambio de estado, nada.
    (hecho,) = [x for x in sesion.agregados if isinstance(x, SalidaAwana)]
    assert hecho.tipo == "prensa.pieza_estado" and hecho.datos["datos"]["titular"] == "Otro titular"
    assert hecho.datos["usuario_id"] == 3 and hecho.datos["datos"]["estado_anterior"] == "registrada"
    asyncio.run(awana_api.cambiar_pieza(7, awana_api.PiezaCambio(titular="Tercero"), usuario, sesion))
    assert len([x for x in sesion.agregados if isinstance(x, SalidaAwana)]) == 1 and sesion.commits == 2
    for malo, codigo in ((awana_api.PiezaCambio(estado="borrada"), 422), (awana_api.PiezaCambio(clase="chisme"), 422)):
        with pytest.raises(HTTPException) as e:
            asyncio.run(awana_api.cambiar_pieza(7, malo, usuario, sesion))
        assert e.value.status_code == codigo
    with pytest.raises(HTTPException) as e:
        asyncio.run(awana_api.cambiar_pieza(7, cambio, SimpleNamespace(id=4, rol="invitado"), sesion))
    assert e.value.status_code == 403 and sesion.commits == 2
