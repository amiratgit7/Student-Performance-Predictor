"""
Reusable UI fragments: CSS injection, headers, and layout helpers.
"""

from __future__ import annotations

from typing import List, Optional, Tuple

import streamlit as st

from utils import resource_path


def inject_custom_css() -> None:
    """Load optional dashboard CSS from ``assets/styles/custom.css``."""
    p = resource_path("assets", "styles", "custom.css")
    if p.is_file():
        st.markdown(f"<style>{p.read_text(encoding='utf-8')}</style>", unsafe_allow_html=True)


def app_header(title: str, subtitle: str) -> None:
    st.markdown(
        f"""
<div class="app-header">
  <h1 class="app-title">{title}</h1>
  <p class="app-subtitle">{subtitle}</p>
</div>
""",
        unsafe_allow_html=True,
    )


def metric_row(items: List[Tuple[str, str, Optional[str]]]) -> None:
    """items: list of (label, value, delta_or_none)."""
    cols = st.columns(len(items))
    for col, (label, value, delta) in zip(cols, items):
        with col:
            st.metric(label, value, delta=delta)
