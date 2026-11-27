import {
  AlertCircle,
  ExternalLink,
  Globe,
  History,
  Search,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { GroundedSource, SearchReportItem, TermDataset } from '../../types/analytics';

interface SearchGroundingViewProps {
  dataset: TermDataset;
}

const PRESET_QUERIES = [
  'Current national undergraduate STEM retention and attendance intervention benchmarks 2025-2026',
  'Evidence-based early alert grading thresholds for computer science and data science cohorts',
  'Effective university attendance recovery workflows for students below 75% lecture participation',
];

function BriefBody({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed text-[#E4E4E7]">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
          return (
            <h4 key={i} className="pt-2 font-heading text-base font-bold text-[#F8FAFC]">
              {trimmed.replace(/^#{2,3}\s+/, '')}
            </h4>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22D3EE]" />
              <span>{trimmed.slice(2)}</span>
            </div>
          );
        }
        return <p key={i}>{trimmed}</p>;
      })}
    </div>
  );
}

export function SearchGroundingView({ dataset }: SearchGroundingViewProps) {
  const { user, getAuthHeaders } = useAuth();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [activeReport, setActiveReport] = useState<SearchReportItem | null>(null);
  const [savedReports, setSavedReports] = useState<SearchReportItem[]>([]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const contextSummary = useMemo(() => {
    const avgPass =
      dataset.departments.reduce((sum, d) => sum + d.passRate, 0) /
      Math.max(1, dataset.departments.length);
    const avgAtt =
      dataset.departments.reduce((sum, d) => sum + d.attendanceRate, 0) /
      Math.max(1, dataset.departments.length);
    return `${dataset.label}: ${dataset.totalCohortSize} students across ${dataset.departments.length} departments; average pass rate ${avgPass.toFixed(1)}%, average attendance ${avgAtt.toFixed(1)}%.`;
  }, [dataset]);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/search/history', { headers });
      if (!res.ok) return;
      const data = (await res.json()) as {
        reports?: Array<{
          id: number;
          query: string;
          answer: string;
          sourcesJson: string;
          createdAt: string;
        }>;
      };
      if (Array.isArray(data.reports)) {
        const parsed: SearchReportItem[] = data.reports.map((r) => {
          let sources: GroundedSource[] = [];
          try {
            const raw = JSON.parse(r.sourcesJson || '[]');
            if (Array.isArray(raw)) {
              sources = raw.filter(
                (s): s is GroundedSource =>
                  Boolean(s) &&
                  typeof s.uri === 'string' &&
                  (s.uri.startsWith('https://') || s.uri.startsWith('http://'))
              );
            }
          } catch {
            sources = [];
          }
          return {
            id: r.id,
            query: r.query,
            answer: r.answer,
            sources,
            createdAt: r.createdAt,
          };
        });
        setSavedReports(parsed);
        if (parsed.length > 0 && !activeReport) {
          setActiveReport(parsed[0]);
        }
      }
    } catch {
      // Non-fatal
    }
  }, [user, getAuthHeaders, activeReport]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const runSearch = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || searching) return;
    setErrorBanner(null);
    setQuery(trimmed);
    setSearching(true);

    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch('/api/ai/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          query: trimmed,
          contextSummary,
        }),
      });
      const data = (await res.json()) as {
        answer?: string;
        sources?: GroundedSource[];
        error?: string;
      };
      if (!res.ok || !data.answer) {
        setErrorBanner(data.error || 'Search grounding request failed.');
        return;
      }

      const report: SearchReportItem = {
        query: trimmed,
        answer: data.answer,
        sources: Array.isArray(data.sources) ? data.sources : [],
      };
      setActiveReport(report);
      setSavedReports((prev) => [report, ...prev].slice(0, 12));
    } catch {
      setErrorBanner('Network error while querying Google Search Grounding.');
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  return (
    <div className="space-y-6">
      {/* Header + Search Bar */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-[#A1A1AA]">
              Gemini 4 Hydrogen · Real-Time Google Search Grounding
            </div>
            <h2 className="mt-1 font-heading text-2xl font-bold text-[#F8FAFC]">
              Academic Benchmark &amp; Research Desk
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22D3EE]">
            <Globe className="h-4 w-4" />
            Live Web Citations
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search higher-ed retention benchmarks, accreditation policies, or pedagogical studies..."
              className="h-11 w-full rounded-xl border border-white/[0.1] bg-[#101114] pl-10 pr-4 text-sm text-[#F8FAFC] placeholder:text-[#71717A] focus:border-[#22D3EE] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-5 text-xs font-semibold text-white hover:bg-[#2563EB] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Globe className="h-4 w-4" />
            <span>{searching ? 'Researching...' : 'Run Grounded Search'}</span>
          </button>
        </form>

        {/* Interactive preset topic buttons */}
        <div className="flex flex-wrap gap-2">
          {PRESET_QUERIES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => void runSearch(preset)}
              disabled={searching}
              className="rounded-xl border border-white/[0.08] bg-[#141519] px-3 py-1.5 text-xs text-[#A1A1AA] hover:border-[#22D3EE]/40 hover:text-[#F8FAFC] transition-colors text-left"
            >
              {preset}
            </button>
          ))}
        </div>

        {errorBanner && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-xs text-[#FCA5A5]">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#F87171] mt-0.5" />
            <span>{errorBanner}</span>
          </div>
        )}
      </div>

      {/* Results & Saved Briefs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 glass-card p-6 space-y-5">
          {searching ? (
            <div className="space-y-3 py-4">
              <div className="h-5 w-2/3 rounded bg-white/[0.06] animate-pulse" />
              <div className="h-4 w-full rounded bg-white/[0.04] animate-pulse" />
              <div className="h-4 w-5/6 rounded bg-white/[0.04] animate-pulse" />
              <div className="h-4 w-4/5 rounded bg-white/[0.04] animate-pulse" />
            </div>
          ) : activeReport ? (
            <>
              <div className="border-b border-white/[0.07] pb-4">
                <div className="text-xs font-medium text-[#22D3EE]">
                  Grounded Research Brief
                </div>
                <h3 className="mt-1 font-heading text-lg font-bold text-[#F8FAFC]">
                  {activeReport.query}
                </h3>
              </div>

              <BriefBody content={activeReport.answer} />

              <div className="border-t border-white/[0.07] pt-4">
                <div className="text-xs font-semibold text-[#A1A1AA] mb-2.5">
                  Verified Web Sources ({activeReport.sources.length})
                </div>
                {activeReport.sources.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeReport.sources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#141519] px-3.5 py-2.5 text-xs text-[#E4E4E7] hover:border-[#22D3EE]/50 hover:text-white transition-colors"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-[#71717A]">
                    No external citation metadata returned for this query.
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="py-14 text-center">
              <Globe className="h-8 w-8 text-[#3B82F6] mx-auto" />
              <h3 className="mt-3 font-heading text-base font-bold text-[#F8FAFC]">
                Run a Search-Grounded Brief
              </h3>
              <p className="mt-1 text-xs text-[#A1A1AA] max-w-md mx-auto">
                Enter a research topic above or pick one of the benchmark queries to retrieve current external citations alongside StudentIQ context.
              </p>
            </div>
          )}
        </div>

        {/* Recent Briefs Drawer */}
        <div className="lg:col-span-4 glass-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-heading font-bold text-[#F8FAFC]">
            <History className="h-4 w-4 text-[#A1A1AA]" />
            <span>Recent Research Briefs</span>
          </div>

          {savedReports.length === 0 ? (
            <p className="text-xs text-[#71717A] leading-relaxed">
              {user
                ? 'Your grounded research briefs will appear here once generated.'
                : 'Recent briefs from this session appear here. Sign in with Google to save briefs across sessions.'}
            </p>
          ) : (
            <div className="space-y-2 max-h-[440px] overflow-y-auto">
              {savedReports.map((rep, idx) => (
                <button
                  key={rep.id ?? `${rep.query}-${idx}`}
                  type="button"
                  onClick={() => setActiveReport(rep)}
                  className={`w-full rounded-xl border px-3.5 py-3 text-left transition-colors ${
                    activeReport?.query === rep.query
                      ? 'border-[#3B82F6]/45 bg-[#1C1E24] text-[#F8FAFC]'
                      : 'border-white/[0.07] bg-[#141519] text-[#A1A1AA] hover:text-[#F8FAFC]'
                  }`}
                >
                  <div className="text-xs font-semibold line-clamp-2">
                    {rep.query}
                  </div>
                  <div className="mt-1 text-[11px] text-[#71717A] tabular-nums">
                    {rep.sources.length} cited sources
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
