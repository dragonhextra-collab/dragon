export type LandingTheme = 'midnight' | 'cobalt' | 'emerald' | 'royal';
export type DashboardTheme = 'ocean' | 'emerald' | 'royal' | 'sunset';
export type BgTarget = 'all' | 'student' | 'teacher';
export type LockedPkgAlertMode = 'modal' | 'banner' | 'both';
export type QuestionType = 'pg' | 'pgk' | 'bs';
export type StaffRole = 'admin' | 'teacher' | 'shadow';
export type PortalTab = 'dashboard' | 'exam_prep' | 'history';
export type StaffTab =
  | 'bank'
  | 'packages'
  | 'students'
  | 'status'
  | 'livescore'
  | 'results'
  | 'certificate'
  | 'accounts'
  | 'settings';

export interface AppSettings {
  title: string;
  highlightText: string;
  subtitle: string;
  loginHeading: string;
  loginSub: string;
  showDemoAccounts: boolean;
  showLandingHighlights: boolean;
  landingPillText: string;
  landingTopBadge: string;
  landingTheme: LandingTheme;
  poweredBy: string;
  webIconUrl: string;
  logoUrl: string;
  loginIconUrl: string;
  bgUrl: string;
  bgTarget: BgTarget;
  durationMinutes: number;
  examToken: string;
  shuffleQuestions: boolean;
  dashboardTheme: DashboardTheme;
  dashboardBadgeText: string;
  dashboardGreetingPrefix: string;
  dashboardHelperText: string;
  dashboardCtaLabel: string;
  showDashboardStats: boolean;
  showDashboardIdentity: boolean;
  lockedPkgAlertTitle: string;
  lockedPkgAlertMessage: string;
  lockedPkgAlertMode: LockedPkgAlertMode;
  lockedPkgPdfBtnLabel: string;
  lockedPkgPdfName: string;
  lockedPkgPdfData: string;
}

export interface AdminAccount {
  id: string;
  name: string;
  roleNote?: string;
  username: string;
  password: string;
}

export interface TeacherAccount {
  id: string;
  name: string;
  subjectNote?: string;
  username: string;
  password: string;
}

export interface ShadowTeacherAccount {
  id: string;
  name: string;
  school: string;
  username: string;
  password: string;
}

export interface Subject {
  code: string;
  name: string;
  isActive: boolean;
}

export interface Student {
  id: string;
  nisn: string;
  name: string;
  birthPlaceDate?: string;
  participantNo?: string;
  npsn?: string;
  executorNpsn?: string;
  executorSchool?: string;
  examDateRange?: string;
  school: string;
  username: string;
  password: string;
  unlockedPackages?: string[];
}

export interface CertificateConfig {
  ministryHeader: string;
  certTitle: string;
  academicYear: string;
  regulationText: string;
  pedomanText: string;
  issueCity: string;
  certificateDate: string;
  certificateNumber: string;
  principalName: string;
  defaultNpsn: string;
  defaultExecutorNpsn: string;
  defaultExecutorSchool: string;
  defaultExamDateRange: string;
}

export interface Question {
  id: string;
  subject: string;
  type: QuestionType;
  score: number;
  lockedOrder: boolean;
  text: string;
  image: string;
  options: string[];
  statements: string[];
  correctAnswer: number | number[];
  explanation: string;
}

export interface ExamPackage {
  id: string;
  name: string;
  description: string;
  subjectCodes: string[];
  useAllSubjects: boolean;
  isActive: boolean;
  isLocked: boolean;
}

export interface ViolationLog {
  no: number;
  reason: string;
  time: string;
}

export type AnswerValue = number | number[];

export interface ExamResult {
  id: string;
  studentId: string;
  studentName: string;
  nisn: string;
  username: string;
  school: string;
  subject: string;
  packageId: string;
  packageName: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  startedAt: string;
  startedAtMs: number;
  finishedAt: string;
  finishedAtMs: number;
  durationSeconds: number;
  durationText: string;
  violations: number;
  violationLogs: ViolationLog[];
  autoSubmittedByViolation: boolean;
  answers: Record<string, AnswerValue>;
  questionsSnapshot: Question[];
}

export interface ActiveDraft {
  studentId: string;
  studentName: string;
  username: string;
  school: string;
  subject: string;
  packageId: string;
  packageName: string;
  idx: number;
  answers: Record<string, AnswerValue>;
  doubts: Record<string, boolean>;
  remaining: number;
  totalSeconds: number;
  startedAt: string;
  startedAtMs: number;
  violations: number;
  violationLogs: ViolationLog[];
}

export interface AppState {
  settings: AppSettings;
  adminAccounts: AdminAccount[];
  teacherAccounts: TeacherAccount[];
  shadowTeacherAccounts: ShadowTeacherAccount[];
  subjects: Subject[];
  students: Student[];
  certificateConfig: CertificateConfig;
  questions: Question[];
  examPackages: ExamPackage[];
  activePackageId: string;
  results: ExamResult[];
  activeDraft: ActiveDraft | null;
}

export interface ModalConfig {
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'danger';
  showCancel?: boolean;
  confirmText?: string;
  onConfirm?: (() => void) | null;
  extraAction?: {
    label: string;
    onClick: () => void;
  } | null;
}
