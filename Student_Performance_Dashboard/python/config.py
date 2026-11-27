"""
Central configuration for Student Performance & Attendance Analytics (HCL Project 12).
All grading thresholds, attendance thresholds, and validation bounds are defined here
so business rules remain consistent across Python, Oracle SQL, and Power BI.
"""

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_DATA_DIR = BASE_DIR / "data" / "raw"
PROCESSED_DATA_DIR = BASE_DIR / "data" / "processed"
REPORTS_DIR = BASE_DIR / "reports"
WEB_EXPORT_PATH = BASE_DIR.parent / "src" / "data" / "generatedAnalytics.json"

RAW_MARKS_FILE = RAW_DATA_DIR / "student_marks.csv"
RAW_ATTENDANCE_FILE = RAW_DATA_DIR / "student_attendance.csv"
CLEANED_DATA_FILE = PROCESSED_DATA_DIR / "cleaned_student_data.csv"
QUALITY_METRICS_FILE = PROCESSED_DATA_DIR / "data_quality_metrics.json"

# Configurable Marking Bounds
MAX_INTERNAL_MARKS = 40.0
MAX_EXTERNAL_MARKS = 60.0
MAX_TOTAL_MARKS = 100.0
PASS_MARK_THRESHOLD = 40.0

# Configurable Attendance Threshold (%)
LOW_ATTENDANCE_THRESHOLD = 75.0

# Configurable Demonstration Grading Scale (Descending order of min_score)
# Absent records are handled separately and assigned Grade = 'ABS', Result = 'Absent'.
GRADING_SCALE = [
    {"grade": "A+", "min": 80.0, "max": 100.0, "label": "Distinction"},
    {"grade": "A", "min": 70.0, "max": 79.99, "label": "First Class"},
    {"grade": "B", "min": 60.0, "max": 69.99, "label": "Second Class"},
    {"grade": "C", "min": 50.0, "max": 59.99, "label": "Average"},
    {"grade": "D", "min": 40.0, "max": 49.99, "label": "Pass"},
    {"grade": "F", "min": 0.0, "max": 39.99, "label": "Fail"},
]

VALID_DEPARTMENTS = {
    "DEPT01": "Computer Science",
    "DEPT02": "Data Science & AI",
    "DEPT03": "Information Technology",
    "DEPT04": "Electronics & Comm.",
    "DEPT05": "Mechanical Eng.",
}

VALID_SUBJECTS = {
    "CS201": {"name": "Data Structures & Algorithms", "dept": "Computer Science", "credits": 4},
    "CS202": {"name": "Database Management Systems", "dept": "Computer Science", "credits": 4},
    "CS203": {"name": "Operating Systems", "dept": "Information Technology", "credits": 4},
    "DS204": {"name": "Python & Statistical Analytics", "dept": "Data Science & AI", "credits": 4},
    "MA201": {"name": "Discrete Mathematics", "dept": "Computer Science", "credits": 3},
    "EC205": {"name": "Digital Logic & Microprocessors", "dept": "Electronics & Comm.", "credits": 3},
}

DATA_SYNTHETIC_NOTE = (
    "SYNTHETIC DEMONSTRATION DATA ONLY — No real student personal information is used."
)
