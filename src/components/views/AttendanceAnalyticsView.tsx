import { AlertTriangle, CalendarCheck2, CheckCircle, Clock } from 'lucide-react';
import { useMemo } from 'react';
import { computeStanding, DEPARTMENTS } from '../../data/academicData';
import {
  DashboardSettings,
  StudentRecord,
  TermDataset,
} from '../../types/analytics';
import { AttendanceDistributionChart, MonthlyVelocityChart } from '../Charts';
import { KpiCard } from '../KpiCard';

interface AttendanceAnalyticsViewProps {
  dataset: TermDataset;
  selectedDepartment: string;
  onChangeDepartment: (dept: string) => void;
  settings: DashboardSettings;
  onSelectStudent: (student: StudentRecord) => void;
}

export function AttendanceAnalyticsView({
  dataset,
  selectedDepartment,
  onChangeDepartment,
  settings,
  onSelectStudent,
}: AttendanceAnalyticsViewProps) {
  const departments = useMemo(() => {
    if (selectedDepartment === 'All') {
      return dataset.departments;
    }
    return dataset.departments.filter((d) => d.name === selectedDepartment);
  }, [dataset.departments, selectedDepartment]);

  const avgAttendance =
    departments.reduce((sum, d) => sum + d.attendanceRate * d.enrolledStudents, 0) /
    Math.max(
      1,
      departments.reduce((sum, d) => sum + d.enrolledStudents, 0)
    );

  const watchlistStudents = useMemo(() => {
    return dataset.students
      .filter((s) => {
        const deptOk =
          selectedDepartment === 'All' || s.department === selectedDepartment;
        return deptOk && s.attendanceRate < settings.attendanceWarningThreshold + 5;
      })
      .sort((a, b) => a.attendanceRate - b.attendanceRate);
  }, [dataset.students, selectedDepartment, settings.attendanceWarningThreshold]);

  const exemplaryCount = dataset.attendanceBands[0]?.count ?? 0;
  const belowThresholdCount = dataset.attendanceBands[3]?.count ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-[#64748B]">
            {dataset.label} · Presence Telemetry &amp; Intervention Thresholds
          </div>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-[#0F172A]">
            Institutional Attendance Analytics
          </h2>
        </div>

        <select
          value={selectedDepartment}
          onChange={(e) => onChangeDepartment(e.target.value)}
          aria-label="Filter attendance analytics by department"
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
          title="Mean Attendance Rate"
          value={avgAttendance}
          decimals={1}
          suffix="%"
          subtitle="Weighted across active sessions"
          trendValue={`+${dataset.avgAttendanceDelta.toFixed(1)}%`}
          trendDirection="up"
          trendPositive={true}
          accent="cyan"
          icon={CalendarCheck2}
          reducedMotion={settings.reducedMotion}
        />
        <KpiCard
          title="Exemplary Cohort (95%+)"
          value={exemplaryCount}
          subtitle="Consistent full-term presence"
          trendValue="+4.8%"
          trendDirection="up"
          trendPositive={true}
          accent="emerald"
          icon={CheckCircle}
          reducedMotion={settings.reducedMotion}
        />
        <KpiCard
          title="Active Threshold"
          value={settings.attendanceWarningThreshold}
          suffix="%"
          subtitle="Configurable warning trigger"
          accent="blue"
          icon={Clock}
          reducedMotion={settings.reducedMotion}
        />
        <KpiCard
          title="Below Warning Line"
          value={belowThresholdCount}
          subtitle="Flagged for advisor outreach"
          trendValue="-9.4%"
          trendDirection="down"
          trendPositive={true}
          accent="amber"
          icon={AlertTriangle}
          reducedMotion={settings.reducedMotion}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="glass-card p-6 xl:col-span-5">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              Attendance Tier Distribution
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Cohort share across 4 attendance bands
            </p>
          </div>
          <AttendanceDistributionChart
            bands={dataset.attendanceBands}
            monthlyTrends={dataset.monthlyTrends}
          />
        </div>

        <div className="glass-card p-6 xl:col-span-7">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              Department Attendance Comparison
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Departmental presence rates alongside mean academic score
            </p>
          </div>

          <div className="space-y-3.5">
            {dataset.departments.map((dept) => (
              <div
                key={dept.name}
                className="rounded-xl bg-slate-50/90 px-4 py-3 border border-slate-200/75"
              >
                <div className="flex items-center justify-between gap-3 mb-2 text-xs">
                  <div>
                    <span className="font-medium text-[#0F172A]">{dept.name}</span>
                    <span className="ml-2 text-[#64748B] tabular-nums">
                      ({dept.enrolledStudents} students)
                    </span>
                  </div>
                  <div className="tabular-nums">
                    <span className="text-[#475569] mr-3">
                      Score {dept.averageScore.toFixed(1)}%
                    </span>
                    <span className="font-semibold text-[#0891B2]">
                      {dept.attendanceRate.toFixed(1)}% Att.
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0891B2] transition-all duration-300"
                    style={{ width: `${dept.attendanceRate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="glass-card p-6 xl:col-span-5">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              Monthly Attendance &amp; Score Velocity
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Co-movement over the 6-month observation window
            </p>
          </div>
          <MonthlyVelocityChart trends={dataset.monthlyTrends} />
        </div>

        <div className="glass-card p-6 xl:col-span-7">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="font-heading text-base font-bold text-[#0F172A]">
                Attendance Intervention Watchlist
              </h3>
              <p className="mt-0.5 text-xs text-[#475569]">
                Students near or below the {settings.attendanceWarningThreshold}% attendance threshold
              </p>
            </div>
            <span className="text-xs font-semibold text-[#D97706] tabular-nums shrink-0">
              {watchlistStudents.length} flagged
            </span>
          </div>

          {watchlistStudents.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#64748B]">
              No students fall below the current threshold in this department.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-[#64748B]">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 px-3">Department</th>
                    <th className="py-2 px-3 text-right">Attendance</th>
                    <th className="py-2 px-3 text-right">Score</th>
                    <th className="py-2 pl-3 text-right">Standing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {watchlistStudents.map((student) => {
                    const standing = computeStanding(
                      student,
                      settings.attendanceWarningThreshold,
                      settings.passingScoreThreshold,
                      settings.honorsScoreThreshold
                    );
                    const isCritical =
                      student.attendanceRate < settings.attendanceWarningThreshold;

                    return (
                      <tr
                        key={student.id}
                        onClick={() => onSelectStudent(student)}
                        className="cursor-pointer hover:bg-slate-50 transition-colors"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-[#0F172A]">{student.name}</div>
                          <div className="text-[11px] text-[#64748B] tabular-nums">
                            {student.id}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-[#475569]">{student.department}</td>
                        <td
                          className={`py-2.5 px-3 text-right font-semibold tabular-nums ${
                            isCritical ? 'text-[#DC2626]' : 'text-[#D97706]'
                          }`}
                        >
                          {student.attendanceRate.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#0F172A] tabular-nums">
                          {student.averageScore.toFixed(1)}%
                        </td>
                        <td
                          className={`py-2.5 pl-3 text-right font-medium ${
                            standing === 'Probation'
                              ? 'text-[#DC2626]'
                              : standing === 'At-Risk'
                              ? 'text-[#D97706]'
                              : 'text-[#059669]'
                          }`}
                        >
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
      </div>
    </div>
  );
}
