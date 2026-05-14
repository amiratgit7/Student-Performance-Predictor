"""
Authentication helpers: password hashing (bcrypt) and validation.

This module stays free of Streamlit imports so it can be tested and reused cleanly.
"""

from __future__ import annotations

import re
from typing import Any, Dict, Optional, Tuple

import sqlite3

import bcrypt

from database import create_user, get_user_by_username, username_exists


USERNAME_PATTERN = re.compile(r"^[a-zA-Z0-9_]{3,30}$")


def validate_username(username: str) -> Tuple[bool, str]:
    u = username.strip()
    if not USERNAME_PATTERN.match(u):
        return False, "Username must be 3–30 characters (letters, numbers, underscore only)."
    return True, ""


def validate_password(password: str) -> Tuple[bool, str]:
    if len(password) < 8:
        return False, "Password must be at least 8 characters."
    if len(password) > 128:
        return False, "Password is too long."
    return True, ""


def hash_password(plain: str) -> bytes:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt(rounds=12))


def verify_password(plain: str, hashed: bytes) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed)
    except (ValueError, TypeError):
        return False


def register_user(username: str, full_name: str, password: str, confirm: str) -> Tuple[bool, str]:
    """Returns (success, message)."""
    if not full_name.strip():
        return False, "Full name is required."
    ok, msg = validate_username(username)
    if not ok:
        return False, msg
    ok, msg = validate_password(password)
    if not ok:
        return False, msg
    if password != confirm:
        return False, "Password and confirmation do not match."
    if username_exists(username):
        return False, "That username is already taken."
    pw_hash = hash_password(password)
    try:
        create_user(username, full_name, pw_hash)
    except sqlite3.IntegrityError:
        return False, "That username is already taken."
    except Exception as exc:  # noqa: BLE001
        return False, f"Could not create account: {exc!s}"
    return True, "Account created. You can sign in now."


def authenticate(username: str, password: str) -> Tuple[bool, str, Optional[Dict[str, Any]]]:
    """
    Validate credentials.

    Returns (success, message, user_dict) where user_dict contains id, username, full_name.
    """
    ok, msg = validate_username(username)
    if not ok:
        return False, "Invalid username or password.", None
    user = get_user_by_username(username)
    if user is None:
        return False, "Invalid username or password.", None
    if not verify_password(password, user["password_hash"]):
        return False, "Invalid username or password.", None
    return True, "OK", {"id": user["id"], "username": user["username"], "full_name": user["full_name"]}
