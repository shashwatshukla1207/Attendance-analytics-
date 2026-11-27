"""
Phase 3 & 4 Visualization Script
Generates static analytical charts from cleaned_student_data.csv.
Uses Matplotlib & Seaborn when installed (saving PNGs to screenshots/),
and generates clean vector SVG charts as a built-in fallback when Matplotlib
is not available in restricted environments.
"""

from __future__ import annotations

from pathlib import Path

from config import BASE_DIR
from data_analysis import run_full_analysis

try:
    import matplotlib.pyplot as plt  # type: ignore
    import seaborn as sns  # type: ignore

    HAS_MPL = True
except ImportError:
    HAS_MPL = False


SCREENSHOTS_DIR = BASE_DIR / "screenshots"


def _write_svg_bar_chart(
    out_path: Path,
    title: str,
    labels: list[str],
    values: list[float],
    color: str,
    unit: str = "%",
) -> None:
    width, height = 720, 320
    pad_l, pad_r, pad_t, pad_b = 55, 25, 50, 55
    plot_w = width - pad_l - pad_r
    plot_h = height - pad_t - pad_b
    slot = plot_w / max(1, len(labels))
    bar_w = min(48, slot * 0.56)

    bars = []
    for idx, (lbl, val) in enumerate(zip(labels, values)):
        cx = pad_l + slot * idx + slot / 2
        bh = (max(0.0, min(100.0, val)) / 100.0) * plot_h
        y = pad_t + plot_h - bh
        bars.append(
            f'<rect x="{cx - bar_w/2:.1f}" y="{y:.1f}" width="{bar_w:.1f}" height="{bh:.1f}" rx="4" fill="{color}" />'
            f'<text x="{cx:.1f}" y="{y - 8:.1f}" text-anchor="middle" fill="#F8FAFC" font-size="11" font-family="sans-serif">{val:.1f}{unit}</text>'
            f'<text x="{cx:.1f}" y="{height - 20}" text-anchor="middle" fill="#94A3B8" font-size="11" font-family="sans-serif">{lbl}</text>'
        )

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}">
  <rect width="100%" height="100%" fill="#080D1A" rx="12" />
  <text x="{pad_l}" y="30" fill="#F8FAFC" font-size="16" font-weight="bold" font-family="sans-serif">{title}</text>
  <line x1="{pad_l}" y1="{pad_t + plot_h}" x2="{width - pad_r}" y2="{pad_t + plot_h}" stroke="#334155" />
  {''.join(bars)}
</svg>
"""
    out_path.write_text(svg, encoding="utf-8")


def generate_visualizations() -> list[Path]:
    SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)
    payload = run_full_analysis()
    generated_files: list[Path] = []

    if HAS_MPL:
        sns.set_theme(style="darkgrid")

        # 1. Subject-wise Average Marks
        fig, ax = plt.subplots(figsize=(9, 4.8))
        subs = payload["subjects"]
        ax.bar([s["Subject_ID"] for s in subs], [s["Average_Marks"] for s in subs], color="#3B82F6")
        ax.set_title("Subject-wise Average Marks")
        ax.set_ylabel("Mean Score (out of 100)")
        ax.set_ylim(0, 100)
        p1 = SCREENSHOTS_DIR / "subject_average_marks.png"
        fig.tight_layout()
        fig.savefig(p1, dpi=150)
        plt.close(fig)
        generated_files.append(p1)

        # 2. Department-wise Attendance
        fig, ax = plt.subplots(figsize=(9, 4.8))
        depts = payload["departments"]
        ax.barh([d["Department"] for d in depts], [d["Average_Attendance"] for d in depts], color="#22D3EE")
        ax.set_title("Department-wise Average Attendance (%)")
        ax.set_xlim(0, 100)
        p2 = SCREENSHOTS_DIR / "department_attendance.png"
        fig.tight_layout()
        fig.savefig(p2, dpi=150)
        plt.close(fig)
        generated_files.append(p2)
    else:
        subs = payload["subjects"]
        p1 = SCREENSHOTS_DIR / "subject_average_marks.svg"
        _write_svg_bar_chart(
            p1,
            "Subject-wise Average Marks (Python Pipeline Output)",
            [s["Subject_ID"] for s in subs],
            [s["Average_Marks"] for s in subs],
            "#3B82F6",
            unit="",
        )
        generated_files.append(p1)

        depts = payload["departments"]
        p2 = SCREENSHOTS_DIR / "department_pass_rates.svg"
        _write_svg_bar_chart(
            p2,
            "Department-wise Pass Rate % (Python Pipeline Output)",
            [d["Department"][:12] for d in depts],
            [d["Pass_Rate"] for d in depts],
            "#34D399",
            unit="%",
        )
        generated_files.append(p2)

    return generated_files


if __name__ == "__main__":
    paths = generate_visualizations()
    print("Generated visualizations:", [str(p) for p in paths])
