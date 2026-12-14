import { useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw, Timer, Trophy } from 'lucide-react';
import { QuizQuestion, TeamId, TEAMS } from '../data/questions';
import { RaceRecord } from '../utils/storage';

interface VictoryModalProps {
  winner: TeamId;
  redTeamName: string;
  blueTeamName: string;
  totalQuestions: number;
  raceElapsedSec: number;
  redCorrect: number;
  redAttempts: number;
  blueCorrect: number;
  blueAttempts: number;
  missedQuestionIds: number[];
  activeQuestions: QuizQuestion[];
  hallOfFame: RaceRecord[];
  onRematch: () => void;
  onBackToLobby: () => void;
}

export function VictoryModal({
  winner,
  redTeamName,
  blueTeamName,
  totalQuestions,
  raceElapsedSec,
  redCorrect,
  redAttempts,
  blueCorrect,
  blueAttempts,
  missedQuestionIds,
  activeQuestions,
  hallOfFame,
  onRematch,
  onBackToLobby,
}: VictoryModalProps) {
  const [reviewTab, setReviewTab] = useState<'review' | 'records'>('review');

  const winTeam = TEAMS[winner];
  const winName = winner === 'red' ? `Tim Merah · ${redTeamName}` : `Tim Biru · ${blueTeamName}`;
  const isRedWin = winner === 'red';
  const redAcc = redAttempts > 0 ? Math.round((redCorrect / redAttempts) * 100) : 0;
  const blueAcc = blueAttempts > 0 ? Math.round((blueCorrect / blueAttempts) * 100) : 0;

  const missedSet = new Set(missedQuestionIds);
  const sortedQuestions = [...activeQuestions].sort((a, b) => {
    const aMissed = missedSet.has(a.id) ? 0 : 1;
    const bMissed = missedSet.has(b.id) ? 0 : 1;
    return aMissed - bMissed;
  });

  const timeFormatted = `${String(Math.floor(raceElapsedSec / 60)).padStart(2, '0')}:${String(
    raceElapsedSec % 60
  ).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#0b1120]/98 p-6 sm:p-8 shadow-2xl">
        {/* Trophy Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                isRedWin ? 'bg-red-500/20 text-red-400' : 'bg-sky-500/20 text-sky-400'
              }`}
            >
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-400">
                Garis Finis Tercapai · Kembang Api Stadion Menyala
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
                Juara: {winName}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {winTeam.supporterName} merayakan kemenangan di tribun arena!
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm font-bold text-amber-300 tabular-nums">
            <Timer className="w-4 h-4" />
            <span>{timeFormatted}</span>
          </div>
        </div>

        {/* Team Comparison Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5">
          <div className="rounded-xl border border-red-500/40 bg-red-950/25 p-4">
            <div className="text-xs font-semibold text-red-400">Tim Merah · {redTeamName}</div>
            <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
              {redCorrect} / {totalQuestions} Soal
            </div>
            <div className="text-xs text-slate-300 mt-1 tabular-nums">
              Akurasi: {redAcc}% · Total Menjawab: {redAttempts}x
            </div>
          </div>

          <div className="rounded-xl border border-sky-500/40 bg-sky-950/25 p-4">
            <div className="text-xs font-semibold text-sky-400">Tim Biru · {blueTeamName}</div>
            <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
              {blueCorrect} / {totalQuestions} Soal
            </div>
            <div className="text-xs text-slate-300 mt-1 tabular-nums">
              Akurasi: {blueAcc}% · Total Menjawab: {blueAttempts}x
            </div>
          </div>
        </div>

        {/* Review & Hall of Fame Tabs */}
        <div className="flex items-center gap-2 mb-3">
          <button
            type="button"
            onClick={() => setReviewTab('review')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              reviewTab === 'review'
                ? 'bg-slate-700 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            Evaluasi Materi ({missedSet.size > 0 ? `${missedSet.size} Perlu Diulang` : 'Semua Mantap'})
          </button>
          <button
            type="button"
            onClick={() => setReviewTab('records')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              reviewTab === 'records'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            Rekor Juara Kelas ({hallOfFame.length})
          </button>
        </div>

        {reviewTab === 'review' ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 mb-6">
            <div className="text-xs font-semibold text-slate-200 mb-2">
              Ringkasan Konsep Informatika ({activeQuestions.length} Soal)
            </div>
            <div className="max-h-44 overflow-y-auto pr-2 space-y-2 text-xs text-slate-300">
              {sortedQuestions.map((q) => {
                const ans = q.options.find((o) => o.label === q.correctLabel);
                const wasMissed = missedSet.has(q.id);
                return (
                  <div
                    key={q.id}
                    className={`flex items-start justify-between gap-3 py-1.5 border-b border-slate-800/80 last:border-0 ${
                      wasMissed ? 'bg-rose-950/20 px-2 rounded-lg' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {wasMissed ? (
                        <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="text-slate-200">{q.question}</span>
                        {wasMissed && (
                          <div className="text-[11px] text-rose-300 mt-0.5">
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 font-semibold text-amber-300">
                      {ans?.text}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 mb-6">
            <div className="text-xs font-semibold text-amber-300 mb-2">
              Papan Rekor Kecepatan Juara (Top 10)
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1.5 text-xs tabular-nums">
              {hallOfFame.map((rec, i) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-slate-950/70 px-3 py-2"
                >
                  <div className="truncate">
                    <span className="font-mono font-bold text-amber-400 mr-2">
                      #{i + 1}
                    </span>
                    <span className="font-bold text-white">{rec.winnerName}</span>
                    <span className="text-slate-400">
                      {' '}
                      vs {rec.opponentName} · {rec.questionCount} Soal
                    </span>
                  </div>
                  <div className="shrink-0 font-mono text-emerald-300">
                    {String(Math.floor(rec.durationSec / 60)).padStart(2, '0')}:
                    {String(rec.durationSec % 60).padStart(2, '0')} · {rec.accuracyPct}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onBackToLobby}
            className="rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-semibold px-4 py-2.5 transition-colors cursor-pointer"
          >
            Ubah Mode
          </button>
          <button
            type="button"
            onClick={onRematch}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm px-5 py-2.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Balapan Lagi</span>
          </button>
        </div>
      </div>
    </div>
  );
}
