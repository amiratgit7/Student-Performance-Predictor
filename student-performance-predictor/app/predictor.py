"""
Prediction flow: load persisted model + scaler, preprocess, predict final marks.

The reference GitHub project ships no ``.pkl`` files (they are gitignored there).
This project uses the same stack (scikit-learn regression + preprocessing) on a
dataset aligned with the Streamlit inputs, saved as ``models/student_model.pkl``
and ``models/scaler.pkl``.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, List, Optional, Tuple

import joblib
import numpy as np
import pandas as pd

from preprocessing import PreprocessResult, apply_scaler, build_feature_frame
from utils import resource_path


@dataclass
class PredictionOutcome:
    """Regression output; letter grades come from ``grading.py`` in the UI layer."""

    predicted_marks: float
    confidence_note: str
    tree_std: float
    preprocess_warnings: List[str]


def forest_prediction_std(model: Any, X: np.ndarray) -> float:
    """
    Spread of predictions across RandomForest trees (proxy for uncertainty).

    Lower std → trees agree → we surface a higher "confidence" style message.
    """
    if not hasattr(model, "estimators_"):
        return 0.0
    preds = np.array([tree.predict(X.reshape(1, -1))[0] for tree in model.estimators_])
    return float(np.std(preds))


def confidence_from_tree_std(std: float) -> str:
    """Human-readable note from tree disagreement (heuristic, not calibrated CI)."""
    if std <= 1.5:
        return "High agreement between model trees (low spread)."
    if std <= 3.0:
        return "Moderate agreement between model trees."
    return "Higher spread across trees — treat the score as a rough estimate."


def load_artifacts() -> Tuple[Any, Any]:
    """
    Load scaler then regressor from ``models/``.

    Raises FileNotFoundError with clear messages if files are missing.
    """
    scaler_path = resource_path("models", "scaler.pkl")
    model_path = resource_path("models", "student_model.pkl")
    if not scaler_path.is_file():
        raise FileNotFoundError(
            f"Scaler not found at {scaler_path}. "
            "Ensure models/scaler.pkl exists in the repository."
        )
    if not model_path.is_file():
        raise FileNotFoundError(
            f"Model not found at {model_path}. "
            "Ensure models/student_model.pkl exists in the repository."
        )
    scaler = joblib.load(scaler_path)
    model = joblib.load(model_path)
    return scaler, model


def predict_marks_from_preprocessed(scaler: Any, model: Any, pre: PreprocessResult) -> float:
    """Single numeric prediction (used by planner and main predictor)."""
    X = apply_scaler(scaler, pre.frame)
    raw = model.predict(X)
    pred = float(np.asarray(raw).ravel()[0])
    return max(0.0, min(100.0, pred))


def predict_marks(
    scaler: Any,
    model: Any,
    pre: PreprocessResult,
) -> PredictionOutcome:
    """Scale features and run regression; tree-spread note for UI."""
    X = apply_scaler(scaler, pre.frame)
    raw = model.predict(X)
    pred = max(0.0, min(100.0, float(np.asarray(raw).ravel()[0])))
    std = forest_prediction_std(model, X)
    return PredictionOutcome(
        predicted_marks=pred,
        confidence_note=confidence_from_tree_std(std),
        tree_std=std,
        preprocess_warnings=list(pre.warnings),
    )


def full_predict(
    study_hours: float,
    attendance_pct: float,
    sleep_hours: float,
    previous_marks: float,
    assignment_completion_pct: float,
    participation_score: float,
    internet_hours: Optional[float] = None,
    extra_activities: Optional[float] = None,
) -> PredictionOutcome:
    """Validate inputs → build frame → predict (loads artifacts internally)."""
    pre = build_feature_frame(
        study_hours=study_hours,
        attendance_pct=attendance_pct,
        sleep_hours=sleep_hours,
        previous_marks=previous_marks,
        assignment_completion_pct=assignment_completion_pct,
        participation_score=participation_score,
        internet_hours=internet_hours,
        extra_activities=extra_activities,
    )
    scaler, model = load_artifacts()
    return predict_marks(scaler, model, pre)


def list_model_files_status() -> Tuple[bool, str]:
    """Quick check used by the UI for friendly banners."""
    ok = resource_path("models", "student_model.pkl").is_file() and resource_path(
        "models", "scaler.pkl"
    ).is_file()
    if ok:
        return True, "Model artifacts found."
    return False, "Missing model files under models/. See README for setup."


def feature_importance_series(model: Any, feature_names: List[str]) -> pd.Series:
    """Return importances if the model exposes them (RandomForest)."""
    if not hasattr(model, "feature_importances_"):
        return pd.Series(dtype=float)
    imp = np.asarray(model.feature_importances_, dtype=float).ravel()
    n = min(len(feature_names), len(imp))
    return pd.Series(imp[:n], index=feature_names[:n]).sort_values(ascending=True)
