import { useState, FormEvent } from 'react';
import {
  Flag,
  Gavel,
  Megaphone,
  Pause,
  Play,
  Plus,
  Minus,
  Send,
  Tv,
  X,
} from 'lucide-react';
import { TeamId } from '../data/questions';

export interface JudgeLogEntry {
  id: number;
  text: string;
}

interface JudgeModalProps {
  isPaused: boolean;
  phase: 'lobby' | 'countdown' | 'racing' | 'finished';
  redTeamName: string;
  blueTeamName: string;
  redScore: number;
  blueScore: number;
  totalQuestions: number;
  judgeNotice: string;
  judgeLogs: JudgeLogEntry[];
  onTogglePause: () => void;
  onAdjustScore: (team: TeamId, delta: 1 | -1) => void;
  onAnnounce: (text: string) => void;
  onBlowWhistle: () => void;
  onClose: () => void;
}

const PRESET_ANNOUNCEMENTS = [
  'Fokus Soal!',
  'Babak Penentuan!',
  'Luar Biasa!',
  'Fair Play!',
];

export function JudgeModal({
  isPaused,
  phase,
  redTeamName,
  blueTeamName,
  redScore,
  blueScore,
  totalQuestions,
  judgeNotice,
  judgeLogs,
  onTogglePause,
  onAdjustScore,
  onAnnounce,
  onBlowWhistle,
  onClose,
}: JudgeModalProps) {
  const [customText, setCustomText] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customText.trim();
    if (!trimmed) return;
    onAnnounce(trimmed);
    setCustomText('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Panel Juri dan Layar Besar Tribun"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-[#090e1a] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <Gavel className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Panel Juri & Layar Besar Tribun
              </h2>
              <p className="text-xs text-slate-400">
                Kendali wasit balapan, penalti/bonus poin, dan siaran layar stadion 3D
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBlowWhistle}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-1.5 text-xs font-semibold text-amber-300 transition-colors cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Tiup Peluit</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Panel Juri"
              className="rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Section 1: Status Balapan (Bendera Merah / Lanjutkan) */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Flag
                className={`w-5 h-5 shrink-0 ${
                  isPaused ? 'text-rose-400' : 'text-emerald-400'
                }`}
              />
              <div>
                <div className="text-sm font-semibold text-white">
                  Status Balapan:{' '}
                  <span className={isPaused ? 'text-rose-400' : 'text-emerald-400'}>
                    {phase !== 'racing'
                      ? phase === 'finished'
                        ? 'Balapan Selesai'
                        : 'Menunggu Start'
                      : isPaused
                        ? 'Dijeda Juri (Bendera Merah)'
                        : 'Berlangsung Aktif'}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Jeda balapan menghentikan laju motor dan soal sementara waktu.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={phase !== 'racing'}
              onClick={onTogglePause}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isPaused
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Lanjutkan Balapan</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Jeda Balapan (Bendera Merah)</span>
                </>
              )}
            </button>
          </div>

          {/* Section 2: Keputusan Skor Juri */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Keputusan Skor & Langkah Motor
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Tim Merah */}
              <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-red-400">
                    {redTeamName} · #01
                  </span>
                  <span className="font-mono text-sm font-bold text-white tabular-nums">
                    {redScore}/{totalQuestions}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={phase !== 'racing'}
                    onClick={() => onAdjustScore('red', 1)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-950/60 hover:bg-emerald-900/70 py-2 text-xs font-semibold text-emerald-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+1 Bonus</span>
                  </button>
                  <button
                    type="button"
                    disabled={phase !== 'racing' || redScore <= 0}
                    onClick={() => onAdjustScore('red', -1)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/60 hover:bg-rose-900/70 py-2 text-xs font-semibold text-rose-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>-1 Penalti</span>
                  </button>
                </div>
              </div>

              {/* Tim Biru */}
              <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-sky-400">
                    {blueTeamName} · #02
                  </span>
                  <span className="font-mono text-sm font-bold text-white tabular-nums">
                    {blueScore}/{totalQuestions}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={phase !== 'racing'}
                    onClick={() => onAdjustScore('blue', 1)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-950/60 hover:bg-emerald-900/70 py-2 text-xs font-semibold text-emerald-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+1 Bonus</span>
                  </button>
                  <button
                    type="button"
                    disabled={phase !== 'racing' || blueScore <= 0}
                    onClick={() => onAdjustScore('blue', -1)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/60 hover:bg-rose-900/70 py-2 text-xs font-semibold text-rose-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>-1 Penalti</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Pengumuman Layar Besar Tribun */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                <Tv className="w-4 h-4" />
                <span>Siaran Layar Besar di Tribun</span>
              </div>
              <span className="text-[11px] text-slate-400 truncate max-w-[260px]">
                Tayang: {judgeNotice}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESET_ANNOUNCEMENTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onAnnounce(preset)}
                  className="rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={52}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Tulis pengumuman juri untuk layar tribun (maks. 52 karakter)..."
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                disabled={!customText.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Tampilkan di Layar</span>
              </button>
            </form>
          </div>

          {/* Section 4: Catatan Keputusan Juri */}
          {judgeLogs.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Catatan Keputusan Terbaru
              </div>
              <ul className="space-y-1 text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                {judgeLogs.slice(0, 4).map((item) => (
                  <li key={item.id} className="truncate">
                    • {item.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
