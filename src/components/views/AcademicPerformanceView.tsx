import { ArrowUpDown, BookOpen, CheckCircle2, Layers, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DEPARTMENTS } from '../../data/academicData';
import { DashboardSettings, TermDataset } from '../../types/analytics';
import {
  GradeDistributionChart,
  MonthlyVelocityChart,
  SubjectPerformanceChart,
} from '../Charts';
import { KpiCard } from '../KpiCard';

interface AcademicPerformanceViewProps {
  dataset: TermDataset;
  selectedDepartment: string;
  onChangeDepartment: (dept: string) => void;
  settings: DashboardSettings;
}

type SortKey = 'averageScore' | 'passRate' | 'enrolledCount' | 'deltaVsPrevTerm';

export function AcademicPerformanceView({
  dataset,
  selectedDepartment,
  onChangeDepartment,
  settings,
}: AcademicPerformanceViewProps) {
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('averageScore');
  const [sortAsc, setSortAsc] = useState(false);

  const subjects = useMemo(() => {
    const base =
      selectedDepartment === 'All'
        ? dataset.subjects
        : dataset.subjects.filter((s) => s.department === selectedDepartment);

    return [...base].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
  }, [dataset.subjects, selectedDepartment, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const avgScore =
    subjects.reduce((acc, s) => acc + s.averageScore, 0) / Math.max(1, subjects.length);
  const avgPass =
    subjects.reduce((acc, s) => acc + s.passRate, 0) / Math.max(1, subjects.length);
  const aboveTargetCount = subjects.filter(
    (s) => s.averageScore >= s.targetBenchmark
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-[#64748B]">
            {dataset.label} · Curriculum &amp; Grade Telemetry
          </div>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-[#0F172A]">
            Subject Benchmarks &amp; Grade Spectrum
          </h2>
        </div>

        <select
          value={selectedDepartment}
          onChange={(e) => onChangeDepartment(e.target.value)}
          aria-label="Filter academic performance by department"
          className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
        >
          <option value="All">All Departments (6)</option>
          {DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Mean Subject Score"
          value={avgScore}
          decimals={1}
          suffix="%"
          subtitle="Across filtered curriculum"
          trendValue={`+${dataset.avgPerformanceDelta.toFixed(1)} pts`}
          trendDirection="up"
          trendPositive={true}
          accent="blue"
          icon={BookOpen}
          reducedMotion={settings.reducedMotion}
        />
        <KpiCard
          title="Curriculum Pass Rate"
          value={avgPass}
          decimals={1}
          suffix="%"
          subtitle="Mean course completion"
          trendValue={`+${dataset.passRateDelta.toFixed(1)}%`}
          trendDirection="up"
          trendPositive={true}
          accent="emerald"
          icon={CheckCircle2}
          reducedMotion={settings.reducedMotion}
        />
        <KpiCard
          title="Courses Exceeding Target"
          value={aboveTargetCount}
          subtitle={`Out of ${subjects.length} active subjects`}
          accent="purple"
          icon={Layers}
          reducedMotion={settings.reducedMotion}
        />
        <KpiCard
          title="A+ / A Distinction Share"
          value={
            dataset.gradeDistribution
              .filter((g) => g.grade === 'A+' || g.grade === 'A')
              .reduce((sum, g) => sum + g.percentage, 0)
          }
          decimals={1}
          suffix="%"
          subtitle="Top-tier grade brackets"
          trendValue="+2.4%"
          trendDirection="up"
          trendPositive={true}
          accent="purple"
          icon={TrendingUp}
          reducedMotion={settings.reducedMotion}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="glass-card p-6 xl:col-span-7">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              Performance vs. Attendance Trajectory
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              6-month correlation between session attendance and assessment averages
            </p>
          </div>
          <MonthlyVelocityChart trends={dataset.monthlyTrends} />
        </div>

        <div className="glass-card p-6 xl:col-span-5">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              Cohort Grade Distribution
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Full institution grade bracket breakdown ({dataset.label})
            </p>
          </div>
          <GradeDistributionChart grades={dataset.gradeDistribution} />
        </div>
      </div>

      <div className="glass-card p-6">
        <div className="mb-4">
          <h3 className="font-heading text-base font-bold text-[#0F172A]">
            Subject-wise Assessment Chart
          </h3>
          <p className="mt-0.5 text-xs text-[#475569]">
            Select any subject bar to highlight course benchmark alignment
          </p>
        </div>
        <SubjectPerformanceChart
          subjects={subjects}
          selectedSubjectCode={selectedSubjectCode}
          onSelectSubject={setSelectedSubjectCode}
        />
      </div>

      <div className="glass-card p-6">
        <div className="mb-4">
          <h3 className="font-heading text-base font-bold text-[#0F172A]">
            Subject Performance Matrix
          </h3>
          <p className="mt-0.5 text-xs text-[#475569]">
            Click column headers to sort by score, pass rate, enrollment, or term delta
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-[#64748B]">
                <th className="py-2.5 pr-3">Course</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('enrolledCount')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                  >
                    Enrolled
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('averageScore')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                  >
                    Mean Score
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">Target</th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('passRate')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                  >
                    Pass Rate
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pl-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('deltaVsPrevTerm')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                  >
                    Term Delta
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {subjects.map((subj) => {
                const rowPad = settings.tableDensity === 'compact' ? 'py-2' : 'py-3';
                const meetsTarget = subj.averageScore >= subj.targetBenchmark;
                return (
                  <tr
                    key={subj.code}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className={`${rowPad} pr-3`}>
                      <div className="font-medium text-[#0F172A]">{subj.name}</div>
                      <div className="text-xs text-[#64748B] tabular-nums">{subj.code}</div>
                    </td>
                    <td className={`${rowPad} px-3 text-[#475569]`}>{subj.department}</td>
                    <td className={`${rowPad} px-3 text-right text-[#0F172A] tabular-nums`}>
                      {subj.enrolledCount}
                    </td>
                    <td
                      className={`${rowPad} px-3 text-right font-semibold tabular-nums ${
                        meetsTarget ? 'text-[#2563EB]' : 'text-[#D97706]'
                      }`}
                    >
                      {subj.averageScore.toFixed(1)}%
                    </td>
                    <td className={`${rowPad} px-3 text-right text-[#64748B] tabular-nums`}>
                      {subj.targetBenchmark}%
                    </td>
                    <td className={`${rowPad} px-3 text-right font-medium text-[#059669] tabular-nums`}>
                      {subj.passRate.toFixed(1)}%
                    </td>
                    <td
                      className={`${rowPad} pl-3 text-right font-medium tabular-nums ${
                        subj.deltaVsPrevTerm >= 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                      }`}
                    >
                      {subj.deltaVsPrevTerm >= 0 ? '+' : ''}
                      {subj.deltaVsPrevTerm.toFixed(1)} pts
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
