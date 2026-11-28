import React, { useState } from 'react';
import { Award } from 'lucide-react';
import { LETTERS, MAX_EXAM_VIOLATIONS, evaluateQuestionScore } from '../data/defaultState';
import type { ExamResult, Question, Subject } from '../types';
import { RichText } from './RichText';

interface ResultViewProps {
  result: ExamResult;
  subjects: Subject[];
  initialShowDiscussion?: boolean;
  onBackToPortal: () => void;
}

function formatAnswerText(q: Question, ans: number | number[] | undefined): string {
  if (ans === undefined || ans === null) return 'Tidak dijawab';
  if (q.type === 'pg') {
    const idx = Number(ans);
    return `${LETTERS[idx] || idx + 1}. ${q.options?.[idx] || ''}`;
  }
  if (q.type === 'pgk') {
    const arr = Array.isArray(ans) ? ans : [];
    if (!arr.length) return 'Tidak dijawab';
    return arr.map((i) => `${LETTERS[i] || i + 1}`).join(', ');
  }
  const arr = Array.isArray(ans) ? ans : [];
  if (!arr.length) return 'Tidak dijawab';
  return arr.map((v, i) => `#${i + 1}: ${v === 0 ? 'Benar' : v === 1 ? 'Salah' : '-'}`).join(' · ');
}

export const ResultView: React.FC<ResultViewProps> = ({
  result,
  subjects,
  initialShowDiscussion = false,
  onBackToPortal
}) => {
  const [showDiscussion, setShowDiscussion] = useState(initialShowDiscussion);
  const subName = subjects.find((s) => s.code === result.subject)?.name || result.subject;

  return (
    <section className="flex-1 flex flex-col justify-center items-center p-4 sm:p-6 min-h-screen w-full max-w-full overflow-x-hidden bg-gradient-to-br from-blue-50 via-white to-emerald-50/40">
      <div
        className={`${
          showDiscussion ? 'max-w-3xl text-left space-y-5' : 'max-w-lg text-center space-y-4'
        } w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-8`}
      >
        <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <Award className="w-9 h-9" />
        </div>
        <div className={showDiscussion ? 'text-center' : ''}>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Ujian Selesai!</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {result.studentName} · {subName}
          </p>
          {result.autoSubmittedByViolation && (
            <p className="text-xs font-bold text-rose-600 mt-1">
              Jawaban dikirim otomatis karena batas pelanggaran ({MAX_EXAM_VIOLATIONS}x) tercapai.
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2.5 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-center">
          <div>
            <div className="text-[11px] text-slate-500 font-semibold">Nilai Akhir</div>
            <div className="text-2xl font-extrabold text-blue-700 tabular-nums">
              {Number(result.score || 0).toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-semibold">Benar</div>
            <div className="text-2xl font-extrabold text-emerald-600 tabular-nums">
              {result.correctCount}/{result.totalQuestions}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-semibold">Pelanggaran</div>
            <div
              className={`text-2xl font-extrabold tabular-nums ${
                (result.violations || 0) > 0 ? 'text-rose-600' : 'text-slate-700'
              }`}
            >
              {result.violations || 0}x
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setShowDiscussion((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold transition-colors"
          >
            {showDiscussion ? 'Sembunyikan Pembahasan' : 'Lihat Pembahasan'}
          </button>
          <button
            type="button"
            onClick={onBackToPortal}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors"
          >
            Kembali ke Portal
          </button>
        </div>

        {showDiscussion && (
          <div className="border-t border-slate-200 pt-5 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Pembahasan Soal</h3>
            {(result.questionsSnapshot || []).map((q, i) => {
              const userAns = result.answers?.[q.id];
              const pt = Number(q.score) || 10;
              const got = evaluateQuestionScore(q, userAns);
              const isOk = got >= pt;
              return (
                <div
                  key={q.id}
                  className={`p-4 rounded-2xl border ${
                    isOk ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/40'
                  } space-y-2`}
                >
                  <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                    <span>Soal #{i + 1}</span>
                    <span className={isOk ? 'text-emerald-700' : 'text-rose-700'}>
                      {isOk ? 'Benar' : 'Belum Tepat'} ({got.toFixed(1)}/{pt} poin)
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 whitespace-pre-line">
                    <RichText text={q.text} />
                  </p>
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">Jawaban Anda: </span>
                    {formatAnswerText(q, userAns)}
                  </div>
                  <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200">
                    <strong className="text-blue-700">Pembahasan:</strong>{' '}
                    <RichText text={q.explanation || 'Tidak ada catatan pembahasan.'} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
