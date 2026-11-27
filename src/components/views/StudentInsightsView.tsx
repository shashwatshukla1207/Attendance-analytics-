import { ArrowUpDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeStanding, DEPARTMENTS } from '../../data/academicData';
import {
  DashboardSettings,
  StudentRecord,
  StudentStanding,
  TermDataset,
} from '../../types/analytics';

interface StudentInsightsViewProps {
  dataset: TermDataset;
  selectedDepartment: string;
  onChangeDepartment: (dept: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  settings: DashboardSettings;
  onSelectStudent: (student: StudentRecord) => void;
}

type StudentSortKey = 'averageScore' | 'attendanceRate' | 'gpa' | 'name';

export function StudentInsightsView({
  dataset,
  selectedDepartment,
  onChangeDepartment,
  searchQuery,
  onSearchChange,
  settings,
  onSelectStudent,
}: StudentInsightsViewProps) {
  const [standingFilter, setStandingFilter] = useState<'All' | StudentStanding>('All');
  const [sortKey, setSortKey] = useState<StudentSortKey>('averageScore');
  const [sortAsc, setSortAsc] = useState(false);

  const enrichedStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dataset.students
      .map((s) => ({
        student: s,
        standing: computeStanding(
          s,
          settings.attendanceWarningThreshold,
          settings.passingScoreThreshold,
          settings.honorsScoreThreshold
        ),
      }))
      .filter(({ student, standing }) => {
        const deptOk =
          selectedDepartment === 'All' || student.department === selectedDepartment;
        const standingOk = standingFilter === 'All' || standing === standingFilter;
        const queryOk =
          !q ||
          student.name.toLowerCase().includes(q) ||
          student.id.toLowerCase().includes(q) ||
          student.department.toLowerCase().includes(q) ||
          student.advisor.toLowerCase().includes(q);
        return deptOk && standingOk && queryOk;
      })
      .sort((a, b) => {
        if (sortKey === 'name') {
          return sortAsc
            ? a.student.name.localeCompare(b.student.name)
            : b.student.name.localeCompare(a.student.name);
        }
        const diff = a.student[sortKey] - b.student[sortKey];
        return sortAsc ? diff : -diff;
      });
  }, [
    dataset.students,
    selectedDepartment,
    standingFilter,
    searchQuery,
    settings,
    sortKey,
    sortAsc,
  ]);

  const toggleSort = (key: StudentSortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'name');
    }
  };

  const standings: Array<'All' | StudentStanding> = [
    'All',
    'Honors',
    'Good Standing',
    'At-Risk',
    'Probation',
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="text-xs font-medium text-[#94A3B8]">
            {dataset.label} · Individual Student Diagnostic Directory
          </div>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Student Insights &amp; Academic Standing
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter by name, ID, advisor..."
              className="h-9 w-full rounded-xl border border-white/[0.08] bg-[#141519]/90 pl-8 pr-3 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <select
            value={selectedDepartment}
            onChange={(e) => onChangeDepartment(e.target.value)}
            aria-label="Filter directory by department"
            className="h-9 rounded-xl border border-white/[0.08] bg-[#141519]/90 px-3 text-xs font-medium text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="All">All Departments (6)</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interactive standing filter tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#101114]/90 p-1"
          role="group"
          aria-label="Filter by academic standing"
        >
          {standings.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStandingFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                standingFilter === st
                  ? 'bg-[#1C1E24] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <span className="text-xs text-[#64748B] tabular-nums">
          Showing {enrichedStudents.length} of {dataset.students.length} profiled records · Click any row for course diagnostics
        </span>
      </div>

      <div className="glass-card p-6">
        {enrichedStudents.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-[#F8FAFC]">
              No matching student records found
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try clearing your search query or switching standing filters.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onChangeDepartment('All');
                setStandingFilter('All');
              }}
              className="mt-4 rounded-xl bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2563EB] transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#64748B]">
                  <th className="py-2.5 pr-3">ID</th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      Student
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Advisor</th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('gpa')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      GPA
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('averageScore')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      Avg Score
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('attendanceRate')}
                      className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                    >
                      Attendance
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-2.5 pl-3 text-right">Standing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-[13px]">
                {enrichedStudents.map(({ student, standing }) => {
                  const rowPad = settings.tableDensity === 'compact' ? 'py-2' : 'py-3';
                  const standingColor =
                    standing === 'Honors'
                      ? 'text-[#A78BFA]'
                      : standing === 'Good Standing'
                      ? 'text-[#34D399]'
                      : standing === 'At-Risk'
                      ? 'text-[#F59E0B]'
                      : 'text-[#F87171]';

                  return (
                    <tr
                      key={student.id}
                      onClick={() => onSelectStudent(student)}
                      className="group cursor-pointer hover:bg-white/[0.04] transition-colors"
                    >
                      <td className={`${rowPad} pr-3 text-xs text-[#64748B] tabular-nums`}>
                        {student.id}
                      </td>
                      <td className={`${rowPad} px-3`}>
                        <div className="font-medium text-[#F8FAFC] group-hover:text-[#60A5FA] transition-colors">
                          {student.name}
                        </div>
                        <div className="text-xs text-[#64748B]">{student.year}</div>
                      </td>
                      <td className={`${rowPad} px-3 text-[#94A3B8]`}>
                        {student.department}
                      </td>
                      <td className={`${rowPad} px-3 text-xs text-[#94A3B8]`}>
                        {student.advisor}
                      </td>
                      <td className={`${rowPad} px-3 text-right font-medium text-[#F8FAFC] tabular-nums`}>
                        {student.gpa.toFixed(2)}
                      </td>
                      <td className={`${rowPad} px-3 text-right font-semibold text-[#3B82F6] tabular-nums`}>
                        {student.averageScore.toFixed(1)}%
                      </td>
                      <td className={`${rowPad} px-3 text-right font-medium text-[#22D3EE] tabular-nums`}>
                        {student.attendanceRate.toFixed(1)}%
                      </td>
                      <td className={`${rowPad} pl-3 text-right font-medium whitespace-nowrap ${standingColor}`}>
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
  );
}
