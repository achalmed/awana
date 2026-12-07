"""awana/contrato.py — «piezas.v1»: lo que el editor de piezas (proyecto Awana, editores E4b; fase 10.2b,
2026-10-20) ofrece a los demás, y su resolutor de referencias.

- `registrar(campos, usuario_id, origen, pegado_id)`: una pieza de prensa desde los campos de un pegado (el chat la
  reconoce y la registra: servicios/registro_chat.py de Qillqa). Con su sesión y su commit; cuenta a las reglas
  «prensa.pieza_registrada» por su bandeja. → {id, titular, clase}.
- `resolver_pieza(id)`: «piezas:pieza:N» → {titulo (el titular), estado}; con eso un editor sabe para qué pieza se abrió.

Desde el 2026-11-10, lo que pregunta y hace el bot del chat y de Telegram (cada función abre su sesión; rechaza con
`ValueError` lo que no procede o no se entiende y con `PermissionError` lo que la cuenta no puede, siempre con un
mensaje para la persona):

- `listar(estado, tipo, texto, desde, hasta, limite)`: las piezas con los filtros de la pantalla (la consulta es la de
  `GET /api/piezas`, awana/piezas.py) y un rango de fechas. → {total, piezas};
- `ficha(pieza_id)`: la pieza entera, con lo que un editor exportó para ella en la Mediateca (`exportados`, sin la foto
  de la que partió) y, si hay archivo, el `adjunto` con su ruta en el disco del servidor;
- `cambiar_estado(pieza_id, estado, usuario_id)`: el paso que da la pantalla (awana/piezas.py), con la cuenta
  comprobada en «identidad.v1». → la ficha actualizada.
"""
from __future__ import annotations

import logging
import unicodedata
from datetime import date

from tiqsi.modulo import capacidad, opcional

from awana.modelos import PiezaPrensa
from awana import piezas as svc
from awana.db import SesionAwana

log = logging.getLogger("qillqa.awana")

# Un listado para un chat: como mucho estas filas por respuesta.
MAX_LISTA = 50
# Lo que un editor exporta para una pieza queda en la Mediateca como un uso de este tipo y con esta referencia
# (ruray/mediateca.py: TIPO_USO y usos_pieza).
USO_PIEZA = "prensa"
# Y en este ámbito (ruray/mediateca.py: AMBITO). El uso lo lleva también la foto de la Mediateca de la que partió el
# editor (rikchay/editores.py, `_vincular`): esa no es la pieza y no se adjunta.
AMBITO_PIEZA = "prensa"


async def registrar(campos: dict, usuario_id: int | None, origen: str = "chat", pegado_id: int | None = None) -> dict:
    datos = {k: v for k, v in (campos or {}).items() if k in svc.PiezaEntrada.model_fields and k != "pegado"}
    d = svc.PiezaEntrada(**{**datos, "titular": str(datos.get("titular") or "")[:300] or "(sin titular)"})
    async with SesionAwana() as sesion:
        p = await svc.crear(sesion, d, usuario_id, origen=origen, pegado_id=pegado_id)
        await sesion.commit()
        return {"id": p.id, "titular": p.titular, "clase": p.clase}


async def resolver_pieza(ident: str) -> dict | None:
    if not ident.isdigit():
        return None
    async with SesionAwana() as sesion:
        p = await sesion.get(PiezaPrensa, int(ident))
    return {"titulo": p.titular, "estado": p.estado} if p is not None else None


# --- lo que pregunta y hace el bot (2026-11-10) ----------------------------------------------------------------------


def _clave(texto) -> str:
    """Como se escribe en un chat → como se guarda: minúsculas, sin tildes, con «_» («En trabajo» → «en_trabajo»)."""
    sin = unicodedata.normalize("NFD", str(texto or "").strip().lower())
    sin = "".join(c for c in sin if unicodedata.category(c) != "Mn")
    return "_".join(sin.replace("-", " ").replace("_", " ").split())


def _de_la_lista(valor, lista: tuple[str, ...], de_que: str) -> str:
    """El valor de `lista` que la persona quiso decir; vacío es «sin filtro»."""
    clave = _clave(valor)
    if not clave:
        return ""
    if clave not in lista:
        raise ValueError(f"No conozco {de_que} «{str(valor).strip()}». Los que hay: {', '.join(lista)}.")
    return clave


def _fecha(valor) -> str:
    """Una fecha AAAA-MM-DD (o un `date`), como texto; vacío es «sin fecha»."""
    if valor is None or valor == "":
        return ""
    if isinstance(valor, date):
        return valor.isoformat()
    try:
        return date.fromisoformat(str(valor).strip()).isoformat()
    except ValueError:
        raise ValueError(f"No entiendo la fecha «{valor}»: escríbala como AAAA-MM-DD.") from None


def _numero(valor) -> int:
    """El número de una pieza: 7, «7» o «#7»."""
    texto = str(valor if valor is not None else "").strip().lstrip("#").strip()
    if isinstance(valor, bool) or not texto.isdigit():
        raise ValueError(f"No entiendo el número de pieza «{valor}».")
    return int(texto)


def filtros(estado="", tipo="", texto="", desde="", hasta="", ambito="") -> dict:
    """Lo que escribió la persona → los filtros del listado (awana/piezas.py). `tipo` es la clase de la pieza; `ambito`
    (2026-11-12), una palabra del ámbito («Huanta»)."""
    f = {"estado": _de_la_lista(estado, svc.ESTADOS, "el estado"), "clase": _de_la_lista(tipo, svc.CLASES, "el tipo"),
         "q": str(texto or "").strip(), "desde": _fecha(desde), "hasta": _fecha(hasta), "ambito": str(ambito or "").strip()}
    if f["desde"] and f["hasta"] and f["desde"] > f["hasta"]:
        raise ValueError(f"El rango de fechas está al revés: va del {f['desde']} al {f['hasta']}.")
    return f


async def listar(estado: str = "", tipo: str = "", texto: str = "", desde: str = "", hasta: str = "",
                 limite: int = 20, ambito: str = "") -> dict:
    """Las piezas que cumplen los filtros, la más nueva primero. `texto` es una frase del titular o del cuerpo (las
    tildes cuentan, como en la pantalla); `desde` y `hasta` van sobre la fecha de la pieza y, si no la tiene bien
    escrita, sobre el día en que se registró. → {total (sin el tope), piezas (cada una sin `cuerpo` ni `cita`)}."""
    f = filtros(estado, tipo, texto, desde, hasta, ambito)
    try:
        tope = max(1, min(int(limite), MAX_LISTA))
    except (TypeError, ValueError):
        tope = 20
    async with SesionAwana() as sesion:
        cuantas = await svc.total(sesion, **f)
        filas = await svc.listar(sesion, **f, limite=tope)
    nombres = await svc.nombres({p.responsable_id for p in filas if p.responsable_id})
    cortas = [{k: v for k, v in svc.ficha(p, nombres).items() if k not in ("cuerpo", "cita")} for p in filas]
    return {"total": cuantas, "piezas": cortas}


async def _exportados(pieza_id: int) -> list[dict]:
    """Lo que un editor exportó para la pieza, por «medios.v2» (su `medios_de_uso`, solo el ámbito de Prensa: sin las
    fotos de origen). Lista vacía si la Mediateca no está montada, si aún no ofrece esa consulta o si no pudo responder
    (una sin el filtro de ámbito falla con `TypeError`: mejor sin adjunto que adjuntar una foto de origen)."""
    medios = opcional("medios.v2")
    if medios is None:
        return []
    try:
        filas = await medios.medios_de_uso(USO_PIEZA, f"pieza:{pieza_id}", 5, ambito=AMBITO_PIEZA)
        return [m for m in filas if m.get("ambito") == AMBITO_PIEZA]
    except AttributeError:
        return []
    except Exception as e:   # noqa: BLE001 — sin la Mediateca, la ficha sale sin adjunto
        log.warning("No se pudo leer lo exportado para la pieza %s: %s", pieza_id, e)
        return []


def _adjunto(exportados: list[dict]) -> dict | None:
    """El exportado más reciente que tiene archivo, listo para adjuntar; `None` si ninguno lo tiene."""
    for m in exportados:
        ruta = m.get("ruta_original") or m.get("ruta_liviana") or ""
        if ruta:
            return {"ruta": ruta, "ruta_liviana": m.get("ruta_liviana") or "", "nombre": m.get("archivo") or "",
                    "tipo": m.get("medio") or "foto", "medio_id": m.get("id"), "bytes": m.get("bytes")}
    return None


async def _ficha_completa(p: PiezaPrensa) -> dict:
    nombres = await svc.nombres({p.responsable_id} if p.responsable_id else set())
    exportados = await _exportados(p.id)
    return {**svc.ficha(p, nombres), "actualizado_en": p.actualizado_en.isoformat() if p.actualizado_en else None,
            "exportados": exportados, "adjunto": _adjunto(exportados)}


async def ficha(pieza_id) -> dict:
    """La pieza entera: lo de la pantalla, `actualizado_en`, `exportados` (los medios de la Mediateca que un editor
    exportó para ella, el más reciente primero) y `adjunto` ({ruta, ruta_liviana, nombre, tipo, medio_id, bytes} del
    primero que tiene archivo, o `None`). La pieza no guarda archivo propio."""
    numero = _numero(pieza_id)
    async with SesionAwana() as sesion:
        p = await sesion.get(PiezaPrensa, numero)
    if p is None:
        raise ValueError(f"La pieza n.º {numero} no existe.")
    return await _ficha_completa(p)


async def cambiar_estado(pieza_id, estado: str, usuario_id: int) -> dict:
    """Pasa la pieza a `estado` en nombre de `usuario_id`. Como en la pantalla, se admite cualquier paso entre los
    estados del módulo y se cuenta a las reglas («prensa.pieza_estado»); «publicada» solo lo anota (no publica nada ni
    llena `publicado_en`). → la ficha actualizada."""
    cuenta = await capacidad("identidad.v1").cuenta(usuario_id)
    if not cuenta or not cuenta.get("activo", True):
        raise PermissionError("No reconozco su cuenta de Qillqa o está desactivada.")
    if cuenta.get("rol") == "invitado":
        raise PermissionError("La cuenta de invitado solo puede consultar.")
    numero = _numero(pieza_id)
    nuevo = _de_la_lista(estado, svc.ESTADOS, "el estado")
    if not nuevo:
        raise ValueError(f"Falta el estado. Los que hay: {', '.join(svc.ESTADOS)}.")
    async with SesionAwana() as sesion:
        p = await sesion.get(PiezaPrensa, numero)
        if p is None:
            raise ValueError(f"La pieza n.º {numero} no existe.")
        if not svc.cambiar_estado(p, nuevo, sesion, usuario_id):
            raise ValueError(f"La pieza n.º {numero} ya está en «{nuevo}».")
        await sesion.commit()
        await sesion.refresh(p)   # `actualizado_en` lo pone la base al guardar
    return await _ficha_completa(p)


class _Superficie:
    """Resuelve cada nombre al usarlo y rechaza lo que no está en la lista (el contrato se cumple)."""

    def __init__(self, nombre: str, funciones: tuple[str, ...]) -> None:
        self._nombre, self._funciones = nombre, funciones

    def __getattr__(self, nombre: str):
        if nombre in self._funciones:
            return globals()[nombre]
        raise AttributeError(f"«{nombre}» no es parte de «{self._nombre}» (awana/contrato.py)")

    def __dir__(self):
        return sorted(self._funciones)


PIEZAS_V1 = _Superficie("piezas.v1", ("registrar", "listar", "ficha", "cambiar_estado"))
