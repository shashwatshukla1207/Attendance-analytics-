import { Check, Mail, Save, UserCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { computeStanding } from '../data/academicData';
import {
  DashboardSettings,
  StudentAdvisorNote,
  StudentRecord,
} from '../types/analytics';

interface StudentDrawerProps {
  student: StudentRecord | null;
  settings: DashboardSettings;
  savedNote?: StudentAdvisorNote;
  onSaveNote: (studentId: string, note: string, checkinScheduled: boolean) => Promise<void>;
  onClose: () => void;
}

const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];

export function StudentDrawer({
  student,
  settings,
  savedNote,
  onSaveNote,
  onClose,
}: StudentDrawerProps) {
  const { user, signInWithGoogle } = useAuth();
  const [noteText, setNoteText] = useState('');
  const [flagged, setFlagged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!student) return;
    setNoteText(savedNote?.note ?? '');
    setFlagged(Boolean(savedNote?.checkinScheduled));
    setSavedNotice(false);
  }, [student, savedNote]);

  if (!student) {
    return null;
  }

  const standing = computeStanding(
    student,
    settings.attendanceWarningThreshold,
    settings.passingScoreThreshold,
    settings.honorsScoreThreshold
  );

  const standingColor =
    standing === 'Honors'
      ? 'text-[#7C3AED]'
      : standing === 'Good Standing'
      ? 'text-[#059669]'
      : standing === 'At-Risk'
      ? 'text-[#D97706]'
      : 'text-[#DC2626]';

  const handlePersist = async (nextFlag: boolean) => {
    setSaving(true);
    try {
      await onSaveNote(student.id, noteText, nextFlag);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white border-l border-slate-200 shadow-2xl overflow-y-auto"
        aria-label={`Student details for ${student.name}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div>
            <div className="text-xs text-[#64748B] tabular-nums">
              {student.id} · {student.department} · {student.year}
            </div>
            <h2 className="mt-1 font-heading text-xl font-bold text-[#0F172A]">
              {student.name}
            </h2>
            <div className="mt-1 flex items-center gap-2 text-xs text-[#475569]">
              <span>Advisor: {student.advisor}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${standingColor}`}>{standing}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 p-2 text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
            aria-label="Close student drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Summary metrics row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="glass-card p-3.5">
              <div className="text-[11px] text-[#475569]">Cumulative GPA</div>
              <div className="mt-1 font-heading text-xl font-bold text-[#0F172A] tabular-nums">
                {student.gpa.toFixed(2)}
              </div>
            </div>
            <div className="glass-card p-3.5">
              <div className="text-[11px] text-[#475569]">Mean Score</div>
              <div className="mt-1 font-heading text-xl font-bold text-[#2563EB] tabular-nums">
                {student.averageScore.toFixed(1)}%
              </div>
            </div>
            <div className="glass-card p-3.5">
              <div className="text-[11px] text-[#475569]">Attendance</div>
              <div className="mt-1 font-heading text-xl font-bold text-[#0891B2] tabular-nums">
                {student.attendanceRate.toFixed(1)}%
              </div>
            </div>
          </div>

          {/* 6-month attendance trajectory */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-heading text-sm font-semibold text-[#0F172A]">
                6-Month Attendance Trajectory
              </h3>
              <span className="text-xs text-[#64748B] tabular-nums">
                Threshold {settings.attendanceWarningThreshold}%
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2 items-end h-28 pt-3">
              {student.monthlyAttendance.map((val, idx) => {
                const isLow = val < settings.attendanceWarningThreshold;
                return (
                  <div key={MONTHS[idx]} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] text-[#475569] tabular-nums">
                      {val.toFixed(0)}%
                    </span>
                    <div className="w-full max-w-[26px] rounded-t-md bg-slate-100 h-16 flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-t-md transition-all"
                        style={{
                          height: `${Math.max(12, ((val - 45) / 55) * 100)}%`,
                          backgroundColor: isLow ? '#D97706' : '#0891B2',
                        }}
                      />
                    </div>
                    <span className="text-[11px] text-[#64748B]">{MONTHS[idx]}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subject-by-subject breakdown */}
          <div className="glass-card p-4">
            <h3 className="font-heading text-sm font-semibold text-[#0F172A] mb-3">
              Enrolled Course Breakdown
            </h3>
            <div className="divide-y divide-slate-200/75">
              {student.subjects.map((subj) => (
                <div
                  key={subj.code}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#0F172A] truncate">
                      {subj.subject}
                    </div>
                    <div className="text-[#64748B]">
                      {subj.code} · {subj.credits} credits
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="font-semibold text-[#2563EB]">
                      {subj.score.toFixed(1)}%
                    </div>
                    <div className="text-[#0891B2]">
                      {subj.attendance.toFixed(1)}% att.
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Advisor Notes */}
          <div className="glass-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="advisor-student-note"
                className="font-heading text-sm font-semibold text-[#0F172A]"
              >
                Advisor Review Notes
              </label>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#059669]">
                  <Check className="h-3 w-3" />
                  Saved
                </span>
              )}
            </div>
            <textarea
              id="advisor-student-note"
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Record advising follow-ups, study plan adjustments, or attendance check-in context..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              {!user ? (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="text-[11px] font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                >
                  Sign in with Google to persist notes
                </button>
              ) : (
                <span className="text-[11px] text-[#64748B]">
                  Synced to your advisor workspace
                </span>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => void handlePersist(flagged)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                Save Note
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={`mailto:${student.email}?subject=Academic%20Review%20-%20${encodeURIComponent(
                student.id
              )}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
            >
              <Mail className="h-4 w-4" />
              Email Advisor &amp; Student
            </a>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                const next = !flagged;
                setFlagged(next);
                void handlePersist(next);
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                flagged
                  ? 'border-emerald-300 bg-emerald-50 text-[#059669]'
                  : 'border-slate-200 bg-white text-[#0F172A] hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <UserCheck className="h-4 w-4" />
              {flagged ? 'Advisor Check-in Scheduled' : 'Schedule Advisor Check-in'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
