# Academic & Attendance Insights Summary

**Generated At:** 2026-11-27 08:37:50  
**Dataset:** `data/processed/cleaned_student_data.csv` (SYNTHETIC DEMONSTRATION DATA ONLY — No real student personal information is used.)

---

## 1. Executive Analytical Findings (Computed from Cleaned Dataset)

- **Total Cohort Evaluated:** **120 students** across **6 core subjects** (358 cleaned student-subject records).
- **Overall Academic Performance:** Mean score across **347 eligible graded exams** is **65.80 / 100**.
- **Pass & Fail Rates (Eligible Exams Basis):**
  - **Overall Pass Rate:** **92.51%**
  - **Overall Fail Rate:** **7.49%**
  - *Rule Note:* 8 absent (`ABS`) and 3 incomplete (`INC`) exam records are tracked separately and excluded from the eligible pass/fail denominator so absences are not misclassified as ordinary numeric failures.
- **Highest-Performing Department (Average Marks):** **Computer Science** with **69.66** mean marks and **94.29%** pass rate.
- **Best Departmental Attendance:** **Mechanical Eng.** with **82.88%** average attendance.
- **Subject with Lowest Pass Rate:** **CS202 (Database Management Systems)** at **88.89%** pass rate (mean score **65.27**).
- **Highest-Scoring Subject:** **EC205 (Digital Logic & Microprocessors)** with **67.35** mean marks.
- **Low-Attendance Cohort (< 75%):** **31 students** fall below the configured 75% threshold; **89 students** meet or exceed 75%. Institutional mean attendance is **81.79%**.

---

## 2. Association Between Attendance and Academic Performance

- **Observed Pearson Correlation (`r`):** **0.2614** across paired valid exam and attendance records.
- **Analytical Caution (Correlation vs. Causation):** A positive correlation indicates that higher attendance tends to co-occur with higher total marks in this dataset, **not** that attendance alone causes higher scores. Confounding factors such as prior preparation, study habits, and course difficulty can influence both variables simultaneously.

---

## 3. Top 10 Ranked Performers (With Tied-Rank Handling)

| Rank | Student ID | Student Name | Department | Mean Marks | Avg Attendance |
|---:|---|---|---|---:|---:|
| #1 | STU1109 | Farhan Desai | Electronics & Comm. | 93.33 | 90.83% |
| #2 | STU1001 | Esha Joshi | Computer Science | 93.00 | 70.00% |
| #3 | STU1068 | Sanya Rao | Information Technology | 92.00 | 87.88% |
| #4 | STU1002 | Kavya Bhat | Data Science & AI | 91.33 | 70.45% |
| #4 | STU1050 | Jatin Agarwal | Mechanical Eng. | 91.33 | 83.33% |
| #6 | STU1003 | Rhea Mehta | Information Technology | 91.00 | 70.00% |
| #7 | STU1075 | Sneha Pillai | Mechanical Eng. | 90.67 | 84.17% |
| #7 | STU1110 | Rohan Choudhary | Mechanical Eng. | 90.67 | 91.67% |
| #9 | STU1004 | Pranav Malhotra | Electronics & Comm. | 87.33 | 70.45% |
| #10 | STU1042 | Mihir Kapoor | Data Science & AI | 87.00 | 79.55% |

---

## 4. Low-Attendance Intervention Sample (Below 75%)

| Student ID | Student Name | Department | Attended / Total | Attendance % |
|---|---|---|---:|---:|
| STU1020 | Siddharth Tiwari | Mechanical Eng. | 72/132 | 54.55% |
| STU1010 | Esha Pillai | Mechanical Eng. | 74/132 | 56.06% |
| STU1016 | Deepika Sharma | Computer Science | 75/132 | 56.82% |
| STU1015 | Diya Iyer | Mechanical Eng. | 71/120 | 59.17% |
| STU1009 | Jatin Desai | Electronics & Comm. | 74/120 | 61.67% |
| STU1007 | Rhea Saxena | Data Science & AI | 75/120 | 62.50% |
| STU1019 | Deepika Gupta | Electronics & Comm. | 77/120 | 64.17% |
| STU1022 | Diya Pillai | Data Science & AI | 85/132 | 64.39% |
| STU1012 | Priya Singh | Data Science & AI | 57/88 | 64.77% |
| STU1021 | Utkarsh Saxena | Computer Science | 78/120 | 65.00% |
| STU1014 | Kabir Kapoor | Electronics & Comm. | 87/132 | 65.91% |
| STU1013 | Sneha Singh | Information Technology | 80/120 | 66.67% |
| STU1011 | Aarav Agarwal | Computer Science | 83/120 | 69.17% |
| STU1017 | Varun Agarwal | Data Science & AI | 83/120 | 69.17% |
| STU1069 | Akash Reddy | Electronics & Comm. | 83/120 | 69.17% |

*(Full list of all 31 low-attendance students is available in the Python report output, Oracle view `VW_LOW_ATTENDANCE_ALERT`, and the interactive dashboard.)*
