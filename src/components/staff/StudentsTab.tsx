import React, { useState } from 'react';
import { FileDown, Printer } from 'lucide-react';
import { uid } from '../../data/defaultState';
import type { AppState, ModalConfig, ShadowTeacherAccount, StaffRole, Student } from '../../types';
import { downloadLoginCardsPdf, getCardLogoDataUrl, triggerPrint } from '../../utils/storage';

interface StudentsTabProps {
  state: AppState;
  role: StaffRole;
  staffUser: ShadowTeacherAccount | { name: string } | null;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onShowModal: (cfg: ModalConfig) => void;
  onSetPrintHtml: (html: string) => void;
}

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const StudentsTab: React.FC<StudentsTabProps> = ({
  state,
  role,
  staffUser,
  onUpdateState,
  onShowModal,
  onSetPrintHtml
}) => {
  const [name, setName] = useState('');
  const [nisn, setNisn] = useState('');
  const [school, setSchool] = useState('SD NEGERI BENDUNGAN');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('123');

  const shadowSchool =
    role === 'shadow' && staffUser && 'school' in staffUser
      ? staffUser.school.trim().toLowerCase()
      : '';

  const list = shadowSchool
    ? state.students.filter((s) => (s.school || '').trim().toLowerCase() === shadowSchool)
    : state.students;

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanUser = username.trim();
    if (!cleanName || !cleanUser) return;
    if (state.students.some((s) => s.username.toLowerCase() === cleanUser.toLowerCase())) {
      onShowModal({
        title: 'Username Sudah Ada',
        message: 'Gunakan username lain yang belum terdaftar.',
        type: 'warning'
      });
      return;
    }
    const numStr = String(state.students.length + 1).padStart(3, '0');
    const cleanNisn = nisn.trim() || `0081234${numStr}`;
    const newStu: Student = {
      id: uid('stu'),
      nisn: cleanNisn,
      name: cleanName,
      participantNo: `${numStr} / ${cleanNisn}`,
      school: school.trim() || 'SD NEGERI BENDUNGAN',
      username: cleanUser,
      password: password.trim() || '123',
      unlockedPackages: state.examPackages.filter((p) => !p.isLocked).map((p) => p.id)
    };
    onUpdateState((prev) => ({ ...prev, students: [...prev.students, newStu] }));
    setName('');
    setNisn('');
    setUsername('');
  };

  const handleDeleteStudent = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id)
    }));
  };

  const handlePrintCards = () => {
    const logoSrc = getCardLogoDataUrl(state.settings);
    const dur = state.settings.durationMinutes || 75;
    const html = `
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;padding:8px;">
        ${list
          .map((s, idx) => {
            const noPes = s.participantNo || `${String(idx + 1).padStart(3, '0')} / ${s.nisn || '-'}`;
            const schoolName = s.school || 'SD Negeri Bendungan';
            return `
            <div class="print-break-avoid" style="border:1.5px solid #cbd5e1;border-radius:14px;padding:14px 16px;background:#fff;font-family:'DM Sans',sans-serif;">
              <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #0f294a;padding-bottom:8px;margin-bottom:10px;">
                <img src="${escapeHtml(logoSrc)}" style="width:42px;height:42px;object-fit:contain;border-radius:8px;" />
                <div>
                  <div style="font-size:9px;font-weight:800;letter-spacing:0.06em;color:#1e3a8a;">KARTU PESERTA UJIAN ONLINE</div>
                  <div style="font-size:16px;font-weight:900;color:#0f172a;line-height:1.1;">TRY OUT TKA</div>
                  <div style="font-size:10px;font-style:italic;color:#334155;">${escapeHtml(schoolName)}</div>
                </div>
              </div>
              <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">
                <div style="width:54px;height:62px;border:1px solid #cbd5e1;border-radius:8px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:9px;font-weight:700;">FOTO</div>
                <table style="font-size:10px;color:#0f172a;line-height:1.45;">
                  <tr><td style="width:74px;color:#475569;">No. Peserta</td><td>: <strong>${escapeHtml(noPes)}</strong></td></tr>
                  <tr><td style="color:#475569;">Nama Siswa</td><td>: <strong>${escapeHtml(s.name)}</strong></td></tr>
                  <tr><td style="color:#475569;">NISN</td><td>: <strong>${escapeHtml(s.nisn || '-')}</strong></td></tr>
                  <tr><td style="color:#475569;">Asal Sekolah</td><td>: <strong>${escapeHtml(schoolName)}</strong></td></tr>
                </table>
              </div>
              <div style="background:#e0f2fe;border:1px solid #bae6fd;border-radius:10px;padding:8px 10px;display:grid;grid-template-columns:1fr 1fr;text-align:center;margin-bottom:8px;">
                <div style="border-right:1px solid #93c5fd;">
                  <div style="font-size:8px;font-weight:700;color:#334155;">USERNAME LOGIN</div>
                  <div style="font-size:13px;font-weight:900;color:#0f172a;">${escapeHtml(s.username)}</div>
                </div>
                <div>
                  <div style="font-size:8px;font-weight:700;color:#334155;">PASSWORD LOGIN</div>
                  <div style="font-size:13px;font-weight:900;color:#0f172a;">${escapeHtml(s.password)}</div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:8.5px;color:#334155;">
                <span style="font-style:italic;">* Gunakan akun di atas untuk masuk Portal Ujian.</span>
                <strong>Durasi: ${dur} Menit</strong>
              </div>
            </div>`;
          })
          .join('')}
      </div>`;
    onSetPrintHtml(html);
    setTimeout(triggerPrint, 80);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div>
          <h3 className="font-bold text-slate-900 text-base tabular-nums">
            Daftar Peserta Ujian ({list.length})
          </h3>
          <p className="text-xs text-slate-500">
            Kelola akun peserta dan cetak atau unduh PDF kartu login peserta ujian.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadLoginCardsPdf(list, state.settings.durationMinutes)}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <FileDown className="w-4 h-4" />
            <span>Download PDF Kartu</span>
          </button>
          <button
            type="button"
            onClick={handlePrintCards}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Kartu</span>
          </button>
        </div>
      </div>

      {role === 'admin' && (
        <form
          onSubmit={handleAddStudent}
          className="bg-white rounded-3xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-6 gap-2.5 shadow-sm"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama Lengkap Siswa"
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="text"
            value={nisn}
            onChange={(e) => setNisn(e.target.value)}
            placeholder="NISN"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="text"
            value={school}
            onChange={(e) => setSchool(e.target.value)}
            placeholder="Asal Sekolah"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Pass"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0"
            >
              Tambah
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 overflow-x-auto shadow-sm">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-100 text-slate-600 uppercase font-bold">
            <tr>
              <th className="p-3.5">No</th>
              <th className="p-3.5">Nama Siswa</th>
              <th className="p-3.5">NISN</th>
              <th className="p-3.5">Asal Sekolah</th>
              <th className="p-3.5">Username</th>
              <th className="p-3.5">Password</th>
              {role === 'admin' && <th className="p-3.5 text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((s, idx) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="p-3.5 font-bold tabular-nums">{idx + 1}</td>
                <td className="p-3.5 font-bold text-slate-900">{s.name}</td>
                <td className="p-3.5 font-mono tabular-nums">{s.nisn || '-'}</td>
                <td className="p-3.5">{s.school || '-'}</td>
                <td className="p-3.5 font-mono font-bold text-blue-700">{s.username}</td>
                <td className="p-3.5 font-mono">{s.password}</td>
                {role === 'admin' && (
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteStudent(s.id)}
                      className="text-rose-600 font-bold hover:underline"
                    >
                      Hapus
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
