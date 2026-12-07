"""awana/config.py — la configuración PROPIA del editor de piezas (proyecto Awana, editores E4b; fase
10.2b, 2026-10-20). Lee DATABASE_URL como Qillqa y las suyas: AWANA_DATABASE_URL (vacía: la base documental, como hasta
hoy) AWANA_DIR (solo: su carpeta) y ZONA_HORARIA (la hora de la entidad). No depende de `app.config`: viaja con el módulo.
"""
from __future__ import annotations

from pydantic_settings import BaseSettings


class ConfigAwana(BaseSettings):
    database_url: str = "postgresql+asyncpg://qillqa:qillqa@db:5432/qillqa"
    awana_database_url: str = ""
    awana_dir: str = ""
    # La hora de la entidad (ZONA_HORARIA, como Qillqa y la Mediateca): el día en que se registró una pieza se cuenta en
    # ella, no en la zona de la sesión de la base (UTC en el contenedor).
    zona_horaria: str = "America/Lima"


config = ConfigAwana()


def zona() -> str:
    """La zona horaria de la entidad, si PostgreSQL y Python la conocen; si está mal escrita, UTC antes que caer."""
    from zoneinfo import ZoneInfo

    try:
        ZoneInfo(config.zona_horaria)
    except Exception:  # noqa: BLE001 — una zona mal escrita en el .env no tumba el listado
        return "UTC"
    return config.zona_horaria


def url_base() -> str:
    """La URL de su base: AWANA_DATABASE_URL o, mientras no se separe, la documental."""
    return config.awana_database_url or config.database_url
