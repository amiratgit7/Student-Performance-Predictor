"""
SQLite database layer: users and prediction history.

Uses relative paths via ``utils.database_path()``. The ``database/`` folder
is created automatically on first use (deployment-safe when the filesystem is writable).
"""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Dict, Iterator, List, Optional

from utils import database_path


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    path = database_path()
    conn = sqlite3.connect(str(path))
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create tables if they do not exist."""
    with get_connection() as conn:
        cur = conn.cursor()
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE COLLATE NOCASE,
                full_name TEXT NOT NULL,
                password_hash BLOB NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                predicted_marks REAL NOT NULL,
                grading_mode TEXT NOT NULL,
                class_avg REAL,
                display_grade TEXT NOT NULL,
                pass_status TEXT,
                study_hours REAL NOT NULL,
                attendance_pct REAL NOT NULL,
                sleep_hours REAL NOT NULL,
                previous_marks REAL NOT NULL,
                assignment_completion_pct REAL NOT NULL,
                participation_score REAL NOT NULL,
                internet_hours REAL NOT NULL,
                extra_activities REAL NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )
        cur.execute(
            "CREATE INDEX IF NOT EXISTS idx_predictions_user ON predictions(user_id, created_at DESC)"
        )


def username_exists(username: str) -> bool:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT 1 FROM users WHERE username = ? COLLATE NOCASE LIMIT 1",
            (username.strip(),),
        ).fetchone()
        return row is not None


def create_user(username: str, full_name: str, password_hash: bytes) -> int:
    """Insert a new user; raises sqlite3.IntegrityError on duplicate username."""
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO users (username, full_name, password_hash, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (username.strip(), full_name.strip(), password_hash, _utc_now()),
        )
        return int(cur.lastrowid)


def get_user_by_username(username: str) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, username, full_name, password_hash FROM users WHERE username = ? COLLATE NOCASE LIMIT 1",
            (username.strip(),),
        ).fetchone()
        if row is None:
            return None
        return {"id": int(row["id"]), "username": row["username"], "full_name": row["full_name"], "password_hash": row["password_hash"]}


def insert_prediction(
    user_id: int,
    predicted_marks: float,
    grading_mode: str,
    class_avg: Optional[float],
    display_grade: str,
    pass_status: Optional[str],
    study_hours: float,
    attendance_pct: float,
    sleep_hours: float,
    previous_marks: float,
    assignment_completion_pct: float,
    participation_score: float,
    internet_hours: float,
    extra_activities: float,
) -> int:
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO predictions (
                user_id, predicted_marks, grading_mode, class_avg, display_grade, pass_status,
                study_hours, attendance_pct, sleep_hours, previous_marks,
                assignment_completion_pct, participation_score, internet_hours, extra_activities,
                created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                predicted_marks,
                grading_mode,
                class_avg,
                display_grade,
                pass_status,
                study_hours,
                attendance_pct,
                sleep_hours,
                previous_marks,
                assignment_completion_pct,
                participation_score,
                internet_hours,
                extra_activities,
                _utc_now(),
            ),
        )
        return int(cur.lastrowid)


def fetch_prediction_history(user_id: int, limit: int = 50) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, predicted_marks, grading_mode, class_avg, display_grade, pass_status,
                   study_hours, attendance_pct, created_at
            FROM predictions
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()
        return [dict(r) for r in rows]
