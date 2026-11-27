# Data Quality Report — Student Performance & Attendance Analytics

**Generated At:** 2026-11-27 08:37:50  
**Processing Engine:** `python-stdlib-csv`  
**Source Data Notice:** Synthetic demonstration dataset (`student_marks.csv`, `student_attendance.csv`). Raw files are preserved unmodified.

---

## 1. Record Volume & Integrity Summary

| Metric | Count | Notes |
|---|---:|---|
| Raw Marks Records (`student_marks.csv`) | 366 | Includes seeded duplicates and edge cases |
| Raw Attendance Records (`student_attendance.csv`) | 364 | Includes seeded duplicates and invalid bounds |
| Duplicate Marks Records Removed | 5 | Deduplicated on `(Student_ID, Subject_ID, Semester, Exam_Date)` |
| Duplicate Attendance Records Removed | 4 | Deduplicated on `(Student_ID, Subject_ID)` |
| Inconsistent `Student_ID` Values Normalized | 3 | Trimmed whitespace & uppercased |
| Missing `Student_Name` Values Recovered | 2 | Imputed deterministically from matching `Student_ID` |
| Absent Exam Records (`ABS`) Preserved | 8 | Marked `Grade = 'ABS'`, `Result = 'Absent'` (never converted to `0`) |
| Missing Marks Records Flagged | 3 | Marked `Grade = 'INC'`, `Result = 'Incomplete'` |
| Invalid `Subject_ID` Records Excluded | 1 | Logged explicitly below |
| Out-of-Range Marks Records Excluded | 2 | Exceeded `Internal [0..40]` or `External [0..60]` |
| Missing Attendance Records Flagged | 1 | Flagged `Attendance_Status = 'Missing'` |
| Invalid Attendance Bounds Flagged | 2 | Prevented division-by-zero (`Total_Classes = 0`) and `Attended > Total` |
| Stale `Attendance_Percentage` Recalculated | 1 | Recomputed using `(Attended_Classes / Total_Classes) * 100` |
| **Final Cleaned Dataset Rows** | **358** | Exported to `data/processed/cleaned_student_data.csv` |

---

## 2. Cleaning & Business Rules Applied

1. **Absent vs. Zero vs. Missing Distinction:** Absent candidates (`ABS`) are never coerced to `0` or ordinary `Fail`. Missing marks are preserved as `Incomplete` (`INC`).
2. **No Silent Deletions:** Every excluded record is logged with its exact row index and rejection reason.
3. **Division-by-Zero Protection:** Any attendance record with `Total_Classes <= 0` or `Attended_Classes > Total_Classes` yields `NULL`/`Missing` instead of `ZeroDivisionError` or `>100%`.
4. **Raw Data Immutability:** `data/raw/*.csv` remain untouched; all outputs are written to `data/processed/`.

---

## 3. Excluded & Flagged Record Audit Log

- Attendance row 73 (STU1025, MA201): Flagged invalid Total=40.0, Attended=48.0.
- Attendance row 122 (STU1041, CS202): Flagged invalid Total=0.0, Attended=0.0.
- Marks row 89 (STU1030, EC205): Excluded out-of-range marks (Internal=46.0, External=22.0).
- Marks row 141 (STU1047, MA201): Excluded out-of-range marks (Internal=27.0, External=-4.0).
- Marks row 361 (STU1050, SUB999): Excluded invalid Subject_ID.

---

## 4. Final Dataset Validation Status

**Status:** `PASSED — Ready for SQL & Power BI Ingestion`
