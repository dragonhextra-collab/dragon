import React, { useRef, useState } from 'react';
import { CheckCircle2, FileText, Globe, Image as ImageIcon, Printer, Upload } from 'lucide-react';
import { uid } from '../../data/defaultState';
import type {
  AppSettings,
  AppState,
  BgTarget,
  DashboardTheme,
  LandingTheme,
  LockedPkgAlertMode,
  ModalConfig
} from '../../types';
import { cloneDefaultState, downloadLockedPackagePdf, triggerPrint } from '../../utils/storage';

interface CertificateTabProps {
  state: AppState;
  onSetPrintHtml: (html: string) => void;
}

export const CertificateTab: React.FC<CertificateTabProps> = ({ state, onSetPrintHtml }) => {
  const [certStudentId, setCertStudentId] = useState<string>(state.students[0]?.id || '');
  const certRef = useRef<HTMLDivElement | null>(null);

  const stu = state.students.find((s) => s.id === certStudentId) || state.students[0];
  const cfg = state.certificateConfig;
  const stuResults = stu
    ? state.results.filter((r) => r.studentId === stu.id || r.username === stu.username)
    : [];

  const handlePrint = () => {
    if (!certRef.current) return;
    onSetPrintHtml(certRef.current.outerHTML);
    setTimeout(triggerPrint, 80);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-600">Pilih Peserta:</label>
          <select
            value={stu?.id || ''}
            onChange={(e) => setCertStudentId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
          >
            {state.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.nisn || s.username})
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handlePrint}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak Sertifikat (SHTKA)</span>
        </button>
      </div>

      {stu && (
        <div ref={certRef} className="cert-sheet rounded-2xl max-w-3xl mx-auto shadow-md">
          <div className="cert-frame-inner space-y-4">
            <div className="text-center border-b-2 border-slate-800 pb-3">
              <div className="font-bold text-xs uppercase tracking-wider whitespace-pre-line">
                {cfg.ministryHeader}
              </div>
              <div className="font-extrabold text-base sm:text-lg mt-2 whitespace-pre-line">
                {cfg.certTitle}
              </div>
              <div className="font-bold text-xs mt-1">{cfg.academicYear}</div>
            </div>
            <p className="text-xs leading-relaxed">{cfg.regulationText}</p>
            <table className="text-xs w-full">
              <tbody>
                <tr>
                  <td className="w-44 py-1">Nama</td>
                  <td>
                    : <strong>{stu.name}</strong>
                  </td>
                </tr>
                <tr>
                  <td className="py-1">Tempat, Tanggal Lahir</td>
                  <td>: {stu.birthPlaceDate || '-'}</td>
                </tr>
                <tr>
                  <td className="py-1">NISN</td>
                  <td className="tabular-nums">: {stu.nisn || '-'}</td>
                </tr>
                <tr>
                  <td className="py-1">Nomor Peserta</td>
                  <td className="tabular-nums">: {stu.participantNo || '-'}</td>
                </tr>
                <tr>
                  <td className="py-1">Asal Sekolah</td>
                  <td>: {stu.school || '-'}</td>
                </tr>
              </tbody>
            </table>
            <p className="text-xs leading-relaxed">{cfg.pedomanText}</p>
            <table className="w-full text-xs border border-slate-400">
              <thead className="bg-slate-100">
                <tr>
                  <th className="border border-slate-400 p-2 text-left">Mata Pelajaran</th>
                  <th className="border border-slate-400 p-2 text-center w-28">Nilai</th>
                  <th className="border border-slate-400 p-2 text-center w-36">Kategori</th>
                </tr>
              </thead>
              <tbody>
                {state.subjects.map((sub) => {
                  const latest = stuResults.filter((r) => r.subject === sub.code).slice(-1)[0];
                  const val = latest ? Number(latest.score || 0).toFixed(2) : '-';
                  const kat = !latest
                    ? 'Belum Ujian'
                    : latest.score >= 85
                    ? 'Sangat Baik'
                    : latest.score >= 70
                    ? 'Baik'
                    : 'Cukup';
                  return (
                    <tr key={sub.code}>
                      <td className="border border-slate-400 p-2 font-semibold">{sub.name}</td>
                      <td className="border border-slate-400 p-2 text-center font-bold tabular-nums">
                        {val}
                      </td>
                      <td className="border border-slate-400 p-2 text-center">{kat}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="pt-4 flex justify-end text-xs">
              <div className="text-center">
                <div>
                  {cfg.issueCity}, {cfg.certificateDate}
                </div>
                <div className="font-semibold">Kepala Sekolah,</div>
                <div className="h-14" />
                <div className="font-bold underline">{cfg.principalName}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface AccountsTabProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onShowModal: (cfg: ModalConfig) => void;
}

export const AccountsTab: React.FC<AccountsTabProps> = ({
  state,
  onUpdateState,
  onShowModal
}) => {
  const [roleType, setRoleType] = useState<'teacher' | 'shadow' | 'admin'>('teacher');
  const [name, setName] = useState('');
  const [noteOrSchool, setNoteOrSchool] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim() || !password.trim()) return;
    const allUsers = [
      ...state.adminAccounts,
      ...state.teacherAccounts,
      ...(state.shadowTeacherAccounts || [])
    ];
    if (allUsers.some((a) => a.username.toLowerCase() === username.trim().toLowerCase())) {
      onShowModal({
        title: 'Username Sudah Terpakai',
        message: 'Username tersebut sudah digunakan oleh akun staff lain.',
        type: 'warning'
      });
      return;
    }

    onUpdateState((prev) => {
      if (roleType === 'admin') {
        return {
          ...prev,
          adminAccounts: [
            ...prev.adminAccounts,
            {
              id: uid('adm'),
              name: name.trim(),
              roleNote: noteOrSchool.trim() || 'Administrator',
              username: username.trim(),
              password: password.trim()
            }
          ]
        };
      }
      if (roleType === 'shadow') {
        return {
          ...prev,
          shadowTeacherAccounts: [
            ...(prev.shadowTeacherAccounts || []),
            {
              id: uid('shd'),
              name: name.trim(),
              school: noteOrSchool.trim() || 'SD NEGERI BENDUNGAN',
              username: username.trim(),
              password: password.trim()
            }
          ]
        };
      }
      return {
        ...prev,
        teacherAccounts: [
          ...prev.teacherAccounts,
          {
            id: uid('tch'),
            name: name.trim(),
            subjectNote: noteOrSchool.trim() || 'Semua Mapel',
            username: username.trim(),
            password: password.trim()
          }
        ]
      };
    });

    setName('');
    setNoteOrSchool('');
    setUsername('');
    setPassword('');
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAddAccount}
        className="bg-white rounded-3xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-6 gap-2.5 shadow-sm"
      >
        <select
          value={roleType}
          onChange={(e) => setRoleType(e.target.value as 'teacher' | 'shadow' | 'admin')}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
        >
          <option value="teacher">Guru Mapel</option>
          <option value="shadow">Guru Bayangan</option>
          <option value="admin">Administrator</option>
        </select>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama Staff"
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <input
          type="text"
          value={noteOrSchool}
          onChange={(e) => setNoteOrSchool(e.target.value)}
          placeholder={roleType === 'shadow' ? 'Nama Sekolah' : 'Catatan Mapel / Peran'}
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
        <input
          type="text"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
        >
          Tambah Akun
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 tabular-nums">
            Akun Administrator ({state.adminAccounts.length})
          </h3>
          {state.adminAccounts.map((a) => (
            <div
              key={a.id}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2"
            >
              <div>
                <div className="font-bold">{a.name}</div>
                <div className="font-mono text-slate-500">
                  User: {a.username} | Pass: {a.password}
                </div>
              </div>
              {state.adminAccounts.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      adminAccounts: prev.adminAccounts.filter((x) => x.id !== a.id)
                    }))
                  }
                  className="text-rose-600 font-bold hover:underline"
                >
                  Hapus
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 tabular-nums">
            Akun Guru Mapel ({state.teacherAccounts.length})
          </h3>
          {state.teacherAccounts.map((t) => (
            <div
              key={t.id}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2"
            >
              <div>
                <div className="font-bold">{t.name}</div>
                <div className="font-mono text-slate-500">
                  User: {t.username} | Pass: {t.password}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    teacherAccounts: prev.teacherAccounts.filter((x) => x.id !== t.id)
                  }))
                }
                className="text-rose-600 font-bold hover:underline"
              >
                Hapus
              </button>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 tabular-nums">
            Akun Guru Bayangan ({(state.shadowTeacherAccounts || []).length})
          </h3>
          {(state.shadowTeacherAccounts || []).map((sh) => (
            <div
              key={sh.id}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2"
            >
              <div>
                <div className="font-bold">{sh.name}</div>
                <div className="text-[11px] text-blue-700 font-semibold">{sh.school || '-'}</div>
                <div className="font-mono text-slate-500">
                  User: {sh.username} | Pass: {sh.password}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    shadowTeacherAccounts: (prev.shadowTeacherAccounts || []).filter(
                      (x) => x.id !== sh.id
                    )
                  }))
                }
                className="text-rose-600 font-bold hover:underline"
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface SettingsTabProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onShowModal: (cfg: ModalConfig) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  state,
  onUpdateState,
  onShowModal
}) => {
  const [form, setForm] = useState<AppSettings>({ ...state.settings });

  const resizeImageAndSave = (
    file: File,
    maxDim: number,
    onDone: (dataUrl: string) => void
  ) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (file.type === 'image/svg+xml' || rawDataUrl.length < 150000) {
        onDone(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        onDone(canvas.toDataURL('image/png'));
      };
      img.onerror = () => onDone(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleUploadImage = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'webIconUrl' | 'loginIconUrl',
    maxDim: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowModal({
        title: 'Format Tidak Valid',
        message: 'Pilih berkas gambar (JPG, PNG, WebP, GIF, atau SVG).',
        type: 'warning'
      });
      return;
    }
    resizeImageAndSave(file, maxDim, (dataUrl) => {
      setForm((prev) => ({ ...prev, [field]: dataUrl }));
      onUpdateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, [field]: dataUrl }
      }));
    });
  };

  const handleLockedPdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      onShowModal({
        title: 'Format Tidak Valid',
        message: 'Silakan pilih file dokumen dengan format .PDF.',
        type: 'warning'
      });
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      onShowModal({
        title: 'Ukuran File Terlalu Besar',
        message:
          'Ukuran file PDF melebihi 2,5 MB. Gunakan file PDF yang lebih ringkas agar tersimpan aman di browser.',
        type: 'warning'
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const pdfName = file.name || 'Dokumen_Paket_Terkunci.pdf';
      setForm((prev) => ({
        ...prev,
        lockedPkgPdfData: dataUrl,
        lockedPkgPdfName: pdfName
      }));
      onUpdateState((prev) => ({
        ...prev,
        settings: { ...prev.settings, lockedPkgPdfData: dataUrl, lockedPkgPdfName: pdfName }
      }));
      onShowModal({
        title: 'PDF Berhasil Diunggah',
        message: `Dokumen "${pdfName}" siap diunduh dari pop-up paket soal terkunci.`,
        type: 'success'
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...form,
        durationMinutes: Math.max(1, Number(form.durationMinutes) || 30),
        examToken: (form.examToken || 'UJIAN26').trim().toUpperCase()
      }
    }));
    onShowModal({
      title: 'Tersimpan',
      message: 'Pengaturan aplikasi berhasil diperbarui.',
      type: 'success'
    });
  };

  const handleResetDefault = () => {
    onShowModal({
      title: 'Reset Pengaturan & Data',
      message: 'Kembalikan seluruh data aplikasi ke pengaturan awal default?',
      type: 'danger',
      showCancel: true,
      confirmText: 'Ya, Reset',
      onConfirm: () => {
        const def = cloneDefaultState();
        setForm({ ...def.settings });
        onUpdateState(() => def);
      }
    });
  };

  const toggleSubjectActive = (code: string) => {
    onUpdateState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.code === code ? { ...s, isActive: !s.isActive } : s
      )
    }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleSaveSettings}
        className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm"
      >
        <h3 className="font-bold text-slate-900 text-base">
          Pengaturan Umum & Tampilan Aplikasi
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Judul Utama Aplikasi
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Teks Sorotan Judul (Gradien)
            </label>
            <input
              type="text"
              value={form.highlightText}
              onChange={(e) => setForm({ ...form, highlightText: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Subjudul Halaman Awal
          </label>
          <textarea
            rows={2}
            value={form.subtitle}
            onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Judul Kartu Login
            </label>
            <input
              type="text"
              value={form.loginHeading}
              onChange={(e) => setForm({ ...form, loginHeading: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Subjudul Kartu Login
            </label>
            <input
              type="text"
              value={form.loginSub}
              onChange={(e) => setForm({ ...form, loginSub: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-sky-950 inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-sky-600" />
              <span>Icon Web / Favicon Tab Browser (URL atau Unggah Gambar)</span>
            </span>
            {form.webIconUrl && (
              <button
                type="button"
                onClick={() => setForm({ ...form, webIconUrl: '' })}
                className="text-[11px] font-bold text-rose-600 hover:underline"
              >
                Reset Default
              </button>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={form.webIconUrl}
              onChange={(e) => setForm({ ...form, webIconUrl: e.target.value })}
              placeholder="URL icon web atau unggah gambar..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
            />
            <label className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Icon Web</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadImage(e, 'webIconUrl', 192)}
              />
            </label>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-indigo-950 inline-flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
              <span>Logo di Kartu Login Peserta Ujian (URL atau Unggah Gambar)</span>
            </span>
            {form.loginIconUrl && (
              <button
                type="button"
                onClick={() => setForm({ ...form, loginIconUrl: '' })}
                className="text-[11px] font-bold text-rose-600 hover:underline"
              >
                Reset Default
              </button>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={form.loginIconUrl}
              onChange={(e) => setForm({ ...form, loginIconUrl: e.target.value })}
              placeholder="URL logo kartu login atau unggah gambar..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
            />
            <label className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Logo Login</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadImage(e, 'loginIconUrl', 256)}
              />
            </label>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Kustomisasi Tampilan Halaman Login Utama
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tema Warna Login
              </label>
              <select
                value={form.landingTheme}
                onChange={(e) =>
                  setForm({ ...form, landingTheme: e.target.value as LandingTheme })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="midnight">Midnight Indigo (Default)</option>
                <option value="cobalt">Cobalt Ocean Blue</option>
                <option value="emerald">Emerald Teal Dark</option>
                <option value="royal">Royal Violet Dark</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Badge Kanan Header
              </label>
              <input
                type="text"
                value={form.landingTopBadge}
                onChange={(e) => setForm({ ...form, landingTopBadge: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Label Atas Judul
              </label>
              <input
                type="text"
                value={form.landingPillText}
                onChange={(e) => setForm({ ...form, landingPillText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showDemoAccounts}
                onChange={(e) => setForm({ ...form, showDemoAccounts: e.target.checked })}
              />
              <span>Tampilkan 4 Kartu Ringkasan Fitur</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showLandingHighlights}
                onChange={(e) => setForm({ ...form, showLandingHighlights: e.target.checked })}
              />
              <span>Tampilkan 3 Badge Keunggulan</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Durasi Ujian (Menit)
            </label>
            <input
              type="number"
              min={1}
              value={form.durationMinutes}
              onChange={(e) =>
                setForm({ ...form, durationMinutes: Math.max(1, Number(e.target.value) || 30) })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Token Ujian</label>
            <input
              type="text"
              value={form.examToken}
              onChange={(e) => setForm({ ...form, examToken: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono uppercase"
            />
          </div>
          <div className="col-span-2 sm:col-span-1 flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.shuffleQuestions}
                onChange={(e) => setForm({ ...form, shuffleQuestions: e.target.checked })}
              />
              <span>Acak Urutan Soal</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Teks Footer (Powered by)
          </label>
          <input
            type="text"
            value={form.poweredBy}
            onChange={(e) => setForm({ ...form, poweredBy: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              URL Logo Header (Opsional)
            </label>
            <input
              type="url"
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              URL Background (Opsional)
            </label>
            <input
              type="url"
              value={form.bgUrl}
              onChange={(e) => setForm({ ...form, bgUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Target Background
            </label>
            <select
              value={form.bgTarget}
              onChange={(e) => setForm({ ...form, bgTarget: e.target.value as BgTarget })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="all">Semua Halaman</option>
              <option value="student">Halaman Siswa</option>
              <option value="teacher">Halaman Admin & Guru</option>
            </select>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-900">
            Pengaturan Tampilan Dashboard Siswa
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tema Warna Banner Dashboard
              </label>
              <select
                value={form.dashboardTheme}
                onChange={(e) =>
                  setForm({ ...form, dashboardTheme: e.target.value as DashboardTheme })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="ocean">Ocean Blue (Biru Langit)</option>
                <option value="emerald">Emerald Green (Hijau Zamrud)</option>
                <option value="royal">Royal Indigo (Ungu Biru)</option>
                <option value="sunset">Navy Amber (Biru Emas)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Teks Tombol Utama
              </label>
              <input
                type="text"
                value={form.dashboardCtaLabel}
                onChange={(e) => setForm({ ...form, dashboardCtaLabel: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Badge Status Atas Nama
              </label>
              <input
                type="text"
                value={form.dashboardBadgeText}
                onChange={(e) => setForm({ ...form, dashboardBadgeText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Kata Sapaan Awal
              </label>
              <input
                type="text"
                value={form.dashboardGreetingPrefix}
                onChange={(e) => setForm({ ...form, dashboardGreetingPrefix: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Teks Panduan Singkat Dashboard
            </label>
            <textarea
              rows={2}
              value={form.dashboardHelperText}
              onChange={(e) => setForm({ ...form, dashboardHelperText: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            />
          </div>
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showDashboardStats}
                onChange={(e) => setForm({ ...form, showDashboardStats: e.target.checked })}
              />
              <span>Tampilkan 4 Kartu Statistik</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showDashboardIdentity}
                onChange={(e) => setForm({ ...form, showDashboardIdentity: e.target.checked })}
              />
              <span>Tampilkan Kartu Identitas Peserta</span>
            </label>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-rose-900">
              Pemberitahuan Paket Soal Terkunci
            </h4>
            <span className="text-[11px] font-semibold text-rose-700">
              Gunakan {'{packageName}'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Judul Pemberitahuan
              </label>
              <input
                type="text"
                value={form.lockedPkgAlertTitle}
                onChange={(e) => setForm({ ...form, lockedPkgAlertTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mode Tampilan
              </label>
              <select
                value={form.lockedPkgAlertMode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    lockedPkgAlertMode: e.target.value as LockedPkgAlertMode
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="modal">Pop-up Modal Peringatan</option>
                <option value="banner">Banner Peringatan di Halaman</option>
                <option value="both">Pop-up Modal + Banner</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Isi Pesan Peringatan
            </label>
            <textarea
              rows={2}
              value={form.lockedPkgAlertMessage}
              onChange={(e) => setForm({ ...form, lockedPkgAlertMessage: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            />
          </div>
          <div className="p-3 rounded-xl bg-white border border-rose-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-rose-600" />
                <span>Dokumen PDF Unduhan pada Pop-up Paket Terkunci</span>
              </span>
              {form.lockedPkgPdfData && (
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, lockedPkgPdfData: '', lockedPkgPdfName: '' })
                  }
                  className="text-[11px] font-bold text-rose-600 hover:underline"
                >
                  Hapus PDF
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Teks Tombol Unduh
                </label>
                <input
                  type="text"
                  value={form.lockedPkgPdfBtnLabel}
                  onChange={(e) => setForm({ ...form, lockedPkgPdfBtnLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                />
              </div>
              <div>
                <span className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Unggah File PDF (Maks. 2,5 MB)
                </span>
                <label className="w-full px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-sm">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{form.lockedPkgPdfData ? 'Ganti Dokumen PDF' : 'Upload File PDF'}</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={handleLockedPdfUpload}
                  />
                </label>
              </div>
            </div>
            {form.lockedPkgPdfData && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-semibold truncate">
                    {form.lockedPkgPdfName || 'Dokumen_Paket_Terkunci.pdf'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => downloadLockedPackagePdf(form)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0"
                >
                  Tes Unduh
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            Simpan Pengaturan
          </button>
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 transition-colors"
          >
            Reset ke Default
          </button>
        </div>
      </form>

      <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-3 shadow-sm">
        <h3 className="font-bold text-slate-900 tabular-nums">
          Aktivasi Mata Pelajaran ({state.subjects.length})
        </h3>
        {state.subjects.map((sub) => (
          <div
            key={sub.code}
            className="p-3 rounded-2xl border border-slate-200 flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-sm">{sub.name}</div>
              <div className="text-xs text-slate-500 tabular-nums">
                {state.questions.filter((q) => q.subject === sub.code).length} soal
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSubjectActive(sub.code)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  sub.isActive
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
              >
                {sub.isActive ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
