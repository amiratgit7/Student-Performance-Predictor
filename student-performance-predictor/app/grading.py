"""
Grading: absolute (fixed bands) vs relative (vs class average).

Absolute bands follow the project specification exactly.
Relative grading compares predicted marks to a user-supplied class average.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional, Tuple
def absolute_grade(marks: float) -> str:
    """
    Fixed grade boundaries (percentage marks, inclusive where stated).

    | Marks    | Grade |
    | 90+      | A+    |
    | 86–89    | A     |
    | 82–85    | A-    |
    | 78–81    | B+    |
    | 74–77    | B     |
    | 70–73    | B-    |
    | 66–69    | C+    |
    | 62–65    | C     |
    | 58–61    | C-    |
    | 54–57    | D+    |
    | 50–53    | D     |
    | 49 or below | F |
    """
    s = max(0.0, min(100.0, float(marks)))
    if s >= 90:
        return "A+"
    if s >= 86:
        return "A"
    if s >= 82:
        return "A-"
    if s >= 78:
        return "B+"
    if s >= 74:
        return "B"
    if s >= 70:
        return "B-"
    if s >= 66:
        return "C+"
    if s >= 62:
        return "C"
    if s >= 58:
        return "C-"
    if s >= 54:
        return "D+"
    if s >= 50:
        return "D"
    return "F"


@dataclass
class RelativeResult:
    grade: str
    pass_status: str
    diff: float
    z_score: float
    explanation: str


def relative_grade(
    predicted_marks: float,
    class_average: float,
    class_std: float = 12.0,
) -> RelativeResult:
    """
    Grade relative to class context.

    Uses the difference from the class mean and a bell-inspired z-score on a
    configurable class spread (default 12). Pass/Fail: **F** is fail; all other
    letter grades count as pass (including D), matching typical “relative curve” use.

    Calibrated so examples like (49 vs 45) → around C, (80 vs 60) → A band,
    (60 vs 75) → below-average D.
    """
    p = max(0.0, min(100.0, float(predicted_marks)))
    mu = max(0.0, min(100.0, float(class_average)))
    sigma = max(4.0, float(class_std))
    diff = p - mu
    z = diff / sigma

    d = diff

    if d >= 22:
        grade = "A+"
    elif d >= 18:
        grade = "A"
    elif d >= 14:
        grade = "A-"
    elif d >= 10:
        grade = "B+"
    elif d >= 6:
        grade = "B"
    elif d >= 6:
        grade = "C+"
    elif d >= 0:
        grade = "C"
    elif d >= -8:
        grade = "D+"
    elif d >= -15:
        grade = "D"
    else:
        grade = "F"

    # If marks are clearly above class average, never assign F (user story: 49 vs 45 passes).
    if p >= mu and grade == "F":
        grade = "D"

    pass_status = "Fail" if grade == "F" else "Pass"
    expl = (
        f"Your predicted marks ({p:.1f}) are {diff:+.1f} points vs the class average ({mu:.1f}). "
        f"Relative z-score ≈ {z:+.2f} (using assumed spread σ={sigma:.1f}). "
        f"Grade reflects standing in the class, not fixed cut-offs."
    )
    return RelativeResult(grade=grade, pass_status=pass_status, diff=diff, z_score=z, explanation=expl)


def apply_grading(
    mode: str,
    predicted_marks: float,
    class_average: Optional[float],
    class_std: float = 12.0,
) -> Tuple[str, Optional[str], str]:
    """
    Returns (display_grade, pass_status_or_none, helper_text).

    pass_status is only set for relative mode (Pass/Fail).
    """
    m = mode if mode in ("absolute", "relative") else "absolute"
    if m == "absolute":
        g = absolute_grade(predicted_marks)
        tip = "Absolute marking uses the same fixed grade boundaries for every student."
        return g, None, tip
    if class_average is None:
        return "—", None, "Enter a class average to use relative marking."
    rel = relative_grade(predicted_marks, class_average, class_std=class_std)
    tip = rel.explanation
    return rel.grade, rel.pass_status, tip
