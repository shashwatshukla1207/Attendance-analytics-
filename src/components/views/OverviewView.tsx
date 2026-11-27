import {
  AlertTriangle,
  Award,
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

  // Aggregate cohort KPIs dynamically based on department filter & settings thresholds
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

    // Scale threshold sensitivity from user's Settings sliders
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
          <div className="text-xs font-medium text-[#94A3B8]">
            {dataset.label} · {dataset.period} · Updated {currentDateLabel}
          </div>
          <h2 className="mt-1 font-heading text-2xl sm:text-[28px] font-bold tracking-tight text-[#F8FAFC] text-balance">
            Executive Performance &amp; Attendance Summary
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Term selector */}
          <div
            className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[#101114]/90 p-1"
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
                    ? 'bg-[#3B82F6] text-white shadow-sm'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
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
            className="h-9 rounded-xl border border-white/[0.08] bg-[#141519]/90 px-3 text-xs font-medium text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/25"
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
              className="h-9 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Seven KPI Cards in balanced responsive grid */}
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

      {/* Row 3: Middle section — Subject-wise performance & Department-wise pass rate */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="glass-card p-6 xl:col-span-7">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h3 className="font-heading text-base font-bold text-[#F8FAFC]">
                Subject-wise Performance
              </h3>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Mean assessment score vs. departmental benchmark across core courses
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('academic-performance')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#3B82F6] hover:text-[#60A5FA] whitespace-nowrap shrink-0"
            >
              View Matrix
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="h-[240px] w-full rounded-xl bg-white/[0.03] animate-pulse" />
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
              <h3 className="font-heading text-base font-bold text-[#F8FAFC]">
                Department-wise Pass Rate
              </h3>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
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
                <div key={i} className="h-10 rounded-xl bg-white/[0.04] animate-pulse" />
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

      {/* Row 4: Bottom section — Attendance Distribution, Pass/Fail Distribution, Top 10 Students */}
      <section className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-12 gap-5">
        <div className="glass-card p-6 xl:col-span-4">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#F8FAFC]">
              Attendance Distribution
            </h3>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Presence tiers and monthly attendance cadence
            </p>
          </div>

          {loading ? (
            <div className="h-60 rounded-xl bg-white/[0.04] animate-pulse" />
          ) : (
            <AttendanceDistributionChart
              bands={dataset.attendanceBands}
              monthlyTrends={dataset.monthlyTrends}
            />
          )}
        </div>

        <div className="glass-card p-6 xl:col-span-3">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#F8FAFC]">
              Pass / Fail Distribution
            </h3>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Cohort standing at current thresholds
            </p>
          </div>

          {loading ? (
            <div className="h-60 rounded-xl bg-white/[0.04] animate-pulse" />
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
              <h3 className="font-heading text-base font-bold text-[#F8FAFC]">
                Top 10 Students
              </h3>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Highest composite performance &amp; attendance
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('top-performers')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#3B82F6] hover:text-[#60A5FA] whitespace-nowrap shrink-0"
            >
              Leaderboard
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-9 rounded-lg bg-white/[0.04] animate-pulse" />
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
                  <tr className="border-b border-white/[0.07] text-[11px] font-medium text-[#64748B]">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 px-2">Student</th>
                    <th className="py-2 px-2 text-right">Score</th>
                    <th className="py-2 px-2 text-right">Attend.</th>
                    <th className="py-2 pl-2 text-right">Standing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs">
                  {topTenStudents.map((student, index) => {
                    const standing = computeStanding(
                      student,
                      settings.attendanceWarningThreshold,
                      settings.passingScoreThreshold,
                      settings.honorsScoreThreshold
                    );
                    const standingClass =
                      standing === 'Honors'
                        ? 'text-[#A78BFA]'
                        : standing === 'Good Standing'
                        ? 'text-[#34D399]'
                        : standing === 'At-Risk'
                        ? 'text-[#F59E0B]'
                        : 'text-[#F87171]';
                    const rowPad =
                      settings.tableDensity === 'compact' ? 'py-1.5' : 'py-2.5';

                    return (
                      <tr
                        key={student.id}
                        onClick={() => onSelectStudent(student)}
                        className="group cursor-pointer hover:bg-white/[0.04] transition-colors"
                      >
                        <td className={`${rowPad} pr-2 text-[#64748B] tabular-nums font-medium`}>
                          {String(index + 1).padStart(2, '0')}
                        </td>
                        <td className={`${rowPad} px-2`}>
                          <div className="font-medium text-[#F8FAFC] group-hover:text-[#60A5FA] transition-colors truncate max-w-[140px]">
                            {student.name}
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate max-w-[140px]">
                            {student.department}
                          </div>
                        </td>
                        <td className={`${rowPad} px-2 text-right font-semibold text-[#3B82F6] tabular-nums`}>
                          {student.averageScore.toFixed(1)}%
                        </td>
                        <td className={`${rowPad} px-2 text-right text-[#22D3EE] tabular-nums`}>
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
