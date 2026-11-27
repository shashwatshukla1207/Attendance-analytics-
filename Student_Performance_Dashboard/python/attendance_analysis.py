"""
Phase 4a: Attendance Analysis Module
Calculates safe attendance percentages, identifies students below threshold (75%),
and aggregates department-wise and subject-wise attendance.
"""

from __future__ import annotations

from collections import defaultdict
from typing import Any, Dict, List, Optional

from config import LOW_ATTENDANCE_THRESHOLD


def safe_attendance_percentage(
    attended_classes: Optional[float],
    total_classes: Optional[float],
) -> Optional[float]:
    """
    Compute (Attended_Classes / Total_Classes) * 100 safely.
    Returns None if total_classes <= 0 or inputs are missing/out of range.
    """
    if attended_classes is None or total_classes is None:
        return None
    if total_classes <= 0 or attended_classes < 0 or attended_classes > total_classes:
        return None
    return round((attended_classes / total_classes) * 100.0, 2)


def attendance_category(
    pct: Optional[float],
    threshold: float = LOW_ATTENDANCE_THRESHOLD,
) -> str:
    if pct is None:
        return "Invalid/Missing"
    if pct < threshold:
        return f"Below {int(threshold)}%"
    if pct >= 90.0:
        return "Exemplary (90%+)"
    return f"{int(threshold)}% - 89.9%"


def analyze_attendance(
    records: List[Dict[str, Any]],
    threshold: float = LOW_ATTENDANCE_THRESHOLD,
) -> Dict[str, Any]:
    """Compute student-level, subject-level, and department-level attendance metrics."""
    valid_records = [r for r in records if r.get("Attendance_Percentage") is not None]

    # Per-student aggregate attendance (mean across enrolled subjects)
    student_att: Dict[str, Dict[str, Any]] = {}
    for row in valid_records:
        sid = row["Student_ID"]
        if sid not in student_att:
            student_att[sid] = {
                "Student_ID": sid,
                "Student_Name": row["Student_Name"],
                "Department": row["Department"],
                "Semester": row["Semester"],
                "total_classes": 0,
                "attended_classes": 0,
                "subject_count": 0,
            }
        student_att[sid]["total_classes"] += int(row["Total_Classes"])
        student_att[sid]["attended_classes"] += int(row["Attended_Classes"])
        student_att[sid]["subject_count"] += 1

    student_summaries = []
    for sid, info in student_att.items():
        pct = safe_attendance_percentage(info["attended_classes"], info["total_classes"])
        student_summaries.append({
            "Student_ID": sid,
            "Student_Name": info["Student_Name"],
            "Department": info["Department"],
            "Semester": info["Semester"],
            "Total_Classes": info["total_classes"],
            "Attended_Classes": info["attended_classes"],
            "Attendance_Percentage": pct if pct is not None else 0.0,
            "Category": attendance_category(pct, threshold),
        })

    low_attendance_students = sorted(
        [s for s in student_summaries if s["Attendance_Percentage"] < threshold],
        key=lambda x: (x["Attendance_Percentage"], x["Student_ID"]),
    )
    compliant_students = [
        s for s in student_summaries if s["Attendance_Percentage"] >= threshold
    ]

    overall_avg = (
        round(
            sum(s["Attendance_Percentage"] for s in student_summaries) / len(student_summaries),
            2,
        )
        if student_summaries
        else 0.0
    )

    # Department-wise attendance
    dept_buckets: Dict[str, List[float]] = defaultdict(list)
    for row in valid_records:
        dept_buckets[row["Department"]].append(float(row["Attendance_Percentage"]))

    dept_attendance = [
        {
            "Department": dept,
            "Average_Attendance": round(sum(vals) / len(vals), 2),
            "Records": len(vals),
        }
        for dept, vals in sorted(dept_buckets.items())
    ]

    # Subject-wise attendance
    subj_buckets: Dict[str, Dict[str, Any]] = {}
    for row in valid_records:
        sub_id = row["Subject_ID"]
        if sub_id not in subj_buckets:
            subj_buckets[sub_id] = {
                "Subject_ID": sub_id,
                "Subject_Name": row["Subject_Name"],
                "vals": [],
            }
        subj_buckets[sub_id]["vals"].append(float(row["Attendance_Percentage"]))

    subject_attendance = [
        {
            "Subject_ID": sid,
            "Subject_Name": info["Subject_Name"],
            "Average_Attendance": round(sum(info["vals"]) / len(info["vals"]), 2),
            "Records": len(info["vals"]),
        }
        for sid, info in sorted(subj_buckets.items())
    ]

    lowest_attendance = sorted(
        student_summaries,
        key=lambda x: (x["Attendance_Percentage"], x["Student_ID"]),
    )[:10]

    return {
        "threshold": threshold,
        "overall_average_attendance": overall_avg,
        "total_students_evaluated": len(student_summaries),
        "below_threshold_count": len(low_attendance_students),
        "at_or_above_threshold_count": len(compliant_students),
        "low_attendance_students": low_attendance_students,
        "lowest_attendance_top10": lowest_attendance,
        "department_attendance": dept_attendance,
        "subject_attendance": subject_attendance,
        "student_attendance_map": {s["Student_ID"]: s for s in student_summaries},
    }
