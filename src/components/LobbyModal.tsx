import { useState } from 'react';
import { BookOpen, Flag, Gamepad2, Trophy, Users, Volume2, VolumeX } from 'lucide-react';
import { TeamId, TEAMS } from '../data/questions';
import { RaceRecord } from '../utils/storage';

export type PlayMode = 'solo' | 'versus';
export type AiDifficulty = 'relaxed' | 'competitive' | 'pro';

interface LobbyModalProps {
  playMode: PlayMode;
  onChangePlayMode: (mode: PlayMode) => void;
  playerTeam: TeamId;
  onChangePlayerTeam: (team: TeamId) => void;
  redTeamName: string;
  blueTeamName: string;
  onChangeRedTeamName: (name: string) => void;
  onChangeBlueTeamName: (name: string) => void;
  aiDifficulty: AiDifficulty;
  onChangeAiDifficulty: (diff: AiDifficulty) => void;
  questionCount: 8 | 15;
  onChangeQuestionCount: (count: 8 | 15) => void;
  activeQuestionCount: number;
  hallOfFame: RaceRecord[];
  onOpenQuestionBank: () => void;
  onClearHallOfFame: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onStartRace: () => void;
}

export function LobbyModal({
  playMode,
  onChangePlayMode,
  playerTeam,
  onChangePlayerTeam,
  redTeamName,
  blueTeamName,
  onChangeRedTeamName,
  onChangeBlueTeamName,
  aiDifficulty,
  onChangeAiDifficulty,
  questionCount,
  onChangeQuestionCount,
  activeQuestionCount,
  hallOfFame,
  onOpenQuestionBank,
  onClearHallOfFame,
  muted,
  onToggleMute,
  onStartRace,
}: LobbyModalProps) {
  const [showRecords, setShowRecords] = useState(false);

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#0b1120]/95 p-6 sm:p-8 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <p className="text-xs font-medium text-amber-400 mb-1">
              Informatika · Perangkat Keras Komputer
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              MotoQuiz Informatika 3D
            </h1>
            <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
              Balapan motor 3D di stadion penuh suporter. Jawab soal Informatika di Layar Soal dengan benar untuk memacu motor ke garis finis.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
              <span>{muted ? 'Suara Mati' : 'Suara Aktif'}</span>
            </button>
          </div>
        </div>

        {/* Configuration Grid */}
        <div className="space-y-5 py-5">
          {/* Play Mode */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              Mode Pertandingan
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onChangePlayMode('solo')}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  playMode === 'solo'
                    ? 'border-amber-400 bg-amber-500/15 text-white'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Gamepad2 className="w-5 h-5 shrink-0 text-amber-400" />
                <div>
                  <div className="text-sm font-semibold">Solo vs Tim Lawan</div>
                  <div className="text-xs text-slate-400">Lawan tim otomatis di sirkuit</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChangePlayMode('versus')}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  playMode === 'versus'
                    ? 'border-sky-400 bg-sky-500/15 text-white'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Users className="w-5 h-5 shrink-0 text-sky-400" />
                <div>
                  <div className="text-sm font-semibold">Duel 2 Tim (1 Layar)</div>
                  <div className="text-xs text-slate-400">Tim Merah vs Tim Biru bersamaan</div>
                </div>
              </button>
            </div>
          </div>

          {/* Editable Competing Team Names (shown on 3D Grandstand Jumbotron) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-red-400 mb-1.5">
                Nama Tim Merah (#01)
              </label>
              <input
                type="text"
                maxLength={18}
                value={redTeamName}
                onChange={(e) => onChangeRedTeamName(e.target.value)}
                placeholder="Garuda Turbo"
                className="w-full rounded-xl border border-red-500/40 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-red-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-sky-400 mb-1.5">
                Nama Tim Biru (#02)
              </label>
              <input
                type="text"
                maxLength={18}
                value={blueTeamName}
                onChange={(e) => onChangeBlueTeamName(e.target.value)}
                placeholder="Siber Kilat"
                className="w-full rounded-xl border border-sky-500/40 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          {/* Team Selector (Solo) OR Duel Controls Info */}
          {playMode === 'solo' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Pilih Tim Anda
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['red', 'blue'] as TeamId[]).map((tid) => {
                    const displayName =
                      tid === 'red'
                        ? redTeamName.trim() || TEAMS.red.shortName
                        : blueTeamName.trim() || TEAMS.blue.shortName;
                    const active = playerTeam === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => onChangePlayerTeam(tid)}
                        className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? tid === 'red'
                              ? 'border-red-500 bg-red-500/20 text-white'
                              : 'border-sky-500 bg-sky-500/20 text-white'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{displayName}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {tid === 'red' ? 'Tim Merah · #01' : 'Tim Biru · #02'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Kecepatan Tim Lawan
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
                  {(
                    [
                      { id: 'relaxed', label: 'Santai' },
                      { id: 'competitive', label: 'Sedang' },
                      { id: 'pro', label: 'Cepat' },
                    ] as { id: AiDifficulty; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeAiDifficulty(item.id)}
                      className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        aiDifficulty === item.id
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-xs text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-red-400">{redTeamName.trim() || 'Tim Merah'}:</span> Klik atau tombol{' '}
                <span className="font-mono text-white">1 2 3 4</span> / <span className="font-mono text-white">Q W E R</span>
              </div>
              <div>
                <span className="font-semibold text-sky-400">{blueTeamName.trim() || 'Tim Biru'}:</span> Klik atau tombol{' '}
                <span className="font-mono text-white">7 8 9 0</span> / <span className="font-mono text-white">U I O P</span>
              </div>
            </div>
          )}

          {/* Track Distance / Question Count */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div>
              <div className="text-xs font-semibold text-slate-300">Panjang Sirkuit & Jumlah Soal</div>
              <div className="text-xs text-slate-400">Seluruh soal berasal dari paket Perangkat Keras Komputer</div>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => onChangeQuestionCount(8)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  questionCount === 8 ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sprint · 8 Soal
              </button>
              <button
                type="button"
                onClick={() => onChangeQuestionCount(15)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  questionCount === 15 ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Penuh · 15 Soal
              </button>
            </div>
          </div>

        </div>

        {/* Optional Hall of Fame Preview */}
        {showRecords && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-slate-900/85 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Trophy className="w-3.5 h-3.5" />
                <span>Rekor Juara Tercepat Kelas</span>
              </div>
              {hallOfFame.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHallOfFame}
                  className="text-[11px] text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  Hapus Riwayat
                </button>
              )}
            </div>
            {hallOfFame.length === 0 ? (
              <p className="text-xs text-slate-400">
                Belum ada rekor balapan tersimpan. Selesaikan satu balapan untuk mencatat juara!
              </p>
            ) : (
              <div className="max-h-32 overflow-y-auto space-y-1.5 text-xs tabular-nums">
                {hallOfFame.slice(0, 5).map((rec, i) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-2.5 py-1.5"
                  >
                    <div className="truncate">
                      <span className="font-mono font-bold text-amber-400 mr-2">
                        #{i + 1}
                      </span>
                      <span className="font-semibold text-white">
                        {rec.winnerName}
                      </span>{' '}
                      <span className="text-slate-400">
                        vs {rec.opponentName} ({rec.questionCount} Soal)
                      </span>
                    </div>
                    <div className="shrink-0 font-mono text-emerald-300">
                      {String(Math.floor(rec.durationSec / 60)).padStart(2, '0')}:
                      {String(rec.durationSec % 60).padStart(2, '0')} · {rec.accuracyPct}%
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer CTA */}
        <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenQuestionBank}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>Bank Soal ({activeQuestionCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRecords((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                showRecords
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Rekor ({hallOfFame.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onStartRace}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm px-6 py-3 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Flag className="w-4 h-4" />
            <span>Mulai Balapan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
