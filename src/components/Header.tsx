import { Bell, CheckCheck, LogIn, LogOut, Menu, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  AcademicNotification,
  NavSectionId,
  StudentRecord,
} from '../types/analytics';

interface HeaderProps {
  sectionTitle: string;
  welcomeMessage: string;
  currentDateLabel: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  students: StudentRecord[];
  onSelectStudent: (student: StudentRecord) => void;
  notifications: AcademicNotification[];
  onMarkAllRead: () => void;
  onNavigateFromNotification: (notif: AcademicNotification) => void;
  onOpenMobileMenu: () => void;
  onOpenSettings: () => void;
}

export function Header({
  sectionTitle,
  welcomeMessage,
  currentDateLabel,
  searchQuery,
  onSearchChange,
  students,
  onSelectStudent,
  notifications,
  onMarkAllRead,
  onNavigateFromNotification,
  onOpenMobileMenu,
  onOpenSettings,
}: HeaderProps) {
  const { user, signInWithGoogle, signOutUser, authError } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const displayName = user?.displayName || 'Dr. Elena Vance';
  const displaySubtitle = user?.email || 'Academic Dean';
  const avatarSrc =
    user?.photoURL ||
    '/src/assets/images/avatar_academic_dean_1795768120861.jpg';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const quickMatches =
    trimmedQuery.length >= 2
      ? students
          .filter(
            (s) =>
              s.name.toLowerCase().includes(trimmedQuery) ||
              s.id.toLowerCase().includes(trimmedQuery) ||
              s.department.toLowerCase().includes(trimmedQuery)
          )
          .slice(0, 5)
      : [];

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#09090B]/82 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-3.5">
        {/* Left zone: Mobile menu + Dashboard title & welcome/date */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#141519]/80 text-[#94A3B8] hover:text-[#F8FAFC]"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="font-heading text-lg sm:text-xl font-bold tracking-tight text-[#F8FAFC] truncate">
              {sectionTitle}
            </h1>
            <div className="flex items-center gap-2 text-xs text-[#94A3B8] truncate">
              <span className="truncate">{welcomeMessage}</span>
              <span aria-hidden="true" className="text-[#64748B] hidden sm:inline">
                ·
              </span>
              <span className="text-[#64748B] hidden sm:inline whitespace-nowrap">
                {currentDateLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Right zone: Search + Notifications + User profile */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Live Search Input */}
          <div ref={searchRef} className="relative hidden md:block w-64 lg:w-80">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search student, ID, or department..."
              aria-label="Search students, IDs, or departments"
              className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#141519]/80 pl-10 pr-9 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#3B82F6]/60 focus:bg-[#1C1E24]/90 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#F8FAFC]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {searchFocused && trimmedQuery.length >= 2 && (
              <div className="glass-elevated absolute right-0 mt-2 w-full rounded-2xl p-2 z-50">
                {quickMatches.length > 0 ? (
                  <div className="space-y-1">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
                      Matching Students
                    </div>
                    {quickMatches.map((student) => (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => {
                          onSelectStudent(student);
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-white/[0.06] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#F8FAFC] truncate">
                            {student.name}
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate">
                            {student.id} · {student.department}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#3B82F6] tabular-nums shrink-0">
                          {student.averageScore.toFixed(1)}%
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-3 py-3 text-xs text-[#64748B]">
                    No students matched “{searchQuery}”.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notifications Bell */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Academic notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#141519]/80 text-[#94A3B8] hover:border-white/[0.15] hover:text-[#F8FAFC] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#3B82F6] px-1 text-[10px] font-semibold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="glass-elevated absolute right-0 mt-2.5 w-80 sm:w-96 rounded-2xl p-3 z-50">
                <div className="flex items-center justify-between gap-2 px-2 pb-2.5 border-b border-white/[0.07]">
                  <span className="font-heading text-sm font-semibold text-[#F8FAFC]">
                    Academic Alerts
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#3B82F6] hover:text-[#60A5FA] whitespace-nowrap"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="mt-2 max-h-80 overflow-y-auto space-y-1.5">
                  {notifications.map((notif) => {
                    const accentColor =
                      notif.severity === 'critical'
                        ? 'text-[#F87171]'
                        : notif.severity === 'warning'
                        ? 'text-[#F59E0B]'
                        : notif.severity === 'positive'
                        ? 'text-[#34D399]'
                        : 'text-[#3B82F6]';
                    return (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => {
                          onNavigateFromNotification(notif);
                          setNotifOpen(false);
                        }}
                        className={`w-full rounded-xl p-2.5 text-left transition-colors hover:bg-white/[0.05] ${
                          notif.read ? 'opacity-70' : 'bg-white/[0.025]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-semibold ${accentColor}`}>
                            {notif.title}
                          </span>
                          <span className="text-[11px] text-[#64748B] shrink-0">
                            {notif.timestamp}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
                          {notif.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* User Profile & Google Sign-In */}
          <div ref={profileRef} className="relative flex items-center gap-2">
            {!user && (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#3B82F6]/35 bg-[#3B82F6]/15 px-3 text-xs font-semibold text-[#93C5FD] hover:bg-[#3B82F6]/25 hover:text-white transition-colors whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#141519]/80 py-1.5 pl-1.5 pr-3 hover:border-white/[0.15] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              {!avatarError ? (
                <img
                  src={avatarSrc}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-7 w-7 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3B82F6]/20 text-xs font-semibold text-[#3B82F6]">
                  {displayName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="hidden sm:block text-left min-w-0">
                <div className="text-xs font-semibold text-[#F8FAFC] leading-tight whitespace-nowrap max-w-[140px] truncate">
                  {displayName}
                </div>
                <div className="text-[11px] text-[#64748B] leading-tight whitespace-nowrap max-w-[140px] truncate">
                  {displaySubtitle}
                </div>
              </div>
            </button>

            {profileOpen && (
              <div className="glass-elevated absolute right-0 top-full mt-2.5 w-64 rounded-2xl p-2 z-50">
                <div className="px-3 py-2 border-b border-white/[0.07]">
                  <div className="text-sm font-semibold text-[#F8FAFC] truncate">
                    {displayName}
                  </div>
                  <div className="text-xs text-[#64748B] truncate">
                    {user ? user.email : 'Office of Academic Intelligence'}
                  </div>
                </div>
                {authError && (
                  <div className="mx-2 mt-2 rounded-lg border border-[#F87171]/30 bg-[#F87171]/10 px-2.5 py-1.5 text-[11px] text-[#FCA5A5]">
                    {authError}
                  </div>
                )}
                <div className="mt-1.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenSettings();
                      setProfileOpen(false);
                    }}
                    className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-[#94A3B8] hover:bg-white/[0.06] hover:text-[#F8FAFC] transition-colors"
                  >
                    Dashboard Thresholds &amp; Settings
                  </button>
                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        void signOutUser();
                        setProfileOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#F87171] hover:bg-white/[0.06] transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        void signInWithGoogle();
                        setProfileOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#3B82F6] hover:bg-white/[0.06] transition-colors"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Sign In with Google</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export const SECTION_TITLES: Record<NavSectionId, string> = {
  overview: 'Academic Intelligence Overview',
  'academic-performance': 'Academic Performance',
  'attendance-analytics': 'Attendance Analytics',
  'student-insights': 'Student Insights',
  'top-performers': 'Top Performers',
  '3d-observatory': '3D Department Observatory',
  'ai-advisor': 'AI Academic Advisor',
  'search-grounding': 'Search-Grounded Benchmarks',
  'photo-to-video': 'Photo-to-Video Studio',
  'reports-export': 'Reports & Export',
  settings: 'Platform Settings',
};
