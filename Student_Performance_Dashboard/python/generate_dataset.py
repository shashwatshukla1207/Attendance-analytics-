"""
Phase 1: Synthetic Dataset Generator
Generates student_marks.csv and student_attendance.csv with 120 fictional students,
realistic distributions, and controlled edge cases (duplicates, missing values,
absent exams, tied marks, invalid IDs/bounds, and low attendance) for cleaning tests.

SYNTHETIC DEMONSTRATION DATA ONLY.
"""

from __future__ import annotations

import csv
import random
from pathlib import Path
from typing import Dict, List, Tuple

from config import (
    LOW_ATTENDANCE_THRESHOLD,
    RAW_ATTENDANCE_FILE,
    RAW_DATA_DIR,
    RAW_MARKS_FILE,
    VALID_DEPARTMENTS,
    VALID_SUBJECTS,
)

FIRST_NAMES = [
    "Aarav", "Aditi", "Akash", "Ananya", "Arjun", "Bhavna", "Chirag", "Deepika",
    "Dev", "Diya", "Esha", "Farhan", "Gaurav", "Harsh", "Ishita", "Jatin",
    "Kabir", "Kajal", "Karan", "Kavya", "Lakshya", "Meera", "Mihir", "Nandini",
    "Nikhil", "Nisha", "Omkar", "Pallavi", "Pranav", "Priya", "Rahul", "Rhea",
    "Rohan", "Sanya", "Siddharth", "Sneha", "Tanvi", "Utkarsh", "Varun", "Yash",
]

LAST_NAMES = [
    "Sharma", "Verma", "Patel", "Nair", "Iyer", "Reddy", "Gupta", "Mehta",
    "Kulkarni", "Joshi", "Rao", "Das", "Bose", "Kapoor", "Malhotra", "Singh",
    "Choudhary", "Agarwal", "Desai", "Menon", "Bhat", "Saxena", "Tiwari", "Pillai",
]

EXAM_DATES = {
    "CS201": "2026-11-10",
    "CS202": "2026-11-12",
    "CS203": "2026-11-14",
    "DS204": "2026-11-16",
    "MA201": "2026-11-18",
    "EC205": "2026-11-20",
}

DEPT_SUBJECT_MAP: Dict[str, List[str]] = {
    "Computer Science": ["CS201", "CS202", "MA201"],
    "Data Science & AI": ["CS201", "DS204", "MA201"],
    "Information Technology": ["CS202", "CS203", "DS204"],
    "Electronics & Comm.": ["EC205", "MA201", "CS201"],
    "Mechanical Eng.": ["MA201", "EC205", "DS204"],
}


def preliminary_grade(total: float) -> str:
    if total >= 80:
        return "A+"
    if total >= 70:
        return "A"
    if total >= 60:
        return "B"
    if total >= 50:
        return "C"
    if total >= 40:
        return "D"
    return "F"


def generate_datasets(seed: int = 202612) -> Tuple[int, int]:
    rng = random.Random(seed)
    RAW_DATA_DIR.mkdir(parents=True, exist_ok=True)

    departments = list(VALID_DEPARTMENTS.values())
    marks_rows: List[Dict[str, str]] = []
    attendance_rows: List[Dict[str, str]] = []

    used_names = set()
    students = []
    for idx in range(1, 121):
        sid = f"STU{1000 + idx}"
        while True:
            name = f"{rng.choice(FIRST_NAMES)} {rng.choice(LAST_NAMES)}"
            if name not in used_names:
                used_names.add(name)
                break
        dept = departments[(idx - 1) % len(departments)]
        semester = 3 if idx % 2 == 1 else 4

        # Create realistic ability & attendance archetypes
        if idx <= 6:
            # Top cohort including intentional tied scores
            base_ability = 93.0 if idx <= 2 else (89.0 if idx <= 4 else 85.0)
            base_att = 95.0
        elif idx <= 22:
            # Low-attendance cohort (<75%)
            base_ability = rng.uniform(36, 68)
            base_att = rng.uniform(54, 73.5)
        elif idx <= 34:
            # Failing / borderline cohort
            base_ability = rng.uniform(24, 43)
            base_att = rng.uniform(68, 84)
        else:
            # Standard bell-curve cohort
            base_ability = rng.gauss(71, 11)
            base_att = rng.gauss(86, 6.5)

        students.append((sid, name, dept, semester, base_ability, base_att))

    for idx, (sid, name, dept, semester, base_ability, base_att) in enumerate(students, start=1):
        subjects = DEPT_SUBJECT_MAP[dept]
        for sub_idx, sub_id in enumerate(subjects):
            sub_name = VALID_SUBJECTS[sub_id]["name"]
            exam_date = EXAM_DATES[sub_id]

            # Intentional tied marks on top 6 students for deterministic tie-rank testing
            if idx in (1, 2) and sub_idx == 0:
                internal, external = 38, 56  # 94
            elif idx in (3, 4) and sub_idx == 0:
                internal, external = 36, 54  # 90
            elif idx in (5, 6) and sub_idx == 0:
                internal, external = 35, 52  # 87
            elif idx == 25 and sub_idx == 0:
                internal, external = 15, 25  # Exact 40 pass boundary
            elif idx == 26 and sub_idx == 0:
                internal, external = 14, 25  # 39 fail boundary
            else:
                target = max(18.0, min(98.0, base_ability + rng.uniform(-6, 6)))
                internal = int(round(max(4.0, min(40.0, target * 0.4 + rng.uniform(-2, 2)))))
                external = int(round(max(8.0, min(60.0, target - internal))))

            total = internal + external
            result = "Pass" if total >= 40 else "Fail"
            grade = preliminary_grade(total)

            marks_rows.append({
                "Student_ID": sid,
                "Student_Name": name,
                "Department": dept,
                "Semester": str(semester),
                "Subject_ID": sub_id,
                "Subject_Name": sub_name,
                "Internal_Marks": str(internal),
                "External_Marks": str(external),
                "Total_Marks": str(total),
                "Exam_Date": exam_date,
                "Result": result,
                "Grade": grade,
            })

            total_classes = 40 if semester == 3 else 44
            att_pct_target = max(48.0, min(100.0, base_att + rng.uniform(-4, 4)))
            # Keep exact <75% for low-attendance cohort
            if idx <= 22 and att_pct_target >= LOW_ATTENDANCE_THRESHOLD:
                att_pct_target = 71.0
            attended = int(round((att_pct_target / 100.0) * total_classes))
            attended = max(0, min(total_classes, attended))
            raw_pct = round((attended / total_classes) * 100.0, 2)

            attendance_rows.append({
                "Student_ID": sid,
                "Subject_ID": sub_id,
                "Subject_Name": sub_name,
                "Total_Classes": str(total_classes),
                "Attended_Classes": str(attended),
                "Attendance_Percentage": f"{raw_pct:.2f}",
            })

    # ------------------------------------------------------------------
    # Controlled Edge Cases for Data Cleaning & HCL Test Verification
    # ------------------------------------------------------------------
    # 1. Absent exam records (must not be silently turned into 0/Fail)
    for abs_idx in [15, 42, 78, 114, 156, 201, 245, 289]:
        marks_rows[abs_idx]["Internal_Marks"] = "ABS"
        marks_rows[abs_idx]["External_Marks"] = "ABS"
        marks_rows[abs_idx]["Total_Marks"] = "ABS"
        marks_rows[abs_idx]["Result"] = "Absent"
        marks_rows[abs_idx]["Grade"] = "ABS"

    # 2. Missing exam marks (NaN / empty strings)
    marks_rows[31]["External_Marks"] = ""
    marks_rows[31]["Total_Marks"] = ""
    marks_rows[97]["Internal_Marks"] = ""
    marks_rows[97]["Total_Marks"] = ""
    marks_rows[184]["External_Marks"] = ""
    marks_rows[184]["Total_Marks"] = ""

    # 3. Missing Student_Name (recoverable via lookup on same Student_ID)
    marks_rows[52]["Student_Name"] = ""
    marks_rows[133]["Student_Name"] = ""

    # 4. Inconsistent Student_ID formatting (lowercase / trailing space)
    marks_rows[20]["Student_ID"] = "stu1007"
    attendance_rows[20]["Student_ID"] = " stu1007 "
    marks_rows[66]["Student_ID"] = " STU1023"

    # 5. Invalid out-of-range marks (exceeding 40 internal or 60 external or negative)
    marks_rows[88]["Internal_Marks"] = "46"  # Invalid > 40
    marks_rows[88]["Total_Marks"] = "96"
    marks_rows[140]["External_Marks"] = "-4"  # Invalid negative
    marks_rows[140]["Total_Marks"] = "22"

    # 6. Invalid Subject_ID
    marks_rows.append({
        "Student_ID": "STU1050",
        "Student_Name": marks_rows[147]["Student_Name"],
        "Department": "Computer Science",
        "Semester": "4",
        "Subject_ID": "SUB999",
        "Subject_Name": "Unknown Elective",
        "Internal_Marks": "30",
        "External_Marks": "45",
        "Total_Marks": "75",
        "Exam_Date": "2026-11-22",
        "Result": "Pass",
        "Grade": "A",
    })

    # 7. Exact duplicate marks rows (5 duplicates)
    for dup_i in [3, 45, 110, 175, 230]:
        marks_rows.append(dict(marks_rows[dup_i]))

    # 8. Attendance anomalies: missing Attended_Classes, Attended > Total, Total == 0, stale %
    attendance_rows[35]["Attended_Classes"] = ""
    attendance_rows[72]["Attended_Classes"] = "48"  # > Total_Classes (44)
    attendance_rows[121]["Total_Classes"] = "0"     # Division-by-zero test
    attendance_rows[121]["Attended_Classes"] = "0"
    attendance_rows[121]["Attendance_Percentage"] = "0.00"
    attendance_rows[160]["Attendance_Percentage"] = "99.90"  # Deliberately wrong stored %

    # 9. Duplicate attendance rows (4 duplicates)
    for dup_i in [10, 62, 128, 210]:
        attendance_rows.append(dict(attendance_rows[dup_i]))

    marks_fields = [
        "Student_ID", "Student_Name", "Department", "Semester", "Subject_ID",
        "Subject_Name", "Internal_Marks", "External_Marks", "Total_Marks",
        "Exam_Date", "Result", "Grade",
    ]
    with RAW_MARKS_FILE.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=marks_fields)
        writer.writeheader()
        writer.writerows(marks_rows)

    att_fields = [
        "Student_ID", "Subject_ID", "Subject_Name", "Total_Classes",
        "Attended_Classes", "Attendance_Percentage",
    ]
    with RAW_ATTENDANCE_FILE.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=att_fields)
        writer.writeheader()
        writer.writerows(attendance_rows)

    return len(marks_rows), len(attendance_rows)


if __name__ == "__main__":
    m_count, a_count = generate_datasets()
    print(f"Generated raw marks rows: {m_count} -> {RAW_MARKS_FILE}")
    print(f"Generated raw attendance rows: {a_count} -> {RAW_ATTENDANCE_FILE}")
