import type { LucideIcon } from 'lucide-react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { AnimatedNumber } from './AnimatedNumber';

export type KpiAccent = 'blue' | 'cyan' | 'purple' | 'emerald' | 'amber' | 'red';

interface KpiCardProps {
  title: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  subtitle: string;
  trendValue?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  trendPositive?: boolean;
  accent: KpiAccent;
  icon: LucideIcon;
  loading?: boolean;
  reducedMotion?: boolean;
  onClick?: () => void;
}

const ACCENT_MAP: Record<
  KpiAccent,
  { iconColor: string; iconBg: string; glow: string }
> = {
  blue: {
    iconColor: 'text-[#2563EB]',
    iconBg: 'bg-blue-50 border-blue-200/70',
    glow: 'from-blue-500/[0.04] via-transparent to-transparent',
  },
  cyan: {
    iconColor: 'text-[#0891B2]',
    iconBg: 'bg-cyan-50 border-cyan-200/70',
    glow: 'from-cyan-500/[0.04] via-transparent to-transparent',
  },
  purple: {
    iconColor: 'text-[#7C3AED]',
    iconBg: 'bg-violet-50 border-violet-200/70',
    glow: 'from-violet-500/[0.04] via-transparent to-transparent',
  },
  emerald: {
    iconColor: 'text-[#059669]',
    iconBg: 'bg-emerald-50 border-emerald-200/70',
    glow: 'from-emerald-500/[0.04] via-transparent to-transparent',
  },
  amber: {
    iconColor: 'text-[#D97706]',
    iconBg: 'bg-amber-50 border-amber-200/70',
    glow: 'from-amber-500/[0.04] via-transparent to-transparent',
  },
  red: {
    iconColor: 'text-[#DC2626]',
    iconBg: 'bg-red-50 border-red-200/70',
    glow: 'from-red-500/[0.04] via-transparent to-transparent',
  },
};

export function KpiCard({
  title,
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  subtitle,
  trendValue,
  trendDirection = 'neutral',
  trendPositive = true,
  accent,
  icon: Icon,
  loading = false,
  reducedMotion = false,
  onClick,
}: KpiCardProps) {
  const palette = ACCENT_MAP[accent];

  if (loading) {
    return (
      <div className="glass-card p-5 relative overflow-hidden">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="h-3.5 w-24 rounded bg-slate-200/70 animate-pulse" />
          <div className="h-9 w-9 rounded-xl bg-slate-200/70 animate-pulse" />
        </div>
        <div className="h-8 w-28 rounded bg-slate-200/80 animate-pulse mb-3" />
        <div className="flex items-center justify-between gap-2">
          <div className="h-3 w-32 rounded bg-slate-200/60 animate-pulse" />
          <div className="h-3 w-12 rounded bg-slate-200/60 animate-pulse" />
        </div>
      </div>
    );
  }

  const TrendIcon =
    trendDirection === 'up'
      ? ArrowUpRight
      : trendDirection === 'down'
      ? ArrowDownRight
      : Minus;

  const trendColorClass =
    trendDirection === 'neutral'
      ? 'text-[#64748B]'
      : trendPositive
      ? 'text-[#059669]'
      : 'text-[#DC2626]';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`glass-card glass-card-interactive relative overflow-hidden p-5 text-left w-full ${
        onClick
          ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]'
          : ''
      }`}
    >
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${palette.glow}`}
        aria-hidden="true"
      />

      <div className="relative flex items-start justify-between gap-3">
        <span className="text-[13px] font-medium text-[#475569] leading-snug">
          {title}
        </span>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${palette.iconBg}`}
        >
          <Icon className={`h-[18px] w-[18px] ${palette.iconColor}`} strokeWidth={1.85} />
        </div>
      </div>

      <div className="relative mt-3 font-heading text-[28px] font-bold tracking-tight text-[#0F172A] leading-none">
        <AnimatedNumber
          value={value}
          decimals={decimals}
          prefix={prefix}
          suffix={suffix}
          disabled={reducedMotion}
        />
      </div>

      <div className="relative mt-3.5 flex items-center justify-between gap-2 text-xs">
        <span className="text-[#64748B] truncate">{subtitle}</span>
        {trendValue && (
          <span
            className={`inline-flex items-center gap-0.5 font-medium tabular-nums shrink-0 ${trendColorClass}`}
          >
            <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {trendValue}
          </span>
        )}
      </div>
    </Tag>
  );
}
