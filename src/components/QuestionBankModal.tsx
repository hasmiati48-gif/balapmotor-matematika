import { FormEvent, useState } from 'react';
import { BookOpen, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { INFORMATIKA_QUESTIONS, QuizQuestion } from '../data/questions';

interface QuestionBankModalProps {
  questions: QuizQuestion[];
  onAddQuestion: (q: QuizQuestion) => void;
  onDeleteQuestion: (id: number) => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

export function QuestionBankModal({
  questions,
  onAddQuestion,
  onDeleteQuestion,
  onResetDefaults,
  onClose,
}: QuestionBankModalProps) {
  const [questionText, setQuestionText] = useState('');
  const [topic, setTopic] = useState('Perangkat Keras');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctLabel, setCorrectLabel] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [explanation, setExplanation] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !questionText.trim() ||
      !optA.trim() ||
      !optB.trim() ||
      !optC.trim() ||
      !optD.trim()
    ) {
      return;
    }

    const nextId =
      questions.reduce((max, item) => Math.max(max, item.id), 0) + 1;

    onAddQuestion({
      id: nextId,
      question: questionText.trim(),
      topic: topic.trim() || 'Informatika',
      options: [
        { label: 'A', text: optA.trim() },
        { label: 'B', text: optB.trim() },
        { label: 'C', text: optC.trim() },
        { label: 'D', text: optD.trim() },
      ],
      correctLabel,
      explanation:
        explanation.trim() ||
        `Jawaban yang benar adalah ${correctLabel}.`,
    });

    setQuestionText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setExplanation('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bank Soal Informatika"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700 bg-[#0b1120] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Bank Soal Informatika ({questions.length} Soal Aktif)
              </h2>
              <p className="text-xs text-slate-400">
                Tambah soal pilihan ganda kustom untuk kelas atau kelola soal bawaan
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Reset 15 Soal PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Bank Soal"
              className="rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Add Question Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Tambah Soal Baru
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Tulis pertanyaan Informatika..."
                className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topik (mis. Jaringan)"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                placeholder="Pilihan A"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                required
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                placeholder="Pilihan B"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                required
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                placeholder="Pilihan C"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                required
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                placeholder="Pilihan D"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
              <select
                value={correctLabel}
                onChange={(e) =>
                  setCorrectLabel(e.target.value as 'A' | 'B' | 'C' | 'D')
                }
                aria-label="Kunci Jawaban Benar"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
              >
                <option value="A">Kunci: A</option>
                <option value="B">Kunci: B</option>
                <option value="C">Kunci: C</option>
                <option value="D">Kunci: D</option>
              </select>
              <input
                type="text"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Penjelasan singkat jawaban (opsional)..."
                className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Soal</span>
              </button>
            </div>
          </form>

          {/* Active Question List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold uppercase tracking-wider">
                Daftar Soal Tersedia
              </span>
              <span>Minimal 4 soal aktif untuk memulai lomba</span>
            </div>
            <div className="space-y-2">
              {questions.map((q, idx) => {
                const isDefault = INFORMATIKA_QUESTIONS.some(
                  (d) => d.id === q.id && d.question === q.question
                );
                const correctOpt = q.options.find(
                  (o) => o.label === q.correctLabel
                );
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mb-0.5">
                        <span className="font-mono font-bold text-amber-400">
                          #{idx + 1}
                        </span>
                        <span>{q.topic}</span>
                        {!isDefault && (
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                            Kustom
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-white">
                        {q.question}
                      </div>
                      <div className="text-[11px] text-emerald-300 mt-0.5">
                        Jawaban ({q.correctLabel}): {correctOpt?.text}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={questions.length <= 4}
                      onClick={() => onDeleteQuestion(q.id)}
                      title={
                        questions.length <= 4
                          ? 'Minimal 4 soal harus tersisa'
                          : 'Hapus soal ini'
                      }
                      className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-rose-950/70 hover:border-rose-500/50 p-1.5 text-slate-400 hover:text-rose-300 disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
