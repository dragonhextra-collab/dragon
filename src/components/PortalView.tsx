import React, { useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  FileCheck,
  FileDown,
  Home,
  IdCard,
  Lock,
  LogOut,
  Package,
  Play,
  PlayCircle
} from 'lucide-react';
import { MAX_SESSIONS, getResultDurationText } from '../data/defaultState';
import type { AppState, ExamPackage, ExamResult, PortalTab, Student } from '../types';
import { buildBackgroundStyle, downloadLockedPackagePdf } from '../utils/storage';

interface PortalViewProps {
  state: AppState;
  student: Student;
  portalTab: PortalTab;
  selectedPkgId: string;
  selectedSubj: string;
  lockedPkgNotice: { title: string; message: string; packageName: string } | null;
  onChangeTab: (tab: PortalTab) => void;
  onSelectPackage: (pkg: ExamPackage) => void;
  onSelectSubject: (code: string) => void;
  onStartExam: (tokenInput: string, pkg: ExamPackage | undefined, subjCode: string) => void;
  onResumeDraft: () => void;
  onOpenDiscussion: (res: ExamResult) => void;
  onLogout: () => void;
}

const DASHBOARD_THEMES: Record<string, string> = {
  ocean: 'from-blue-800 via-blue-700 to-sky-600',
  emerald: 'from-emerald-800 via-teal-700 to-cyan-600',
  royal: 'from-indigo-900 via-purple-800 to-blue-700',
  sunset: 'from-slate-900 via-blue-900 to-amber-700'
};

export function isPackageUnlockedForStudent(pkg: ExamPackage | undefined, stu: Student | null): boolean {
  if (!pkg) return false;
  if (!pkg.isLocked) return true;
  if (!stu || !Array.isArray(stu.unlockedPackages)) return false;
  return stu.unlockedPackages.includes(pkg.id);
}

export const PortalView: React.FC<PortalViewProps> = ({
  state,
  student,
  portalTab,
  selectedPkgId,
  selectedSubj,
  lockedPkgNotice,
  onChangeTab,
  onSelectPackage,
  onSelectSubject,
  onStartExam,
  onResumeDraft,
  onOpenDiscussion,
  onLogout
}) => {
  const [tokenInput, setTokenInput] = useState('');
  const s = state.settings;
  const bgStyle = buildBackgroundStyle(s, 'student');
  const myResults = state.results.filter(
    (r) => r.studentId === student.id || r.username === student.username
  );
  const activeSubs = state.subjects.filter((sub) => sub.isActive);
  const activePkgs = state.examPackages.filter((p) => p.isActive !== false);

  const currentPkg =
    activePkgs.find((p) => p.id === selectedPkgId) ||
    activePkgs.find((p) => isPackageUnlockedForStudent(p, student)) ||
    activePkgs[0];

  const allowedSubCodes =
    currentPkg &&
    !currentPkg.useAllSubjects &&
    Array.isArray(currentPkg.subjectCodes) &&
    currentPkg.subjectCodes.length
      ? currentPkg.subjectCodes
      : activeSubs.map((x) => x.code);

  const pkgSubjects = activeSubs.filter((sub) => allowedSubCodes.includes(sub.code));
  const effectiveSubj = pkgSubjects.some((x) => x.code === selectedSubj)
    ? selectedSubj
    : pkgSubjects[0]?.code || '';

  const avgScore = myResults.length
    ? (myResults.reduce((acc, r) => acc + Number(r.score || 0), 0) / myResults.length).toFixed(1)
    : '0';

  const hasMyDraft =
    state.activeDraft &&
    (state.activeDraft.studentId === student.id || state.activeDraft.username === student.username);

  const tabs: { id: PortalTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'exam_prep', label: 'Mulai Ujian', icon: PlayCircle },
    { id: 'history', label: 'Riwayat & Pembahasan', icon: FileCheck }
  ];

  return (
    <section
      style={bgStyle}
      className="flex-1 flex flex-col min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50"
    >
      <header className="bg-gradient-to-r from-blue-800 via-blue-700 to-sky-600 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="min-h-16 py-2 flex items-center justify-between gap-4 border-b border-white/15">
            <div className="min-w-0">
              <h1 className="font-bold text-sm sm:text-base truncate">{s.title || 'TRY OUT TKA SD'}</h1>
              <p className="text-xs text-blue-100 truncate">
                {student.name} · NISN: {student.nisn || '-'} · {student.school || '-'}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-rose-500 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
          <nav className="flex items-center gap-2 py-2 overflow-x-auto max-w-full">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = portalTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    active ? 'bg-white text-blue-800 shadow-sm' : 'text-blue-100 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 min-w-0 space-y-5">
        {hasMyDraft && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-amber-950">
              <p className="font-bold">Sesi Ujian Sebelumnya Tersimpan</p>
              <p className="text-amber-800">
                Anda masih memiliki sesi aktif yang belum dikirim ({Object.keys(state.activeDraft?.answers || {}).length} jawaban tersimpan).
              </p>
            </div>
            <button
              type="button"
              onClick={onResumeDraft}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0"
            >
              Lanjutkan Ujian
            </button>
          </div>
        )}

        {portalTab === 'dashboard' && (
          <div className="space-y-5">
            <div
              className={`rounded-3xl bg-gradient-to-r ${
                DASHBOARD_THEMES[s.dashboardTheme] || DASHBOARD_THEMES.ocean
              } text-white p-6 sm:p-8 shadow-xl relative overflow-hidden`}
            >
              <div className="relative z-10 max-w-2xl space-y-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200">
                  <BadgeCheck className="w-4 h-4" />
                  <span>{s.dashboardBadgeText || 'Peserta Terverifikasi'}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                  {s.dashboardGreetingPrefix || 'Selamat Datang,'} {student.name}!
                </h2>
                <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                  {s.dashboardHelperText || ''}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onChangeTab('exam_prep')}
                    className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg inline-flex items-center gap-2 transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    <span>{s.dashboardCtaLabel || 'Mulai Sesi Ujian'}</span>
                  </button>
                </div>
              </div>
            </div>

            {s.showDashboardStats !== false && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
                  <div className="text-xs text-slate-500 font-semibold">Mapel Aktif</div>
                  <div className="text-2xl font-extrabold text-blue-700 mt-1 tabular-nums">
                    {activeSubs.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
                  <div className="text-xs text-slate-500 font-semibold">Sesi Selesai</div>
                  <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
                    {myResults.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
                  <div className="text-xs text-slate-500 font-semibold">Rata-Rata Nilai</div>
                  <div className="text-2xl font-extrabold text-indigo-600 mt-1 tabular-nums">
                    {avgScore}
                  </div>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
                  <div className="text-xs text-slate-500 font-semibold">Durasi Sesi</div>
                  <div className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
                    {s.durationMinutes} <span className="text-xs font-bold">Mnt</span>
                  </div>
                </div>
              </div>
            )}

            {s.showDashboardIdentity !== false && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base mb-4 flex items-center gap-2">
                  <IdCard className="w-4 h-4 text-blue-600" />
                  <span>Identitas Peserta Ujian</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[11px] font-bold uppercase">
                      Nama Lengkap
                    </span>
                    <span className="font-bold text-slate-800">{student.name}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[11px] font-bold uppercase">
                      NISN / No. Peserta
                    </span>
                    <span className="font-bold text-slate-800 tabular-nums">
                      {student.nisn || '-'} / {student.participantNo || '-'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[11px] font-bold uppercase">
                      Asal Sekolah
                    </span>
                    <span className="font-bold text-slate-800">{student.school || '-'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[11px] font-bold uppercase">
                      Username Akun
                    </span>
                    <span className="font-mono font-bold text-blue-700">{student.username}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {portalTab === 'exam_prep' && (
          <div className="space-y-5">
            {lockedPkgNotice && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-extrabold text-sm flex items-center gap-1.5 text-rose-700">
                    <Lock className="w-4 h-4" />
                    <span>{lockedPkgNotice.title}</span>
                  </div>
                  <p className="text-xs leading-relaxed">{lockedPkgNotice.message}</p>
                </div>
                {s.lockedPkgPdfData && (
                  <button
                    type="button"
                    onClick={() => downloadLockedPackagePdf(s)}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-sm"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>{s.lockedPkgPdfBtnLabel || 'Klik Disini'}</span>
                  </button>
                )}
              </div>
            )}

            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Package className="w-5 h-5 text-blue-600" />
                <span>1. Pilih Paket Soal Try Out</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activePkgs.map((pkg) => {
                  const unlocked = isPackageUnlockedForStudent(pkg, student);
                  const isSel = currentPkg?.id === pkg.id && unlocked;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => onSelectPackage(pkg)}
                      className={`text-left p-4 rounded-2xl border-2 transition-colors ${
                        isSel
                          ? 'border-blue-600 bg-blue-50/70'
                          : unlocked
                          ? 'border-slate-200 hover:border-blue-300 bg-white'
                          : 'border-rose-200 bg-rose-50/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-sm text-slate-900">{pkg.name}</span>
                        <span
                          className={`text-xs font-bold inline-flex items-center gap-1 ${
                            unlocked ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {!unlocked && <Lock className="w-3.5 h-3.5" />}
                          {unlocked ? 'Terbuka' : 'Terkunci'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {pkg.description || 'Paket ujian standar TKA SD.'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                <span>2. Pilih Mata Pelajaran & Masukkan Token</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pkgSubjects.map((sub) => {
                  const qCount = state.questions.filter((q) => q.subject === sub.code).length;
                  const attempts = myResults.filter((r) => r.subject === sub.code).length;
                  const sel = effectiveSubj === sub.code;
                  return (
                    <button
                      key={sub.code}
                      type="button"
                      onClick={() => onSelectSubject(sub.code)}
                      className={`p-4 rounded-2xl border-2 text-left transition-colors ${
                        sel
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="font-bold text-sm text-slate-900">{sub.name}</div>
                      <div className="text-xs text-slate-500 mt-1 tabular-nums">
                        {qCount} Butir Soal · {s.durationMinutes} Menit · Dikerjakan {attempts}/
                        {MAX_SESSIONS}x
                      </div>
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onStartExam(tokenInput, currentPkg, effectiveSubj);
                }}
                className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
              >
                <div className="flex-1">
                  <label
                    htmlFor="stuExamTokenInput"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    Token Ujian
                  </label>
                  <input
                    id="stuExamTokenInput"
                    type="text"
                    required
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="Masukkan token dari pengawas..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 font-mono uppercase text-sm font-bold focus:border-blue-600 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-700 to-sky-600 hover:from-blue-800 hover:to-sky-700 text-white font-bold text-sm shadow-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Mulai Kerjakan Sekarang</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {portalTab === 'history' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="font-bold text-slate-900 text-base tabular-nums">
              Riwayat Hasil Ujian ({myResults.length})
            </h3>
            {!myResults.length ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Belum ada riwayat pengerjaan ujian.
              </p>
            ) : (
              <div className="space-y-3">
                {myResults
                  .slice()
                  .reverse()
                  .map((r) => {
                    const subName =
                      state.subjects.find((x) => x.code === r.subject)?.name || r.subject;
                    return (
                      <div
                        key={r.id}
                        className="p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900">
                            {subName}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              ({r.packageName || 'Reguler'})
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Selesai: {r.finishedAt || '-'} · Durasi: {getResultDurationText(r)}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 font-extrabold text-sm tabular-nums">
                            Nilai: {Number(r.score || 0).toFixed(1)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenDiscussion(r)}
                            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                          >
                            Pembahasan
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="py-5 px-4 text-center text-xs font-semibold text-slate-600">
        {s.poweredBy}
      </footer>
    </section>
  );
};
