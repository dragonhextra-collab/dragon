import React, { useState } from 'react';
import { FileDown, FileSpreadsheet, Trash2 } from 'lucide-react';
import {
  MAX_EXAM_VIOLATIONS,
  formatDurationLabel,
  getResultDurationText
} from '../../data/defaultState';
import type { AppState, ModalConfig, ShadowTeacherAccount, StaffRole, Student } from '../../types';
import { downloadRekapPdf, exportRekapExcel } from '../../utils/storage';

interface StatusTabProps {
  state: AppState;
  onResetDraft: () => void;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onShowModal: (cfg: ModalConfig) => void;
}

type StatusFilter = 'all' | 'active' | 'done' | 'idle';

export const StatusTab: React.FC<StatusTabProps> = ({
  state,
  onResetDraft,
  onUpdateState,
  onShowModal
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const draft = state.activeDraft;

  const participantRows = state.students.map((stu) => {
    const isWorking = Boolean(
      draft && (draft.studentId === stu.id || draft.username === stu.username)
    );
    const stuResults = state.results.filter(
      (r) => r.studentId === stu.id || r.username === stu.username
    );
    const latestRes = stuResults[stuResults.length - 1];
    const statusKey: Exclude<StatusFilter, 'all'> = isWorking
      ? 'active'
      : stuResults.length > 0
      ? 'done'
      : 'idle';

    const statusLabel = isWorking
      ? 'Sedang Ujian'
      : stuResults.length > 0
      ? `Selesai (${stuResults.length}x)`
      : 'Belum Ujian';

    const activeSubjectName = isWorking
      ? state.subjects.find((s) => s.code === draft?.subject)?.name || draft?.subject || '-'
      : latestRes
      ? state.subjects.find((s) => s.code === latestRes.subject)?.name || latestRes.subject
      : '-';

    const progressText = isWorking
      ? `${Object.keys(draft?.answers || {}).length} Terjawab · Sisa ${formatDurationLabel(
          draft?.remaining || 0
        )}`
      : latestRes
      ? `Nilai: ${Number(latestRes.score || 0).toFixed(1)} (${latestRes.correctCount}/${
          latestRes.totalQuestions
        })`
      : '-';

    const violations = isWorking
      ? draft?.violations || 0
      : latestRes
      ? latestRes.violations || 0
      : 0;

    return {
      student: stu,
      statusKey,
      statusLabel,
      activeSubjectName,
      progressText,
      violations,
      hasExamData: isWorking || stuResults.length > 0
    };
  });

  const filteredRows = participantRows.filter((row) => {
    if (statusFilter !== 'all' && row.statusKey !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const hay = `${row.student.name} ${row.student.username} ${row.student.school}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleDeleteParticipantStatus = (stu: Student, hasExamData: boolean) => {
    if (hasExamData) {
      onShowModal({
        title: 'Hapus Status & Riwayat Ujian',
        message: `Hapus seluruh data status ujian dan hasil nilai milik ${stu.name} (${stu.username})? Status peserta akan direset menjadi Belum Ujian.`,
        type: 'danger',
        showCancel: true,
        confirmText: 'Ya, Hapus',
        onConfirm: () => {
          onUpdateState((prev) => {
            const isDraftMatch =
              prev.activeDraft &&
              (prev.activeDraft.studentId === stu.id ||
                prev.activeDraft.username === stu.username);
            return {
              ...prev,
              activeDraft: isDraftMatch ? null : prev.activeDraft,
              results: prev.results.filter(
                (r) => r.studentId !== stu.id && r.username !== stu.username
              )
            };
          });
        }
      });
      return;
    }

    onShowModal({
      title: 'Hapus Peserta',
      message: `Peserta ${stu.name} (${stu.username}) belum memiliki riwayat ujian. Hapus peserta ini dari daftar?`,
      type: 'danger',
      showCancel: true,
      confirmText: 'Ya, Hapus',
      onConfirm: () => {
        onUpdateState((prev) => ({
          ...prev,
          students: prev.students.filter((s) => s.id !== stu.id)
        }));
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Status Peserta Ujian</h3>
            <p className="text-xs text-slate-500">
              Pantau status pengerjaan setiap peserta atau hapus riwayat status peserta ujian.
            </p>
          </div>
          {draft && (
            <button
              type="button"
              onClick={onResetDraft}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
            >
              Reset Sesi Aktif ({draft.studentName})
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'active', label: 'Sedang Ujian' },
                { id: 'done', label: 'Selesai' },
                { id: 'idle', label: 'Belum Ujian' }
              ] as { id: StatusFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  statusFilter === f.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, username, sekolah..."
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs w-full sm:w-64 outline-none focus:border-blue-500"
          />
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600 uppercase font-bold">
              <tr>
                <th className="p-3.5">No</th>
                <th className="p-3.5">Peserta</th>
                <th className="p-3.5">Sekolah</th>
                <th className="p-3.5">Mapel</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Progres / Nilai</th>
                <th className="p-3.5">Pelanggaran</th>
                <th className="p-3.5 text-right">Aksi Lanjutan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!filteredRows.length ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-slate-500">
                    Tidak ada peserta yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => (
                  <tr key={row.student.id} className="hover:bg-slate-50">
                    <td className="p-3.5 font-bold tabular-nums">{idx + 1}</td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">{row.student.name}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {row.student.username}
                      </div>
                    </td>
                    <td className="p-3.5">{row.student.school || '-'}</td>
                    <td className="p-3.5">{row.activeSubjectName}</td>
                    <td className="p-3.5">
                      <span
                        className={`font-bold ${
                          row.statusKey === 'active'
                            ? 'text-amber-700'
                            : row.statusKey === 'done'
                            ? 'text-emerald-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {row.statusLabel}
                      </span>
                    </td>
                    <td className="p-3.5 tabular-nums">{row.progressText}</td>
                    <td
                      className={`p-3.5 font-bold tabular-nums ${
                        row.violations > 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {row.violations}x / {MAX_EXAM_VIOLATIONS}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteParticipantStatus(row.student, row.hasExamData)
                        }
                        className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface LiveScoreTabProps {
  state: AppState;
  role: StaffRole;
  staffUser: ShadowTeacherAccount | { name: string } | null;
}

export const LiveScoreTab: React.FC<LiveScoreTabProps> = ({ state, role, staffUser }) => {
  const schoolFilter =
    role === 'shadow' && staffUser && 'school' in staffUser
      ? staffUser.school.trim().toLowerCase()
      : '';

  const rows: {
    key: string;
    studentName: string;
    school: string;
    subject: string;
    status: string;
    progress: string;
    score: string;
    violations: number;
  }[] = [];

  if (state.activeDraft) {
    const d = state.activeDraft;
    if (!schoolFilter || (d.school || '').trim().toLowerCase() === schoolFilter) {
      rows.push({
        key: `draft-${d.studentId}`,
        studentName: d.studentName,
        school: d.school || '-',
        subject: d.subject,
        status: 'Sedang Mengerjakan',
        progress: `${Object.keys(d.answers || {}).length} Terjawab`,
        score: '-',
        violations: d.violations || 0
      });
    }
  }

  state.results
    .slice()
    .reverse()
    .forEach((r) => {
      if (!schoolFilter || (r.school || '').trim().toLowerCase() === schoolFilter) {
        rows.push({
          key: r.id,
          studentName: r.studentName,
          school: r.school || '-',
          subject: r.subject,
          status: 'Selesai',
          progress: `${r.correctCount}/${r.totalQuestions} Benar`,
          score: Number(r.score || 0).toFixed(1),
          violations: r.violations || 0
        });
      }
    });

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-slate-900 text-base">Live Skor & Progres Peserta</h3>
        <span className="text-xs font-semibold text-emerald-700">Pemantauan Real-Time</span>
      </div>
      <div className="overflow-x-auto border border-slate-200 rounded-2xl">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-100 text-slate-600 uppercase font-bold">
            <tr>
              <th className="p-3">Peserta</th>
              <th className="p-3">Sekolah</th>
              <th className="p-3">Mapel</th>
              <th className="p-3">Status</th>
              <th className="p-3">Progres</th>
              <th className="p-3">Pelanggaran</th>
              <th className="p-3 text-right">Nilai</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!rows.length ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  Belum ada aktivitas ujian.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const subName =
                  state.subjects.find((s) => s.code === row.subject)?.name || row.subject;
                return (
                  <tr key={row.key}>
                    <td className="p-3 font-bold text-slate-900">{row.studentName}</td>
                    <td className="p-3">{row.school}</td>
                    <td className="p-3">{subName}</td>
                    <td className="p-3">
                      <span
                        className={`text-xs font-bold ${
                          row.status === 'Selesai' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="p-3 tabular-nums">{row.progress}</td>
                    <td
                      className={`p-3 font-bold tabular-nums ${
                        row.violations > 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {row.violations}x
                    </td>
                    <td className="p-3 text-right font-extrabold text-blue-700 text-sm tabular-nums">
                      {row.score}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface ResultsTabProps {
  state: AppState;
  role: StaffRole;
  staffUser: ShadowTeacherAccount | { name: string } | null;
  onShowModal: (cfg: ModalConfig) => void;
}

export const ResultsTab: React.FC<ResultsTabProps> = ({
  state,
  role,
  staffUser,
  onShowModal
}) => {
  const [resSubj, setResSubj] = useState<string>('all');

  const schoolFilter =
    role === 'shadow' && staffUser && 'school' in staffUser
      ? staffUser.school.trim().toLowerCase()
      : '';

  const rows = state.results.filter((r) => {
    if (schoolFilter && (r.school || '').trim().toLowerCase() !== schoolFilter) return false;
    if (resSubj !== 'all' && r.subject !== resSubj) return false;
    return true;
  });

  const handleExcel = () => {
    if (!rows.length) {
      onShowModal({
        title: 'Data Kosong',
        message: 'Belum ada data hasil ujian untuk diekspor.',
        type: 'warning'
      });
      return;
    }
    exportRekapExcel(rows, state.subjects);
  };

  const handlePdf = () => {
    if (!rows.length) {
      onShowModal({
        title: 'Data Kosong',
        message: 'Belum ada data hasil ujian untuk diunduh.',
        type: 'warning'
      });
      return;
    }
    downloadRekapPdf(rows, state.subjects);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={resSubj}
            onChange={(e) => setResSubj(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
          >
            <option value="all">Semua Mata Pelajaran</option>
            {state.subjects.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExcel}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={handlePdf}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <FileDown className="w-4 h-4" />
            <span>Download Rekap PDF</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-x-auto shadow-sm">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-100 text-slate-600 uppercase font-bold">
            <tr>
              <th className="p-3.5">No</th>
              <th className="p-3.5">Nama Siswa</th>
              <th className="p-3.5">Sekolah</th>
              <th className="p-3.5">Mapel</th>
              <th className="p-3.5">Benar</th>
              <th className="p-3.5">Durasi</th>
              <th className="p-3.5">Pelanggaran</th>
              <th className="p-3.5 text-right">Nilai</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!rows.length ? (
              <tr>
                <td colSpan={8} className="p-6 text-center text-slate-500">
                  Belum ada data rekap hasil ujian.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => {
                const subName = state.subjects.find((s) => s.code === r.subject)?.name || r.subject;
                const vCount = Number(r.violations) || 0;
                const vDetail = (r.violationLogs || [])
                  .map((l) => `${l.no}. ${l.reason} (${l.time})`)
                  .join(' | ');
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="p-3.5 font-bold tabular-nums">{i + 1}</td>
                    <td className="p-3.5 font-bold text-slate-900">{r.studentName}</td>
                    <td className="p-3.5">{r.school || '-'}</td>
                    <td className="p-3.5">{subName}</td>
                    <td className="p-3.5 tabular-nums">
                      {r.correctCount}/{r.totalQuestions}
                    </td>
                    <td className="p-3.5 tabular-nums">{getResultDurationText(r)}</td>
                    <td className="p-3.5 tabular-nums" title={vDetail}>
                      <span
                        className={`font-bold ${vCount > 0 ? 'text-rose-700' : 'text-emerald-700'}`}
                      >
                        {vCount > 0
                          ? `${vCount}x / ${MAX_EXAM_VIOLATIONS}${
                              r.autoSubmittedByViolation ? ' (Auto)' : ''
                            }`
                          : '0x'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-extrabold text-blue-700 tabular-nums">
                      {Number(r.score || 0).toFixed(1)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
