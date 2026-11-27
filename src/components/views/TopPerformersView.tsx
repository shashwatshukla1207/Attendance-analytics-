import { Award, Medal, Star } from 'lucide-react';
import { useMemo } from 'react';
import { DEPARTMENTS } from '../../data/academicData';
import { DashboardSettings, StudentRecord, TermDataset } from '../../types/analytics';
import { KpiCard } from '../KpiCard';

interface TopPerformersViewProps {
  dataset: TermDataset;
  selectedDepartment: string;
  onChangeDepartment: (dept: string) => void;
  settings: DashboardSettings;
  onSelectStudent: (student: StudentRecord) => void;
}

export function TopPerformersView({
  dataset,
  selectedDepartment,
  onChangeDepartment,
  settings,
  onSelectStudent,
}: TopPerformersViewProps) {
  const rankedStudents = useMemo(() => {
    return dataset.students
      .filter(
        (s) => selectedDepartment === 'All' || s.department === selectedDepartment
      )
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, 12);
  }, [dataset.students, selectedDepartment]);

  const topThree = rankedStudents.slice(0, 3);
  const valedictorians = useMemo(() => {
    return DEPARTMENTS.map((dept) => {
      const top = dataset.students
        .filter((s) => s.department === dept)
        .sort((a, b) => b.averageScore - a.averageScore)[0];
      return { dept, student: top };
    }).filter((entry) => Boolean(entry.student));
  }, [dataset.students]);

  const totalHonors = dataset.departments.reduce((s, d) => s + d.honorsCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-[#64748B]">
            {dataset.label} · Dean’s List &amp; Departmental Valedictorians
          </div>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-[#0F172A]">
            Top Performers &amp; Distinction Scholars
          </h2>
        </div>

        <select
          value={selectedDepartment}
          onChange={(e) => onChangeDepartment(e.target.value)}
          aria-label="Filter top performers by department"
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Honors Cohort"
          value={totalHonors}
          subtitle={`Score ≥ ${settings.honorsScoreThreshold}% & Attendance ≥ 90%`}
          trendValue="+8.4%"
          trendDirection="up"
          trendPositive={true}
          accent="purple"
          icon={Award}
          reducedMotion={settings.reducedMotion}
        />
        <KpiCard
          title="Highest Mean Score"
          value={rankedStudents[0]?.averageScore ?? 0}
          decimals={1}
          suffix="%"
          subtitle={rankedStudents[0]?.name ?? 'No selection'}
          accent="blue"
          icon={Star}
          reducedMotion={settings.reducedMotion}
        />
        <KpiCard
          title="Top 10 Mean Attendance"
          value={
            rankedStudents
              .slice(0, 10)
              .reduce((sum, s) => sum + s.attendanceRate, 0) /
            Math.max(1, Math.min(10, rankedStudents.length))
          }
          decimals={1}
          suffix="%"
          subtitle="Correlation with academic honors"
          accent="cyan"
          icon={Medal}
          reducedMotion={settings.reducedMotion}
        />
      </div>

      {/* Top 3 Podium Spotlight */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topThree.map((student, idx) => {
          const rankLabel = idx === 0 ? 'Rank 01 · Institutional Leader' : `Rank 0${idx + 1} · Dean’s Honors`;
          const accentText =
            idx === 0
              ? 'text-[#2563EB]'
              : idx === 1
              ? 'text-[#7C3AED]'
              : 'text-[#0891B2]';

          return (
            <button
              key={student.id}
              type="button"
              onClick={() => onSelectStudent(student)}
              className="glass-card glass-card-interactive p-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <div className={`text-xs font-semibold ${accentText}`}>
                {rankLabel}
              </div>
              <div className="mt-2 font-heading text-lg font-bold text-[#0F172A]">
                {student.name}
              </div>
              <div className="text-xs text-[#475569]">
                {student.department} · {student.year}
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-200 grid grid-cols-3 gap-2 tabular-nums">
                <div>
                  <div className="text-[11px] text-[#64748B]">Score</div>
                  <div className="text-sm font-bold text-[#2563EB]">
                    {student.averageScore.toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">GPA</div>
                  <div className="text-sm font-bold text-[#0F172A]">
                    {student.gpa.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">Attend.</div>
                  <div className="text-sm font-bold text-[#0891B2]">
                    {student.attendanceRate.toFixed(1)}%
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Leaderboard & Department Valedictorians */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="glass-card p-6 xl:col-span-8">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              Top Scholars Leaderboard
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Click any student to open their subject-by-subject profile
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-[#64748B]">
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 px-3">Student</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3 text-right">GPA</th>
                  <th className="py-2 px-3 text-right">Score</th>
                  <th className="py-2 px-3 text-right">Attendance</th>
                  <th className="py-2 pl-3 text-right">Term Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {rankedStudents.map((student, idx) => (
                  <tr
                    key={student.id}
                    onClick={() => onSelectStudent(student)}
                    className="cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-2.5 pr-3 text-xs font-semibold text-[#475569] tabular-nums">
                      #{String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-[#0F172A]">{student.name}</div>
                      <div className="text-xs text-[#64748B] tabular-nums">{student.id}</div>
                    </td>
                    <td className="py-2.5 px-3 text-[#475569]">{student.department}</td>
                    <td className="py-2.5 px-3 text-right text-[#0F172A] tabular-nums">
                      {student.gpa.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#2563EB] tabular-nums">
                      {student.averageScore.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#0891B2] tabular-nums">
                      {student.attendanceRate.toFixed(1)}%
                    </td>
                    <td className="py-2.5 pl-3 text-right font-medium text-[#059669] tabular-nums">
                      +{student.trendDelta.toFixed(1)} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card p-6 xl:col-span-4">
          <div className="mb-4">
            <h3 className="font-heading text-base font-bold text-[#0F172A]">
              Department Leaders
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Highest-ranked student in each academic school
            </p>
          </div>
          <div className="space-y-3">
            {valedictorians.map(({ dept, student }) => (
              <button
                key={dept}
                type="button"
                onClick={() => onSelectStudent(student)}
                className="w-full rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/70 px-3.5 py-3 text-left transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#7C3AED] font-medium">{dept}</span>
                  <span className="text-xs font-semibold text-[#2563EB] tabular-nums">
                    {student.averageScore.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">
                    {student.name}
                  </span>
                  <span className="text-xs text-[#64748B] tabular-nums">
                    GPA {student.gpa.toFixed(2)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
