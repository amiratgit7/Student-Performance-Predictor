"""
Preprocessing: validation, missing-value defaults, and feature scaling.

The fitted StandardScaler is loaded from ``models/scaler.pkl`` (saved with joblib).
Training used the same feature order as ``FEATURE_COLUMNS`` — keep this list in sync
with how the model was trained.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd

# Must match training order in the bootstrap script / notebook.
FEATURE_COLUMNS: List[str] = [
    "study_hours",
    "attendance_pct",
    "sleep_hours",
    "previous_marks",
    "assignment_completion_pct",
    "participation_score",
    "internet_hours",
    "extra_activities",
]

# Sensible bounds for validation and clipping (educational defaults).
BOUNDS: Dict[str, Tuple[float, float]] = {
    "study_hours": (0.0, 16.0),
    "attendance_pct": (0.0, 100.0),
    "sleep_hours": (0.0, 16.0),
    "previous_marks": (0.0, 100.0),
    "assignment_completion_pct": (0.0, 100.0),
    "participation_score": (0.0, 100.0),
    "internet_hours": (0.0, 12.0),
    "extra_activities": (0.0, 1.0),  # 0 = no, 1 = yes
}


@dataclass
class PreprocessResult:
    """Container for a single row ready for ``model.predict``."""

    frame: pd.DataFrame
    warnings: List[str]


def _clip(name: str, value: float) -> Tuple[float, List[str]]:
    low, high = BOUNDS[name]
    w: List[str] = []
    v = float(value)
    if v < low:
        w.append(f"{name} was below {low}; clipped to {low}.")
        v = low
    elif v > high:
        w.append(f"{name} was above {high}; clipped to {high}.")
        v = high
    return v, w


def build_feature_frame(
    study_hours: float,
    attendance_pct: float,
    sleep_hours: float,
    previous_marks: float,
    assignment_completion_pct: float,
    participation_score: float,
    internet_hours: Optional[float] = None,
    extra_activities: Optional[float] = None,
) -> PreprocessResult:
    """
    Turn user inputs into one-row DataFrame with defaults for optional fields.

    Missing optional values are filled with dataset medians if available,
    otherwise safe constants.
    """
    warnings: List[str] = []

    # Defaults for optional features (typical student profile).
    if internet_hours is None or (isinstance(internet_hours, float) and np.isnan(internet_hours)):
        internet_hours = 2.0
        warnings.append("Internet usage not provided; using default 2.0 hours/day.")
    if extra_activities is None or (isinstance(extra_activities, float) and np.isnan(extra_activities)):
        extra_activities = 0.0
        warnings.append("Extra activities not provided; using 0 (no structured extras).")

    values: Dict[str, float] = {}
    for name, raw in [
        ("study_hours", study_hours),
        ("attendance_pct", attendance_pct),
        ("sleep_hours", sleep_hours),
        ("previous_marks", previous_marks),
        ("assignment_completion_pct", assignment_completion_pct),
        ("participation_score", participation_score),
        ("internet_hours", float(internet_hours)),
        ("extra_activities", float(extra_activities)),
    ]:
        clipped, w = _clip(name, raw)
        values[name] = clipped
        warnings.extend(w)

    frame = pd.DataFrame([values], columns=FEATURE_COLUMNS)
    return PreprocessResult(frame=frame, warnings=warnings)


def apply_scaler(scaler: Any, frame: pd.DataFrame) -> np.ndarray:
    """Apply the fitted sklearn scaler to the feature frame."""
    return scaler.transform(frame[FEATURE_COLUMNS].values.astype(np.float64))
