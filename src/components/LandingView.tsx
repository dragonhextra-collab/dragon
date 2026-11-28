import React, { useState } from 'react';
import {
  Award,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  User,
  UserCog
} from 'lucide-react';
import type { AppState } from '../types';
import { buildBackgroundStyle } from '../utils/storage';

interface LandingViewProps {
  state: AppState;
  canInstallPwa: boolean;
  onTriggerPwaInstall: () => void;
  onOpenStaffModal: () => void;
  onStudentLogin: (username: string, password: string) => void;
}

const LANDING_THEMES: Record<string, string> = {
  midnight: 'from-slate-950 via-blue-950 to-indigo-950',
  cobalt: 'from-blue-950 via-blue-800 to-sky-900',
  emerald: 'from-slate-950 via-emerald-950 to-teal-900',
  royal: 'from-indigo-950 via-purple-950 to-slate-950'
};

export const LandingView: React.FC<LandingViewProps> = ({
  state,
  canInstallPwa,
  onTriggerPwaInstall,
  onOpenStaffModal,
  onStudentLogin
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [loginIconError, setLoginIconError] = useState(false);

  const s = state.settings;
  const activeCount = state.subjects.filter((sub) => sub.isActive).length;
  const headerLogoSrc = (s.logoUrl || s.webIconUrl || '').trim();
  const themeClass = LANDING_THEMES[s.landingTheme] || LANDING_THEMES.midnight;
  const bgStyle = buildBackgroundStyle(s, 'student');

  const renderHeroTitle = () => {
    const fullTitle = s.title || 'Asah Kemampuan Tes Kemampuan Akademik SD';
    const hl = (s.highlightText || '').trim();
    if (!hl) return fullTitle;
    const idx = fullTitle.toLowerCase().indexOf(hl.toLowerCase());
    if (idx === -1) {
      return (
        <>
          {fullTitle}{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-400">
            {hl}
          </span>
        </>
      );
    }
    const before = fullTitle.slice(0, idx);
    const matched = fullTitle.slice(idx, idx + hl.length);
    const after = fullTitle.slice(idx + hl.length);
    return (
      <>
        {before}
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-400">
          {matched}
        </span>
        {after}
      </>
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStudentLogin(username, password);
    setPassword('');
  };

  return (
    <section
      style={bgStyle}
      className={`flex-1 flex flex-col justify-between min-h-screen w-full max-w-full overflow-x-hidden bg-gradient-to-br ${themeClass} text-white relative`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="absolute bottom-0 -left-24 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl" />
      </div>

      <header className="w-full px-4 sm:px-8 py-3.5 sm:py-4 flex items-center justify-between gap-4 border-b border-white/10 bg-slate-950/35 backdrop-blur-md z-20">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white text-blue-700 flex items-center justify-center overflow-hidden shadow-md shrink-0">
            {headerLogoSrc && !logoError ? (
              <img
                src={headerLogoSrc}
                alt="Logo CBT"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <GraduationCap className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-xs sm:text-base text-white truncate">
              {s.loginHeading || 'CBT TRY OUT TKA SD'}
            </p>
            <p className="text-[11px] text-blue-200 truncate tabular-nums">
              Durasi: {s.durationMinutes} Menit · {activeCount} Mapel Aktif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {canInstallPwa && (
            <button
              type="button"
              onClick={onTriggerPwaInstall}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install App</span>
            </button>
          )}
          {s.landingTopBadge?.trim() && (
            <span className="hidden md:inline-block text-xs font-semibold text-amber-200 tracking-wide whitespace-nowrap">
              {s.landingTopBadge}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenStaffModal}
            title="Login Admin & Guru"
            aria-label="Login Admin & Guru"
            className="h-9 sm:h-10 px-3 rounded-xl bg-white/10 hover:bg-blue-600 text-white border border-white/15 shadow-lg inline-flex items-center gap-2 transition-colors shrink-0 text-xs font-semibold whitespace-nowrap"
          >
            <UserCog className="w-4 h-4 text-amber-300" />
            <span className="hidden sm:inline">Admin & Guru</span>
          </button>
        </div>
      </header>

      <div className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12 my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center relative z-10">
        <div className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0">
          {s.landingPillText?.trim() && (
            <p className="text-xs font-semibold tracking-wide text-sky-200">{s.landingPillText}</p>
          )}

          <h1
            className="font-display text-3xl sm:text-5xl font-extrabold leading-[1.14] tracking-tight text-white break-words"
            style={{ textWrap: 'balance' }}
          >
            {renderHeroTitle()}
          </h1>

          <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-2xl">
            {s.subtitle}
          </p>

          {s.showLandingHighlights !== false && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-2xl">
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/10 backdrop-blur-sm text-xs">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span className="text-slate-100 font-medium truncate">Mode Layar Penuh</span>
              </div>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/10 backdrop-blur-sm text-xs">
                <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-slate-100 font-medium truncate">Timer Real-Time</span>
              </div>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/10 backdrop-blur-sm text-xs">
                <Award className="w-4 h-4 text-sky-300 shrink-0" />
                <span className="text-slate-100 font-medium truncate">Rekap & Pembahasan</span>
              </div>
            </div>
          )}

          {s.showDemoAccounts !== false && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl">
              <div className="bg-white text-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-lg border border-slate-100 min-w-0">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-indigo-600 leading-none tabular-nums">
                  {activeCount}
                </div>
                <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">Mata Pelajaran</div>
              </div>
              <div className="bg-white text-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-lg border border-slate-100 min-w-0">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-600 leading-none tabular-nums">
                  {state.questions.length}
                </div>
                <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">Bank Soal</div>
              </div>
              <div className="bg-white text-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-lg border border-slate-100 min-w-0">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-amber-600 leading-none">
                  Auto
                </div>
                <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">Simpan Jawaban</div>
              </div>
              <div className="bg-white text-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-lg border border-slate-100 min-w-0">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-blue-600 leading-none tabular-nums">
                  100%
                </div>
                <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">Pembahasan</div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 min-w-0">
          <div className="max-w-md w-full mx-auto bg-white text-slate-800 rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3 border border-indigo-100 overflow-hidden">
                {s.loginIconUrl && !loginIconError ? (
                  <img
                    src={s.loginIconUrl}
                    alt="Icon Login Peserta Ujian"
                    referrerPolicy="no-referrer"
                    onError={() => setLoginIconError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6" />
                )}
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {s.loginHeading || 'Login Peserta Ujian'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {s.loginSub || 'Masukkan Username dan Password dari Kartu Peserta'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="stuLoginUser"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Username
                </label>
                <input
                  id="stuLoginUser"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username siswa"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 font-medium"
                />
              </div>

              <div>
                <label
                  htmlFor="stuLoginPass"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="stuLoginPass"
                    type={showPwd ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password siswa"
                    className="w-full pl-4 pr-11 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-colors"
              >
                <span>Masuk ke Ruang Ujian</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            </form>
          </div>
        </div>
      </div>

      <footer className="py-4 px-4 text-center text-xs font-medium text-slate-300/80 relative z-10">
        {s.poweredBy}
      </footer>
    </section>
  );
};
