"""
FastAPI REST layer — wraps existing Python app modules unchanged.
Run: uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT = Path(__file__).resolve().parent.parent
APP_DIR = ROOT / "app"
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import database
from auth import authenticate, register_user
from grading import apply_grading
from planner import plan_for_target, planner_summary_lines
from preprocessing import FEATURE_COLUMNS, build_feature_frame
from predictor import (
    feature_importance_series,
    list_model_files_status,
    load_artifacts,
    predict_marks,
)
from recommendations import build_recommendations
from utils import resource_path

import pandas as pd

app = FastAPI(title="Student Performance Predictor API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_scaler = None
_model = None


def _artifacts():
    global _scaler, _model
    if _scaler is None or _model is None:
        _scaler, _model = load_artifacts()
    return _scaler, _model


@app.on_event("startup")
def startup() -> None:
    database.init_db()
    try:
        _artifacts()
    except FileNotFoundError:
        pass


# --- Schemas ---


class RegisterBody(BaseModel):
    username: str
    full_name: str
    password: str
    confirm: str


class LoginBody(BaseModel):
    username: str
    password: str


class PredictBody(BaseModel):
    user_id: int
    study_hours: float = Field(ge=0, le=16)
    attendance_pct: float = Field(ge=0, le=100)
    sleep_hours: float = Field(ge=0, le=12)
    previous_marks: float = Field(ge=0, le=100)
    assignment_completion_pct: float = Field(ge=0, le=100)
    participation_score: float = Field(ge=0, le=100)
    internet_hours: float = Field(ge=0, le=12)
    extra_activities: float = Field(ge=0, le=1)
    grading_mode: str = "absolute"
    class_avg: Optional[float] = None
    class_std: float = 12.0


class PlannerBody(BaseModel):
    target_marks: float = Field(ge=0, le=100)
    sleep_hours: float = Field(ge=4, le=12)
    previous_marks: float = Field(ge=40, le=100)
    participation_score: float = Field(ge=0, le=100)
    internet_hours: float = Field(ge=0, le=12)
    extra_activities: float = Field(ge=0, le=1)
    initial_study: float = 4.0
    initial_attend: float = 85.0
    initial_assign: float = 80.0


class SweepPoint(BaseModel):
    study_hours: float
    predicted_marks: float


# --- Routes ---


@app.get("/api/health")
def health() -> Dict[str, str]:
    return {"status": "ok"}


@app.get("/api/models/status")
def models_status() -> Dict[str, Any]:
    ok, msg = list_model_files_status()
    return {"ok": ok, "message": msg}


@app.post("/api/auth/register")
def api_register(body: RegisterBody) -> Dict[str, Any]:
    ok, msg = register_user(body.username, body.full_name, body.password, body.confirm)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    return {"ok": True, "message": msg}


@app.post("/api/auth/login")
def api_login(body: LoginBody) -> Dict[str, Any]:
    ok, msg, user = authenticate(body.username, body.password)
    if not ok or not user:
        raise HTTPException(status_code=401, detail=msg)
    return {"ok": True, "user": user}


@app.get("/api/history/{user_id}")
def api_history(user_id: int, limit: int = 40) -> List[Dict[str, Any]]:
    return database.fetch_prediction_history(user_id, limit=limit)


@app.post("/api/predict")
def api_predict(body: PredictBody) -> Dict[str, Any]:
    ok, msg = list_model_files_status()
    if not ok:
        raise HTTPException(status_code=503, detail=msg)
    scaler, model = _artifacts()
    pre = build_feature_frame(
        study_hours=body.study_hours,
        attendance_pct=body.attendance_pct,
        sleep_hours=body.sleep_hours,
        previous_marks=body.previous_marks,
        assignment_completion_pct=body.assignment_completion_pct,
        participation_score=body.participation_score,
        internet_hours=body.internet_hours,
        extra_activities=body.extra_activities,
    )
    out = predict_marks(scaler, model, pre)
    grade, pass_status, tip = apply_grading(
        body.grading_mode,
        out.predicted_marks,
        body.class_avg if body.grading_mode == "relative" else None,
        class_std=body.class_std,
    )
    recs = build_recommendations(
        body.study_hours,
        body.attendance_pct,
        body.sleep_hours,
        body.previous_marks,
        body.assignment_completion_pct,
        body.participation_score,
        body.internet_hours,
        body.extra_activities,
        out.predicted_marks,
    )
    database.insert_prediction(
        user_id=body.user_id,
        predicted_marks=out.predicted_marks,
        grading_mode=body.grading_mode,
        class_avg=body.class_avg if body.grading_mode == "relative" else None,
        display_grade=grade,
        pass_status=pass_status or "",
        study_hours=body.study_hours,
        attendance_pct=body.attendance_pct,
        sleep_hours=body.sleep_hours,
        previous_marks=body.previous_marks,
        assignment_completion_pct=body.assignment_completion_pct,
        participation_score=body.participation_score,
        internet_hours=body.internet_hours,
        extra_activities=body.extra_activities,
    )
    sample_path = resource_path("data", "sample_student_data.csv")
    cohort_mean = 0.0
    if sample_path.is_file():
        df = pd.read_csv(sample_path)
        if not df.empty and "final_marks" in df.columns:
            cohort_mean = float(df["final_marks"].mean())

    sweep: List[Dict[str, float]] = []
    import numpy as np
    from predictor import predict_marks_from_preprocessed

    for s in np.linspace(0.25, 14.0, 30):
        p2 = build_feature_frame(
            study_hours=float(s),
            attendance_pct=body.attendance_pct,
            sleep_hours=body.sleep_hours,
            previous_marks=body.previous_marks,
            assignment_completion_pct=body.assignment_completion_pct,
            participation_score=body.participation_score,
            internet_hours=body.internet_hours,
            extra_activities=body.extra_activities,
        )
        sweep.append(
            {"study_hours": float(s), "predicted_marks": predict_marks_from_preprocessed(scaler, model, p2)}
        )

    return {
        "predicted_marks": out.predicted_marks,
        "grade": grade,
        "pass_status": pass_status,
        "tip": tip,
        "recommendations": recs,
        "confidence_note": out.confidence_note,
        "tree_std": out.tree_std,
        "warnings": pre.warnings,
        "cohort_mean": cohort_mean,
        "sweep": sweep,
    }


@app.post("/api/planner")
def api_planner(body: PlannerBody) -> Dict[str, Any]:
    ok, msg = list_model_files_status()
    if not ok:
        raise HTTPException(status_code=503, detail=msg)
    scaler, model = _artifacts()
    plan = plan_for_target(
        scaler,
        model,
        body.target_marks,
        sleep_hours=body.sleep_hours,
        previous_marks=body.previous_marks,
        participation_score=body.participation_score,
        internet_hours=body.internet_hours,
        extra_activities=body.extra_activities,
        initial_study=body.initial_study,
        initial_attend=body.initial_attend,
        initial_assign=body.initial_assign,
    )
    lines = planner_summary_lines(plan)
    return {
        "target_marks": plan.target_marks,
        "achieved_marks": plan.achieved_marks,
        "study_hours": plan.study_hours,
        "attendance_pct": plan.attendance_pct,
        "assignment_completion_pct": plan.assignment_completion_pct,
        "message": plan.message,
        "lines": lines,
    }


@app.get("/api/analytics/cohort")
def api_cohort() -> Dict[str, Any]:
    sample_path = resource_path("data", "sample_student_data.csv")
    if not sample_path.is_file():
        return {"points": [], "correlation": []}
    df = pd.read_csv(sample_path)
    cols = [
        "study_hours",
        "attendance_pct",
        "sleep_hours",
        "previous_marks",
        "assignment_completion_pct",
        "participation_score",
        "internet_hours",
        "extra_activities",
        "final_marks",
    ]
    present = [c for c in cols if c in df.columns]
    points = df[["attendance_pct", "final_marks"]].head(200).to_dict(orient="records") if not df.empty else []
    corr = []
    if len(present) >= 3:
        c = df[present].corr()
        for i, row_name in enumerate(present):
            for j, col_name in enumerate(present):
                corr.append({"x": col_name, "y": row_name, "value": float(c.iloc[i, j])})
    return {"points": points, "correlation": corr, "columns": present}


@app.get("/api/analytics/importances")
def api_importances() -> Dict[str, Any]:
    ok, msg = list_model_files_status()
    if not ok:
        raise HTTPException(status_code=503, detail=msg)
    _, model = _artifacts()
    imp = feature_importance_series(model, FEATURE_COLUMNS)
    items = [{"feature": str(k), "importance": float(v)} for k, v in imp.items()]
    return {"items": items}
