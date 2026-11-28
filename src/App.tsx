import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppModal, StaffLoginModal } from './components/AppModal';
import { ExamView } from './components/ExamView';
import { LandingView } from './components/LandingView';
import { PortalView, isPackageUnlockedForStudent } from './components/PortalView';
import { ResultView } from './components/ResultView';
import { StaffPanel } from './components/StaffPanel';
import {
  MAX_EXAM_VIOLATIONS,
  MAX_SESSIONS,
  evaluateQuestionScore,
  formatDurationLabel,
  uid
} from './data/defaultState';
import type {
  AdminAccount,
  AnswerValue,
  AppState,
  ExamPackage,
  ExamResult,
  ModalConfig,
  PortalTab,
  Question,
  ShadowTeacherAccount,
  StaffRole,
  StaffTab,
  Student,
  TeacherAccount,
  ViolationLog
} from './types';
import {
  applyWebFavicon,
  downloadLockedPackagePdf,
  loadState,
  persistState,
  setupPwaManifest
} from './utils/storage';

type ViewMode = 'landing' | 'portal' | 'exam' | 'result' | 'staff';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface ExamRuntime {
  subject: string;
  packageId: string;
  packageName: string;
  questions: Question[];
  idx: number;
  answers: Record<string, AnswerValue>;
  doubts: Record<string, boolean>;
  remaining: number;
  totalSeconds: number;
  startedAt: string;
  startedAtMs: number;
  violations: number;
  violationLogs: ViolationLog[];
  autoSubmitted: boolean;
}

const EMPTY_EXAM: ExamRuntime = {
  subject: '',
  packageId: '',
  packageName: '',
  questions: [],
  idx: 0,
  answers: {},
  doubts: {},
  remaining: 0,
  totalSeconds: 1800,
  startedAt: '',
  startedAtMs: 0,
  violations: 0,
  violationLogs: [],
  autoSubmitted: false
};

function isFullscreenNow(): boolean {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    mozFullScreenElement?: Element | null;
    msFullscreenElement?: Element | null;
  };
  return Boolean(
    doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement
  );
}

async function requestExamFullscreen(): Promise<boolean> {
  if (isFullscreenNow()) return true;
  const rootEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
    mozRequestFullScreen?: () => Promise<void> | void;
    msRequestFullscreen?: () => Promise<void> | void;
  };
  const reqFn =
    rootEl.requestFullscreen ||
    rootEl.webkitRequestFullscreen ||
    rootEl.mozRequestFullScreen ||
    rootEl.msRequestFullscreen;
  if (!reqFn) return false;
  try {
    await reqFn.call(rootEl);
    return true;
  } catch {
    return false;
  }
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [view, setView] = useState<ViewMode>('landing');
  const [modal, setModal] = useState<ModalConfig | null>(null);
  const [staffLoginOpen, setStaffLoginOpen] = useState(false);
  const [printHtml, setPrintHtml] = useState('');

  // PWA install prompt
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  // Student session state
  const [studentId, setStudentId] = useState<string | null>(null);
  const [portalTab, setPortalTab] = useState<PortalTab>('dashboard');
  const [selectedPkgId, setSelectedPkgId] = useState<string>('');
  const [selectedSubj, setSelectedSubj] = useState<string>('bindo');
  const [lockedPkgNotice, setLockedPkgNotice] = useState<{
    title: string;
    message: string;
    packageName: string;
  } | null>(null);

  // Active exam state
  const [exam, setExam] = useState<ExamRuntime>(EMPTY_EXAM);
  const examRef = useRef<ExamRuntime>(exam);
  examRef.current = exam;

  // Latest result state
  const [latestRes, setLatestRes] = useState<ExamResult | null>(null);
  const [resultInitialDiscussion, setResultInitialDiscussion] = useState(false);

  // Staff session state
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null);
  const [staffUser, setStaffUser] = useState<
    AdminAccount | TeacherAccount | ShadowTeacherAccount | null
  >(null);
  const [staffTab, setStaffTab] = useState<StaffTab>('bank');

  const lastViolationAtRef = useRef<number>(0);
  const guardModalOpenRef = useRef<boolean>(false);

  const currentStudent: Student | null = studentId
    ? state.students.find((s) => s.id === studentId) || null
    : null;

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      const ok = persistState(next);
      if (!ok) {
        setModal({
          title: 'Penyimpanan Penuh',
          message:
            'Ukuran gambar atau data melebihi batas penyimpanan lokal browser. Gunakan ukuran gambar yang lebih kecil atau URL gambar.',
          type: 'warning'
        });
      }
      return next;
    });
  }, []);

  // Sync favicon, title, and PWA manifest whenever settings change
  useEffect(() => {
    applyWebFavicon(state.settings);
    setupPwaManifest(state.settings);
    if (state.settings.title) {
      document.title = `${state.settings.title} — CBT Mandiri`;
    }
  }, [state.settings]);

  // Listen to beforeinstallprompt for PWA
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Sync exam lockdown body classes
  useEffect(() => {
    document.body.classList.toggle('exam-lockdown', view === 'exam');
    document.body.classList.toggle('exam-fullscreen-active', isFullscreenNow());
  }, [view]);

  // Finish Exam Helper
  const finishExam = useCallback(
    (isAuto = false) => {
      const ex = examRef.current;
      if (!currentStudent || !ex.questions.length) {
        setView('portal');
        return;
      }

      let earned = 0;
      let maxTotal = 0;
      let correctCount = 0;
      ex.questions.forEach((q) => {
        const pt = Number(q.score) || 10;
        maxTotal += pt;
        const sc = evaluateQuestionScore(q, ex.answers[q.id]);
        earned += sc;
        if (sc >= pt) correctCount++;
      });

      const finalScore = maxTotal > 0 ? Math.round((earned / maxTotal) * 1000) / 10 : 0;
      const finishedAtMs = Date.now();
      const durationSeconds = Math.max(
        1,
        Math.round((finishedAtMs - (ex.startedAtMs || finishedAtMs)) / 1000)
      );

      const resObj: ExamResult = {
        id: uid('res'),
        studentId: currentStudent.id,
        studentName: currentStudent.name,
        nisn: currentStudent.nisn || '',
        username: currentStudent.username,
        school: currentStudent.school || '',
        subject: ex.subject,
        packageId: ex.packageId,
        packageName: ex.packageName,
        score: finalScore,
        correctCount,
        totalQuestions: ex.questions.length,
        startedAt: ex.startedAt,
        startedAtMs: ex.startedAtMs,
        finishedAt: new Date(finishedAtMs).toLocaleString('id-ID'),
        finishedAtMs,
        durationSeconds,
        durationText: formatDurationLabel(durationSeconds),
        violations: ex.violations || 0,
        violationLogs: Array.isArray(ex.violationLogs) ? ex.violationLogs : [],
        autoSubmittedByViolation: Boolean(
          isAuto && (ex.violations || 0) >= MAX_EXAM_VIOLATIONS
        ),
        answers: JSON.parse(JSON.stringify(ex.answers)) as Record<string, AnswerValue>,
        questionsSnapshot: JSON.parse(JSON.stringify(ex.questions)) as Question[]
      };

      updateState((prev) => ({
        ...prev,
        results: [...prev.results, resObj],
        activeDraft: null
      }));

      setExam(EMPTY_EXAM);
      setLatestRes(resObj);
      setResultInitialDiscussion(false);
      setModal(null);
      guardModalOpenRef.current = false;
      setView('result');
    },
    [currentStudent, updateState]
  );

  // Save active draft to state/localStorage
  const syncDraftToStorage = useCallback(
    (nextExam: ExamRuntime) => {
      if (!currentStudent || !nextExam.questions.length) return;
      updateState((prev) => ({
        ...prev,
        activeDraft: {
          studentId: currentStudent.id,
          studentName: currentStudent.name,
          username: currentStudent.username,
          school: currentStudent.school,
          subject: nextExam.subject,
          packageId: nextExam.packageId,
          packageName: nextExam.packageName,
          idx: nextExam.idx,
          answers: nextExam.answers,
          doubts: nextExam.doubts,
          remaining: nextExam.remaining,
          totalSeconds: nextExam.totalSeconds,
          startedAt: nextExam.startedAt,
          startedAtMs: nextExam.startedAtMs,
          violations: nextExam.violations,
          violationLogs: nextExam.violationLogs
        }
      }));
    },
    [currentStudent, updateState]
  );

  // Exam countdown timer
  useEffect(() => {
    if (view !== 'exam' || !exam.questions.length) return;
    const interval = window.setInterval(() => {
      setExam((prev) => {
        if (prev.remaining <= 1) {
          window.clearInterval(interval);
          setTimeout(() => finishExam(true), 0);
          return { ...prev, remaining: 0 };
        }
        const nextRemaining = prev.remaining - 1;
        const nextEx = { ...prev, remaining: nextRemaining };
        if (nextRemaining % 5 === 0) {
          syncDraftToStorage(nextEx);
        }
        return nextEx;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [view, exam.questions.length, finishExam, syncDraftToStorage]);

  // Exam browser violation listeners (tab switch, blur, fullscreen exit, Esc, Ctrl+T/N/W)
  useEffect(() => {
    if (view !== 'exam' || !currentStudent || !exam.questions.length) return;

    const recordViolation = (reasonLabel: string) => {
      const ex = examRef.current;
      if (ex.autoSubmitted) return;
      const now = Date.now();
      if (now - lastViolationAtRef.current < 900) return;
      lastViolationAtRef.current = now;

      const nextCount = (ex.violations || 0) + 1;
      const nextLogs: ViolationLog[] = [
        ...(ex.violationLogs || []),
        {
          no: nextCount,
          reason: reasonLabel,
          time: new Date().toLocaleTimeString('id-ID')
        }
      ];

      const updated: ExamRuntime = {
        ...ex,
        violations: nextCount,
        violationLogs: nextLogs,
        autoSubmitted: nextCount >= MAX_EXAM_VIOLATIONS
      };
      setExam(updated);
      syncDraftToStorage(updated);

      if (nextCount >= MAX_EXAM_VIOLATIONS) {
        guardModalOpenRef.current = false;
        setModal(null);
        setTimeout(() => finishExam(true), 50);
        return;
      }

      if (!guardModalOpenRef.current) {
        guardModalOpenRef.current = true;
        setModal({
          title: `Peringatan Pelanggaran (${nextCount}/${MAX_EXAM_VIOLATIONS})`,
          message: `Terdeteksi pelanggaran: ${reasonLabel}. Jika pelanggaran mencapai ${MAX_EXAM_VIOLATIONS} kali, jawaban Anda akan otomatis dikirim dan ujian dinyatakan selesai.`,
          type: 'warning',
          confirmText: 'Kembali ke Layar Penuh',
          onConfirm: () => {
            guardModalOpenRef.current = false;
            requestExamFullscreen();
          }
        });
      }
    };

    const onFullscreenChange = () => {
      const isFs = isFullscreenNow();
      document.body.classList.toggle('exam-fullscreen-active', isFs);
      if (!isFs) {
        recordViolation('Keluar dari mode layar penuh / menekan tombol Esc');
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        recordViolation('Membuka atau berpindah ke tab browser lain');
      }
    };

    const onBlur = () => {
      if (!document.hidden) {
        recordViolation('Berpindah jendela atau menambah tab browser baru');
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        recordViolation('Menekan tombol Esc (keluar mode layar penuh)');
      } else if ((e.ctrlKey || e.metaKey) && ['t', 'n', 'w'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        recordViolation(
          `Mencoba membuka/menutup tab browser (${e.ctrlKey ? 'Ctrl' : 'Cmd'}+${e.key.toUpperCase()})`
        );
      }
    };

    ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(
      (evt) => document.addEventListener(evt, onFullscreenChange)
    );
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(
        (evt) => document.removeEventListener(evt, onFullscreenChange)
      );
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [view, currentStudent, exam.questions.length, finishExam, syncDraftToStorage]);

  const handleStudentLogin = (username: string, password: string) => {
    const u = username.trim().toLowerCase();
    const p = password.trim();
    const stu = state.students.find((x) => x.username.toLowerCase() === u && x.password === p);
    if (!stu) {
      setModal({
        title: 'Login Gagal',
        message:
          'Username atau password siswa tidak sesuai. Periksa kembali Kartu Peserta Anda.',
        type: 'danger'
      });
      return;
    }
    const activeSubs = state.subjects.filter((sub) => sub.isActive);
    setStudentId(stu.id);
    setPortalTab('dashboard');
    setSelectedSubj(activeSubs[0]?.code || 'bindo');
    setSelectedPkgId(state.activePackageId || state.examPackages[0]?.id || '');
    setLockedPkgNotice(null);
    setView('portal');
  };

  const handleStaffLogin = (username: string, password: string) => {
    const u = username.trim().toLowerCase();
    const p = password.trim();
    const adm = state.adminAccounts.find(
      (x) => x.username.toLowerCase() === u && x.password === p
    );
    if (adm) {
      setStaffRole('admin');
      setStaffUser(adm);
      setStaffTab('bank');
      setStaffLoginOpen(false);
      setView('staff');
      return;
    }
    const tch = state.teacherAccounts.find(
      (x) => x.username.toLowerCase() === u && x.password === p
    );
    if (tch) {
      setStaffRole('teacher');
      setStaffUser(tch);
      setStaffTab('bank');
      setStaffLoginOpen(false);
      setView('staff');
      return;
    }
    const shd = (state.shadowTeacherAccounts || []).find(
      (x) => x.username.toLowerCase() === u && x.password === p
    );
    if (shd) {
      setStaffRole('shadow');
      setStaffUser(shd);
      setStaffTab('livescore');
      setStaffLoginOpen(false);
      setView('staff');
      return;
    }
    setModal({
      title: 'Akses Ditolak',
      message: 'Username atau password Admin/Guru tidak valid.',
      type: 'danger'
    });
  };

  const handleSelectPackage = (pkg: ExamPackage) => {
    if (!currentStudent) return;
    const unlocked = isPackageUnlockedForStudent(pkg, currentStudent);
    if (!unlocked) {
      const s = state.settings;
      const rawMsg =
        s.lockedPkgAlertMessage ||
        'Paket soal "{packageName}" saat ini terkunci atau belum dibuka untuk akun Anda. Silakan hubungi admin/pengawas ujian untuk membuka akses paket.';
      const formattedMsg = rawMsg.replace(/\{packageName\}/gi, pkg.name);
      const mode = s.lockedPkgAlertMode || 'modal';
      if (mode === 'banner' || mode === 'both') {
        setLockedPkgNotice({
          title: s.lockedPkgAlertTitle || 'Paket Soal Terkunci',
          message: formattedMsg,
          packageName: pkg.name
        });
      } else {
        setLockedPkgNotice(null);
      }
      if (mode === 'modal' || mode === 'both') {
        const hasPdf = Boolean(s.lockedPkgPdfData);
        setModal({
          title: s.lockedPkgAlertTitle || 'Paket Soal Terkunci',
          message: formattedMsg,
          type: 'warning',
          confirmText: 'Mengerti',
          extraAction: hasPdf
            ? {
                label: s.lockedPkgPdfBtnLabel || 'Klik Disini',
                onClick: () => downloadLockedPackagePdf(s)
              }
            : null
        });
      }
      return;
    }
    setSelectedPkgId(pkg.id);
    setLockedPkgNotice(null);
  };

  const handleStartExam = (
    tokenInput: string,
    pkg: ExamPackage | undefined,
    subjCode: string
  ) => {
    if (!currentStudent) return;
    if (tokenInput.trim().toUpperCase() !== (state.settings.examToken || '').toUpperCase()) {
      setModal({
        title: 'Token Salah',
        message:
          'Token ujian yang Anda masukkan tidak sesuai. Silakan cek kembali kepada pengawas.',
        type: 'danger'
      });
      return;
    }
    if (pkg && !isPackageUnlockedForStudent(pkg, currentStudent)) {
      handleSelectPackage(pkg);
      return;
    }
    const attempts = state.results.filter(
      (r) =>
        (r.studentId === currentStudent.id || r.username === currentStudent.username) &&
        r.subject === subjCode
    ).length;

    if (attempts >= MAX_SESSIONS) {
      setModal({
        title: 'Batas Percobaan Tercapai',
        message: `Anda sudah mengerjakan mata pelajaran ini sebanyak ${MAX_SESSIONS} kali.`,
        type: 'warning'
      });
      return;
    }

    const qList = state.questions
      .filter((q) => q.subject === subjCode)
      .map((q) => JSON.parse(JSON.stringify(q)) as Question);

    if (!qList.length) {
      setModal({
        title: 'Soal Belum Tersedia',
        message: 'Belum ada butir soal pada mata pelajaran yang dipilih.',
        type: 'warning'
      });
      return;
    }

    if (state.settings.shuffleQuestions) {
      for (let i = qList.length - 1; i > 0; i--) {
        if (qList[i].lockedOrder) continue;
        const j = Math.floor(Math.random() * (i + 1));
        if (!qList[j].lockedOrder) {
          [qList[i], qList[j]] = [qList[j], qList[i]];
        }
      }
    }

    const totalSec = Math.max(60, (Number(state.settings.durationMinutes) || 30) * 60);
    const nextExam: ExamRuntime = {
      subject: subjCode,
      packageId: pkg?.id || '',
      packageName: pkg?.name || 'Paket Reguler',
      questions: qList,
      idx: 0,
      answers: {},
      doubts: {},
      remaining: totalSec,
      totalSeconds: totalSec,
      startedAt: new Date().toLocaleString('id-ID'),
      startedAtMs: Date.now(),
      violations: 0,
      violationLogs: [],
      autoSubmitted: false
    };

    setExam(nextExam);
    syncDraftToStorage(nextExam);
    requestExamFullscreen();
    setView('exam');
  };

  const handleResumeDraft = () => {
    const draft = state.activeDraft;
    if (!draft) return;
    const qList = state.questions
      .filter((q) => q.subject === draft.subject)
      .map((q) => JSON.parse(JSON.stringify(q)) as Question);
    if (!qList.length) return;
    setExam({
      subject: draft.subject,
      packageId: draft.packageId,
      packageName: draft.packageName,
      questions: qList,
      idx: Math.min(draft.idx || 0, qList.length - 1),
      answers: draft.answers || {},
      doubts: draft.doubts || {},
      remaining: Math.max(10, draft.remaining || 60),
      totalSeconds: draft.totalSeconds || 1800,
      startedAt: draft.startedAt,
      startedAtMs: draft.startedAtMs,
      violations: draft.violations || 0,
      violationLogs: draft.violationLogs || [],
      autoSubmitted: false
    });
    requestExamFullscreen();
    setView('exam');
  };

  const handleTriggerPwaInstall = async () => {
    if (!deferredInstallPrompt) return;
    await deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    setDeferredInstallPrompt(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Area cetak tersembunyi (untuk Kartu Peserta & Sertifikat SHTKA) */}
      <div id="print-area" dangerouslySetInnerHTML={{ __html: printHtml }} />

      <AppModal modal={modal} onClose={() => setModal(null)} />
      <StaffLoginModal
        open={staffLoginOpen}
        onClose={() => setStaffLoginOpen(false)}
        onSubmit={handleStaffLogin}
      />

      {view === 'landing' && (
        <LandingView
          state={state}
          canInstallPwa={Boolean(deferredInstallPrompt)}
          onTriggerPwaInstall={handleTriggerPwaInstall}
          onOpenStaffModal={() => setStaffLoginOpen(true)}
          onStudentLogin={handleStudentLogin}
        />
      )}

      {view === 'portal' && currentStudent && (
        <PortalView
          state={state}
          student={currentStudent}
          portalTab={portalTab}
          selectedPkgId={selectedPkgId}
          selectedSubj={selectedSubj}
          lockedPkgNotice={lockedPkgNotice}
          onChangeTab={setPortalTab}
          onSelectPackage={handleSelectPackage}
          onSelectSubject={setSelectedSubj}
          onStartExam={handleStartExam}
          onResumeDraft={handleResumeDraft}
          onOpenDiscussion={(res) => {
            setLatestRes(res);
            setResultInitialDiscussion(true);
            setView('result');
          }}
          onLogout={() => {
            setStudentId(null);
            setLockedPkgNotice(null);
            setView('landing');
          }}
        />
      )}

      {view === 'exam' && currentStudent && (
        <ExamView
          student={currentStudent}
          subjects={state.subjects}
          subjectCode={exam.subject}
          questions={exam.questions}
          idx={exam.idx}
          answers={exam.answers}
          doubts={exam.doubts}
          remaining={exam.remaining}
          violations={exam.violations}
          poweredBy={state.settings.poweredBy}
          onChangeIdx={(nextIdx) => {
            const nextEx = { ...exam, idx: nextIdx };
            setExam(nextEx);
            syncDraftToStorage(nextEx);
          }}
          onSetPgAnswer={(qId, optIdx) => {
            const nextEx = { ...exam, answers: { ...exam.answers, [qId]: optIdx } };
            setExam(nextEx);
            syncDraftToStorage(nextEx);
          }}
          onTogglePgkAnswer={(qId, optIdx) => {
            const cur = Array.isArray(exam.answers[qId]) ? [...(exam.answers[qId] as number[])] : [];
            const pos = cur.indexOf(optIdx);
            if (pos >= 0) cur.splice(pos, 1);
            else cur.push(optIdx);
            cur.sort((a, b) => a - b);
            const nextEx = { ...exam, answers: { ...exam.answers, [qId]: cur } };
            setExam(nextEx);
            syncDraftToStorage(nextEx);
          }}
          onSetBsAnswer={(qId, stIdx, val) => {
            const cur = Array.isArray(exam.answers[qId]) ? [...(exam.answers[qId] as number[])] : [];
            cur[stIdx] = val;
            const nextEx = { ...exam, answers: { ...exam.answers, [qId]: cur } };
            setExam(nextEx);
            syncDraftToStorage(nextEx);
          }}
          onToggleDoubt={(qId) => {
            const nextEx = {
              ...exam,
              doubts: { ...exam.doubts, [qId]: !exam.doubts[qId] }
            };
            setExam(nextEx);
            syncDraftToStorage(nextEx);
          }}
          onConfirmFinish={() =>
            setModal({
              title: 'Konfirmasi Selesai Ujian',
              message:
                'Apakah Anda yakin ingin mengakhiri ujian dan mengirimkan semua jawaban sekarang?',
              type: 'warning',
              showCancel: true,
              confirmText: 'Ya, Kirim Jawaban',
              onConfirm: () => finishExam(false)
            })
          }
        />
      )}

      {view === 'result' && latestRes && (
        <ResultView
          result={latestRes}
          subjects={state.subjects}
          initialShowDiscussion={resultInitialDiscussion}
          onBackToPortal={() => setView('portal')}
        />
      )}

      {view === 'staff' && staffRole && (
        <StaffPanel
          state={state}
          role={staffRole}
          staffUser={staffUser}
          activeTab={staffTab}
          onChangeTab={setStaffTab}
          onUpdateState={updateState}
          onShowModal={setModal}
          onSetPrintHtml={setPrintHtml}
          onLogout={() => {
            setStaffRole(null);
            setStaffUser(null);
            setView('landing');
          }}
        />
      )}
    </div>
  );
}
