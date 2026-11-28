import React, { useRef, useState } from 'react';
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { LETTERS, uid } from '../../data/defaultState';
import type { AppState, ModalConfig, Question, QuestionType } from '../../types';
import { RichText } from '../RichText';

interface BankTabProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onShowModal: (cfg: ModalConfig) => void;
}

export const BankTab: React.FC<BankTabProps> = ({ state, onUpdateState, onShowModal }) => {
  const [selectedSubj, setSelectedSubj] = useState<string>(
    state.subjects[0]?.code || 'bindo'
  );
  const [editQId, setEditQId] = useState<string>('');
  const [qType, setQType] = useState<QuestionType>('pg');
  const [score, setScore] = useState<number>(10);
  const [text, setText] = useState<string>('');
  const [image, setImage] = useState<string>('');
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [pgCorrect, setPgCorrect] = useState<number>(0);
  const [pgkCorrect, setPgkCorrect] = useState<number[]>([0, 1]);
  const [statements, setStatements] = useState<string[]>(['', '', '']);
  const [bsCorrect, setBsCorrect] = useState<number[]>([0, 0, 0]);
  const [explanation, setExplanation] = useState<string>('');
  const [subjModalMode, setSubjModalMode] = useState<'add' | 'edit' | null>(null);
  const [subjModalCode, setSubjModalCode] = useState<string>('');
  const [subjModalName, setSubjModalName] = useState<string>('');

  const qTextRef = useRef<HTMLTextAreaElement | null>(null);

  const activeSubjectCode = state.subjects.some((s) => s.code === selectedSubj)
    ? selectedSubj
    : state.subjects[0]?.code || 'bindo';

  const qList = state.questions.filter((q) => q.subject === activeSubjectCode);

  const resetForm = () => {
    setEditQId('');
    setQType('pg');
    setScore(10);
    setText('');
    setImage('');
    setOptions(['', '', '', '']);
    setPgCorrect(0);
    setPgkCorrect([0, 1]);
    setStatements(['', '', '']);
    setBsCorrect([0, 0, 0]);
    setExplanation('');
  };

  const handleEditQuestion = (q: Question) => {
    setEditQId(q.id);
    setQType(q.type);
    setScore(Number(q.score) || 10);
    setText(q.text || '');
    setImage(q.image || '');
    const opts = [...(q.options || ['', '', '', ''])];
    while (opts.length < 4) opts.push('');
    setOptions(opts);
    if (q.type === 'pg') {
      setPgCorrect(Number(q.correctAnswer) || 0);
    } else if (q.type === 'pgk') {
      setPgkCorrect(Array.isArray(q.correctAnswer) ? [...q.correctAnswer] : [0]);
    } else {
      const sts = [...(q.statements || ['', '', ''])];
      while (sts.length < 3) sts.push('');
      setStatements(sts);
      const bsc = Array.isArray(q.correctAnswer) ? [...q.correctAnswer] : [0, 0, 0];
      while (bsc.length < 3) bsc.push(0);
      setBsCorrect(bsc);
    }
    setExplanation(q.explanation || '');
  };

  const applyFormatTag = (tag: 'b' | 'i' | 'u') => {
    const el = qTextRef.current;
    if (!el) return;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const selected = text.slice(start, end);
    const wrapped = `[${tag}]${selected}[/${tag}]`;
    const next = `${text.slice(0, start)}${wrapped}${text.slice(end)}`;
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      if (selected.length > 0) {
        el.setSelectionRange(start, start + wrapped.length);
      } else {
        const pos = start + tag.length + 2;
        el.setSelectionRange(pos, pos);
      }
    });
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedText = text.trim();
    if (!trimmedText) return;

    let finalOptions: string[] = [];
    let finalStatements: string[] = [];
    let finalCorrect: number | number[] = 0;

    if (qType === 'bs') {
      finalStatements = statements.map((s) => s.trim()).filter(Boolean);
      finalCorrect = finalStatements.map((_, i) => bsCorrect[i] ?? 0);
    } else {
      finalOptions = options.map((o) => o.trim());
      finalCorrect = qType === 'pg' ? pgCorrect : pgkCorrect.length ? pgkCorrect : [0];
    }

    onUpdateState((prev) => {
      if (editQId) {
        return {
          ...prev,
          questions: prev.questions.map((q) =>
            q.id === editQId
              ? {
                  ...q,
                  type: qType,
                  score: Math.max(1, Number(score) || 10),
                  text: trimmedText,
                  image: image.trim(),
                  options: finalOptions,
                  statements: finalStatements,
                  correctAnswer: finalCorrect,
                  explanation: explanation.trim()
                }
              : q
          )
        };
      }
      const created: Question = {
        id: uid('q'),
        subject: activeSubjectCode,
        type: qType,
        score: Math.max(1, Number(score) || 10),
        lockedOrder: false,
        text: trimmedText,
        image: image.trim(),
        options: finalOptions,
        statements: finalStatements,
        correctAnswer: finalCorrect,
        explanation: explanation.trim()
      };
      return { ...prev, questions: [...prev.questions, created] };
    });

    resetForm();
  };

  const handleDeleteQuestion = (qId: string) => {
    onShowModal({
      title: 'Hapus Soal',
      message: 'Hapus butir soal ini dari bank soal?',
      type: 'danger',
      showCancel: true,
      confirmText: 'Hapus',
      onConfirm: () => {
        onUpdateState((prev) => ({
          ...prev,
          questions: prev.questions.filter((q) => q.id !== qId)
        }));
        if (editQId === qId) resetForm();
      }
    });
  };

  const handleSaveSubjectModal = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = subjModalName.trim();
    if (!clean) return;
    if (subjModalMode === 'add') {
      const code =
        clean
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .slice(0, 16) +
        '_' +
        Math.random().toString(36).slice(2, 5);
      onUpdateState((prev) => ({
        ...prev,
        subjects: [...prev.subjects, { code, name: clean, isActive: true }]
      }));
      setSelectedSubj(code);
    } else if (subjModalMode === 'edit' && subjModalCode) {
      onUpdateState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => (s.code === subjModalCode ? { ...s, name: clean } : s))
      }));
    }
    setSubjModalMode(null);
    setSubjModalName('');
    setSubjModalCode('');
  };

  const handleDuplicateSubject = (code: string) => {
    const sub = state.subjects.find((s) => s.code === code);
    if (!sub) return;
    const newCode = `${sub.code}_copy_${Math.random().toString(36).slice(2, 5)}`;
    const copiedQs = state.questions
      .filter((q) => q.subject === code)
      .map((q) => ({
        ...(JSON.parse(JSON.stringify(q)) as Question),
        id: uid('q'),
        subject: newCode
      }));
    onUpdateState((prev) => ({
      ...prev,
      subjects: [...prev.subjects, { code: newCode, name: `${sub.name} (Salinan)`, isActive: sub.isActive }],
      questions: [...prev.questions, ...copiedQs]
    }));
    setSelectedSubj(newCode);
  };

  const handleDeleteSubject = (code: string) => {
    if (state.subjects.length <= 1) return;
    onShowModal({
      title: 'Hapus Mata Pelajaran',
      message: 'Hapus mata pelajaran ini beserta seluruh soal di dalamnya?',
      type: 'danger',
      showCancel: true,
      confirmText: 'Ya, Hapus',
      onConfirm: () => {
        onUpdateState((prev) => {
          const nextSubjects = prev.subjects.filter((s) => s.code !== code);
          return {
            ...prev,
            subjects: nextSubjects,
            questions: prev.questions.filter((q) => q.subject !== code)
          };
        });
        if (activeSubjectCode === code) {
          const remaining = state.subjects.find((s) => s.code !== code);
          if (remaining) setSelectedSubj(remaining.code);
        }
      }
    });
  };

  return (
    <div className="space-y-5">
      {subjModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveSubjectModal}
            className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-5 border border-slate-200 space-y-4"
          >
            <h3 className="font-bold text-slate-900 text-base">
              {subjModalMode === 'add' ? 'Tambah Mata Pelajaran Baru' : 'Ubah Nama Mata Pelajaran'}
            </h3>
            <input
              type="text"
              required
              autoFocus
              value={subjModalName}
              onChange={(e) => setSubjModalName(e.target.value)}
              placeholder="Nama mata pelajaran..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSubjModalMode(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {state.subjects.map((sub) => {
            const active = sub.code === activeSubjectCode;
            const count = state.questions.filter((q) => q.subject === sub.code).length;
            return (
              <div
                key={sub.code}
                className={`inline-flex items-center rounded-xl border p-1 gap-1 ${
                  active ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubj(sub.code);
                    resetForm();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums ${
                    active ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {sub.name} ({count})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubjModalMode('edit');
                    setSubjModalCode(sub.code);
                    setSubjModalName(sub.name);
                  }}
                  title="Edit Nama Mapel"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-white"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateSubject(sub.code)}
                  title="Duplikat Mapel & Soal"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-white"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                {state.subjects.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSubject(sub.code)}
                    title="Hapus Mapel"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-white"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setSubjModalMode('add');
            setSubjModalName('');
            setSubjModalCode('');
          }}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Mapel</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSaveQuestion}
          className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-3.5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">
              {editQId ? 'Edit Butir Soal' : 'Tambah Butir Soal Baru'}
            </h3>
            {editQId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-rose-600 hover:underline"
              >
                Batal Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Tipe Soal
              </label>
              <select
                value={qType}
                onChange={(e) => setQType(e.target.value as QuestionType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="pg">Pilihan Ganda (PG)</option>
                <option value="pgk">PG Kompleks (PGK)</option>
                <option value="bs">Benar / Salah</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Bobot Poin
              </label>
              <input
                type="number"
                min={1}
                value={score}
                onChange={(e) => setScore(Number(e.target.value) || 10)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold tabular-nums"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase">
                Pertanyaan / Stimulus
              </label>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => applyFormatTag('b')}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-bold"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => applyFormatTag('i')}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] italic"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => applyFormatTag('u')}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] underline"
                >
                  U
                </button>
              </div>
            </div>
            <textarea
              ref={qTextRef}
              rows={4}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis pertanyaan soal di sini..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              URL Gambar Soal (Opsional)
            </label>
            <input
              type="text"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          {qType === 'bs' ? (
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-500 uppercase">
                Pernyataan & Kunci Benar/Salah
              </label>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={statements[i] || ''}
                    onChange={(e) => {
                      const next = [...statements];
                      next[i] = e.target.value;
                      setStatements(next);
                    }}
                    placeholder={`Pernyataan ${i + 1}`}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <select
                    value={bsCorrect[i] ?? 0}
                    onChange={(e) => {
                      const next = [...bsCorrect];
                      next[i] = Number(e.target.value);
                      setBsCorrect(next);
                    }}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                  >
                    <option value={0}>Benar</option>
                    <option value={1}>Salah</option>
                  </select>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-500 uppercase">
                Opsi Jawaban & Kunci ({qType === 'pg' ? 'Pilih 1' : 'Centang Benar'})
              </label>
              {[0, 1, 2, 3].map((i) => {
                const isCorr = qType === 'pg' ? pgCorrect === i : pgkCorrect.includes(i);
                return (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type={qType === 'pg' ? 'radio' : 'checkbox'}
                      name="qCorrChoice"
                      checked={isCorr}
                      onChange={(e) => {
                        if (qType === 'pg') {
                          setPgCorrect(i);
                        } else {
                          const set = new Set(pgkCorrect);
                          if (e.target.checked) set.add(i);
                          else set.delete(i);
                          setPgkCorrect([...set].sort((a, b) => a - b));
                        }
                      }}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-xs font-bold w-4">{LETTERS[i]}</span>
                    <input
                      type="text"
                      value={options[i] || ''}
                      onChange={(e) => {
                        const next = [...options];
                        next[i] = e.target.value;
                        setOptions(next);
                      }}
                      placeholder={`Opsi ${LETTERS[i]}`}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Pembahasan Soal
            </label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Penjelasan jawaban benar..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors"
          >
            {editQId ? 'Simpan Perubahan Soal' : 'Simpan ke Bank Soal'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {!qList.length ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Belum ada soal pada mata pelajaran ini.
            </div>
          ) : (
            qList.map((q, idx) => (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-extrabold text-xs tabular-nums">
                      #{idx + 1}
                    </span>
                    <span className="text-[11px] font-bold uppercase text-slate-500 tabular-nums">
                      {q.type} · {q.score} poin
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEditQuestion(q)}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line">
                  <RichText text={q.text} />
                </p>
                {q.type !== 'bs' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-xs">
                    {(q.options || []).map((o, oi) => {
                      const ok =
                        q.type === 'pg'
                          ? Number(q.correctAnswer) === oi
                          : Array.isArray(q.correctAnswer) && q.correctAnswer.includes(oi);
                      return (
                        <div
                          key={oi}
                          className={`px-2.5 py-1.5 rounded-lg border ${
                            ok
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-bold'
                              : 'border-slate-100 bg-slate-50 text-slate-600'
                          }`}
                        >
                          {LETTERS[oi]}. <RichText text={o} />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-1 pt-1 text-xs">
                    {(q.statements || []).map((st, si) => {
                      const val = Array.isArray(q.correctAnswer) ? q.correctAnswer[si] : 0;
                      return (
                        <div
                          key={si}
                          className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-100 flex justify-between gap-2"
                        >
                          <span>
                            <RichText text={st} />
                          </span>
                          <span className="font-bold text-emerald-700 shrink-0">
                            {val === 0 ? 'Benar' : 'Salah'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
