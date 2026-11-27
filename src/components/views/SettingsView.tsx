import { Check, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { DashboardSettings, TermId } from '../../types/analytics';

interface SettingsViewProps {
  settings: DashboardSettings;
  onUpdateSettings: (next: DashboardSettings) => void;
  onResetSettings: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetSettings,
}: SettingsViewProps) {
  const [savedBanner, setSavedBanner] = useState(false);

  const patch = <K extends keyof DashboardSettings>(
    key: K,
    val: DashboardSettings[K]
  ) => {
    onUpdateSettings({ ...settings, [key]: val });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 1800);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-[#94A3B8]">
            Institutional Rules &amp; Display Preferences
          </div>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Dashboard &amp; Threshold Settings
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {savedBanner && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34D399]">
              <Check className="h-3.5 w-3.5" />
              Changes applied live
            </span>
          )}
          <button
            type="button"
            onClick={onResetSettings}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#141519] px-3.5 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore Defaults
          </button>
        </div>
      </div>

      {/* Academic Thresholds */}
      <div className="glass-card p-6 space-y-6">
        <div>
          <h3 className="font-heading text-base font-bold text-[#F8FAFC]">
            Academic &amp; Attendance Standing Thresholds
          </h3>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Adjusting these thresholds immediately recalculates At-Risk, Probation, and Honors classifications across the dashboard.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="att-threshold" className="font-medium text-[#F8FAFC]">
                Attendance Warning
              </label>
              <span className="font-semibold text-[#F59E0B] tabular-nums">
                &lt; {settings.attendanceWarningThreshold}%
              </span>
            </div>
            <input
              id="att-threshold"
              type="range"
              min={65}
              max={88}
              value={settings.attendanceWarningThreshold}
              onChange={(e) =>
                patch('attendanceWarningThreshold', Number(e.target.value))
              }
              className="w-full accent-[#22D3EE]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-[#64748B] tabular-nums">
              <span>65%</span>
              <span>88%</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="pass-threshold" className="font-medium text-[#F8FAFC]">
                Minimum Passing Score
              </label>
              <span className="font-semibold text-[#34D399] tabular-nums">
                ≥ {settings.passingScoreThreshold}%
              </span>
            </div>
            <input
              id="pass-threshold"
              type="range"
              min={50}
              max={75}
              value={settings.passingScoreThreshold}
              onChange={(e) =>
                patch('passingScoreThreshold', Number(e.target.value))
              }
              className="w-full accent-[#3B82F6]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-[#64748B] tabular-nums">
              <span>50%</span>
              <span>75%</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="honors-threshold" className="font-medium text-[#F8FAFC]">
                Honors Qualification
              </label>
              <span className="font-semibold text-[#A78BFA] tabular-nums">
                ≥ {settings.honorsScoreThreshold}%
              </span>
            </div>
            <input
              id="honors-threshold"
              type="range"
              min={85}
              max={95}
              value={settings.honorsScoreThreshold}
              onChange={(e) =>
                patch('honorsScoreThreshold', Number(e.target.value))
              }
              className="w-full accent-[#A78BFA]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-[#64748B] tabular-nums">
              <span>85%</span>
              <span>95%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interface Preferences */}
      <div className="glass-card p-6 space-y-5">
        <div>
          <h3 className="font-heading text-base font-bold text-[#F8FAFC]">
            Workspace Interface &amp; Alerts
          </h3>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Configure default academic period, table row density, and motion preferences.
          </p>
        </div>

        <div className="divide-y divide-white/[0.06]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
            <div>
              <div className="text-sm font-medium text-[#F8FAFC]">Default Academic Term</div>
              <div className="text-xs text-[#64748B]">
                Initial term loaded when opening StudentIQ Analytics
              </div>
            </div>
            <select
              value={settings.defaultTerm}
              onChange={(e) => patch('defaultTerm', e.target.value as TermId)}
              className="h-9 rounded-xl border border-white/[0.08] bg-[#101114] px-3 text-xs font-medium text-[#F8FAFC]"
            >
              <option value="fall-2026">Fall 2026</option>
              <option value="spring-2026">Spring 2026</option>
              <option value="fall-2025">Fall 2025</option>
            </select>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
            <div>
              <div className="text-sm font-medium text-[#F8FAFC]">Data Table Density</div>
              <div className="text-xs text-[#64748B]">
                Controls vertical spacing in Student Insights and Top 10 tables
              </div>
            </div>
            <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#101114] p-1">
              {(['comfortable', 'compact'] as const).map((density) => (
                <button
                  key={density}
                  type="button"
                  onClick={() => patch('tableDensity', density)}
                  className={`px-3 py-1 text-xs font-medium rounded-lg capitalize transition-colors ${
                    settings.tableDensity === density
                      ? 'bg-[#3B82F6] text-white'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {density}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <div className="text-sm font-medium text-[#F8FAFC]">Reduced Motion Counters</div>
              <div className="text-xs text-[#64748B]">
                Disable animated KPI number transitions for instant numeric updates
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.reducedMotion}
              onClick={() => patch('reducedMotion', !settings.reducedMotion)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/[0.1] transition-colors ${
                settings.reducedMotion ? 'bg-[#3B82F6]' : 'bg-[#101114]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  settings.reducedMotion ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <div className="text-sm font-medium text-[#F8FAFC]">Attendance Drop Alerts</div>
              <div className="text-xs text-[#64748B]">
                Highlight weekly attendance dips in the top notification tray
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.attendanceAlertsEnabled}
              onClick={() =>
                patch('attendanceAlertsEnabled', !settings.attendanceAlertsEnabled)
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/[0.1] transition-colors ${
                settings.attendanceAlertsEnabled ? 'bg-[#3B82F6]' : 'bg-[#101114]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  settings.attendanceAlertsEnabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
