"""
Phase 4b: Student Ranking and Topper Analysis Module
Computes subject-wise and overall student rankings using standard SQL-equivalent
RANK() (competition ranking: 1, 1, 3) and DENSE_RANK() (1, 1, 2) semantics.

Rule for Students with Absent or Incomplete Exams:
- Only 'Eligible' numeric exam records (Result in {'Pass', 'Fail'}) contribute to
  a student's Average_Marks used for institutional ranking.
- Students must have at least 1 eligible graded exam to receive a rank.
- Subject_Count_Eligible and Absent_Count are reported transparently alongside rank.
"""

from __future__ import annotations

from collections import defaultdict
from typing import Any, Dict, List


def assign_competition_and_dense_ranks(
    items: List[Dict[str, Any]],
    score_key: str,
    rank_key: str = "Rank",
    dense_rank_key: str = "Dense_Rank",
) -> List[Dict[str, Any]]:
    """
    Sort descending by score_key (tie-break ascending by Student_ID for determinism)
    and assign SQL-equivalent RANK() and DENSE_RANK() values.
    """
    ordered = sorted(
        items,
        key=lambda x: (-float(x[score_key]), str(x.get("Student_ID", ""))),
    )

    prev_score = None
    current_rank = 0
    current_dense = 0
    for idx, item in enumerate(ordered, start=1):
        val = round(float(item[score_key]), 4)
        if prev_score is None or val != prev_score:
            current_rank = idx
            current_dense += 1
            prev_score = val
        item[rank_key] = current_rank
        item[dense_rank_key] = current_dense

    return ordered


def compute_rankings(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Calculate:
    1. Subject-wise ranks (on Total_Marks for eligible exams).
    2. Overall student ranks (on Average_Marks across eligible exams).
    3. Institutional Topper & Top 10 list (including ties).
    """
    eligible_rows = [
        r for r in records
        if r.get("Exam_Status") == "Graded" and r.get("Total_Marks") is not None
    ]

    # 1. Subject-wise ranking
    by_subject: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for row in eligible_rows:
        by_subject[row["Subject_ID"]].append(dict(row))

    subject_rankings: Dict[str, List[Dict[str, Any]]] = {}
    for sub_id, rows in by_subject.items():
        subject_rankings[sub_id] = assign_competition_and_dense_ranks(
            rows,
            score_key="Total_Marks",
            rank_key="Subject_Rank",
            dense_rank_key="Subject_Dense_Rank",
        )

    # 2. Overall student ranking
    student_agg: Dict[str, Dict[str, Any]] = {}
    for row in records:
        sid = row["Student_ID"]
        if sid not in student_agg:
            student_agg[sid] = {
                "Student_ID": sid,
                "Student_Name": row["Student_Name"],
                "Department": row["Department"],
                "Semester": row["Semester"],
                "scores": [],
                "att_values": [],
                "absent_count": 0,
                "incomplete_count": 0,
                "passed_subjects": 0,
                "failed_subjects": 0,
            }
        if row.get("Exam_Status") == "Graded" and row.get("Total_Marks") is not None:
            student_agg[sid]["scores"].append(float(row["Total_Marks"]))
            if row.get("Result") == "Pass":
                student_agg[sid]["passed_subjects"] += 1
            elif row.get("Result") == "Fail":
                student_agg[sid]["failed_subjects"] += 1
        elif row.get("Exam_Status") == "Absent":
            student_agg[sid]["absent_count"] += 1
        else:
            student_agg[sid]["incomplete_count"] += 1

        if row.get("Attendance_Percentage") is not None:
            student_agg[sid]["att_values"].append(float(row["Attendance_Percentage"]))

    overall_students = []
    for sid, info in student_agg.items():
        if not info["scores"]:
            continue
        avg_marks = round(sum(info["scores"]) / len(info["scores"]), 2)
        total_scored = round(sum(info["scores"]), 2)
        avg_att = (
            round(sum(info["att_values"]) / len(info["att_values"]), 2)
            if info["att_values"]
            else 0.0
        )
        overall_students.append({
            "Student_ID": sid,
            "Student_Name": info["Student_Name"],
            "Department": info["Department"],
            "Semester": info["Semester"],
            "Eligible_Subjects": len(info["scores"]),
            "Absent_Subjects": info["absent_count"],
            "Incomplete_Subjects": info["incomplete_count"],
            "Passed_Subjects": info["passed_subjects"],
            "Failed_Subjects": info["failed_subjects"],
            "Total_Marks_Sum": total_scored,
            "Average_Marks": avg_marks,
            "Average_Attendance": avg_att,
        })

    ranked_overall = assign_competition_and_dense_ranks(
        overall_students,
        score_key="Average_Marks",
        rank_key="Overall_Rank",
        dense_rank_key="Overall_Dense_Rank",
    )

    toppers = [s for s in ranked_overall if s["Overall_Rank"] == 1]
    top_10 = [s for s in ranked_overall if s["Overall_Rank"] <= 10]

    return {
        "overall_rankings": ranked_overall,
        "toppers": toppers,
        "top_10": top_10,
        "subject_rankings": subject_rankings,
    }
