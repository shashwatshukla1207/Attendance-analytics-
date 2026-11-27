export type NavSectionId =
  | 'overview'
  | 'academic-performance'
  | 'attendance-analytics'
  | 'student-insights'
  | 'top-performers'
  | '3d-observatory'
  | 'ai-advisor'
  | 'search-grounding'
  | 'photo-to-video'
  | 'reports-export'
  | 'settings';

export type ChatModelId =
  | 'gemini-4-hydrogen'
  | 'gemini-3.1-flash-lite'
  | 'gemini-4-carbon'
  | 'gemini-4-neon';

export type AdvisorRoleId =
  | 'academic-advisor'
  | 'cohort-analyst'
  | 'curriculum-strategist'
  | 'attendance-coach';

export interface ChatMessageItem {
  id?: number;
  role: 'user' | 'model';
  model: ChatModelId | string;
  systemRole: AdvisorRoleId | string;
  content: string;
  createdAt?: string;
}

export interface GroundedSource {
  title: string;
  uri: string;
}

export interface SearchReportItem {
  id?: number;
  query: string;
  answer: string;
  sources: GroundedSource[];
  createdAt?: string;
}

export interface StudentAdvisorNote {
  studentId: string;
  note: string;
  checkinScheduled: boolean;
  updatedAt?: string;
}

export type TermId = 'fall-2026' | 'spring-2026' | 'fall-2025';

export type DepartmentName =
  | 'Computer Science'
  | 'Data Science'
  | 'Electrical Engineering'
  | 'Mathematics'
  | 'Business Analytics'
  | 'Biomedical Sciences';

export type StudentStanding = 'Honors' | 'Good Standing' | 'At-Risk' | 'Probation';

export interface SubjectMetric {
  code: string;
  name: string;
  department: DepartmentName;
  averageScore: number;
  targetBenchmark: number;
  passRate: number;
  attendanceRate: number;
  enrolledCount: number;
  deltaVsPrevTerm: number;
}

export interface DepartmentMetric {
  name: DepartmentName;
  shortName: string;
  enrolledStudents: number;
  passRate: number;
  averageScore: number;
  attendanceRate: number;
  honorsCount: number;
  atRiskCount: number;
  deltaPassRate: number;
}

export interface AttendanceBand {
  label: string;
  range: string;
  count: number;
  percentage: number;
  category: 'optimal' | 'steady' | 'watch' | 'critical';
}

export interface GradeBucket {
  grade: string;
  range: string;
  count: number;
  percentage: number;
}

export interface MonthlyTrendPoint {
  month: string;
  performanceAvg: number;
  attendanceAvg: number;
  passRate: number;
}

export interface StudentSubjectScore {
  subject: string;
  code: string;
  score: number;
  attendance: number;
  credits: number;
}

export interface StudentRecord {
  id: string;
  name: string;
  email: string;
  department: DepartmentName;
  year: 'Freshman' | 'Sophomore' | 'Junior' | 'Senior';
  gpa: number;
  averageScore: number;
  attendanceRate: number;
  creditsCompleted: number;
  trendDelta: number;
  advisor: string;
  lastActive: string;
  monthlyAttendance: number[];
  subjects: StudentSubjectScore[];
}

export interface TermDataset {
  id: TermId;
  label: string;
  period: string;
  totalCohortSize: number;
  cohortGrowthPct: number;
  avgPerformanceDelta: number;
  avgAttendanceDelta: number;
  passRateDelta: number;
  subjects: SubjectMetric[];
  departments: DepartmentMetric[];
  attendanceBands: AttendanceBand[];
  gradeDistribution: GradeBucket[];
  monthlyTrends: MonthlyTrendPoint[];
  students: StudentRecord[];
}

export interface AcademicNotification {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'critical' | 'positive';
  read: boolean;
  targetSection: NavSectionId;
}

export interface DashboardSettings {
  defaultTerm: TermId;
  attendanceWarningThreshold: number;
  passingScoreThreshold: number;
  honorsScoreThreshold: number;
  tableDensity: 'comfortable' | 'compact';
  reducedMotion: boolean;
  emailDigestEnabled: boolean;
  attendanceAlertsEnabled: boolean;
  probationAlertsEnabled: boolean;
}
