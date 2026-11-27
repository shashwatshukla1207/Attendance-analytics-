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
    iconColor: 'text-[#3B82F6]',
    iconBg: 'bg-[#3B82F6]/12 border-[#3B82F6]/25',
    glow: 'from-[#3B82F6]/12 via-transparent to-transparent',
  },
  cyan: {
    iconColor: 'text-[#22D3EE]',
    iconBg: 'bg-[#22D3EE]/12 border-[#22D3EE]/25',
    glow: 'from-[#22D3EE]/12 via-transparent to-transparent',
  },
  purple: {
    iconColor: 'text-[#A78BFA]',
    iconBg: 'bg-[#A78BFA]/12 border-[#A78BFA]/25',
    glow: 'from-[#A78BFA]/12 via-transparent to-transparent',
  },
  emerald: {
    iconColor: 'text-[#34D399]',
    iconBg: 'bg-[#34D399]/12 border-[#34D399]/25',
    glow: 'from-[#34D399]/12 via-transparent to-transparent',
  },
  amber: {
    iconColor: 'text-[#F59E0B]',
    iconBg: 'bg-[#F59E0B]/12 border-[#F59E0B]/25',
    glow: 'from-[#F59E0B]/12 via-transparent to-transparent',
  },
  red: {
    iconColor: 'text-[#F87171]',
    iconBg: 'bg-[#F87171]/12 border-[#F87171]/25',
    glow: 'from-[#F87171]/12 via-transparent to-transparent',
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
          <div className="h-3.5 w-24 rounded bg-white/[0.06] animate-pulse" />
          <div className="h-9 w-9 rounded-xl bg-white/[0.06] animate-pulse" />
        </div>
        <div className="h-8 w-28 rounded bg-white/[0.08] animate-pulse mb-3" />
        <div className="flex items-center justify-between gap-2">
          <div className="h-3 w-32 rounded bg-white/[0.05] animate-pulse" />
          <div className="h-3 w-12 rounded bg-white/[0.05] animate-pulse" />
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
      ? 'text-[#94A3B8]'
      : trendPositive
      ? 'text-[#34D399]'
      : 'text-[#F87171]';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`glass-card glass-card-interactive relative overflow-hidden p-5 text-left w-full ${
        onClick ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]' : ''
      }`}
    >
      {/* Subtle corner radial ambient sheen */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${palette.glow} opacity-60`}
        aria-hidden="true"
      />

      <div className="relative flex items-start justify-between gap-3">
        <span className="text-[13px] font-medium text-[#94A3B8] leading-snug">
          {title}
        </span>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${palette.iconBg}`}
        >
          <Icon className={`h-[18px] w-[18px] ${palette.iconColor}`} strokeWidth={1.85} />
        </div>
      </div>

      <div className="relative mt-3 font-heading text-[28px] font-bold tracking-tight text-[#F8FAFC] leading-none">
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
