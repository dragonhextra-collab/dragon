import type { AppState, AnswerValue, ExamResult, Question } from '../types';

export const STORAGE_KEY = 'cbt_tryout_single_v2';
export const MAX_SESSIONS = 6;
export const MAX_EXAM_VIOLATIONS = 5;
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const DEFAULT_FAVICON_SVG =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%231e3a8a'/%3E%3Cpath d='M32 14L9 25l23 11 19-9v13h4V25L32 14z' fill='%23ffffff'/%3E%3Cpath d='M19 34v9c0 5 6 8 13 8s13-3 13-8v-9l-13 6-13-6z' fill='%2338bdf8'/%3E%3C/svg%3E";

export const DEFAULT_CARD_LOGO_SVG =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Cpolygon points='40,4 72,22 72,58 40,76 8,58 8,22' fill='%231d4ed8' stroke='%230f172a' stroke-width='3'/%3E%3Ccircle cx='40' cy='40' r='22' fill='%23ffffff'/%3E%3Cpath d='M40 22l14 7-14 7-14-7 14-7zm-9 14v8c0 4 4 7 9 7s9-3 9-7v-8l-9 4.5-9-4.5z' fill='%231e3a8a'/%3E%3C/svg%3E";

export const uid = (prefix = 'id'): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function formatDurationLabel(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  if (hrs > 0) return `${hrs} jam ${mins} mnt ${remSec} dtk`;
  if (mins > 0) return `${mins} menit ${remSec} detik`;
  return `${remSec} detik`;
}

export function getResultDurationText(res?: ExamResult | null): string {
  if (!res) return '-';
  if (res.durationText && String(res.durationText).trim()) return String(res.durationText).trim();
  if (typeof res.durationSeconds === 'number' && !Number.isNaN(res.durationSeconds)) {
    return formatDurationLabel(res.durationSeconds);
  }
  if (res.startedAtMs && res.finishedAtMs && res.finishedAtMs >= res.startedAtMs) {
    return formatDurationLabel(Math.round((res.finishedAtMs - res.startedAtMs) / 1000));
  }
  return '-';
}

export function evaluateQuestionScore(q: Question, ans: AnswerValue | undefined): number {
  const maxPt = Number(q.score) || 10;
  if (q.type === 'pg') {
    return ans === Number(q.correctAnswer) ? maxPt : 0;
  }
  if (q.type === 'pgk') {
    const corr = Array.isArray(q.correctAnswer) ? [...q.correctAnswer].sort((a, b) => a - b) : [];
    const user = Array.isArray(ans) ? [...ans].sort((a, b) => a - b) : [];
    return corr.length === user.length && corr.every((v, i) => v === user[i]) ? maxPt : 0;
  }
  const corr = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
  const user = Array.isArray(ans) ? ans : [];
  if (!corr.length) return 0;
  let matched = 0;
  corr.forEach((v, i) => {
    if (user[i] === v) matched++;
  });
  return (matched / corr.length) * maxPt;
}

export const DEFAULT_STATE: AppState = {
  settings: {
    title: 'Asah Kemampuan Tes Kemampuan Akademik SD',
    highlightText: 'Tes Kemampuan Akademik SD',
    subtitle:
      'Platform simulasi ujian terpadu untuk mempersiapkan siswa kelas 6 SD menghadapi asesmen akhir dengan fitur multi-mata pelajaran, timer otomatis, dan pembahasan lengkap.',
    loginHeading: 'Login Peserta Ujian',
    loginSub: 'Masukkan Username dan Password dari Kartu Peserta',
    showDemoAccounts: true,
    showLandingHighlights: true,
    landingPillText: 'Simulasi Asesmen Terstandar · Berbasis Web',
    landingTopBadge: 'CBT Mandiri SD',
    landingTheme: 'midnight',
    poweredBy: 'Powered by Rahmat Basuki, S.Pd.',
    webIconUrl: '',
    logoUrl: '',
    loginIconUrl: '',
    bgUrl: '',
    bgTarget: 'all',
    durationMinutes: 30,
    examToken: 'UJIAN26',
    shuffleQuestions: false,
    dashboardTheme: 'ocean',
    dashboardBadgeText: 'Peserta Terverifikasi · Siap Mengikuti Try Out',
    dashboardGreetingPrefix: 'Selamat Datang,',
    dashboardHelperText:
      'Pantau progres sesi ujian, nilai rata-rata, dan mulai sesi mata pelajaran aktif langsung dari panel peserta.',
    dashboardCtaLabel: 'Mulai Sesi Ujian',
    showDashboardStats: true,
    showDashboardIdentity: true,
    lockedPkgAlertTitle: 'Paket Soal Terkunci',
    lockedPkgAlertMessage:
      'Paket soal "{packageName}" saat ini terkunci atau belum dibuka untuk akun Anda. Silakan hubungi admin/pengawas ujian untuk membuka akses paket.',
    lockedPkgAlertMode: 'modal',
    lockedPkgPdfBtnLabel: 'Klik Disini',
    lockedPkgPdfName: '',
    lockedPkgPdfData: ''
  },
  adminAccounts: [
    { id: 'adm-1', name: 'Administrator Utama', roleNote: 'Administrator', username: 'admin', password: '1234' }
  ],
  teacherAccounts: [
    { id: 'tch-1', name: 'Guru Mata Pelajaran', subjectNote: 'Semua Mapel', username: 'guru', password: '1234' }
  ],
  shadowTeacherAccounts: [
    {
      id: 'shd-1',
      name: 'Guru Bayangan SD Negeri Bendungan',
      school: 'SD NEGERI BENDUNGAN',
      username: 'bayangan',
      password: '123'
    }
  ],
  subjects: [
    { code: 'bindo', name: 'Bahasa Indonesia', isActive: true },
    { code: 'mtk', name: 'Matematika', isActive: true }
  ],
  students: [
    {
      id: 'stu-1',
      nisn: '0081234567',
      name: 'Budi Santoso',
      birthPlaceDate: 'KLATEN, 12 Maret 2014',
      participantNo: 'T1-26-03-18-0810-0001-4',
      npsn: '20331610',
      executorNpsn: '20331610',
      executorSchool: 'SD NEGERI BENDUNGAN',
      examDateRange: '20 s.d 21 April 2026',
      school: 'SD NEGERI BENDUNGAN',
      username: 'budi01',
      password: '123',
      unlockedPackages: ['pkg-tka-reguler']
    },
    {
      id: 'stu-2',
      nisn: '0087654321',
      name: 'Siti Aminah',
      birthPlaceDate: 'KLATEN, 19 Juni 2014',
      participantNo: 'T1-26-03-18-0810-0002-3',
      npsn: '20331610',
      executorNpsn: '20331610',
      executorSchool: 'SD NEGERI BENDUNGAN',
      examDateRange: '20 s.d 21 April 2026',
      school: 'SD NEGERI BENDUNGAN',
      username: 'siti02',
      password: '123',
      unlockedPackages: ['pkg-tka-reguler']
    }
  ],
  certificateConfig: {
    ministryHeader: 'KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH\nREPUBLIK INDONESIA',
    certTitle: 'SERTIFIKAT HASIL TES KEMAMPUAN AKADEMIK\nSEKOLAH DASAR',
    academicYear: 'TAHUN AJARAN 2025/2026',
    regulationText:
      'Berdasarkan Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 9 Tahun 2025 tentang Tes Kemampuan Akademik menerbitkan Sertifikat Hasil Tes Kemampuan Akademik (SHTKA) kepada:',
    pedomanText:
      'yang telah mengikuti TKA sesuai Pedoman Penyelenggaraan, Nomor 56 yang diterbitkan tahun 2026 dengan hasil:',
    issueCity: 'Kabupaten Klaten',
    certificateDate: '2026-06-08',
    certificateNumber: 'TKA26-DHWU9F6AK',
    principalName: 'SUMARDI, S.Pd.SD.',
    defaultNpsn: '20331610',
    defaultExecutorNpsn: '20331610',
    defaultExecutorSchool: 'SD NEGERI BENDUNGAN',
    defaultExamDateRange: '20 s.d 21 April 2026'
  },
  questions: [
    {
      id: 'bi-pg-1',
      subject: 'bindo',
      type: 'pg',
      score: 10,
      lockedOrder: false,
      text: 'Bacalah kutipan teks berikut!\n"Kebun sayur di halaman belakang rumah Raka awalnya dipenuhi rumput liar dan kaleng bekas. Raka bersama ayahnya membersihkan lahan, membuat bedengan, lalu menanam bayam, sawi, dan tomat menggunakan pupuk kompos buatan sendiri. Tiga pekan kemudian, hasil panennya tidak hanya mencukupi kebutuhan lauk keluarga, tetapi juga dibagikan kepada tetangga yang membutuhkan."\n\nSimpulan paling tepat yang mencerminkan nilai utama dari cerita tersebut adalah...',
      image: '',
      options: [
        'Menanam sayuran di halaman rumah membutuhkan biaya besar dan waktu bertahun-tahun',
        'Pemanfaatan lahan sempit dan pupuk alami dapat menumbuhkan kemandirian sekaligus kepedulian sosial',
        'Kaleng bekas di halaman rumah sebaiknya dibakar agar lahan cepat bersih untuk ditanami',
        'Hasil panen sayuran paling baik dijual seluruhnya ke pasar sebelum dibagikan ke keluarga'
      ],
      statements: [],
      correctAnswer: 1,
      explanation:
        'Teks menunjukkan bahwa memanfaatkan lahan pekarangan dengan pupuk kompos memberi manfaat ekonomi keluarga sekaligus memperkuat kepedulian sosial kepada tetangga.'
    },
    {
      id: 'mtk-pg-1',
      subject: 'mtk',
      type: 'pg',
      score: 10,
      lockedOrder: false,
      text: 'Sebuah tangki air mula-mula berisi 240 liter. Pada pukul 07.00, air dialirkan keluar dengan debit 4 liter/menit selama 25 menit. Setelah itu, air diisi kembali dengan selang berdebit 6 liter/menit selama 15 menit. Volume air di dalam tangki sekarang adalah...',
      image: '',
      options: ['250 liter', '230 liter', '270 liter', '210 liter'],
      statements: [],
      correctAnswer: 1,
      explanation:
        'Air keluar = 4 × 25 = 100 liter (sisa 240 - 100 = 140 liter). Air masuk = 6 × 15 = 90 liter. Volume akhir = 140 + 90 = 230 liter.'
    }
  ],
  examPackages: [
    {
      id: 'pkg-tka-reguler',
      name: 'Paket Reguler TKA SD',
      description: 'Paket utama seluruh mata pelajaran aktif untuk simulasi TKA SD.',
      subjectCodes: ['bindo', 'mtk'],
      useAllSubjects: true,
      isActive: true,
      isLocked: false
    }
  ],
  activePackageId: 'pkg-tka-reguler',
  results: [],
  activeDraft: null
};
