"""
Utility helpers: project root resolution and safe resource paths.

All paths are resolved relative to the project root (parent of `app/`)
so the app works locally and on Render / Streamlit Cloud when started as:

    streamlit run app/main.py
"""

from __future__ import annotations

from pathlib import Path
from typing import Union

# Project root = directory containing `models/`, `data/`, `app/`, `database/`
PROJECT_ROOT: Path = Path(__file__).resolve().parent.parent


def resource_path(*parts: str) -> Path:
    """Join path segments under the project root (deployment-safe, no hardcoded OS paths)."""
    return PROJECT_ROOT.joinpath(*parts)


def models_dir() -> Path:
    return resource_path("models")


def data_dir() -> Path:
    return resource_path("data")


def database_dir() -> Path:
    """Directory for SQLite and other local DB files."""
    d = resource_path("database")
    d.mkdir(parents=True, exist_ok=True)
    return d


def database_path() -> Path:
    """SQLite file path (created on first connection)."""
    return database_dir() / "students.db"


def ensure_within_project(path: Union[str, Path]) -> Path:
    """Resolve a path and ensure it stays under PROJECT_ROOT (basic path traversal guard)."""
    p = (PROJECT_ROOT / Path(path)).resolve()
    try:
        p.relative_to(PROJECT_ROOT)
    except ValueError as exc:
        raise ValueError("Invalid path: must stay inside project directory") from exc
    return p
