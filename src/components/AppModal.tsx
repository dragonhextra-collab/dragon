import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileDown, Info, ShieldCheck, X } from 'lucide-react';
import type { ModalConfig } from '../types';

interface AppModalProps {
  modal: ModalConfig | null;
  onClose: () => void;
}

export const AppModal: React.FC<AppModalProps> = ({ modal, onClose }) => {
  if (!modal) return null;

  const badgeStyle: Record<NonNullable<ModalConfig['type']>, string> = {
    info: 'bg-blue-100 text-blue-700',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700'
  };

  const type = modal.type || 'info';

  const Icon =
    type === 'success' ? CheckCircle2 : type === 'warning' || type === 'danger' ? AlertTriangle : Info;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
        <div className="flex items-center gap-3 mb-3">
          <div className={`p-2.5 rounded-xl ${badgeStyle[type]}`}>
            <Icon className="w-5 h-5" />
          </div>
          <h3 id="app-modal-title" className="text-lg font-bold text-slate-900">
            {modal.title}
          </h3>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">{modal.message}</p>
        <div className="flex flex-wrap justify-end gap-2.5">
          {modal.extraAction && (
            <button
              type="button"
              onClick={modal.extraAction.onClick}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <FileDown className="w-4 h-4" />
              <span>{modal.extraAction.label}</span>
            </button>
          )}
          {modal.showCancel && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
            >
              Batal
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const cb = modal.onConfirm;
              onClose();
              if (cb) cb();
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            {modal.confirmText || 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface StaffLoginModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (username: string, password: string) => void;
}

export const StaffLoginModal: React.FC<StaffLoginModalProps> = ({ open, onClose, onSubmit }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(username, password);
    setPassword('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 border border-slate-200 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal login"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="text-center mb-5">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Akses Panel Admin & Guru</h2>
          <p className="text-xs text-slate-500 mt-1">
            Masukkan username dan password akun admin, guru mapel, atau guru bayangan
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="staffUserInput"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
            >
              Username
            </label>
            <input
              id="staffUserInput"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username admin / guru..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 font-medium"
            />
          </div>
          <div>
            <label
              htmlFor="staffPwdInput"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
            >
              Password
            </label>
            <input
              id="staffPwdInput"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 font-medium"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-700 to-sky-600 hover:from-blue-800 hover:to-sky-700 text-white font-semibold text-sm shadow-md transition-colors"
          >
            Masuk Panel
          </button>
        </form>
      </div>
    </div>
  );
};
