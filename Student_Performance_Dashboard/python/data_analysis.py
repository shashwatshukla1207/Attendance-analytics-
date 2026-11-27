"""
Phase 3 & 4: Comprehensive Academic & Attendance Analysis Script
Executes cleaning, grade verification, attendance analysis, ranking analysis,
Pearson correlation calculation, and generates:
1. reports/insights_summary.md (100% computed from cleaned_student_data.csv)
2. ../src/data/generatedAnalytics.json (for the React companion web app)
"""

from __future__ import annotations

import json
import math
from collections import Counter, defaultdict
from datetime import datetime
from typing import Any, Dict, List

from attendance_analysis import analyze_attendance
from config import (
    CLEANED_DATA_FILE,
    DATA_SYNTHETIC_NOTE,
    LOW_ATTENDANCE_THRESHOLD,
    PASS_MARK_THRESHOLD,
    REPORTS_DIR,
    VALID_SUBJECTS,
    WEB_EXPORT_PATH,
)
from data_cleaning import clean_datasets
from ranking_analysis import compute_rankings


def pearson_correlation(xs: List[float], ys: List[float]) -> float:
    n = len(xs)
    if n < 2:
        return 0.0
    mean_x = sum(xs) / n
    mean_y = sum(ys) / n
    num = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys))
    den_x = math.sqrt(sum((x - mean_x) ** 2 for x in xs))
    den_y = math.sqrt(sum((y - mean_y) ** 2 for y in ys))
    if den_x == 0 or den_y == 0:
        return 0.0
    return round(num / (den_x * den_y), 4)


def run_full_analysis() -> Dict[str, Any]:
    records, quality_metrics = clean_datasets()
    attendance_summary = analyze_attendance(records, threshold=LOW_ATTENDANCE_THRESHOLD)
    ranking_summary = compute_rankings(records)

    unique_students = sorted({r["Student_ID"] for r in records})
    unique_subjects = sorted({r["Subject_ID"] for r in records})

    eligible_exams = [r for r in records if r["Exam_Status"] == "Graded" and r["Total_Marks"] is not None]
    passed_exams = [r for r in eligible_exams if r["Result"] == "Pass"]
    failed_exams = [r for r in eligible_exams if r["Result"] == "Fail"]
    absent_exams = [r for r in records if r["Exam_Status"] == "Absent"]
    incomplete_exams = [r for r in records if r["Exam_Status"] == "Incomplete"]

    avg_marks = (
        round(sum(r["Total_Marks"] for r in eligible_exams) / len(eligible_exams), 2)
        if eligible_exams
        else 0.0
    )
    pass_rate = (
        round((len(passed_exams) / len(eligible_exams)) * 100.0, 2)
        if eligible_exams
        else 0.0
    )
    fail_rate = (
        round((len(failed_exams) / len(eligible_exams)) * 100.0, 2)
        if eligible_exams
        else 0.0
    )

    # Department breakdown
    dept_groups: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for r in records:
        dept_groups[r["Department"]].append(r)

    department_summary = []
    for dept, rows in sorted(dept_groups.items()):
        dept_students = {r["Student_ID"] for r in rows}
        dept_eligible = [r for r in rows if r["Exam_Status"] == "Graded" and r["Total_Marks"] is not None]
        dept_pass = [r for r in dept_eligible if r["Result"] == "Pass"]
        dept_att = [r["Attendance_Percentage"] for r in rows if r["Attendance_Percentage"] is not None]
        dept_honors = {
            r["Student_ID"]
            for r in dept_eligible
            if r["Grade"] in ("A+", "A")
        }
        dept_low_att = {
            s["Student_ID"]
            for s in attendance_summary["low_attendance_students"]
            if s["Department"] == dept
        }

        department_summary.append({
            "Department": dept,
            "Student_Count": len(dept_students),
            "Exam_Records": len(rows),
            "Eligible_Exams": len(dept_eligible),
            "Average_Marks": round(sum(r["Total_Marks"] for r in dept_eligible) / len(dept_eligible), 2) if dept_eligible else 0.0,
            "Pass_Rate": round((len(dept_pass) / len(dept_eligible)) * 100.0, 2) if dept_eligible else 0.0,
            "Average_Attendance": round(sum(dept_att) / len(dept_att), 2) if dept_att else 0.0,
            "Honors_Students": len(dept_honors),
            "Low_Attendance_Students": len(dept_low_att),
        })

    # Subject breakdown
    subj_groups: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for r in records:
        subj_groups[r["Subject_ID"]].append(r)

    subject_summary = []
    for sub_id, rows in sorted(subj_groups.items()):
        sub_eligible = [r for r in rows if r["Exam_Status"] == "Graded" and r["Total_Marks"] is not None]
        sub_pass = [r for r in sub_eligible if r["Result"] == "Pass"]
        sub_att = [r["Attendance_Percentage"] for r in rows if r["Attendance_Percentage"] is not None]
        subject_summary.append({
            "Subject_ID": sub_id,
            "Subject_Name": VALID_SUBJECTS[sub_id]["name"],
            "Primary_Department": VALID_SUBJECTS[sub_id]["dept"],
            "Credits": VALID_SUBJECTS[sub_id]["credits"],
            "Enrolled_Records": len(rows),
            "Eligible_Exams": len(sub_eligible),
            "Average_Marks": round(sum(r["Total_Marks"] for r in sub_eligible) / len(sub_eligible), 2) if sub_eligible else 0.0,
            "Pass_Rate": round((len(sub_pass) / len(sub_eligible)) * 100.0, 2) if sub_eligible else 0.0,
            "Average_Attendance": round(sum(sub_att) / len(sub_att), 2) if sub_att else 0.0,
        })

    # Grade distribution across all cleaned exam records
    grade_order = ["A+", "A", "B", "C", "D", "F", "ABS", "INC"]
    grade_counts = Counter(r["Grade"] for r in records)
    grade_distribution = [
        {
            "Grade": g,
            "Count": grade_counts.get(g, 0),
            "Percentage": round((grade_counts.get(g, 0) / len(records)) * 100.0, 2) if records else 0.0,
        }
        for g in grade_order
    ]

    # Attendance vs Marks correlation (paired valid records only)
    paired = [
        (float(r["Attendance_Percentage"]), float(r["Total_Marks"]))
        for r in eligible_exams
        if r["Attendance_Percentage"] is not None
    ]
    corr_r = pearson_correlation([p[0] for p in paired], [p[1] for p in paired])

    # Subject rank lookup per (Student_ID, Subject_ID)
    subj_rank_map = {}
    for sub_id, ranked_rows in ranking_summary["subject_rankings"].items():
        for rr in ranked_rows:
            subj_rank_map[(rr["Student_ID"], sub_id)] = rr["Subject_Rank"]

    overall_rank_map = {
        s["Student_ID"]: s["Overall_Rank"] for s in ranking_summary["overall_rankings"]
    }

    enriched_records = []
    for r in records:
        enriched_records.append({
            **r,
            "Subject_Rank": subj_rank_map.get((r["Student_ID"], r["Subject_ID"])),
            "Overall_Rank": overall_rank_map.get(r["Student_ID"]),
        })

    best_dept_marks = max(department_summary, key=lambda d: d["Average_Marks"])
    best_dept_att = max(department_summary, key=lambda d: d["Average_Attendance"])
    lowest_pass_subj = min(subject_summary, key=lambda s: s["Pass_Rate"])
    highest_score_subj = max(subject_summary, key=lambda s: s["Average_Marks"])

    analytics_payload = {
        "metadata": {
            "project": "Student Performance and Attendance Dashboard (HCL Project 12)",
            "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "synthetic_notice": DATA_SYNTHETIC_NOTE,
            "low_attendance_threshold": LOW_ATTENDANCE_THRESHOLD,
            "pass_mark_threshold": PASS_MARK_THRESHOLD,
            "source_cleaned_csv": str(CLEANED_DATA_FILE.name),
        },
        "kpis": {
            "total_students": len(unique_students),
            "total_subjects": len(unique_subjects),
            "total_cleaned_records": len(records),
            "eligible_exam_records": len(eligible_exams),
            "absent_exam_records": len(absent_exams),
            "incomplete_exam_records": len(incomplete_exams),
            "average_marks": avg_marks,
            "overall_pass_rate": pass_rate,
            "overall_fail_rate": fail_rate,
            "average_attendance": attendance_summary["overall_average_attendance"],
            "students_below_75_attendance": attendance_summary["below_threshold_count"],
            "students_at_or_above_75_attendance": attendance_summary["at_or_above_threshold_count"],
            "attendance_marks_pearson_r": corr_r,
        },
        "quality_metrics": quality_metrics,
        "departments": department_summary,
        "subjects": subject_summary,
        "grade_distribution": grade_distribution,
        "top_10_students": ranking_summary["top_10"],
        "overall_rankings": ranking_summary["overall_rankings"],
        "low_attendance_students": attendance_summary["low_attendance_students"],
        "lowest_attendance_top10": attendance_summary["lowest_attendance_top10"],
        "records": enriched_records,
    }

    WEB_EXPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with WEB_EXPORT_PATH.open("w", encoding="utf-8") as f:
        json.dump(analytics_payload, f, indent=2)

    write_insights_report(
        analytics_payload,
        best_dept_marks=best_dept_marks,
        best_dept_att=best_dept_att,
        lowest_pass_subj=lowest_pass_subj,
        highest_score_subj=highest_score_subj,
    )

    return analytics_payload


def write_insights_report(
    payload: Dict[str, Any],
    best_dept_marks: Dict[str, Any],
    best_dept_att: Dict[str, Any],
    lowest_pass_subj: Dict[str, Any],
    highest_score_subj: Dict[str, Any],
) -> None:
    k = payload["kpis"]
    toppers_md = "\n".join(
        f"| #{t['Overall_Rank']} | {t['Student_ID']} | {t['Student_Name']} | {t['Department']} | {t['Average_Marks']:.2f} | {t['Average_Attendance']:.2f}% |"
        for t in payload["top_10_students"]
    )
    low_att_md = "\n".join(
        f"| {s['Student_ID']} | {s['Student_Name']} | {s['Department']} | {s['Attended_Classes']}/{s['Total_Classes']} | {s['Attendance_Percentage']:.2f}% |"
        for s in payload["low_attendance_students"][:15]
    )

    content = f"""# Academic & Attendance Insights Summary

**Generated At:** {payload["metadata"]["generated_at"]}  
**Dataset:** `data/processed/cleaned_student_data.csv` ({DATA_SYNTHETIC_NOTE})

---

## 1. Executive Analytical Findings (Computed from Cleaned Dataset)

- **Total Cohort Evaluated:** **{k["total_students"]} students** across **{k["total_subjects"]} core subjects** ({k["total_cleaned_records"]} cleaned student-subject records).
- **Overall Academic Performance:** Mean score across **{k["eligible_exam_records"]} eligible graded exams** is **{k["average_marks"]:.2f} / 100**.
- **Pass & Fail Rates (Eligible Exams Basis):**
  - **Overall Pass Rate:** **{k["overall_pass_rate"]:.2f}%**
  - **Overall Fail Rate:** **{k["overall_fail_rate"]:.2f}%**
  - *Rule Note:* {k["absent_exam_records"]} absent (`ABS`) and {k["incomplete_exam_records"]} incomplete (`INC`) exam records are tracked separately and excluded from the eligible pass/fail denominator so absences are not misclassified as ordinary numeric failures.
- **Highest-Performing Department (Average Marks):** **{best_dept_marks["Department"]}** with **{best_dept_marks["Average_Marks"]:.2f}** mean marks and **{best_dept_marks["Pass_Rate"]:.2f}%** pass rate.
- **Best Departmental Attendance:** **{best_dept_att["Department"]}** with **{best_dept_att["Average_Attendance"]:.2f}%** average attendance.
- **Subject with Lowest Pass Rate:** **{lowest_pass_subj["Subject_ID"]} ({lowest_pass_subj["Subject_Name"]})** at **{lowest_pass_subj["Pass_Rate"]:.2f}%** pass rate (mean score **{lowest_pass_subj["Average_Marks"]:.2f}**).
- **Highest-Scoring Subject:** **{highest_score_subj["Subject_ID"]} ({highest_score_subj["Subject_Name"]})** with **{highest_score_subj["Average_Marks"]:.2f}** mean marks.
- **Low-Attendance Cohort (< {payload["metadata"]["low_attendance_threshold"]:.0f}%):** **{k["students_below_75_attendance"]} students** fall below the configured 75% threshold; **{k["students_at_or_above_75_attendance"]} students** meet or exceed 75%. Institutional mean attendance is **{k["average_attendance"]:.2f}%**.

---

## 2. Association Between Attendance and Academic Performance

- **Observed Pearson Correlation (`r`):** **{k["attendance_marks_pearson_r"]:.4f}** across paired valid exam and attendance records.
- **Analytical Caution (Correlation vs. Causation):** A positive correlation indicates that higher attendance tends to co-occur with higher total marks in this dataset, **not** that attendance alone causes higher scores. Confounding factors such as prior preparation, study habits, and course difficulty can influence both variables simultaneously.

---

## 3. Top 10 Ranked Performers (With Tied-Rank Handling)

| Rank | Student ID | Student Name | Department | Mean Marks | Avg Attendance |
|---:|---|---|---|---:|---:|
{toppers_md}

---

## 4. Low-Attendance Intervention Sample (Below 75%)

| Student ID | Student Name | Department | Attended / Total | Attendance % |
|---|---|---|---:|---:|
{low_att_md}

*(Full list of all {k["students_below_75_attendance"]} low-attendance students is available in the Python report output, Oracle view `VW_LOW_ATTENDANCE_ALERT`, and the interactive dashboard.)*
"""
    (REPORTS_DIR / "insights_summary.md").write_text(content, encoding="utf-8")


if __name__ == "__main__":
    result = run_full_analysis()
    print(f"Analysis complete. KPIs: {json.dumps(result['kpis'], indent=2)}")
    print(f"Insights summary written -> {REPORTS_DIR / 'insights_summary.md'}")
    print(f"Web analytics JSON written -> {WEB_EXPORT_PATH}")
