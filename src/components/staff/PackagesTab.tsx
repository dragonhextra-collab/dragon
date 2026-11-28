import React, { useState } from 'react';
import { uid } from '../../data/defaultState';
import type { AppState, ExamPackage } from '../../types';

interface PackagesTabProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

export const PackagesTab: React.FC<PackagesTabProps> = ({ state, onUpdateState }) => {
  const [selectedPkgId, setSelectedPkgId] = useState<string>(state.examPackages[0]?.id || '');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newLocked, setNewLocked] = useState(true);

  const selPkg =
    state.examPackages.find((p) => p.id === selectedPkgId) || state.examPackages[0];

  const handleAddPackage = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    const pkg: ExamPackage = {
      id: uid('pkg'),
      name: clean,
      description: newDesc.trim(),
      subjectCodes: state.subjects.map((s) => s.code),
      useAllSubjects: true,
      isActive: true,
      isLocked: newLocked
    };
    onUpdateState((prev) => ({
      ...prev,
      examPackages: [...prev.examPackages, pkg]
    }));
    setSelectedPkgId(pkg.id);
    setNewName('');
    setNewDesc('');
  };

  const togglePackageLock = (pkgId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      examPackages: prev.examPackages.map((p) =>
        p.id === pkgId ? { ...p, isLocked: !p.isLocked } : p
      )
    }));
  };

  const toggleStudentAccess = (stuId: string, pkgId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      students: prev.students.map((stu) => {
        if (stu.id !== stuId) return stu;
        const current = Array.isArray(stu.unlockedPackages) ? stu.unlockedPackages : [];
        const exists = current.includes(pkgId);
        return {
          ...stu,
          unlockedPackages: exists ? current.filter((id) => id !== pkgId) : [...current, pkgId]
        };
      })
    }));
  };

  const setAllAccess = (pkgId: string, allow: boolean) => {
    onUpdateState((prev) => ({
      ...prev,
      students: prev.students.map((stu) => {
        const current = Array.isArray(stu.unlockedPackages) ? stu.unlockedPackages : [];
        if (allow) {
          return current.includes(pkgId)
            ? stu
            : { ...stu, unlockedPackages: [...current, pkgId] };
        }
        return { ...stu, unlockedPackages: current.filter((id) => id !== pkgId) };
      })
    }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <h3 className="font-bold text-slate-900 text-sm">Daftar Paket Soal</h3>
        <div className="space-y-2.5">
          {state.examPackages.map((pkg) => (
            <div
              key={pkg.id}
              className={`p-3.5 rounded-2xl border space-y-2 ${
                selPkg?.id === pkg.id ? 'border-blue-600 bg-blue-50/60' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className="font-bold text-sm text-slate-900 text-left hover:text-blue-700"
                >
                  {pkg.name}
                </button>
                <button
                  type="button"
                  onClick={() => togglePackageLock(pkg.id)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold ${
                    pkg.isLocked
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {pkg.isLocked ? 'Terkunci' : 'Terbuka Semua'}
                </button>
              </div>
              <p className="text-xs text-slate-500">{pkg.description}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddPackage} className="pt-3 border-t border-slate-100 space-y-2.5">
          <h4 className="text-xs font-bold uppercase text-slate-500">Tambah Paket Baru</h4>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama Paket (misal: Try Out 2)"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Deskripsi singkat paket..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={newLocked}
              onChange={(e) => setNewLocked(e.target.checked)}
            />
            <span>Kunci paket secara default (buka per siswa)</span>
          </label>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
          >
            Buat Paket Soal
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              Akses Siswa untuk: {selPkg?.name || '-'}
            </h3>
            <p className="text-xs text-slate-500">
              Izinkan siswa tertentu membuka paket ketika status paket dikunci.
            </p>
          </div>
          {selPkg && (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setAllAccess(selPkg.id, true)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Buka Semua
              </button>
              <button
                type="button"
                onClick={() => setAllAccess(selPkg.id, false)}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Kunci Semua
              </button>
            </div>
          )}
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
          {state.students.map((stu) => {
            const hasAccess =
              selPkg &&
              Array.isArray(stu.unlockedPackages) &&
              stu.unlockedPackages.includes(selPkg.id);
            return (
              <div
                key={stu.id}
                className="p-3 flex items-center justify-between bg-white hover:bg-slate-50"
              >
                <div>
                  <div className="font-bold text-xs text-slate-900">
                    {stu.name}{' '}
                    <span className="text-slate-400 font-mono">({stu.username})</span>
                  </div>
                  <div className="text-[11px] text-slate-500">{stu.school || '-'}</div>
                </div>
                <button
                  type="button"
                  onClick={() => selPkg && toggleStudentAccess(stu.id, selPkg.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    hasAccess
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                  }`}
                >
                  {hasAccess ? 'Diizinkan' : 'Terkunci'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
