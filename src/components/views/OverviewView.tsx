import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeStanding, DEPARTMENTS } from '../../data/academicData';
import {
  DashboardSettings,
  NavSectionId,
  StudentRecord,
  TermDataset,
  TermId,
} from '../../types/analytics';
import {
  AttendanceDistributionChart,
  DepartmentPassRateChart,
  PassFailDistributionChart,
  SubjectPerformanceChart,
} from '../Charts';
import { KpiCard } from '../KpiCard';

interface OverviewViewProps {
  dataset: TermDataset;
  selectedTerm: TermId;
  onChangeTerm: (term: TermId) => void;
  selectedDepartment: string;
  onChangeDepartment: (dept: string) => void;
  searchQuery: string;
  settings: DashboardSettings;
  loading: boolean;
  currentDateLabel: string;
  onSelectStudent: (student: StudentRecord) => void;
  onNavigateSection: (section: NavSectionId) => void;
}

export function OverviewView({
  dataset,
  selectedTerm,
  onChangeTerm,
  selectedDepartment,
  onChangeDepartment,
  searchQuery,
  settings,
  loading,
  currentDateLabel,
  onSelectStudent,
  onNavigateSection,
}: OverviewViewProps) {
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  const filteredDepartments = useMemo(() => {
    if (selectedDepartment === 'All') {
      return dataset.departments;
    }
    return dataset.departments.filter((d) => d.name === selectedDepartment);
  }, [dataset.departments, selectedDepartment]);

  const filteredSubjects = useMemo(() => {
    if (selectedDepartment === 'All') {
      return dataset.subjects;
    }
    return dataset.subjects.filter((s) => s.department === selectedDepartment);
  }, [dataset.subjects, selectedDepartment]);

  const metrics = useMemo(() => {
    const activeDepts = filteredDepartments;
    const totalStudents = activeDepts.reduce((sum, d) => sum + d.enrolledStudents, 0);
    const weightedScore =
      totalStudents > 0
        ? activeDepts.reduce((sum, d) => sum + d.averageScore * d.enrolledStudents, 0) /
          totalStudents
        : 0;
    const weightedAttendance =
      totalStudents > 0
        ? activeDepts.reduce((sum, d) => sum + d.attendanceRate * d.enrolledStudents, 0) /
          totalStudents
        : 0;
    const weightedPassRate =
      totalStudents > 0
        ? activeDepts.reduce((sum, d) => sum + d.passRate * d.enrolledStudents, 0) /
          totalStudents
        : 0;
    const honorsCount = activeDepts.reduce((sum, d) => sum + d.honorsCount, 0);

    const attShift = (settings.attendanceWarningThreshold - 75) * 0.08;
    const passShift = (settings.passingScoreThreshold - 60) * 0.1;

    const baseAtRisk = activeDepts.reduce((sum, d) => sum + d.atRiskCount, 0);
    const atRiskCount = Math.max(
      0,
      Math.round(baseAtRisk * (1 + attShift))
    );
    const adjustedPassRate = Math.min(
      99.5,
      Math.max(60, weightedPassRate - passShift * 1.4)
    );
    const failingCount = Math.max(
      0,
      Math.round(totalStudents * ((100 - adjustedPassRate) / 100))
    );
    const passingCount = Math.max(0, totalStudents - failingCount - atRiskCount);

    return {
      totalStudents,
      weightedScore,
      weightedAttendance,
      adjustedPassRate,
      honorsCount,
      atRiskCount,
      failingCount,
      passingCount,
    };
  }, [filteredDepartments, settings.attendanceWarningThreshold, settings.passingScoreThreshold]);

  const topTenStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dataset.students
      .filter((s) => {
        const deptMatch =
          selectedDepartment === 'All' || s.department === selectedDepartment;
        const searchMatch =
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q);
        return deptMatch && searchMatch;
      })
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, 10);
  }, [dataset.students, selectedDepartment, searchQuery]);

  const termButtons: Array<{ id: TermId; label: string }> = [
    { id: 'fall-2026', label: 'Fall 2026' },
    { id: 'spring-2026', label: 'Spring 2026' },
    { id: 'fall-2025', label: 'Fall 2025' },
  ];

  return (
    <div className="space-y-6">
      {/* Row 1: Title, term context & interactive filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="text-xs font-medium text-[#64748B]">
            {dataset.label} · {dataset.period} · Updated {currentDateLabel}
          </div>
          <h2 className="mt-1 font-heading text-2xl sm:text-[28px] font-bold tracking-tight text-[#0F172A] text-balance">
            Executive Performance &amp; Attendance Summary
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Term selector */}
          <div
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1"
            role="group"
            aria-label="Academic term selector"
          >
            {termButtons.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTerm(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  selectedTerm === t.id
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Department filter */}
          <select
            value={selectedDepartment}
            onChange={(e) => onChangeDepartment(e.target.value)}
            aria-label="Filter dashboard by department"
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          >
            <option value="All">All Departments (6)</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          {selectedDepartment !== 'All' && (
            <button
              type="button"
              onClick={() => onChangeDepartment('All')}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[#475569] hover:text-[#0F172A] transition-colors whitespace-nowrap"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Row 1.5: Visual Analytics Showcase Banner featuring the uploaded telemetry graphic */}
      <section className="glass-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div>
            <div className="text-xs font-semibold text-[#2563EB]">
              Institutional Telemetry Spotlight · {selectedDepartment === 'All' ? 'All 6 Schools' : selectedDepartment}
            </div>
            <h3 className="mt-1.5 font-heading text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] text-balance">
              Real-Time Cohort Intelligence Across Assessments &amp; Attendance
            </h3>
            <p className="mt-2 text-sm text-[#475569] leading-relaxed max-w-2xl">
              Monitor live departmental pass benchmarks, identify attendance-risk trajectories early, and launch advisor interventions directly from unified academic records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateSection('ai-advisor')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
            >
              Open AI Academic Advisor
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('3d-observatory')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Launch 3D Observatory
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-[240px] bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200/80 overflow-hidden">
          {!heroImgError ? (
            <img
              src="/assets/aistudio/image_f9f8d6b8.png"
              alt="Mobile academic analytics projection displaying cohort trend charts and performance metrics"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50 p-6 text-center">
              <BarChart3 className="h-9 w-9 text-[#2563EB]" />
              <div className="mt-2 text-xs font-semibold text-[#0F172A]">
                StudentIQ Mobile Telemetry
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Row 2: Seven KPI Cards */}
      <section aria-label="Key academic performance indicators">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-3">
            <KpiCard
              title="Enrolled Students"
              value={metrics.totalStudents}
              subtitle="Active degree-seeking cohort"
              trendValue={`+${dataset.cohortGrowthPct.toFixed(1)}%`}
              trendDirection="up"
              trendPositive={true}
              accent="blue"
              icon={Users}
              loading={loading}
              reducedMotion={settings.reducedMotion}
              onClick={() => onNavigateSection('student-insights')}
            />
          </div>

          <div className="xl:col-span-3">
            <KpiCard
              title="Mean Academic Score"
              value={metrics.weightedScore}
              decimals={1}
              suffix="%"
              subtitle="Weighted across core subjects"
              trendValue={`+${dataset.avgPerformanceDelta.toFixed(1)} pts`}
              trendDirection="up"
              trendPositive={true}
              accent="blue"
              icon={BookOpen}
              loading={loading}
              reducedMotion={settings.reducedMotion}
              onClick={() => onNavigateSection('academic-performance')}
            />
          </div>

          <div className="xl:col-span-3">
            <KpiCard
              title="Overall Attendance"
              value={metrics.weightedAttendance}
              decimals={1}
              suffix="%"
              subtitle="Institutional session presence"
              trendValue={`+${dataset.avgAttendanceDelta.toFixed(1)}%`}
              trendDirection="up"
              trendPositive={true}
              accent="cyan"
              icon={CalendarCheck2}
              loading={loading}
              reducedMotion={settings.reducedMotion}
              onClick={() => onNavigateSection('attendance-analytics')}
            />
          </div>

          <div className="xl:col-span-3">
            <KpiCard
              title="Overall Pass Rate"
              value={metrics.adjustedPassRate}
              decimals={1}
              suffix="%"
              subtitle={`Threshold ≥ ${settings.passingScoreThreshold}%`}
              trendValue={`+${dataset.passRateDelta.toFixed(1)}%`}
              trendDirection="up"
              trendPositive={true}
              accent="emerald"
              icon={CheckCircle2}
              loading={loading}
              reducedMotion={settings.reducedMotion}
              onClick={() => onNavigateSection('academic-performance')}
            />
          </div>

          <div className="xl:col-span-4">
            <KpiCard
              title="Distinction & Honors"
              value={metrics.honorsCount}
              subtitle={`${((metrics.honorsCount / Math.max(1, metrics.totalStudents)) * 100).toFixed(1)}% of active cohort`}
              trendValue="+8.4%"
              trendDirection="up"
              trendPositive={true}
              accent="purple"
              icon={Award}
              loading={loading}
              reducedMotion={settings.reducedMotion}
              onClick={() => onNavigateSection('top-performers')}
            />
          </div>

          <div className="xl:col-span-4">
            <KpiCard
              title="Low Attendance Watch"
              value={metrics.atRiskCount}
              subtitle={`Below ${settings.attendanceWarningThreshold}% attendance threshold`}
              trendValue="-11.2%"
              trendDirection="down"
              trendPositive={true}
              accent="amber"
              icon={AlertTriangle}
              loading={loading}
              reducedMotion={settings.reducedMotion}
              onClick={() => onNavigateSection('attendance-analytics')}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4 xl:col-span-4">
            <KpiCard
              title="Academic Probation"
              value={metrics.failingCount}
              subtitle={`${((metrics.failingCount / Math.max(1, metrics.totalStudents)) * 100).toFixed(1)}% requiring intervention`}
              trendValue="-1.9%"
              trendDirection="down"
              trendPositive={true}
              accent="red"
              icon={ShieldAlert}
              loading={loading}
              reducedMotion={settings.reducedMotion}
              onClick={() => onNavigateSection('student-insights')}
            />
          </div>
        </div>
      </section>

      {/* Row 3: Middle section */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="glass-card p-6 xl:col-span-7">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h3 className="font-heading text-base font-bold text-[#0F172A]">
                Subject-wise Performance
              </h3>
              <p className="mt-0.5 text-xs text-[#475569]">
                Mean assessment score vs. departmental benchmark across core courses
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('academic-performance')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              View Matrix
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="h-[240px] w-full rounded-xl bg-slate-100 animate-pulse" />
          ) : (
            <SubjectPerformanceChart
              subjects={filteredSubjects}
              selectedSubjectCode={selectedSubjectCode}
              onSelectSubject={setSelectedSubjectCode}
            />
          )}
        </div>

        <div className="glass-card p-6 xl:col-span-5">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h3 className="font-heading text-base font-bold text-[#0F172A]">
                Department-wise Pass Rate
              </h3>
              <p className="mt-0.5 text-xs text-[#475569]">
                Click a department to cross-filter dashboard metrics
              </p>
            </div>
            <span className="text-xs text-[#64748B] tabular-nums shrink-0">
              {dataset.departments.length} Depts
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : (
            <DepartmentPassRateChart
              departments={dataset.departments}
              selectedDepartment={selectedDepartment}
              onSelectDepartment={onChangeDepartment}
            />
          )}
        </div>
      </section>

      {/* Row 4: Bottom section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-12 gap-5">
        <div className="glass-card p-6 xl:col-span-4">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              Attendance Distribution
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Presence tiers and monthly attendance cadence
            </p>
          </div>

          {loading ? (
            <div className="h-60 rounded-xl bg-slate-100 animate-pulse" />
          ) : (
            <AttendanceDistributionChart
              bands={dataset.attendanceBands}
              monthlyTrends={dataset.monthlyTrends}
            />
          )}
        </div>

        <div className="glass-card p-6 xl:col-span-3">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              Pass / Fail Distribution
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Cohort standing at current thresholds
            </p>
          </div>

          {loading ? (
            <div className="h-60 rounded-xl bg-slate-100 animate-pulse" />
          ) : (
            <PassFailDistributionChart
              passingCount={metrics.passingCount}
              atRiskCount={metrics.atRiskCount}
              failingCount={metrics.failingCount}
              totalCount={metrics.totalStudents}
            />
          )}
        </div>

        <div className="glass-card p-6 lg:col-span-2 xl:col-span-5 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h3 className="font-heading text-base font-bold text-[#0F172A]">
                Top 10 Students
              </h3>
              <p className="mt-0.5 text-xs text-[#475569]">
                Highest composite performance &amp; attendance
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('top-performers')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              Leaderboard
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-9 rounded-lg bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : topTenStudents.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center text-xs text-[#64748B]">
              No students match the current search or department filter.
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-medium text-[#64748B]">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 px-2">Student</th>
                    <th className="py-2 px-2 text-right">Score</th>
                    <th className="py-2 px-2 text-right">Attend.</th>
                    <th className="py-2 pl-2 text-right">Standing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {topTenStudents.map((student, index) => {
                    const standing = computeStanding(
                      student,
                      settings.attendanceWarningThreshold,
                      settings.passingScoreThreshold,
                      settings.honorsScoreThreshold
                    );
                    const standingClass =
                      standing === 'Honors'
                        ? 'text-[#7C3AED]'
                        : standing === 'Good Standing'
                        ? 'text-[#059669]'
                        : standing === 'At-Risk'
                        ? 'text-[#D97706]'
                        : 'text-[#DC2626]';
                    const rowPad =
                      settings.tableDensity === 'compact' ? 'py-1.5' : 'py-2.5';

                    return (
                      <tr
                        key={student.id}
                        onClick={() => onSelectStudent(student)}
                        className="group cursor-pointer hover:bg-slate-50 transition-colors"
                      >
                        <td className={`${rowPad} pr-2 text-[#64748B] tabular-nums font-medium`}>
                          {String(index + 1).padStart(2, '0')}
                        </td>
                        <td className={`${rowPad} px-2`}>
                          <div className="font-medium text-[#0F172A] group-hover:text-[#2563EB] transition-colors truncate max-w-[140px]">
                            {student.name}
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate max-w-[140px]">
                            {student.department}
                          </div>
                        </td>
                        <td className={`${rowPad} px-2 text-right font-semibold text-[#2563EB] tabular-nums`}>
                          {student.averageScore.toFixed(1)}%
                        </td>
                        <td className={`${rowPad} px-2 text-right text-[#0891B2] tabular-nums`}>
                          {student.attendanceRate.toFixed(1)}%
                        </td>
                        <td className={`${rowPad} pl-2 text-right font-medium whitespace-nowrap ${standingClass}`}>
                          {standing}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
