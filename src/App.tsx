import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header, SECTION_TITLES } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { StudentDrawer } from './components/StudentDrawer';
import { AcademicPerformanceView } from './components/views/AcademicPerformanceView';
import { AiAdvisorChatView } from './components/views/AiAdvisorChatView';
import { AttendanceAnalyticsView } from './components/views/AttendanceAnalyticsView';
import { OverviewView } from './components/views/OverviewView';
import { PhotoToVideoView } from './components/views/PhotoToVideoView';
import { ReportsExportView } from './components/views/ReportsExportView';
import { SearchGroundingView } from './components/views/SearchGroundingView';
import { SettingsView } from './components/views/SettingsView';
import { StudentInsightsView } from './components/views/StudentInsightsView';
import { ThreeObservatoryView } from './components/views/ThreeObservatoryView';
import { TopPerformersView } from './components/views/TopPerformersView';
import { useAuth } from './context/AuthContext';
import { INITIAL_NOTIFICATIONS, TERM_DATASETS } from './data/academicData';
import {
  AcademicNotification,
  DashboardSettings,
  NavSectionId,
  StudentAdvisorNote,
  StudentRecord,
  TermId,
} from './types/analytics';

const DEFAULT_SETTINGS: DashboardSettings = {
  defaultTerm: 'fall-2026',
  attendanceWarningThreshold: 75,
  passingScoreThreshold: 60,
  honorsScoreThreshold: 90,
  tableDensity: 'comfortable',
  reducedMotion: false,
  emailDigestEnabled: true,
  attendanceAlertsEnabled: true,
  probationAlertsEnabled: true,
};

export default function App() {
  const { user, getAuthHeaders } = useAuth();
  const [settings, setSettings] = useState<DashboardSettings>(DEFAULT_SETTINGS);
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [selectedTerm, setSelectedTerm] = useState<TermId>(DEFAULT_SETTINGS.defaultTerm);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [notifications, setNotifications] =
    useState<AcademicNotification[]>(INITIAL_NOTIFICATIONS);
  const [inspectedStudent, setInspectedStudent] = useState<StudentRecord | null>(null);
  const [studentNotes, setStudentNotes] = useState<Record<string, StudentAdvisorNote>>({});
  const [loading, setLoading] = useState<boolean>(false);

  const dataset = TERM_DATASETS[selectedTerm];

  const currentDateLabel = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date());
  }, []);

  const handleChangeTerm = useCallback(
    (term: TermId) => {
      if (term === selectedTerm) return;
      setLoading(true);
      setSelectedTerm(term);
      setTimeout(() => setLoading(false), 260);
    },
    [selectedTerm]
  );

  // Sync user settings & student notes from Cloud SQL when signed in
  useEffect(() => {
    if (!user) {
      setStudentNotes({});
      return;
    }

    let cancelled = false;
    const syncUserData = async () => {
      try {
        const headers = await getAuthHeaders();
        const [settingsRes, notesRes] = await Promise.all([
          fetch('/api/settings', { headers }),
          fetch('/api/student-notes', { headers }),
        ]);

        if (!cancelled && settingsRes.ok) {
          const data = (await settingsRes.json()) as {
            settings?: Partial<DashboardSettings> | null;
          };
          if (data.settings) {
            const loaded = data.settings;
            setSettings((prev) => ({
              ...prev,
              defaultTerm:
                loaded.defaultTerm === 'spring-2026' || loaded.defaultTerm === 'fall-2025'
                  ? loaded.defaultTerm
                  : 'fall-2026',
              attendanceWarningThreshold:
                loaded.attendanceWarningThreshold ?? prev.attendanceWarningThreshold,
              passingScoreThreshold:
                loaded.passingScoreThreshold ?? prev.passingScoreThreshold,
              honorsScoreThreshold:
                loaded.honorsScoreThreshold ?? prev.honorsScoreThreshold,
              tableDensity:
                loaded.tableDensity === 'compact' ? 'compact' : 'comfortable',
              reducedMotion: Boolean(loaded.reducedMotion),
              attendanceAlertsEnabled:
                loaded.attendanceAlertsEnabled ?? prev.attendanceAlertsEnabled,
            }));
            if (
              loaded.defaultTerm === 'fall-2026' ||
              loaded.defaultTerm === 'spring-2026' ||
              loaded.defaultTerm === 'fall-2025'
            ) {
              setSelectedTerm(loaded.defaultTerm);
            }
          }
        }

        if (!cancelled && notesRes.ok) {
          const data = (await notesRes.json()) as {
            notes?: StudentAdvisorNote[];
          };
          if (Array.isArray(data.notes)) {
            const map: Record<string, StudentAdvisorNote> = {};
            for (const item of data.notes) {
              map[item.studentId] = item;
            }
            setStudentNotes(map);
          }
        }
      } catch {
        // Ignore transient fetch errors on initial load
      }
    };

    void syncUserData();
    return () => {
      cancelled = true;
    };
  }, [user, getAuthHeaders]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedStudent(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleNavigateFromNotification = (notif: AcademicNotification) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    setActiveSection(notif.targetSection);
  };

  const persistSettings = async (next: DashboardSettings) => {
    setSettings(next);
    if (next.defaultTerm !== settings.defaultTerm) {
      handleChangeTerm(next.defaultTerm);
    }
    if (!user) return;
    try {
      const headers = await getAuthHeaders();
      await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(next),
      });
    } catch {
      // Settings remain applied in client state if offline
    }
  };

  const handleSaveStudentNote = async (
    studentId: string,
    note: string,
    checkinScheduled: boolean
  ) => {
    const nextEntry: StudentAdvisorNote = {
      studentId,
      note,
      checkinScheduled,
    };
    setStudentNotes((prev) => ({
      ...prev,
      [studentId]: nextEntry,
    }));

    if (!user) return;
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/student-notes/${encodeURIComponent(studentId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify({ note, checkinScheduled }),
    });
    if (res.ok) {
      const data = (await res.json()) as { note?: StudentAdvisorNote };
      if (data.note) {
        setStudentNotes((prev) => ({
          ...prev,
          [studentId]: data.note!,
        }));
      }
    }
  };

  const welcomeMessage = user?.displayName
    ? `Welcome back, ${user.displayName}`
    : 'Welcome back, Dr. Vance';

  return (
    <div className="studentiq-backdrop relative min-h-screen text-[#F8FAFC] flex">
      {/* Extremely subtle architectural grid lines */}
      <div
        className="studentiq-grid-overlay pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 flex min-h-screen w-full">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex flex-1 flex-col min-w-0">
          <Header
            sectionTitle={SECTION_TITLES[activeSection]}
            welcomeMessage={welcomeMessage}
            currentDateLabel={currentDateLabel}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            students={dataset.students}
            onSelectStudent={setInspectedStudent}
            notifications={notifications}
            onMarkAllRead={handleMarkAllRead}
            onNavigateFromNotification={handleNavigateFromNotification}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenSettings={() => setActiveSection('settings')}
          />

          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] w-full mx-auto">
            {activeSection === 'overview' && (
              <OverviewView
                dataset={dataset}
                selectedTerm={selectedTerm}
                onChangeTerm={handleChangeTerm}
                selectedDepartment={selectedDepartment}
                onChangeDepartment={setSelectedDepartment}
                searchQuery={searchQuery}
                settings={settings}
                loading={loading}
                currentDateLabel={currentDateLabel}
                onSelectStudent={setInspectedStudent}
                onNavigateSection={setActiveSection}
              />
            )}

            {activeSection === 'academic-performance' && (
              <AcademicPerformanceView
                dataset={dataset}
                selectedDepartment={selectedDepartment}
                onChangeDepartment={setSelectedDepartment}
                settings={settings}
              />
            )}

            {activeSection === 'attendance-analytics' && (
              <AttendanceAnalyticsView
                dataset={dataset}
                selectedDepartment={selectedDepartment}
                onChangeDepartment={setSelectedDepartment}
                settings={settings}
                onSelectStudent={setInspectedStudent}
              />
            )}

            {activeSection === 'student-insights' && (
              <StudentInsightsView
                dataset={dataset}
                selectedDepartment={selectedDepartment}
                onChangeDepartment={setSelectedDepartment}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                settings={settings}
                onSelectStudent={setInspectedStudent}
              />
            )}

            {activeSection === 'top-performers' && (
              <TopPerformersView
                dataset={dataset}
                selectedDepartment={selectedDepartment}
                onChangeDepartment={setSelectedDepartment}
                settings={settings}
                onSelectStudent={setInspectedStudent}
              />
            )}

            {activeSection === '3d-observatory' && (
              <ThreeObservatoryView dataset={dataset} />
            )}

            {activeSection === 'ai-advisor' && (
              <AiAdvisorChatView dataset={dataset} settings={settings} />
            )}

            {activeSection === 'search-grounding' && (
              <SearchGroundingView dataset={dataset} />
            )}

            {activeSection === 'photo-to-video' && <PhotoToVideoView />}

            {activeSection === 'reports-export' && (
              <ReportsExportView dataset={dataset} settings={settings} />
            )}

            {activeSection === 'settings' && (
              <SettingsView
                settings={settings}
                onUpdateSettings={(next) => void persistSettings(next)}
                onResetSettings={() => void persistSettings(DEFAULT_SETTINGS)}
              />
            )}
          </main>
        </div>
      </div>

      <StudentDrawer
        student={inspectedStudent}
        settings={settings}
        savedNote={inspectedStudent ? studentNotes[inspectedStudent.id] : undefined}
        onSaveNote={handleSaveStudentNote}
        onClose={() => setInspectedStudent(null)}
      />
    </div>
  );
}
