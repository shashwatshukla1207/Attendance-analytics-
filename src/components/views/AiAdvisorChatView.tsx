import {
  AlertCircle,
  Bot,
  Eraser,
  RotateCcw,
  Send,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  AdvisorRoleId,
  ChatMessageItem,
  ChatModelId,
  DashboardSettings,
  TermDataset,
} from '../../types/analytics';

interface AiAdvisorChatViewProps {
  dataset: TermDataset;
  settings: DashboardSettings;
}

const MODEL_OPTIONS: Array<{
  id: ChatModelId;
  label: string;
  note: string;
}> = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    note: 'Balanced institutional intelligence',
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash Lite',
    note: 'Rapid low-latency summaries',
  },
  {
    id: 'gemini-4-carbon',
    label: 'Gemini 4 Carbon',
    note: 'Deep reasoning (paid key)',
  },
  {
    id: 'gemini-4-neon',
    label: 'Gemini 4 Neon',
    note: 'Complex diagnostics (paid key)',
  },
];

const ROLE_OPTIONS: Array<{ id: AdvisorRoleId; label: string }> = [
  { id: 'academic-advisor', label: 'Academic Advisor' },
  { id: 'cohort-analyst', label: 'Cohort Analyst' },
  { id: 'curriculum-strategist', label: 'Curriculum Strategist' },
  { id: 'attendance-coach', label: 'Attendance Coach' },
];

const STARTER_PROMPTS = [
  'Identify which departments need immediate attendance intervention this term and suggest a 3-step advisor outreach plan.',
  'Compare high-scoring Computer Science cohorts against subjects falling below the target benchmark.',
  'Draft an executive memo summarizing pass rates and honors qualification distribution for the Dean.',
];

function FormattedMessageText({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-[#E4E4E7]">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1.5" />;
        }
        if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
          return (
            <h4 key={i} className="pt-1 font-heading text-sm font-bold text-[#F8FAFC]">
              {trimmed.replace(/^#{2,3}\s+/, '')}
            </h4>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#3B82F6]" />
              <span>{trimmed.slice(2)}</span>
            </div>
          );
        }
        return <p key={i}>{trimmed}</p>;
      })}
    </div>
  );
}

export function AiAdvisorChatView({ dataset, settings }: AiAdvisorChatViewProps) {
  const { user, getAuthHeaders, signInWithGoogle } = useAuth();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [model, setModel] = useState<ChatModelId>('gemini-4-hydrogen');
  const [systemRole, setSystemRole] = useState<AdvisorRoleId>('academic-advisor');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [failedHistory, setFailedHistory] = useState<ChatMessageItem[] | null>(null);

  const threadEndRef = useRef<HTMLDivElement>(null);

  const dashboardContext = useMemo(() => {
    const deptLines = dataset.departments
      .map(
        (d) =>
          `${d.name}: ${d.enrolledStudents} students, avg ${d.averageScore.toFixed(1)}%, pass ${d.passRate.toFixed(1)}%, attendance ${d.attendanceRate.toFixed(1)}%, at-risk ${d.atRiskCount}`
      )
      .join(' | ');
    const lowSubjects = [...dataset.subjects]
      .sort((a, b) => a.averageScore - b.averageScore)
      .slice(0, 4)
      .map(
        (s) =>
          `${s.code} (${s.name}): ${s.averageScore.toFixed(1)}% vs target ${s.targetBenchmark}%`
      )
      .join('; ');
    return `Term: ${dataset.label} (${dataset.period}). Total cohort: ${dataset.totalCohortSize}. Thresholds: Attendance warning < ${settings.attendanceWarningThreshold}%, Passing >= ${settings.passingScoreThreshold}%, Honors >= ${settings.honorsScoreThreshold}%. Departments: ${deptLines}. Lowest benchmarked courses: ${lowSubjects}.`;
  }, [dataset, settings]);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    setLoadingHistory(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/chat/history?sessionId=default', { headers });
      if (!res.ok) return;
      const data = (await res.json()) as {
        messages?: Array<{
          id: number;
          role: 'user' | 'model';
          model: string;
          systemRole: string;
          content: string;
          createdAt: string;
        }>;
      };
      if (Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    } catch {
      // Non-fatal initial load failure
    } finally {
      setLoadingHistory(false);
    }
  }, [user, getAuthHeaders]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const executeChatRequest = async (conversation: ChatMessageItem[]) => {
    setErrorBanner(null);
    setFailedHistory(null);
    setSending(true);

    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          model,
          systemRole,
          sessionId: 'default',
          dashboardContext,
          messages: conversation.map((m) => ({
            role: m.role,
            text: m.content,
          })),
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        model?: string;
        error?: string;
      };
      if (!res.ok || !data.reply) {
        setFailedHistory(conversation);
        setErrorBanner(data.error || 'Advisor request did not return a response.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          model: data.model || model,
          systemRole,
          content: data.reply!,
        },
      ]);
    } catch {
      setFailedHistory(conversation);
      setErrorBanner('Network error while contacting the AI Advisor endpoint.');
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    const optimisticUser: ChatMessageItem = {
      role: 'user',
      model,
      systemRole,
      content: trimmed,
    };

    const nextHistory = [...messages, optimisticUser];
    setMessages(nextHistory);
    setInput('');
    await executeChatRequest(nextHistory);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleClear = async () => {
    setErrorBanner(null);
    setFailedHistory(null);
    setMessages([]);
    if (user) {
      try {
        const headers = await getAuthHeaders();
        await fetch('/api/chat/history?sessionId=default', {
          method: 'DELETE',
          headers,
        });
      } catch {
        // Ignore clear errors
      }
    }
  };

  return (
    <div className="flex flex-col gap-5 h-[calc(100vh-132px)] min-h-[580px]">
      {/* Top configuration strip */}
      <div className="glass-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0">
        <div>
          <div className="text-xs font-medium text-[#A1A1AA]">
            Multi-Turn Institutional Intelligence · {dataset.label}
          </div>
          <h2 className="mt-0.5 font-heading text-xl font-bold text-[#F8FAFC]">
            AI Academic Advisor
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Role selector */}
          <div className="flex items-center gap-2">
            <label htmlFor="advisor-role" className="text-xs text-[#A1A1AA]">
              Role
            </label>
            <select
              id="advisor-role"
              value={systemRole}
              onChange={(e) => setSystemRole(e.target.value as AdvisorRoleId)}
              className="h-9 rounded-xl border border-white/[0.1] bg-[#101114] px-3 text-xs font-medium text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Model selector */}
          <div className="flex items-center gap-2">
            <label htmlFor="advisor-model" className="text-xs text-[#A1A1AA]">
              Model
            </label>
            <select
              id="advisor-model"
              value={model}
              onChange={(e) => setModel(e.target.value as ChatModelId)}
              className="h-9 rounded-xl border border-white/[0.1] bg-[#101114] px-3 text-xs font-medium text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            >
              {MODEL_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} — {m.note}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleClear}
            disabled={messages.length === 0 || sending}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#141519] px-3 text-xs font-medium text-[#A1A1AA] hover:text-[#F8FAFC] disabled:opacity-40 transition-colors"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear Thread
          </button>
        </div>
      </div>

      {/* Scrollable conversation viewport */}
      <div className="glass-card flex-1 flex flex-col min-h-0 overflow-hidden">
        {!user && (
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#141519]/90 px-5 py-2.5 text-xs text-[#A1A1AA]">
            <span>
              Sign in with Google from the header to save advisor conversations across sessions.
            </span>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="font-semibold text-[#3B82F6] hover:text-[#60A5FA] whitespace-nowrap"
            >
              Sign in
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loadingHistory ? (
            <div className="space-y-3">
              <div className="h-16 w-3/4 rounded-xl bg-white/[0.04] animate-pulse" />
              <div className="h-24 w-2/3 rounded-xl bg-white/[0.04] animate-pulse ml-auto" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-2xl mx-auto py-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/25">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-heading text-lg font-bold text-[#F8FAFC]">
                Ask StudentIQ Advisor about {dataset.label}
              </h3>
              <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
                Conversations automatically include live department scores, pass rates, attendance thresholds, and course benchmark gaps.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2.5 w-full text-left">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-xl border border-white/[0.08] bg-[#141519]/90 px-4 py-3 text-xs text-[#E4E4E7] hover:border-[#3B82F6]/45 hover:bg-[#1C1E24] transition-colors text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id ?? idx}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/25 mt-0.5">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-3xl rounded-2xl px-4 py-3 ${
                      isUser
                        ? 'bg-[#1E293B]/90 border border-[#3B82F6]/30 text-[#F8FAFC]'
                        : 'bg-[#141519] border border-white/[0.08] text-[#E4E4E7]'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center gap-2 text-[11px] text-[#71717A]">
                      <span className="font-semibold text-[#A1A1AA]">
                        {isUser ? 'You' : msg.model}
                      </span>
                      {!isUser && (
                        <>
                          <span>·</span>
                          <span>{msg.systemRole}</span>
                        </>
                      )}
                    </div>
                    <FormattedMessageText content={msg.content} />
                  </div>

                  {isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#27272A] text-[#E4E4E7] border border-white/[0.1] mt-0.5">
                      <UserIcon className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/25">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#141519] px-4 py-3 text-xs text-[#A1A1AA]">
                Analyzing institutional data with {model}...
              </div>
            </div>
          )}

          <div ref={threadEndRef} />
        </div>

        {errorBanner && (
          <div className="mx-5 mb-3 flex items-center justify-between gap-3 rounded-xl border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-xs text-[#FCA5A5]">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#F87171] mt-0.5" />
              <span>{errorBanner}</span>
            </div>
            {failedHistory && (
              <button
                type="button"
                disabled={sending}
                onClick={() => void executeChatRequest(failedHistory)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#F87171]/40 bg-[#F87171]/15 px-3 py-1.5 font-semibold text-[#FECACA] hover:bg-[#F87171]/25 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry
              </button>
            )}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-white/[0.07] bg-[#101114]/90 p-4 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about student retention, department trends, or intervention drafts..."
            disabled={sending}
            className="h-11 flex-1 rounded-xl border border-white/[0.1] bg-[#141519] px-4 text-sm text-[#F8FAFC] placeholder:text-[#71717A] focus:border-[#3B82F6] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#3B82F6] px-5 text-xs font-semibold text-white hover:bg-[#2563EB] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
