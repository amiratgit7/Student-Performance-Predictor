"""
Target Score Planner: suggests effort levels to approach a desired mark.

Uses the **loaded RandomForest + scaler** by numerically optimizing three levers
(study hours, attendance, assignment completion) while other inputs stay fixed.
This reuses the real model — not a separate heuristic formula.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict

import numpy as np
from scipy.optimize import minimize

from preprocessing import build_feature_frame
from predictor import predict_marks_from_preprocessed


@dataclass
class PlannerResult:
    target_marks: float
    achieved_marks: float
    study_hours: float
    attendance_pct: float
    assignment_completion_pct: float
    sleep_hours: float
    previous_marks: float
    participation_score: float
    internet_hours: float
    extra_activities: float
    message: str


def _single_predict(
    scaler: Any,
    model: Any,
    study: float,
    attend: float,
    assign: float,
    sleep: float,
    prev: float,
    part: float,
    net: float,
    extra: float,
) -> float:
    pre = build_feature_frame(
        study_hours=study,
        attendance_pct=attend,
        sleep_hours=sleep,
        previous_marks=prev,
        assignment_completion_pct=assign,
        participation_score=part,
        internet_hours=net,
        extra_activities=extra,
    )
    return predict_marks_from_preprocessed(scaler, model, pre)


def plan_for_target(
    scaler: Any,
    model: Any,
    target_marks: float,
    sleep_hours: float,
    previous_marks: float,
    participation_score: float,
    internet_hours: float,
    extra_activities: float,
    initial_study: float = 4.0,
    initial_attend: float = 85.0,
    initial_assign: float = 80.0,
) -> PlannerResult:
    """
    Find (study, attendance, assignment) within bounds that minimizes |pred - target|.

    Falls back to best-effort if target is unreachable at bounds.
    """
    target = float(np.clip(target_marks, 0.0, 100.0))

    bounds = [
        (0.5, 14.0),  # study
        (55.0, 100.0),  # attendance
        (40.0, 100.0),  # assignments
    ]
    x0 = np.array(
        [
            float(np.clip(initial_study, bounds[0][0], bounds[0][1])),
            float(np.clip(initial_attend, bounds[1][0], bounds[1][1])),
            float(np.clip(initial_assign, bounds[2][0], bounds[2][1])),
        ]
    )

    def objective(vec: np.ndarray) -> float:
        s, a, z = float(vec[0]), float(vec[1]), float(vec[2])
        pred = _single_predict(scaler, model, s, a, z, sleep_hours, previous_marks, participation_score, internet_hours, extra_activities)
        return (pred - target) ** 2

    res = minimize(objective, x0, method="L-BFGS-B", bounds=bounds, options={"maxiter": 80})
    best = res.x
    achieved = _single_predict(
        scaler,
        model,
        float(best[0]),
        float(best[1]),
        float(best[2]),
        sleep_hours,
        previous_marks,
        participation_score,
        internet_hours,
        extra_activities,
    )
    gap = abs(achieved - target)
    msg = (
        f"Optimizer closed to within **{gap:.1f}** marks of your target under realistic bounds. "
        "Treat numbers as guidance — adjust sleep and participation too when possible."
        if gap > 1.5
        else "Plan aligns closely with the target under the chosen fixed inputs."
    )

    return PlannerResult(
        target_marks=target,
        achieved_marks=achieved,
        study_hours=float(best[0]),
        attendance_pct=float(best[1]),
        assignment_completion_pct=float(best[2]),
        sleep_hours=sleep_hours,
        previous_marks=previous_marks,
        participation_score=participation_score,
        internet_hours=internet_hours,
        extra_activities=extra_activities,
        message=msg,
    )


def planner_summary_lines(plan: PlannerResult) -> Dict[str, str]:
    """Bullet-style strings for UI."""
    return {
        "study": f"Study about **{plan.study_hours:.1f} hours/day**.",
        "attendance": f"Maintain **{plan.attendance_pct:.0f}%** attendance.",
        "assignments": f"Complete at least **{plan.assignment_completion_pct:.0f}%** of assignments.",
        "model_check": f"Model check: **{plan.achieved_marks:.1f} / 100** predicted with the suggested levers.",
    }
