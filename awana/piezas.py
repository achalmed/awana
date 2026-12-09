"""awana/piezas.py — las piezas de prensa del editor de piezas (proyecto Awana, editores E4b; fase 10.2b,
2026-10-20; antes en api/prensa.py, fase 9.4): sus clases y estados, su ficha y su alta, que cuenta a las reglas de Qillqa
«prensa.pieza_registrada» por su bandeja (en la misma transacción).

Y, desde el 2026-11-10, lo que comparten la API (`/api/piezas`) y el contrato («piezas.v1», para el bot del chat y de
Telegram): las condiciones del listado, el listado y su total, el nombre de cada responsable y el cambio de estado, que
desde el 2026-11-12 se cuenta como «prensa.pieza_estado».
"""
from __future__ import annotations

import re
import unicodedata

from fastapi import HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import case, func, or_, select
from tiqsi.modulo import capacidad

from awana.config import zona
from awana.modelos import PiezaPrensa, SalidaAwana

CLASES = ("noticia_local", "noticia_nacional", "noticia_internacional", "nota_de_prensa", "comunicado", "entrevista", "agenda_de_medios")
ESTADOS = ("registrada", "en_trabajo", "publicada", "archivada")
ETIQUETA_CLASE = {"noticia_local": "Noticia local", "noticia_nacional": "Noticia nacional", "noticia_internacional": "Noticia internacional",
                  "nota_de_prensa": "Nota de prensa", "comunicado": "Comunicado", "entrevista": "Entrevista", "agenda_de_medios": "Agenda de medios"}
ETIQUETA_ESTADO = {"registrada": "Registrada", "en_trabajo": "En trabajo", "publicada": "Publicada", "archivada": "Archivada"}
# El origen de lo que cuenta (el de siempre: las reglas de fábrica escuchan «prensa.pieza_registrada»).
ORIGEN = "prensa"
# Un listado no pasa de estas filas, se pida lo que se pida.
MAX_LISTA = 500


class PiezaEntrada(BaseModel):
    clase: str = "noticia_local"
    titular: str = Field(min_length=1, max_length=300)
    bajada: str = ""
    cuerpo: str = ""
    fuente: str = Field("", max_length=300)
    enlace: str = ""
    fecha: str = Field("", max_length=10)
    ambito: str = Field("", max_length=200)
    temas: list[str] = []
    relevancia: str = ""
    accion_sugerida: str = Field("", max_length=30)
    cita: str = ""
    estado: str = "registrada"
    responsable_id: int | None = None
    # La pieza vino de un pegado (la constancia la deja la web con el servicio «pegado.registrar» del anfitrión).
    pegado: dict | bool | None = None


def ficha(p: PiezaPrensa, nombres: dict[int, str] | None = None) -> dict:
    nombres = nombres or {}
    return {"id": p.id, "clase": p.clase, "clase_texto": ETIQUETA_CLASE.get(p.clase, p.clase), "titular": p.titular, "bajada": p.bajada, "cuerpo": p.cuerpo,
            "fuente": p.fuente, "enlace": p.enlace, "fecha": p.fecha, "ambito": p.ambito, "temas": p.temas or [], "relevancia": p.relevancia,
            "accion_sugerida": p.accion_sugerida, "cita": p.cita, "estado": p.estado, "responsable_id": p.responsable_id,
            "responsable": nombres.get(p.responsable_id or 0, ""), "publicado_en": p.publicado_en or [], "origen": p.origen,
            "creado_en": p.creado_en.isoformat() if p.creado_en else None}


def validar(d: PiezaEntrada) -> None:
    if d.clase not in CLASES:
        raise HTTPException(422, f"Clase desconocida; use una de: {', '.join(CLASES)}.")
    if d.estado not in ESTADOS:
        raise HTTPException(422, f"Estado desconocido; use uno de: {', '.join(ESTADOS)}.")


def contar(sesion, p: PiezaPrensa, usuario_id: int | None) -> None:
    """«prensa.pieza_registrada» a las reglas de Qillqa (los canales Prensa y Noticias), por su bandeja: sin commit."""
    sesion.add(SalidaAwana(tipo="prensa.pieza_registrada", origen=ORIGEN, intentos=0, error="", datos={
        "entidad": f"pieza:{p.id}", "clave": None, "usuario_id": usuario_id, "emitido_por": usuario_id,
        # `fecha` y `enlace` (2026-11-16): con el titular y la fuente, Qillqa cita la pieza en APA 7 (`referencia_noticia`).
        "datos": {"titular": p.titular, "clase": p.clase, "fuente": p.fuente, "fecha": p.fecha, "enlace": p.enlace,
                  "accion_sugerida": p.accion_sugerida, "responsable_id": p.responsable_id}}))


async def crear(sesion, d: PiezaEntrada, usuario_id: int | None, origen: str = "persona", pegado_id: int | None = None) -> PiezaPrensa:
    """Da de alta la pieza y la cuenta a las reglas. Sin commit."""
    validar(d)
    p = PiezaPrensa(**d.model_dump(exclude={"pegado"}), origen=origen, pegado_id=pegado_id, creado_por=usuario_id)
    sesion.add(p)
    await sesion.flush()
    contar(sesion, p, usuario_id)
    return p


# --- lo que comparten la API y «piezas.v1» (2026-11-10) -------------------------------------------------------------


def dia():
    """El día de una pieza para filtrar por fechas (texto AAAA-MM-DD): su `fecha` si está escrita así; si no (vacía o
    de otro modo), el día en que se registró, en la hora de la entidad (`ZONA_HORARIA`): la sesión de la base está en
    UTC y una pieza registrada a las 20:30 en Lima ya sería del día siguiente."""
    return case((PiezaPrensa.fecha.op("~")(r"^\d{4}-\d{2}-\d{2}$"), PiezaPrensa.fecha),
                else_=func.to_char(func.timezone(zona(), PiezaPrensa.creado_en), "YYYY-MM-DD"))


CON_TILDE = "áéíóúüñàèìòù"
SIN_TILDE = "aeiouunaeiou"


def palabras_de(q: str | None) -> list[str]:
    """Las palabras de lo buscado, en minúsculas, sin tildes y sin repetir (pura; 2026-12-09). Vacía si no hay nada."""
    t = unicodedata.normalize("NFD", (q or "").lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    vistas: list[str] = []
    for palabra in t.split():
        if palabra and palabra not in vistas:
            vistas.append(palabra)
    return vistas


def _empieza_palabra(col, palabra: str):
    r"""Que la columna, sin tildes ni mayúsculas, empiece una palabra con esa (`\m` de PostgreSQL). Sigue siendo
    prefijo —«miner» halla «minera»—, y lo que no es letra ni número va escapado: un «%» de lo buscado es una letra
    más, no un comodín."""
    sin = func.translate(func.lower(col), CON_TILDE, SIN_TILDE)
    return sin.op("~")("\\m" + re.sub(r"([^a-z0-9])", r"\\\1", palabra))


def condiciones(estado: str = "", clase: str = "", q: str = "", desde: str = "", hasta: str = "", ambito: str = "") -> list:
    """Las condiciones del listado sobre `PiezaPrensa`: estado y clase exactos; `q`, CADA palabra en el titular o en el
    cuerpo; `desde` y `hasta` (AAAA-MM-DD), sobre `dia()`; `ambito` (2026-11-12), la frase en el ámbito de la pieza
    («Ayacucho», «Huanta»), sin distinguir mayúsculas.

    `q` cambió el 2026-12-09 (Edison, sobre los buscadores del sistema: «pongo una palabra y muestra documentos que
    nada tienen que ver»). Antes era la frase ENTERA dentro de un «%…%» y con las tildes contando: «minería ayacucho»
    no hallaba nada si las dos palabras no estaban pegadas y en ese orden, «mina» salía en «determinación» y
    «minería» no hallaba «mineria». Ahora cada palabra va por su cuenta (todas, en cualquier orden), sin tildes y por
    el PRINCIPIO de una palabra."""
    c: list = []
    if estado:
        c.append(PiezaPrensa.estado == estado)
    if clase:
        c.append(PiezaPrensa.clase == clase)
    for palabra in palabras_de(q):
        c.append(or_(*(_empieza_palabra(col, palabra) for col in (PiezaPrensa.titular, PiezaPrensa.cuerpo))))
    if desde:
        c.append(dia() >= desde)
    if hasta:
        c.append(dia() <= hasta)
    if (ambito or "").strip():
        c.append(PiezaPrensa.ambito.ilike(f"%{ambito.strip()}%"))
    return c


async def listar(sesion, *, estado: str = "", clase: str = "", q: str = "", desde: str = "", hasta: str = "",
                 ambito: str = "", limite: int = 100) -> list[PiezaPrensa]:
    """Las piezas que cumplen los filtros, la más nueva primero."""
    qs = (select(PiezaPrensa).where(*condiciones(estado, clase, q, desde, hasta, ambito))
          .order_by(PiezaPrensa.id.desc()).limit(max(1, min(limite, MAX_LISTA))))
    return list((await sesion.execute(qs)).scalars().all())


async def total(sesion, *, estado: str = "", clase: str = "", q: str = "", desde: str = "", hasta: str = "",
                ambito: str = "") -> int:
    """Cuántas piezas cumplen los filtros (sin el tope del listado)."""
    qs = select(func.count(PiezaPrensa.id)).where(*condiciones(estado, clase, q, desde, hasta, ambito))
    return int((await sesion.execute(qs)).scalar_one() or 0)


async def nombres(ids: set[int]) -> dict[int, str]:
    """El nombre de cada cuenta («identidad.v1»)."""
    if not ids:
        return {}
    return {c["id"]: c["nombre_completo"] for c in await capacidad("identidad.v1").cuentas() if c["id"] in ids}


def cambiar_estado(p: PiezaPrensa, estado: str, sesion=None, usuario_id: int | None = None) -> bool:
    """Pasa la pieza a `estado`. El módulo no restringe el paso de un estado a otro (`registrada` → `en_trabajo` →
    `publicada` | `archivada` es su vida habitual, y se puede volver atrás); solo exige uno de `ESTADOS`. Con `sesion`,
    lo cuenta a las reglas como «prensa.pieza_estado» (2026-11-12): la web y el contrato pasan por aquí y cuentan lo
    mismo. → si cambió. Sin commit."""
    if estado not in ESTADOS:
        raise ValueError(f"No conozco el estado «{estado}». Los que hay: {', '.join(ESTADOS)}.")
    if p.estado == estado:
        return False
    anterior, p.estado = p.estado, estado
    if sesion is not None:
        contar_estado(sesion, p, anterior, usuario_id)
    return True


def contar_estado(sesion, p: PiezaPrensa, anterior: str, usuario_id: int | None) -> None:
    """«prensa.pieza_estado» a las reglas de Qillqa, por su bandeja: sin commit. La pieza no lleva versión y puede ir y
    volver entre estados: la clave lleva la hora del cambio, para que cada paso sea un hecho y no se tome por repetido."""
    from datetime import datetime, timezone

    sesion.add(SalidaAwana(tipo="prensa.pieza_estado", origen=ORIGEN, intentos=0, error="", datos={
        "entidad": f"pieza:{p.id}", "usuario_id": usuario_id, "emitido_por": usuario_id,
        "clave": f"pieza:{p.id}:estado:{p.estado}:{datetime.now(timezone.utc).isoformat(timespec='microseconds')}",
        "datos": {"titular": p.titular, "clase": p.clase, "estado": p.estado, "estado_anterior": anterior,
                  "estado_texto": ETIQUETA_ESTADO.get(p.estado, p.estado), "responsable_id": p.responsable_id}}))
