import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flag,
  Lock,
  MonitorPlay,
  Sparkles,
  Timer,
  Wand2,
  XCircle,
} from 'lucide-react';
import { QuizQuestion, TeamId, TEAMS } from '../data/questions';
import { PlayMode } from './LobbyModal';

export interface TeamFeedback {
  status: 'correct' | 'wrong';
  chosenLabel: 'A' | 'B' | 'C' | 'D';
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export interface TeamQuizDeckState {
  teamId: TeamId;
  question: QuizQuestion;
  correctCount: number;
  attemptsCount: number;
  streak: number;
  lifelinesLeft: number;
  eliminatedLabels: ('A' | 'B' | 'C' | 'D')[];
  feedback: TeamFeedback | null;
  locked: boolean;
}

interface QuizScreenProps {
  standalone?: boolean;
  connectedToArena?: boolean;
  phase: 'lobby' | 'countdown' | 'racing' | 'finished';
  playMode: PlayMode;
  playerTeam: TeamId;
  totalQuestions: number;
  raceElapsedSec?: number;
  redDeck: TeamQuizDeckState;
  blueDeck: TeamQuizDeckState;
  redTeamName?: string;
  blueTeamName?: string;
  paused?: boolean;
  winner?: TeamId | null;
  autoReturnToArena?: boolean;
  onToggleAutoReturn?: () => void;
  onBackToArena?: () => void;
  onUseLifeline?: (team: TeamId) => void;
  onAnswer: (team: TeamId, label: 'A' | 'B' | 'C' | 'D') => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function QuizTeamCard({
  deck,
  teamDisplayName,
  roleTag,
  totalQuestions,
  paused,
  shortcutHints,
  onUseLifeline,
  onAnswer,
}: {
  deck: TeamQuizDeckState;
  teamDisplayName: string;
  roleTag: string;
  totalQuestions: number;
  paused?: boolean;
  shortcutHints?: string[];
  onUseLifeline?: (team: TeamId) => void;
  onAnswer: (team: TeamId, label: 'A' | 'B' | 'C' | 'D') => void;
}) {
  const isRed = deck.teamId === 'red';
  const accentText = isRed ? 'text-red-400' : 'text-sky-400';
  const borderAccent = isRed ? 'border-red-500/40' : 'border-sky-500/40';
  const progressPct = Math.min(100, Math.round((deck.correctCount / Math.max(1, totalQuestions)) * 100));
  const canUse5050 =
    Boolean(onUseLifeline) &&
    !deck.feedback &&
    !deck.locked &&
    !paused &&
    deck.lifelinesLeft > 0 &&
    deck.eliminatedLabels.length === 0;

  return (
    <div className={`rounded-2xl border ${borderAccent} bg-[#0c1324] p-5 sm:p-6 shadow-xl flex flex-col justify-between`}>
      <div>
        {/* Card Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs">
            <span className={`font-display text-sm font-bold ${accentText}`}>
              {teamDisplayName}
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
              {roleTag}
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-slate-400">{deck.question.topic}</span>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums text-slate-200">
            <span>
              Pos {Math.min(deck.correctCount + 1, totalQuestions)}/{totalQuestions}
            </span>
            {deck.streak >= 2 && (
              <span className="text-amber-400 font-bold">{deck.streak}x Turbo</span>
            )}
            {onUseLifeline && (
              <button
                type="button"
                disabled={!canUse5050}
                onClick={() => onUseLifeline(deck.teamId)}
                title="Hapus 2 opsi jawaban salah (3x streak menambah +1 bantuan)"
                className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-35 px-2 py-1 text-[11px] font-sans font-semibold text-amber-300 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Wand2 className="w-3 h-3" />
                <span>50:50 ({deck.lifelinesLeft})</span>
              </button>
            )}
          </div>
        </div>

        {/* Team Progress Mini Strip */}
        <div className="mb-4">
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-200 ${
                isRed ? 'bg-red-500' : 'bg-sky-500'
              }`}
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>

        {/* Question Text */}
        <h2 className="font-semibold text-white text-base sm:text-xl leading-snug mb-5">
          {deck.question.question}
        </h2>
      </div>

      {/* Feedback Banner OR Options */}
      {deck.feedback ? (
        <div
          className={`rounded-xl border px-4 py-3.5 flex items-start gap-3 ${
            deck.feedback.status === 'correct'
              ? 'border-emerald-500/50 bg-emerald-950/75 text-emerald-100'
              : 'border-rose-500/50 bg-rose-950/75 text-rose-100'
          }`}
        >
          {deck.feedback.status === 'correct' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
          ) : (
            <XCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
          )}
          <div className="text-xs sm:text-sm leading-relaxed">
            <div className="font-bold">
              {deck.feedback.status === 'correct'
                ? 'Benar! Motor melaju di Arena 3D & suporter bersorak!'
                : `Salah! Mesin tertahan di tempat (Jawaban benar: ${deck.feedback.correctLabel})`}
            </div>
            <div className="text-slate-200/90 mt-1">{deck.feedback.explanation}</div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {deck.question.options.map((opt, idx) => {
            const isEliminated = deck.eliminatedLabels.includes(opt.label);
            return (
              <button
                key={opt.label}
                type="button"
                disabled={deck.locked || paused || isEliminated}
                onClick={() => onAnswer(deck.teamId, opt.label)}
                className={`group flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-3 text-left transition-all min-h-[52px] ${
                  isEliminated
                    ? 'border-slate-800 bg-slate-950/50 opacity-30 line-through cursor-not-allowed'
                    : 'border-slate-700/90 bg-slate-900 hover:bg-slate-800 hover:border-amber-400/80 active:scale-[0.99] cursor-pointer disabled:opacity-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold ${
                      isRed
                        ? 'bg-red-500/20 text-red-300 group-hover:bg-red-500 group-hover:text-white'
                        : 'bg-sky-500/20 text-sky-300 group-hover:bg-sky-500 group-hover:text-white'
                    } transition-colors`}
                  >
                    {opt.label}
                  </span>
                  <span className="text-sm font-medium text-slate-100 leading-snug">
                    {opt.text}
                  </span>
                </div>
                {shortcutHints && shortcutHints[idx] && !isEliminated && (
                  <span className="hidden md:inline-block shrink-0 font-mono text-[11px] text-slate-500">
                    [{shortcutHints[idx]}]
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function QuizScreen({
  standalone = false,
  connectedToArena = true,
  phase,
  playMode,
  playerTeam,
  totalQuestions,
  raceElapsedSec = 0,
  redDeck,
  blueDeck,
  redTeamName = TEAMS.red.shortName,
  blueTeamName = TEAMS.blue.shortName,
  paused = false,
  winner = null,
  autoReturnToArena = false,
  onToggleAutoReturn,
  onBackToArena,
  onUseLifeline,
  onAnswer,
}: QuizScreenProps) {
  const [copied, setCopied] = useState(false);

  const activeSoloDeck = playerTeam === 'red' ? redDeck : blueDeck;
  const activeSoloName = playerTeam === 'red' ? redTeamName : blueTeamName;
  const aiTeamName = playerTeam === 'red' ? blueTeamName : redTeamName;

  const separateScreenUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?screen=quiz`
      : '?screen=quiz';

  const handleCopyUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(separateScreenUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div
      className={`${
        standalone ? 'min-h-screen' : 'absolute inset-0 z-20'
      } bg-[#070b14] text-slate-100 flex flex-col overflow-y-auto`}
      role="region"
      aria-label="Layar Khusus Soal Informatika"
    >
      {/* Top Bar inside Dedicated Quiz Screen */}
      <div className="shrink-0 border-b border-slate-800 bg-[#0a101f] px-4 sm:px-6 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-sm sm:text-base font-bold text-white">
                  LAYAR KHUSUS SOAL INFORMATIKA
                </h1>
                {standalone && (
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      connectedToArena
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {connectedToArena ? 'Terhubung ke Arena 3D' : 'Menunggu Arena 3D'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {paused
                  ? 'Balapan sedang dijeda oleh Juri (Bendera Merah).'
                  : 'Soal terpisah dari sirkuit agar Arena Balap 3D tetap bersih dan bebas gangguan.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {phase === 'racing' && (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs font-bold text-slate-200 tabular-nums">
                <Timer className="w-3.5 h-3.5 text-amber-400" />
                <span>{formatClock(raceElapsedSec)}</span>
              </div>
            )}
            {!standalone && onToggleAutoReturn && (
              <button
                type="button"
                onClick={onToggleAutoReturn}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  autoReturnToArena
                    ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Auto-lihat Arena saat Benar: {autoReturnToArena ? 'Aktif' : 'Mati'}</span>
              </button>
            )}

            {!standalone && (
              <>
                <a
                  href="?screen=quiz"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Buka Layar Soal di tab browser baru untuk mode 2 layar/proyektor"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                  <span className="hidden md:inline">Tab Lain</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  title="Salin tautan Layar Soal"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span className="hidden lg:inline">{copied ? 'Tersalin' : 'Salin Link'}</span>
                </button>
              </>
            )}

            {!standalone && onBackToArena && (
              <button
                type="button"
                onClick={onBackToArena}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 px-4 py-1.5 text-xs font-display font-bold text-slate-950 transition-colors cursor-pointer"
              >
                <MonitorPlay className="w-4 h-4" />
                <span>Lihat Arena 3D [S]</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Dedicated Quiz Body */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        {phase === 'lobby' ? (
          <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-[#0c1324] p-8 text-center space-y-3">
            <Flag className="w-10 h-10 text-amber-400 mx-auto" />
            <h2 className="font-display text-xl font-bold text-white">
              Menunggu Balapan Dimulai
            </h2>
            <p className="text-sm text-slate-400">
              Mulai pertandingan dari jendela utama Arena 3D. Soal Informatika akan otomatis tampil di layar ini saat balapan dimulai.
            </p>
          </div>
        ) : phase === 'countdown' ? (
          <div className="max-w-lg w-full rounded-2xl border border-slate-800 bg-[#0c1324] p-8 text-center space-y-3">
            <MonitorPlay className="w-10 h-10 text-emerald-400 mx-auto" />
            <h2 className="font-display text-xl font-bold text-white">
              Bersiap di Garis Start!
            </h2>
            <p className="text-sm text-slate-400">
              Lampu start sedang menghitung mundur di Arena 3D. Soal pertama siap muncul sesaat lagi.
            </p>
          </div>
        ) : phase === 'finished' ? (
          <div className="max-w-lg w-full rounded-2xl border border-slate-700 bg-[#0c1324] p-8 text-center space-y-4">
            <Flag className="w-10 h-10 text-amber-400 mx-auto" />
            <h2 className="font-display text-2xl font-bold text-white">
              Balapan Selesai!
            </h2>
            <p className="text-sm text-slate-300">
              Pemenang:{' '}
              <span className="font-bold text-amber-300">
                {winner === 'red' ? `${redTeamName} (#01)` : `${blueTeamName} (#02)`}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs pt-2 tabular-nums">
              <div className="rounded-xl border border-red-500/30 bg-red-950/30 p-3">
                <div className="text-red-400 font-bold">{redTeamName}</div>
                <div className="text-lg font-mono font-bold text-white mt-0.5">
                  {redDeck.correctCount}/{totalQuestions}
                </div>
              </div>
              <div className="rounded-xl border border-sky-500/30 bg-sky-950/30 p-3">
                <div className="text-sky-400 font-bold">{blueTeamName}</div>
                <div className="text-lg font-mono font-bold text-white mt-0.5">
                  {blueDeck.correctCount}/{totalQuestions}
                </div>
              </div>
            </div>
            {!standalone && onBackToArena && (
              <button
                type="button"
                onClick={onBackToArena}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2.5 text-sm font-display font-bold text-slate-950 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Lihat Podium di Arena 3D</span>
              </button>
            )}
          </div>
        ) : playMode === 'solo' ? (
          <div className="w-full max-w-3xl space-y-4">
            {/* Compact Opponent Standing Banner */}
            <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div className="rounded-xl border border-red-500/30 bg-red-950/20 px-4 py-2.5 flex items-center justify-between">
                <span className="font-display font-bold text-red-400">
                  {redTeamName} · #01
                </span>
                <span className="font-mono font-bold text-white">
                  {redDeck.correctCount}/{totalQuestions}
                </span>
              </div>
              <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 px-4 py-2.5 flex items-center justify-between">
                <span className="font-display font-bold text-sky-400">
                  {blueTeamName} · #02
                </span>
                <span className="font-mono font-bold text-white">
                  {blueDeck.correctCount}/{totalQuestions}
                </span>
              </div>
            </div>

            <QuizTeamCard
              deck={activeSoloDeck}
              teamDisplayName={activeSoloName}
              roleTag="PEMAIN (ANDA)"
              totalQuestions={totalQuestions}
              paused={paused}
              shortcutHints={['1', '2', '3', '4']}
              onUseLifeline={onUseLifeline}
              onAnswer={onAnswer}
            />

            <div className="text-center text-xs text-slate-400">
              Tim lawan ({aiTeamName}) melaju secara otomatis di Arena 3D. Jawab 3x beruntun untuk Nitro Turbo &amp; +1 Bantuan 50:50!
            </div>
          </div>
        ) : (
          <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-5">
            <QuizTeamCard
              deck={redDeck}
              teamDisplayName={redTeamName}
              roleTag="PEMAIN 1"
              totalQuestions={totalQuestions}
              paused={paused}
              shortcutHints={['1', '2', '3', '4']}
              onUseLifeline={onUseLifeline}
              onAnswer={onAnswer}
            />
            <QuizTeamCard
              deck={blueDeck}
              teamDisplayName={blueTeamName}
              roleTag="PEMAIN 2"
              totalQuestions={totalQuestions}
              paused={paused}
              shortcutHints={['7', '8', '9', '0']}
              onUseLifeline={onUseLifeline}
              onAnswer={onAnswer}
            />
          </div>
        )}
      </div>
    </div>
  );
}
