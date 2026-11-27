import { useState } from 'react';
import {
  AttendanceBand,
  DepartmentMetric,
  GradeBucket,
  MonthlyTrendPoint,
  SubjectMetric,
} from '../types/analytics';

interface SubjectPerformanceChartProps {
  subjects: SubjectMetric[];
  selectedSubjectCode: string | null;
  onSelectSubject?: (code: string | null) => void;
}

export function SubjectPerformanceChart({
  subjects,
  selectedSubjectCode,
  onSelectSubject,
}: SubjectPerformanceChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (subjects.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-[#64748B]">
        No subject metrics match the active filter.
      </div>
    );
  }

  const chartHeight = 220;
  const chartWidth = 640;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 38;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;
  const minVal = 60;
  const maxVal = 100;

  const yFor = (val: number) => {
    const ratio = (val - minVal) / (maxVal - minVal);
    return padTop + plotHeight - Math.max(0, Math.min(1, ratio)) * plotHeight;
  };

  const slotWidth = plotWidth / subjects.length;
  const barWidth = Math.min(34, slotWidth * 0.52);

  const activeItem =
    hoveredIdx !== null
      ? subjects[hoveredIdx]
      : subjects.find((s) => s.code === selectedSubjectCode) ?? null;

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#3B82F6]" />
            Mean Assessment Score
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 border-t border-dashed border-[#22D3EE]" />
            Target Benchmark
          </span>
        </div>
        {activeItem ? (
          <div className="tabular-nums text-[#F8FAFC]">
            <span className="text-[#94A3B8] mr-1.5">{activeItem.code}:</span>
            <span className="font-semibold text-[#3B82F6]">{activeItem.averageScore.toFixed(1)}%</span>
            <span className="text-[#64748B] mx-1.5">·</span>
            <span className="text-[#94A3B8]">Target {activeItem.targetBenchmark}%</span>
            <span className="text-[#64748B] mx-1.5">·</span>
            <span className="text-[#34D399]">{activeItem.passRate.toFixed(1)}% Pass</span>
          </div>
        ) : (
          <span className="text-[#64748B]">Hover or click a bar to inspect</span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full min-w-[460px] h-[230px]"
          role="img"
          aria-label="Subject-wise average performance chart"
        >
          <defs>
            <linearGradient id="subjBarBlue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.82" />
            </linearGradient>
            <linearGradient id="subjBarActive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>

          {[60, 70, 80, 90, 100].map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - padRight}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray={tick === 60 ? undefined : '3 4'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10.5"
                  className="tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {subjects.map((subj, idx) => {
            const centerX = padLeft + slotWidth * idx + slotWidth / 2;
            const barX = centerX - barWidth / 2;
            const topY = yFor(subj.averageScore);
            const baseY = yFor(minVal);
            const height = Math.max(4, baseY - topY);
            const targetY = yFor(subj.targetBenchmark);
            const isHovered = hoveredIdx === idx;
            const isSelected = selectedSubjectCode === subj.code;

            return (
              <g
                key={subj.code}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() =>
                  onSelectSubject?.(isSelected ? null : subj.code)
                }
              >
                {/* Hover hit zone */}
                <rect
                  x={padLeft + slotWidth * idx}
                  y={padTop}
                  width={slotWidth}
                  height={plotHeight}
                  fill={isHovered || isSelected ? 'rgba(59,130,246,0.06)' : 'transparent'}
                  rx="6"
                />
                <rect
                  x={barX}
                  y={topY}
                  width={barWidth}
                  height={height}
                  rx="6"
                  fill={isHovered || isSelected ? 'url(#subjBarActive)' : 'url(#subjBarBlue)'}
                  opacity={
                    selectedSubjectCode && !isSelected && !isHovered ? 0.45 : 1
                  }
                />
                {/* Benchmark marker line per subject */}
                <line
                  x1={barX - 4}
                  y1={targetY}
                  x2={barX + barWidth + 4}
                  y2={targetY}
                  stroke="#22D3EE"
                  strokeWidth="1.5"
                  strokeDasharray="3 2"
                />
                {/* Value label above bar on hover or selection */}
                {(isHovered || isSelected) && (
                  <text
                    x={centerX}
                    y={topY - 7}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="11"
                    fontWeight="600"
                    className="tabular-nums"
                  >
                    {subj.averageScore.toFixed(1)}%
                  </text>
                )}
                <text
                  x={centerX}
                  y={chartHeight - 16}
                  textAnchor="middle"
                  fill={isHovered || isSelected ? '#F8FAFC' : '#94A3B8'}
                  fontSize="11"
                  fontWeight={isSelected ? '600' : '500'}
                >
                  {subj.code}
                </text>
                <text
                  x={centerX}
                  y={chartHeight - 4}
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize="9.5"
                >
                  {subj.name.length > 13 ? `${subj.name.slice(0, 12)}…` : subj.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface DepartmentPassRateChartProps {
  departments: DepartmentMetric[];
  selectedDepartment: string;
  onSelectDepartment?: (dept: string) => void;
}

export function DepartmentPassRateChart({
  departments,
  selectedDepartment,
  onSelectDepartment,
}: DepartmentPassRateChartProps) {
  const [hoveredDept, setHoveredDept] = useState<string | null>(null);

  return (
    <div className="space-y-3.5">
      {departments.map((dept) => {
        const isSelected = selectedDepartment === dept.name;
        const isHovered = hoveredDept === dept.name;
        const isDimmed = selectedDepartment !== 'All' && !isSelected;
        const barColor =
          dept.passRate >= 93
            ? '#34D399'
            : dept.passRate >= 90
            ? '#3B82F6'
            : '#F59E0B';

        return (
          <button
            key={dept.name}
            type="button"
            onMouseEnter={() => setHoveredDept(dept.name)}
            onMouseLeave={() => setHoveredDept(null)}
            onClick={() =>
              onSelectDepartment?.(isSelected ? 'All' : dept.name)
            }
            className={`w-full text-left rounded-xl px-3 py-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              isSelected || isHovered ? 'bg-white/[0.04]' : 'hover:bg-white/[0.025]'
            } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
          >
            <div className="flex items-center justify-between gap-3 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[13px] font-medium text-[#F8FAFC] truncate">
                  {dept.name}
                </span>
                <span className="text-xs text-[#64748B] tabular-nums shrink-0">
                  {dept.enrolledStudents} students
                </span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                <span
                  className={`text-xs font-medium ${
                    dept.deltaPassRate >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                  }`}
                >
                  {dept.deltaPassRate >= 0 ? '+' : ''}
                  {dept.deltaPassRate.toFixed(1)}%
                </span>
                <span className="text-sm font-semibold text-[#F8FAFC] w-12 text-right">
                  {dept.passRate.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(0, dept.passRate))}%`,
                  backgroundColor: barColor,
                }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}

interface AttendanceDistributionChartProps {
  bands: AttendanceBand[];
  monthlyTrends: MonthlyTrendPoint[];
}

export function AttendanceDistributionChart({
  bands,
  monthlyTrends,
}: AttendanceDistributionChartProps) {
  const [mode, setMode] = useState<'bands' | 'velocity'>('bands');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const colorForCategory = (cat: AttendanceBand['category']) => {
    switch (cat) {
      case 'optimal':
        return '#22D3EE';
      case 'steady':
        return '#3B82F6';
      case 'watch':
        return '#F59E0B';
      case 'critical':
        return '#F87171';
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="text-xs text-[#64748B]">
          {mode === 'bands' ? 'Cohort share by attendance tier' : '6-month institutional attendance'}
        </span>
        <div className="inline-flex items-center rounded-lg bg-[#09090B]/85 p-0.5 border border-white/[0.07]">
          <button
            type="button"
            onClick={() => setMode('bands')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'bands'
                ? 'bg-[#1C1E24] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Distribution
          </button>
          <button
            type="button"
            onClick={() => setMode('velocity')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'velocity'
                ? 'bg-[#1C1E24] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Monthly Trend
          </button>
        </div>
      </div>

      {mode === 'bands' ? (
        <div className="space-y-4">
          {/* Segmented overview bar */}
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.05]">
            {bands.map((band, idx) => (
              <div
                key={band.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{
                  width: `${band.percentage}%`,
                  backgroundColor: colorForCategory(band.category),
                  opacity: hoveredIdx !== null && hoveredIdx !== idx ? 0.45 : 1,
                }}
                className="h-full transition-opacity duration-150 cursor-pointer"
                title={`${band.label} (${band.range}): ${band.count} students (${band.percentage}%)`}
              />
            ))}
          </div>

          <div className="space-y-2.5">
            {bands.map((band, idx) => {
              const color = colorForCategory(band.category);
              const isHighlighted = hoveredIdx === idx;
              return (
                <div
                  key={band.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors ${
                    isHighlighted ? 'bg-white/[0.05]' : 'bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#F8FAFC] truncate">
                        {band.label}
                      </div>
                      <div className="text-[11px] text-[#64748B] tabular-nums">
                        {band.range}
                      </div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="text-[13px] font-semibold text-[#F8FAFC]">
                      {band.percentage.toFixed(1)}%
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">
                      {band.count.toLocaleString()} students
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="pt-1">
          <svg
            viewBox="0 0 360 190"
            className="w-full h-[196px]"
            role="img"
            aria-label="Monthly attendance velocity"
          >
            <defs>
              <linearGradient id="cyanAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {[85, 88, 91, 94].map((tick) => {
              const y = 152 - ((tick - 84) / 12) * 124;
              return (
                <g key={tick}>
                  <line
                    x1="34"
                    y1={y}
                    x2="346"
                    y2={y}
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="3 4"
                  />
                  <text
                    x="28"
                    y={y + 3.5}
                    textAnchor="end"
                    fill="#64748B"
                    fontSize="10"
                    className="tabular-nums"
                  >
                    {tick}%
                  </text>
                </g>
              );
            })}
            {(() => {
              const coords = monthlyTrends.map((pt, idx) => {
                const x = 44 + (idx * (340 - 44)) / Math.max(1, monthlyTrends.length - 1);
                const y = 152 - ((pt.attendanceAvg - 84) / 12) * 124;
                return { x, y, pt };
              });
              const linePath = coords
                .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
                .join(' ');
              const areaPath = `${linePath} L ${coords[coords.length - 1].x} 152 L ${coords[0].x} 152 Z`;

              return (
                <>
                  <path d={areaPath} fill="url(#cyanAreaFill)" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {coords.map((c, idx) => (
                    <g key={c.pt.month}>
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={hoveredIdx === idx ? 5 : 3.5}
                        fill="#09090B"
                        stroke="#22D3EE"
                        strokeWidth="2"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      />
                      <text
                        x={c.x}
                        y={c.y - 10}
                        textAnchor="middle"
                        fill={hoveredIdx === idx ? '#F8FAFC' : '#94A3B8'}
                        fontSize="10"
                        className="tabular-nums"
                      >
                        {c.pt.attendanceAvg.toFixed(1)}%
                      </text>
                      <text
                        x={c.x}
                        y="174"
                        textAnchor="middle"
                        fill="#64748B"
                        fontSize="10.5"
                      >
                        {c.pt.month}
                      </text>
                    </g>
                  ))}
                </>
              );
            })()}
          </svg>
        </div>
      )}
    </div>
  );
}

interface PassFailDistributionChartProps {
  passingCount: number;
  atRiskCount: number;
  failingCount: number;
  totalCount: number;
}

export function PassFailDistributionChart({
  passingCount,
  atRiskCount,
  failingCount,
  totalCount,
}: PassFailDistributionChartProps) {
  const [hoveredKey, setHoveredKey] = useState<'pass' | 'risk' | 'fail' | null>(null);

  const safeTotal = Math.max(1, totalCount);
  const segments = [
    {
      key: 'pass' as const,
      label: 'Passing Standing',
      count: passingCount,
      pct: (passingCount / safeTotal) * 100,
      color: '#34D399',
    },
    {
      key: 'risk' as const,
      label: 'Attendance Watch',
      count: atRiskCount,
      pct: (atRiskCount / safeTotal) * 100,
      color: '#F59E0B',
    },
    {
      key: 'fail' as const,
      label: 'Academic Probation',
      count: failingCount,
      pct: (failingCount / safeTotal) * 100,
      color: '#F87171',
    },
  ];

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const activeSegment = segments.find((s) => s.key === hoveredKey) ?? segments[0];

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-44 w-44 flex items-center justify-center my-1">
        <svg viewBox="0 0 160 160" className="h-44 w-44 -rotate-90" role="img" aria-label="Pass and fail distribution donut chart">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="16"
          />
          {segments.map((seg) => {
            const dashLength = (seg.pct / 100) * circumference;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += dashLength;
            const isActive = hoveredKey === seg.key;

            return (
              <circle
                key={seg.key}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isActive ? 19 : 16}
                strokeDasharray={`${Math.max(0, dashLength - 2)} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
                className="transition-all duration-200 cursor-pointer"
                opacity={hoveredKey && !isActive ? 0.45 : 1}
                onMouseEnter={() => setHoveredKey(seg.key)}
                onMouseLeave={() => setHoveredKey(null)}
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="font-heading text-2xl font-bold text-[#F8FAFC] tabular-nums">
            {activeSegment.pct.toFixed(1)}%
          </span>
          <span className="text-[11px] font-medium text-[#94A3B8] leading-tight mt-0.5">
            {activeSegment.label}
          </span>
        </div>
      </div>

      <div className="mt-3 w-full space-y-2">
        {segments.map((seg) => (
          <div
            key={seg.key}
            onMouseEnter={() => setHoveredKey(seg.key)}
            onMouseLeave={() => setHoveredKey(null)}
            className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors cursor-default ${
              hoveredKey === seg.key ? 'bg-white/[0.05]' : 'bg-white/[0.02]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-[#F8FAFC] font-medium">{seg.label}</span>
            </div>
            <div className="tabular-nums text-[#94A3B8]">
              <span className="font-semibold text-[#F8FAFC] mr-1.5">
                {seg.count.toLocaleString()}
              </span>
              ({seg.pct.toFixed(1)}%)
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GradeDistributionChart({ grades }: { grades: GradeBucket[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxPct = Math.max(...grades.map((g) => g.percentage), 25);

  return (
    <div className="space-y-3">
      {grades.map((bucket, idx) => {
        const isFail = bucket.grade === 'F';
        const barColor = isFail ? '#F87171' : '#A78BFA';
        const isHovered = hoveredIdx === idx;
        return (
          <div
            key={bucket.grade}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`rounded-xl px-3 py-2 transition-colors ${
              isHovered ? 'bg-white/[0.04]' : ''
            }`}
          >
            <div className="flex items-center justify-between text-xs mb-1.5">
              <div className="flex items-center gap-2.5">
                <span className="font-heading font-bold text-sm text-[#F8FAFC] w-6">
                  {bucket.grade}
                </span>
                <span className="text-[#64748B] tabular-nums">{bucket.range}%</span>
              </div>
              <div className="tabular-nums">
                <span className="font-semibold text-[#F8FAFC] mr-2">
                  {bucket.count.toLocaleString()}
                </span>
                <span className="text-[#94A3B8]">{bucket.percentage.toFixed(1)}%</span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${(bucket.percentage / maxPct) * 100}%`,
                  backgroundColor: barColor,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function MonthlyVelocityChart({ trends }: { trends: MonthlyTrendPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 560;
  const height = 220;
  const padLeft = 38;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const minVal = 75;
  const maxVal = 98;

  const yFor = (val: number) =>
    padTop + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

  const coords = trends.map((pt, idx) => {
    const x = padLeft + (idx * plotW) / Math.max(1, trends.length - 1);
    return {
      x,
      perfY: yFor(pt.performanceAvg),
      attY: yFor(pt.attendanceAvg),
      pt,
    };
  });

  const perfPath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.perfY}`)
    .join(' ');
  const attPath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.attY}`)
    .join(' ');

  const active = hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4 text-[#94A3B8]">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3B82F6]" />
            Academic Score Avg
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#22D3EE]" />
            Attendance Rate Avg
          </span>
        </div>
        {active && (
          <div className="tabular-nums text-[#94A3B8]">
            <span className="text-[#F8FAFC] font-medium mr-2">{active.pt.month}:</span>
            <span className="text-[#3B82F6] font-semibold mr-2">
              {active.pt.performanceAvg.toFixed(1)}% Score
            </span>
            <span className="text-[#22D3EE] font-semibold">
              {active.pt.attendanceAvg.toFixed(1)}% Attendance
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[220px]"
        role="img"
        aria-label="Monthly academic score and attendance velocity"
      >
        {[78, 84, 90, 96].map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="3 4"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="#64748B"
                fontSize="10.5"
                className="tabular-nums"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        <path
          d={attPath}
          fill="none"
          stroke="#22D3EE"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={perfPath}
          fill="none"
          stroke="#3B82F6"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((c, idx) => (
          <g
            key={c.pt.month}
            className="cursor-pointer"
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {hoveredIdx === idx && (
              <line
                x1={c.x}
                y1={padTop}
                x2={c.x}
                y2={height - padBottom}
                stroke="rgba(255,255,255,0.12)"
              />
            )}
            <rect
              x={c.x - 24}
              y={padTop}
              width="48"
              height={plotH}
              fill="transparent"
            />
            <circle
              cx={c.x}
              cy={c.attY}
              r={hoveredIdx === idx ? 5 : 3.5}
              fill="#09090B"
              stroke="#22D3EE"
              strokeWidth="2"
            />
            <circle
              cx={c.x}
              cy={c.perfY}
              r={hoveredIdx === idx ? 5 : 3.5}
              fill="#09090B"
              stroke="#3B82F6"
              strokeWidth="2"
            />
            <text
              x={c.x}
              y={height - 10}
              textAnchor="middle"
              fill={hoveredIdx === idx ? '#F8FAFC' : '#64748B'}
              fontSize="11"
            >
              {c.pt.month}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
