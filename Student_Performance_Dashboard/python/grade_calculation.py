"""
Phase 3: Configurable Student Grade Calculation Module
Implements grading rules identically to Oracle PL/SQL FN_CALCULATE_GRADE.
Supports both scalar values and Pandas Series when Pandas is available.
"""

from __future__ import annotations

from typing import Optional, Tuple

from config import GRADING_SCALE, PASS_MARK_THRESHOLD


def classify_grade_and_result(
    total_marks: Optional[float],
    is_absent: bool = False,
    is_missing: bool = False,
    pass_threshold: float = PASS_MARK_THRESHOLD,
) -> Tuple[str, str]:
    """
    Determine (Grade, Result) according to the configurable demonstration scale.

    Rules:
    - Absent exams are classified separately as ('ABS', 'Absent') and are NOT
      counted as ordinary numeric failures.
    - Missing/incomplete exams are classified as ('INC', 'Incomplete').
    - Eligible numeric scores are evaluated against GRADING_SCALE and pass_threshold.
    """
    if is_absent:
        return ("ABS", "Absent")
    if is_missing or total_marks is None:
        return ("INC", "Incomplete")

    rounded_score = round(float(total_marks), 2)
    for band in GRADING_SCALE:
        if rounded_score >= band["min"]:
            result = "Pass" if rounded_score >= pass_threshold else "Fail"
            return (band["grade"], result)

    return ("F", "Fail")


def apply_grading_dataframe(df):
    """Apply grade calculation over a Pandas DataFrame when Pandas is installed."""
    grades = []
    results = []
    for _, row in df.iterrows():
        is_abs = str(row.get("Exam_Status", "")).strip() == "Absent"
        is_miss = str(row.get("Exam_Status", "")).strip() == "Incomplete"
        total_val = row.get("Total_Marks")
        numeric_total = None if (is_abs or is_miss or total_val in ("", None)) else float(total_val)
        g, r = classify_grade_and_result(numeric_total, is_absent=is_abs, is_missing=is_miss)
        grades.append(g)
        results.append(r)
    df["Grade"] = grades
    df["Result"] = results
    return df
