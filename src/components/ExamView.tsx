import React from 'react';
import { Timer } from 'lucide-react';
import { LETTERS, MAX_EXAM_VIOLATIONS } from '../data/defaultState';
import type { AnswerValue, Question, Student, Subject } from '../types';
import { RichText } from './RichText';

interface ExamViewProps {
  student: Student;
  subjects: Subject[];
  subjectCode: string;
  questions: Question[];
  idx: number;
  answers: Record<string, AnswerValue>;
  doubts: Record<string, boolean>;
  remaining: number;
  violations: number;
  poweredBy: string;
  onChangeIdx: (nextIdx: number) => void;
  onSetPgAnswer: (qId: string, optIdx: number) => void;
  onTogglePgkAnswer: (qId: string, optIdx: number) => void;
  onSetBsAnswer: (qId: string, stIdx: number, val: number) => void;
  onToggleDoubt: (qId: string) => void;
  onConfirmFinish: () => void;
}

export const ExamView: React.FC<ExamViewProps> = ({
  student,
  subjects,
  subjectCode,
  questions,
  idx,
  answers,
  doubts,
  remaining,
  violations,
  poweredBy,
  onChangeIdx,
  onSetPgAnswer,
  onTogglePgkAnswer,
  onSetBsAnswer,
  onToggleDoubt,
  onConfirmFinish
}) => {
  const q = questions[idx];
  if (!q) return null;

  const subName = subjects.find((s) => s.code === subjectCode)?.name || subjectCode;
  const hrs = Math.floor(remaining / 3600);
  const mins = Math.floor((remaining % 3600) / 60);
  const secs = remaining % 60;
  const timerStr = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const ans = answers[q.id];
  const answeredCount = Object.values(answers).filter(
    (v) => v !== undefined && v !== null && (!Array.isArray(v) || v.length > 0)
  ).length;

  return (
    <section
      onContextMenu={(e) => e.preventDefault()}
      className="exam-surface flex-1 flex flex-col min-h-screen w-full max-w-full overflow-x-hidden bg-slate-100"
    >
      <header className="bg-gradient-to-r from-blue-800 via-blue-700 to-sky-600 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 min-h-16 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1 sm:flex-initial">
            <p className="font-bold text-xs sm:text-sm truncate">
              {student.name} ({student.username})
            </p>
            <p className="text-[11px] sm:text-xs text-blue-100 truncate tabular-nums">
              {subName} · Soal {idx + 1} dari {questions.length} · Pelanggaran: {violations}/
              {MAX_EXAM_VIOLATIONS}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-mono font-bold text-xs sm:text-base inline-flex items-center gap-1.5 shrink-0 tabular-nums">
              <Timer className="w-4 h-4 shrink-0" />
              <span>{timerStr}</span>
            </div>
            <button
              type="button"
              onClick={onConfirmFinish}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold shrink-0 transition-colors"
            >
              Selesai Ujian
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1 min-w-0">
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="px-3 py-1 rounded-xl bg-blue-50 text-blue-700 font-extrabold text-xs tabular-nums">
              Soal Nomor {idx + 1}
            </span>
            <span className="text-xs font-semibold text-slate-500 uppercase">
              {q.type === 'pg'
                ? 'Pilihan Ganda'
                : q.type === 'pgk'
                ? 'Pilihan Ganda Kompleks'
                : 'Benar / Salah'}
            </span>
          </div>

          <div className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
            <RichText text={q.text} />
          </div>

          {q.image && (
            <img
              src={q.image}
              alt={`Ilustrasi soal nomor ${idx + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-72 rounded-2xl border border-slate-200 object-contain"
            />
          )}

          {q.type === 'pg' && (
            <div className="space-y-2.5">
              {(q.options || []).map((opt, i) => {
                const checked = ans === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onSetPgAnswer(q.id, i)}
                    className={`w-full text-left p-3.5 rounded-2xl border-2 flex items-start gap-3 transition-colors ${
                      checked
                        ? 'border-blue-600 bg-blue-50/80'
                        : 'border-slate-200 hover:border-blue-300 bg-white'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 ${
                        checked ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {LETTERS[i] || i + 1}
                    </span>
                    <div className="text-sm text-slate-800 pt-0.5 flex-1">
                      <RichText text={opt} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {q.type === 'pgk' && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-xl inline-block">
                Pilih lebih dari satu jawaban yang benar:
              </p>
              {(q.options || []).map((opt, i) => {
                const arr = Array.isArray(ans) ? ans : [];
                const checked = arr.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onTogglePgkAnswer(q.id, i)}
                    className={`w-full text-left p-3.5 rounded-2xl border-2 flex items-start gap-3 transition-colors ${
                      checked
                        ? 'border-indigo-600 bg-indigo-50/80'
                        : 'border-slate-200 hover:border-indigo-300 bg-white'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 ${
                        checked ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {checked ? '✓' : LETTERS[i]}
                    </span>
                    <div className="text-sm text-slate-800 pt-0.5 flex-1">
                      <RichText text={opt} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {q.type === 'bs' && (
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                  <tr>
                    <th className="p-3 text-left">Pernyataan</th>
                    <th className="p-3 text-center w-24">Benar</th>
                    <th className="p-3 text-center w-24">Salah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {(q.statements || []).map((st, i) => {
                    const arr = Array.isArray(ans) ? ans : [];
                    return (
                      <tr key={i}>
                        <td className="p-3 text-slate-800">
                          <RichText text={st} />
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="radio"
                            name={`bs_${q.id}_${i}`}
                            checked={arr[i] === 0}
                            onChange={() => onSetBsAnswer(q.id, i, 0)}
                            aria-label={`Pernyataan ${i + 1} Benar`}
                            className="w-4 h-4 text-blue-600"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="radio"
                            name={`bs_${q.id}_${i}`}
                            checked={arr[i] === 1}
                            onChange={() => onSetBsAnswer(q.id, i, 1)}
                            aria-label={`Pernyataan ${i + 1} Salah`}
                            className="w-4 h-4 text-blue-600"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onChangeIdx(idx - 1)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-xs font-bold transition-colors"
            >
              ← Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => onToggleDoubt(q.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                doubts[q.id] ? 'bg-amber-500 text-white' : 'bg-amber-100 text-amber-800'
              }`}
            >
              Ragu-Ragu
            </button>
            {idx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => onChangeIdx(idx + 1)}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
              >
                Selanjutnya →
              </button>
            ) : (
              <button
                type="button"
                onClick={onConfirmFinish}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
              >
                Selesai & Kirim
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Navigasi Nomor Soal</h3>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {answeredCount}/{questions.length} Terjawab
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((item, qIdx) => {
              const isCur = qIdx === idx;
              const isDoubt = doubts[item.id];
              const val = answers[item.id];
              const hasAns =
                val !== undefined && val !== null && (!Array.isArray(val) || val.length > 0);
              let cls = 'bg-slate-100 text-slate-700 border-slate-200';
              if (isDoubt) cls = 'bg-amber-400 text-slate-950 border-amber-500';
              else if (hasAns) cls = 'bg-emerald-600 text-white border-emerald-600';
              if (isCur) cls += ' ring-2 ring-blue-600 ring-offset-1';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeIdx(qIdx)}
                  className={`h-11 rounded-xl border font-bold text-xs tabular-nums transition-colors ${cls}`}
                >
                  {qIdx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </main>

      <footer className="py-5 px-4 text-center text-xs font-semibold text-slate-600">
        {poweredBy}
      </footer>
    </section>
  );
};
