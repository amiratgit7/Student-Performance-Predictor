"""
Actionable improvement suggestions based on current inputs (rule-based, dynamic).
"""

from __future__ import annotations

from typing import List


def build_recommendations(
    study_hours: float,
    attendance_pct: float,
    sleep_hours: float,
    previous_marks: float,
    assignment_completion_pct: float,
    participation_score: float,
    internet_hours: float,
    extra_activities: float,
    predicted_marks: float,
) -> List[str]:
    """
    Generate a tailored list of tips. Thresholds are simple heuristics for students.
    """
    tips: List[str] = []

    if study_hours < 4.0:
        tips.append(f"Increase study hours toward **4–6 hours/day** (currently {study_hours:.1f}h).")
    elif study_hours < 6.0 and predicted_marks < 80:
        tips.append("Try adding **1–2 focused study hours** on weaker topics to push marks higher.")

    if attendance_pct < 90:
        tips.append(f"Aim for **90%+ attendance** (currently {attendance_pct:.0f}%) — every class session compounds.")

    if assignment_completion_pct < 95:
        tips.append("Submit **all assignments on time**; missing work is one of the fastest ways to cap your grade.")

    if participation_score < 75:
        tips.append("Raise **class participation** (questions, discussions) — it reinforces understanding.")

    if sleep_hours < 6.5:
        tips.append(f"Prioritize **7–9 hours sleep** (currently {sleep_hours:.1f}h) for memory and focus.")
    elif sleep_hours > 9.5 and study_hours < 3:
        tips.append("Balance rest with **consistent daily study** — short regular sessions beat rare cramming.")

    if internet_hours > 3.5:
        tips.append("Reduce **non-academic screen time**; try app timers or phone-away blocks during study.")

    if extra_activities < 0.5 and predicted_marks < 75:
        tips.append("Consider **extra help** (tutoring, study group, or office hours) to close skill gaps.")

    if previous_marks < 65 and predicted_marks < 70:
        tips.append("Rebuild foundations: **review last term’s weak chapters** before advancing.")

    if predicted_marks >= 85:
        tips.append("Strong trajectory — maintain habits and add **spaced repetition** to stay ahead.")

    if not tips:
        tips.append("Keep your current balance; fine-tune the weakest metric you track week to week.")

    return tips
