import { BookOpen, Camera, Gavel, LogOut, Megaphone, MonitorPlay, Play, Volume2, VolumeX } from 'lucide-react';
import { TeamId } from '../data/questions';
import { CameraMode, RaceTelemetry } from './RaceViewport3D';

export type ActiveRaceScreen = 'arena' | 'quiz';

interface TopRaceHudProps {
  totalQuestions: number;
  raceElapsedSec: number;
  redTeamName: string;
  blueTeamName: string;
  redCorrect: number;
  blueCorrect: number;
  redStreak: number;
  blueStreak: number;
  telemetry: RaceTelemetry;
  cameraMode: CameraMode;
  onCycleCamera: () => void;
  activeScreen: ActiveRaceScreen;
  onToggleScreen: () => void;
  canOpenQuizScreen: boolean;
  muted: boolean;
  onToggleMute: () => void;
  crowdMuted: boolean;
  onToggleCrowdMute: () => void;
  onCheerTeam: (team: TeamId) => void;
  isPaused: boolean;
  onOpenJudge: () => void;
  onTogglePause: () => void;
  onExitToLobby: () => void;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  chase: 'Kamera Kejar',
  broadcast: 'Kamera Tribun',
  helicopter: 'Kamera Helikopter',
};

export function TopRaceHud({
  totalQuestions,
  raceElapsedSec,
  redTeamName,
  blueTeamName,
  redCorrect,
  blueCorrect,
  redStreak,
  blueStreak,
  telemetry,
  cameraMode,
  onCycleCamera,
  activeScreen,
  onToggleScreen,
  canOpenQuizScreen,
  muted,
  onToggleMute,
  crowdMuted,
  onToggleCrowdMute,
  onCheerTeam,
  isPaused,
  onOpenJudge,
  onTogglePause,
  onExitToLobby,
}: TopRaceHudProps) {
  const redPct = Math.min(100, Math.round(telemetry.redProgress * 100));
  const bluePct = Math.min(100, Math.round(telemetry.blueProgress * 100));

  return (
    <header className="relative z-20 shrink-0 w-full border-b border-slate-800 bg-[#090e1a] px-3 sm:px-5 py-2 shadow-lg">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          {/* Zone 1: Tim Merah Telemetry + Cheer Trigger */}
          <div className="flex items-center justify-between md:justify-start gap-3 min-w-0">
            <div>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-display font-bold text-red-400 whitespace-nowrap">
                  {redTeamName} · #01
                </span>
                {redStreak >= 2 && (
                  <span className="text-amber-400 font-semibold whitespace-nowrap">
                    {redStreak}x Streak
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2.5 mt-0.5 tabular-nums">
                <span className="font-mono text-base font-bold text-white">
                  {redCorrect}/{totalQuestions}
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono text-xs text-slate-300">
                  {telemetry.redSpeedKmh} km/j
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCheerTeam('red')}
              title="Sorak Suporter Tim Merah (Tombol V)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-950/60 hover:bg-red-900/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5 text-red-400" />
              <span>Sorak</span>
            </button>
          </div>

          {/* Zone 2: Dual-Lane Live Race Track Progress */}
          <div className="flex-1 max-w-md mx-auto w-full space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
              <span>Start</span>
              <span className="font-display font-semibold text-slate-200">
                Sirkuit Informatika · {totalQuestions} Pos ·{' '}
                <span className="font-mono text-amber-300">
                  {String(Math.floor(raceElapsedSec / 60)).padStart(2, '0')}:
                  {String(raceElapsedSec % 60).padStart(2, '0')}
                </span>
              </span>
              <span>Finis</span>
            </div>

            {/* Dual progress bars */}
            <div className="space-y-1">
              <div className="relative h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-red-500 transition-[width] duration-150"
                  style={{ width: `${Math.max(3, redPct)}%` }}
                />
              </div>
              <div className="relative h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-500 transition-[width] duration-150"
                  style={{ width: `${Math.max(3, bluePct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Zone 3: Tim Biru Telemetry + Cheer Trigger + Utility Actions */}
          <div className="flex items-center justify-between md:justify-end gap-3">
            <button
              type="button"
              onClick={() => onCheerTeam('blue')}
              title="Sorak Suporter Tim Biru (Tombol N)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/60 hover:bg-sky-900/70 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5 text-sky-400" />
              <span>Sorak</span>
            </button>

            <div className="text-left md:text-right">
              <div className="flex items-center md:justify-end gap-2 text-xs">
                {blueStreak >= 2 && (
                  <span className="text-amber-400 font-semibold whitespace-nowrap">
                    {blueStreak}x Streak
                  </span>
                )}
                <span className="font-display font-bold text-sky-400 whitespace-nowrap">
                  {blueTeamName} · #02
                </span>
              </div>
              <div className="flex items-baseline md:justify-end gap-2.5 mt-0.5 tabular-nums">
                <span className="font-mono text-xs text-slate-300">
                  {telemetry.blueSpeedKmh} km/j
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono text-base font-bold text-white">
                  {blueCorrect}/{totalQuestions}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 pl-3 border-l border-slate-800 shrink-0">
              <button
                type="button"
                onClick={onCycleCamera}
                title="Ganti Sudut Kamera"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden lg:inline">{CAMERA_LABELS[cameraMode]}</span>
              </button>
              <button
                type="button"
                onClick={onToggleCrowdMute}
                title={crowdMuted ? 'Aktifkan Suara Penonton' : 'Bisukan Suara Penonton'}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  crowdMuted
                    ? 'border-slate-800 bg-slate-950 text-slate-500'
                    : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-amber-300'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{crowdMuted ? 'Penonton Bisu' : 'Penonton'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
                className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 p-1.5 text-slate-200 transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
              </button>
              {canOpenQuizScreen && (
                <button
                  type="button"
                  onClick={onToggleScreen}
                  title="Beralih antara Arena 3D dan Layar Soal (Tombol S)"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-display font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    activeScreen === 'quiz'
                      ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {activeScreen === 'quiz' ? (
                    <>
                      <MonitorPlay className="w-3.5 h-3.5" />
                      <span>Arena 3D</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Layar Soal</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenJudge}
                title="Panel Juri & Layar Besar Tribun (Tombol J)"
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isPaused
                    ? 'border-rose-500/70 bg-rose-950/80 text-rose-200 hover:bg-rose-900/80'
                    : 'border-amber-500/40 bg-slate-900 hover:bg-slate-800 text-amber-300'
                }`}
              >
                <Gavel className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Juri</span>
              </button>
              <button
                type="button"
                onClick={onExitToLobby}
                title="Kembali ke Menu"
                aria-label="Kembali ke Menu"
                className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 p-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {isPaused && (
        <div className="mt-2 pt-2 border-t border-rose-500/30 flex justify-center">
          <div className="inline-flex items-center gap-3 rounded-lg border border-rose-500/60 bg-rose-950/90 px-3.5 py-1">
            <span className="text-xs font-semibold text-rose-100">
              Balapan Dijeda oleh Juri (Bendera Merah)
            </span>
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-500 hover:bg-emerald-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition-colors cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>Lanjutkan</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

