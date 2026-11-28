import React, { useRef } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Download,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  Shield,
  Table,
  Upload,
  Users
} from 'lucide-react';
import { DEFAULT_STATE } from '../data/defaultState';
import type {
  AdminAccount,
  AppState,
  ModalConfig,
  ShadowTeacherAccount,
  StaffRole,
  StaffTab,
  TeacherAccount
} from '../types';
import { buildBackgroundStyle, exportAllJson } from '../utils/storage';
import { BankTab } from './staff/BankTab';
import { PackagesTab } from './staff/PackagesTab';
import { StudentsTab } from './staff/StudentsTab';
import { LiveScoreTab, ResultsTab, StatusTab } from './staff/MonitoringTabs';
import { AccountsTab, CertificateTab, SettingsTab } from './staff/AdminExtraTabs';

interface StaffPanelProps {
  state: AppState;
  role: StaffRole;
  staffUser: AdminAccount | TeacherAccount | ShadowTeacherAccount | null;
  activeTab: StaffTab;
  onChangeTab: (tab: StaffTab) => void;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onShowModal: (cfg: ModalConfig) => void;
  onSetPrintHtml: (html: string) => void;
  onLogout: () => void;
}

const TEACHER_ALLOWED_TABS = new Set<StaffTab>([
  'bank',
  'status',
  'results',
  'livescore',
  'certificate'
]);
const SHADOW_TEACHER_ALLOWED_TABS = new Set<StaffTab>(['livescore', 'results', 'students']);

export const StaffPanel: React.FC<StaffPanelProps> = ({
  state,
  role,
  staffUser,
  activeTab,
  onChangeTab,
  onUpdateState,
  onShowModal,
  onSetPrintHtml,
  onLogout
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bgStyle = buildBackgroundStyle(state.settings, 'teacher');

  const isAdmin = role === 'admin';
  const isShadow = role === 'shadow';

  let currentTab = activeTab;
  if (role === 'teacher' && !TEACHER_ALLOWED_TABS.has(currentTab)) currentTab = 'bank';
  if (isShadow && !SHADOW_TEACHER_ALLOWED_TABS.has(currentTab)) currentTab = 'livescore';

  const panelTitle = isAdmin
    ? 'Panel Administrator CBT'
    : isShadow
    ? `Panel Guru Bayangan (${
        staffUser && 'school' in staffUser ? staffUser.school : ''
      })`
    : 'Panel Guru Mata Pelajaran';

  const allTabs: {
    id: StaffTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    roles: StaffRole[];
  }[] = [
    { id: 'bank', label: 'Bank Soal', icon: BookOpen, roles: ['admin', 'teacher'] },
    { id: 'packages', label: 'Paket Soal', icon: Package, roles: ['admin'] },
    { id: 'students', label: 'Data Siswa', icon: Users, roles: ['admin', 'shadow'] },
    { id: 'status', label: 'Status Peserta', icon: Activity, roles: ['admin', 'teacher'] },
    { id: 'livescore', label: 'Live Skor', icon: BarChart3, roles: ['admin', 'teacher', 'shadow'] },
    { id: 'results', label: 'Nilai Rekap', icon: Table, roles: ['admin', 'teacher', 'shadow'] },
    { id: 'certificate', label: 'Sertifikat (SHTKA)', icon: Award, roles: ['admin', 'teacher'] },
    { id: 'accounts', label: 'Akun Staff', icon: Shield, roles: ['admin'] },
    { id: 'settings', label: 'Pengaturan', icon: Settings, roles: ['admin'] }
  ];

  const visibleTabs = allTabs.filter((t) => t.roles.includes(role));

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as Partial<AppState>;
        if (!parsed.settings || !Array.isArray(parsed.subjects)) {
          throw new Error('Struktur JSON tidak valid');
        }
        const base = JSON.parse(JSON.stringify(DEFAULT_STATE)) as AppState;
        onUpdateState(() => ({
          ...base,
          ...parsed,
          settings: { ...base.settings, ...parsed.settings },
          certificateConfig: { ...base.certificateConfig, ...(parsed.certificateConfig || {}) }
        }));
        onShowModal({
          title: 'Import Berhasil',
          message: 'Seluruh data cadangan CBT berhasil dipulihkan.',
          type: 'success'
        });
      } catch {
        onShowModal({
          title: 'Import Gagal',
          message: 'Berkas JSON tidak valid atau rusak.',
          type: 'danger'
        });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <section
      style={bgStyle}
      className="flex-1 flex flex-col min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50"
    >
      <header className="bg-gradient-to-r from-blue-800 via-blue-700 to-sky-600 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="min-h-16 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center shrink-0">
                <LayoutDashboard className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-bold text-sm sm:text-lg truncate">{panelTitle}</h1>
                <p className="text-[11px] text-blue-100 truncate">
                  {staffUser?.name || ''} · Login sebagai {role.toUpperCase()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => exportAllJson(state)}
                className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportJson}
              />
              <button
                type="button"
                onClick={onLogout}
                className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl bg-white/15 hover:bg-rose-500 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1 min-w-0">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 sm:gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-sm w-full sm:w-fit max-w-full">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = currentTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="min-w-0">
          {currentTab === 'bank' && (
            <BankTab state={state} onUpdateState={onUpdateState} onShowModal={onShowModal} />
          )}
          {currentTab === 'packages' && (
            <PackagesTab state={state} onUpdateState={onUpdateState} />
          )}
          {currentTab === 'students' && (
            <StudentsTab
              state={state}
              role={role}
              staffUser={staffUser}
              onUpdateState={onUpdateState}
              onShowModal={onShowModal}
              onSetPrintHtml={onSetPrintHtml}
            />
          )}
          {currentTab === 'status' && (
            <StatusTab
              state={state}
              onResetDraft={() => onUpdateState((prev) => ({ ...prev, activeDraft: null }))}
              onUpdateState={onUpdateState}
              onShowModal={onShowModal}
            />
          )}
          {currentTab === 'livescore' && (
            <LiveScoreTab state={state} role={role} staffUser={staffUser} />
          )}
          {currentTab === 'results' && (
            <ResultsTab
              state={state}
              role={role}
              staffUser={staffUser}
              onShowModal={onShowModal}
            />
          )}
          {currentTab === 'certificate' && (
            <CertificateTab state={state} onSetPrintHtml={onSetPrintHtml} />
          )}
          {currentTab === 'accounts' && (
            <AccountsTab state={state} onUpdateState={onUpdateState} onShowModal={onShowModal} />
          )}
          {currentTab === 'settings' && (
            <SettingsTab state={state} onUpdateState={onUpdateState} onShowModal={onShowModal} />
          )}
        </div>
      </main>

      <footer className="py-5 px-4 text-center text-xs font-semibold text-slate-600">
        {state.settings.poweredBy}
      </footer>
    </section>
  );
};
