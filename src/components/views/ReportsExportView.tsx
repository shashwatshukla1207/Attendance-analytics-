import { Check, Download, FileCode2, FileSpreadsheet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeStanding } from '../../data/academicData';
import { DashboardSettings, TermDataset } from '../../types/analytics';

interface ReportsExportViewProps {
  dataset: TermDataset;
  settings: DashboardSettings;
}

type ReportType =
  | 'cohort-roster'
  | 'subject-summary'
  | 'department-pass'
  | 'attendance-risk';

export function ReportsExportView({ dataset, settings }: ReportsExportViewProps) {
  const [reportType, setReportType] = useState<ReportType>('cohort-roster');
  const [exportedFormat, setExportedFormat] = useState<'csv' | 'json' | null>(null);

  const reportData = useMemo(() => {
    switch (reportType) {
      case 'subject-summary':
        return {
          title: 'Subject-wise Performance Summary',
          filename: `studentiq-subjects-${dataset.id}`,
          headers: ['Course Code', 'Subject', 'Department', 'Enrolled', 'Mean Score (%)', 'Target (%)', 'Pass Rate (%)', 'Attendance (%)'],
          rows: dataset.subjects.map((s) => [
            s.code,
            s.name,
            s.department,
            String(s.enrolledCount),
            s.averageScore.toFixed(1),
            String(s.targetBenchmark),
            s.passRate.toFixed(1),
            s.attendanceRate.toFixed(1),
          ]),
        };

      case 'department-pass':
        return {
          title: 'Department Pass Rate & Honors Audit',
          filename: `studentiq-departments-${dataset.id}`,
          headers: ['Department', 'Enrolled', 'Mean Score (%)', 'Attendance (%)', 'Pass Rate (%)', 'Honors Count', 'At-Risk Count'],
          rows: dataset.departments.map((d) => [
            d.name,
            String(d.enrolledStudents),
            d.averageScore.toFixed(1),
            d.attendanceRate.toFixed(1),
            d.passRate.toFixed(1),
            String(d.honorsCount),
            String(d.atRiskCount),
          ]),
        };

      case 'attendance-risk': {
        const flagged = dataset.students.filter(
          (s) =>
            s.attendanceRate < settings.attendanceWarningThreshold ||
            s.averageScore < settings.passingScoreThreshold
        );
        return {
          title: 'Attendance & Academic Risk Intervention Register',
          filename: `studentiq-risk-register-${dataset.id}`,
          headers: ['Student ID', 'Name', 'Department', 'Advisor', 'Attendance (%)', 'Mean Score (%)', 'Standing'],
          rows: flagged.map((s) => [
            s.id,
            s.name,
            s.department,
            s.advisor,
            s.attendanceRate.toFixed(1),
            s.averageScore.toFixed(1),
            computeStanding(
              s,
              settings.attendanceWarningThreshold,
              settings.passingScoreThreshold,
              settings.honorsScoreThreshold
            ),
          ]),
        };
      }

      case 'cohort-roster':
      default:
        return {
          title: 'Full Profiled Student Performance & Attendance Roster',
          filename: `studentiq-cohort-${dataset.id}`,
          headers: ['Student ID', 'Name', 'Department', 'Year', 'GPA', 'Mean Score (%)', 'Attendance (%)', 'Standing'],
          rows: dataset.students.map((s) => [
            s.id,
            s.name,
            s.department,
            s.year,
            s.gpa.toFixed(2),
            s.averageScore.toFixed(1),
            s.attendanceRate.toFixed(1),
            computeStanding(
              s,
              settings.attendanceWarningThreshold,
              settings.passingScoreThreshold,
              settings.honorsScoreThreshold
            ),
          ]),
        };
    }
  }, [reportType, dataset, settings]);

  const triggerDownload = (format: 'csv' | 'json') => {
    let content = '';
    let mime = '';

    if (format === 'csv') {
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      content = [
        reportData.headers.map(escape).join(','),
        ...reportData.rows.map((r) => r.map(escape).join(',')),
      ].join('\n');
      mime = 'text/csv;charset=utf-8;';
    } else {
      const objects = reportData.rows.map((row) =>
        Object.fromEntries(reportData.headers.map((h, i) => [h, row[i]]))
      );
      content = JSON.stringify(
        {
          term: dataset.label,
          generatedAt: new Date().toISOString(),
          report: reportData.title,
          records: objects,
        },
        null,
        2
      );
      mime = 'application/json;charset=utf-8;';
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${reportData.filename}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportedFormat(format);
    setTimeout(() => setExportedFormat(null), 2400);
  };

  const reportOptions: Array<{ id: ReportType; title: string; desc: string }> = [
    {
      id: 'cohort-roster',
      title: 'Student Performance & Attendance Roster',
      desc: 'Complete profiled student metrics, GPA, attendance, and calculated standing.',
    },
    {
      id: 'subject-summary',
      title: 'Subject-wise Benchmark Report',
      desc: 'Course scores, target alignment, enrollment counts, and pass percentages.',
    },
    {
      id: 'department-pass',
      title: 'Department Pass Rate Audit',
      desc: 'School-level graduation readiness, honors counts, and at-risk totals.',
    },
    {
      id: 'attendance-risk',
      title: 'Attendance & Probation Risk Register',
      desc: `Students currently below ${settings.attendanceWarningThreshold}% attendance or ${settings.passingScoreThreshold}% score.`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-[#64748B]">
            {dataset.label} · Institutional Data Exports
          </div>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-[#0F172A]">
            Reports &amp; CSV / JSON Export
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => triggerDownload('csv')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            {exportedFormat === 'csv' ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {exportedFormat === 'csv' ? 'CSV Downloaded' : 'Download CSV'}
          </button>

          <button
            type="button"
            onClick={() => triggerDownload('json')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {exportedFormat === 'json' ? (
              <Check className="h-4 w-4 text-[#059669]" />
            ) : (
              <FileCode2 className="h-4 w-4 text-[#0891B2]" />
            )}
            {exportedFormat === 'json' ? 'JSON Downloaded' : 'Export JSON'}
          </button>
        </div>
      </div>

      {/* Report Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {reportOptions.map((opt) => {
          const active = reportType === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setReportType(opt.id)}
              className={`glass-card p-5 text-left transition-all ${
                active
                  ? 'border-[#2563EB]/60 bg-blue-50/40 shadow-sm'
                  : 'hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <FileSpreadsheet
                  className={`h-4 w-4 ${active ? 'text-[#2563EB]' : 'text-[#64748B]'}`}
                />
                {active && (
                  <span className="text-[11px] font-semibold text-[#2563EB]">
                    Selected
                  </span>
                )}
              </div>
              <div className="font-heading text-sm font-bold text-[#0F172A]">
                {opt.title}
              </div>
              <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
                {opt.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Preview Table */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              {reportData.title} — Live Preview
            </h3>
            <p className="mt-0.5 text-xs text-[#475569] tabular-nums">
              {reportData.rows.length} rows ready for export · {dataset.label}
            </p>
          </div>
        </div>

        {reportData.rows.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#64748B]">
            No records match this report criteria under the active threshold settings.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-[#64748B]">
                  {reportData.headers.map((h) => (
                    <th key={h} className="py-2.5 px-3 first:pl-0 last:pr-0 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {reportData.rows.slice(0, 15).map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-2.5 px-3 first:pl-0 last:pr-0 tabular-nums ${
                          cIdx === 0 || cIdx === 1 ? 'text-[#0F172A] font-medium' : 'text-[#475569]'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {reportData.rows.length > 15 && (
              <div className="mt-3 text-xs text-[#64748B]">
                Showing first 15 rows in preview. Full {reportData.rows.length}-row dataset will be included in the downloaded file.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
