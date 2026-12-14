import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { JudgeLogEntry, JudgeModal } from './components/JudgeModal';
import { AiDifficulty, LobbyModal, PlayMode } from './components/LobbyModal';
import { QuestionBankModal } from './components/QuestionBankModal';
import { QuizScreen, TeamQuizDeckState } from './components/QuizScreen';
import {
  CameraMode,
  RaceTelemetry,
  RaceViewport3D,
  RaceVisualState,
} from './components/RaceViewport3D';
import { StandaloneQuizApp } from './components/StandaloneQuizApp';
import { ActiveRaceScreen, TopRaceHud } from './components/TopRaceHud';
import { VictoryModal } from './components/VictoryModal';
import {
  INFORMATIKA_QUESTIONS,
  QuizQuestion,
  shuffleQuestions,
  TeamId,
} from './data/questions';
import { QUIZ_CHANNEL_NAME, QuizChannelMessage, SyncSnapshot } from './sync/quizChannel';
import {
  clearHallOfFame,
  loadActiveQuestions,
  loadHallOfFame,
  RaceRecord,
  resetToDefaultQuestions,
  saveActiveQuestions,
  saveRaceRecord,
} from './utils/storage';

type GamePhase = 'lobby' | 'countdown' | 'racing' | 'finished';

interface TeamRuntime {
  queue: QuizQuestion[];
  currentIndex: number;
  correctCount: number;
  attemptsCount: number;
  streak: number;
  lifelinesLeft: number;
  eliminatedLabels: ('A' | 'B' | 'C' | 'D')[];
  feedback: TeamQuizDeckState['feedback'];
  locked: boolean;
}

function createInitialRuntime(questions: QuizQuestion[], seed: number): TeamRuntime {
  return {
    queue: shuffleQuestions(questions, seed),
    currentIndex: 0,
    correctCount: 0,
    attemptsCount: 0,
    streak: 0,
    lifelinesLeft: 2,
    eliminatedLabels: [],
    feedback: null,
    locked: false,
  };
}

const isExternalQuizWindow =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('screen') === 'quiz';

export default function App() {
  if (isExternalQuizWindow) {
    return <StandaloneQuizApp />;
  }
  return <ArenaApp />;
}

function ArenaApp() {
  const [phase, setPhase] = useState<GamePhase>('lobby');
  const [playMode, setPlayMode] = useState<PlayMode>('solo');
  const [playerTeam, setPlayerTeam] = useState<TeamId>('red');
  const [redTeamName, setRedTeamName] = useState('Garuda Turbo');
  const [blueTeamName, setBlueTeamName] = useState('Siber Kilat');
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('competitive');
  const [questionCount, setQuestionCount] = useState<8 | 15>(15);

  const activeRedName = redTeamName.trim() || 'Garuda Turbo';
  const activeBlueName = blueTeamName.trim() || 'Siber Kilat';
  const redRoleLabel =
    playMode === 'versus' ? 'PEMAIN 1' : playerTeam === 'red' ? 'PEMAIN (ANDA)' : 'TIM AI';
  const blueRoleLabel =
    playMode === 'versus' ? 'PEMAIN 2' : playerTeam === 'blue' ? 'PEMAIN (ANDA)' : 'TIM AI';

  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [activeScreen, setActiveScreen] = useState<ActiveRaceScreen>('arena');
  const [autoReturnToArena, setAutoReturnToArena] = useState(false);
  const [muted, setMuted] = useState(false);
  const [crowdMuted, setCrowdMuted] = useState(false);

  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>(() =>
    loadActiveQuestions()
  );
  const [questionBankOpen, setQuestionBankOpen] = useState(false);
  const [hallOfFame, setHallOfFame] = useState<RaceRecord[]>(() => loadHallOfFame());
  const [raceElapsedSec, setRaceElapsedSec] = useState(0);
  const [missedQuestionIds, setMissedQuestionIds] = useState<number[]>([]);

  const [countdownVal, setCountdownVal] = useState<number>(3);
  const [winner, setWinner] = useState<TeamId | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  const [redRuntime, setRedRuntime] = useState<TeamRuntime>(() =>
    createInitialRuntime(activeQuestions, 1)
  );
  const [blueRuntime, setBlueRuntime] = useState<TeamRuntime>(() =>
    createInitialRuntime(activeQuestions, 7)
  );

  const [redCheerPulse, setRedCheerPulse] = useState(0);
  const [blueCheerPulse, setBlueCheerPulse] = useState(0);
  const [redStallPulse, setRedStallPulse] = useState(0);
  const [blueStallPulse, setBlueStallPulse] = useState(0);
  const [redNitroPulse, setRedNitroPulse] = useState(0);
  const [blueNitroPulse, setBlueNitroPulse] = useState(0);

  // Referee / Juri & Layar Besar Tribun State
  const [isPaused, setIsPaused] = useState(false);
  const [judgeOpen, setJudgeOpen] = useState(false);
  const [judgeNotice, setJudgeNotice] = useState('Selamat datang di MotoQuiz Informatika 3D!');
  const [judgeTone, setJudgeTone] = useState<'neutral' | 'red' | 'blue' | 'warn'>('neutral');
  const [judgeVerdictPulse, setJudgeVerdictPulse] = useState(0);
  const [judgeLogs, setJudgeLogs] = useState<JudgeLogEntry[]>([]);

  const [telemetry, setTelemetry] = useState<RaceTelemetry>({
    redProgress: 0,
    blueProgress: 0,
    redSpeedKmh: 0,
    blueSpeedKmh: 0,
  });

  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const judgeOpenRef = useRef(judgeOpen);
  judgeOpenRef.current = judgeOpen;
  const activeScreenRef = useRef(activeScreen);
  activeScreenRef.current = activeScreen;
  const autoReturnRef = useRef(autoReturnToArena);
  autoReturnRef.current = autoReturnToArena;
  const activeQuestionsRef = useRef(activeQuestions);
  activeQuestionsRef.current = activeQuestions;
  const finishSavedRef = useRef(false);

  const timersRef = useRef<number[]>([]);
  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    soundEngine.preloadStadiumRoar();
    return () => {
      clearAllTimers();
      soundEngine.dispose();
    };
  }, [clearAllTimers]);

  const toggleMute = useCallback(() => {
    soundEngine.init();
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const toggleCrowdMute = useCallback(() => {
    soundEngine.init();
    setCrowdMuted((prev) => {
      const next = !prev;
      soundEngine.setCrowdMuted(next);
      return next;
    });
  }, []);

  const handleCheerTeam = useCallback((team: TeamId) => {
    soundEngine.init();
    soundEngine.playSupporterChant(team, true);
    if (team === 'red') setRedCheerPulse((p) => p + 1);
    else setBlueCheerPulse((p) => p + 1);
  }, []);

  const pushJudgeBulletin = useCallback(
    (notice: string, tone: 'neutral' | 'red' | 'blue' | 'warn', logText?: string) => {
      setJudgeNotice(notice);
      setJudgeTone(tone);
      setJudgeVerdictPulse((p) => p + 1);
      if (logText) {
        setJudgeLogs((prev) => [{ id: Date.now() + Math.random(), text: logText }, ...prev].slice(0, 12));
      }
    },
    []
  );

  // Live race timer (pauses cleanly when Referee pauses)
  useEffect(() => {
    if (phase !== 'racing' || isPaused) return;
    const id = window.setInterval(() => {
      setRaceElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, isPaused]);

  // Persist Hall of Fame record once when a race finishes
  useEffect(() => {
    if (phase !== 'finished' || !winner || finishSavedRef.current) return;
    finishSavedRef.current = true;
    const winRuntime = winner === 'red' ? redRuntime : blueRuntime;
    const winnerName = winner === 'red' ? activeRedName : activeBlueName;
    const opponentName = winner === 'red' ? activeBlueName : activeRedName;
    const accuracyPct =
      winRuntime.attemptsCount > 0
        ? Math.round((winRuntime.correctCount / winRuntime.attemptsCount) * 100)
        : 100;

    const updated = saveRaceRecord({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dateIso: new Date().toISOString(),
      winnerTeam: winner,
      winnerName,
      opponentName,
      playMode,
      questionCount,
      durationSec: Math.max(1, raceElapsedSec),
      accuracyPct,
    });
    setHallOfFame(updated);
  }, [
    phase,
    winner,
    redRuntime,
    blueRuntime,
    activeRedName,
    activeBlueName,
    playMode,
    questionCount,
    raceElapsedSec,
  ]);

  const startRace = useCallback(() => {
    clearAllTimers();
    soundEngine.init();
    soundEngine.setMuted(muted);
    soundEngine.setCrowdMuted(crowdMuted);

    finishSavedRef.current = false;
    setQuestionBankOpen(false);
    setRaceElapsedSec(0);
    setMissedQuestionIds([]);
    setRedRuntime(
      createInitialRuntime(activeQuestionsRef.current, Math.floor(Math.random() * 500) + 1)
    );
    setBlueRuntime(
      createInitialRuntime(activeQuestionsRef.current, Math.floor(Math.random() * 500) + 100)
    );
    setWinner(null);
    setActiveScreen('arena');
    setIsPaused(false);
    setJudgeOpen(false);
    setJudgeLogs([]);
    pushJudgeBulletin('Persiapan Start! Juri siap mengawasi lomba.', 'neutral');
    setResetSignal((s) => s + 1);
    setTelemetry({
      redProgress: 0,
      blueProgress: 0,
      redSpeedKmh: 0,
      blueSpeedKmh: 0,
    });

    setPhase('countdown');
    setCountdownVal(3);
    soundEngine.playCountdownBeep(false);

    const t1 = window.setTimeout(() => {
      setCountdownVal(2);
      soundEngine.playCountdownBeep(false);
    }, 850);
    const t2 = window.setTimeout(() => {
      setCountdownVal(1);
      soundEngine.playCountdownBeep(false);
    }, 1700);
    const t3 = window.setTimeout(() => {
      setCountdownVal(0);
      soundEngine.playCountdownBeep(true);
      soundEngine.playRefereeWhistle(false);
      pushJudgeBulletin('Balapan dimulai! Jawab benar untuk melaju.', 'neutral');
      setPhase('racing');
    }, 2550);

    timersRef.current.push(t1, t2, t3);
  }, [clearAllTimers, muted, crowdMuted, pushJudgeBulletin]);

  const exitToLobby = useCallback(() => {
    clearAllTimers();
    soundEngine.updateEngine(0, false);
    finishSavedRef.current = false;
    setPhase('lobby');
    setActiveScreen('arena');
    setRaceElapsedSec(0);
    setMissedQuestionIds([]);
    setIsPaused(false);
    setJudgeOpen(false);
    setWinner(null);
    pushJudgeBulletin('Selamat datang di MotoQuiz Informatika 3D!', 'neutral');
    setResetSignal((s) => s + 1);
  }, [clearAllTimers, pushJudgeBulletin]);

  const cycleCamera = useCallback(() => {
    setCameraMode((prev) =>
      prev === 'chase' ? 'broadcast' : prev === 'broadcast' ? 'helicopter' : 'chase'
    );
  }, []);

  const togglePauseRace = useCallback(() => {
    if (phaseRef.current !== 'racing') return;
    soundEngine.init();
    setIsPaused((prev) => {
      const next = !prev;
      soundEngine.playRefereeWhistle(next);
      if (next) {
        soundEngine.updateEngine(0, false);
        pushJudgeBulletin(
          'BALAPAN DIJEDA JURI (Bendera Merah)',
          'warn',
          'Juri menjeda balapan dengan Bendera Merah.'
        );
      } else {
        pushJudgeBulletin(
          'Balapan dilanjutkan! Bendera Hijau dikibarkan.',
          'neutral',
          'Juri melanjutkan balapan (Bendera Hijau).'
        );
      }
      return next;
    });
  }, [pushJudgeBulletin]);

  const handleJudgeAdjustScore = useCallback(
    (team: TeamId, delta: 1 | -1) => {
      if (phaseRef.current !== 'racing') return;
      soundEngine.init();
      soundEngine.playRefereeWhistle(delta < 0);

      const teamLabel = team === 'red' ? `${activeRedName} #01` : `${activeBlueName} #02`;
      const setRuntime = team === 'red' ? setRedRuntime : setBlueRuntime;

      setRuntime((prev) => {
        const nextCorrect = Math.max(0, Math.min(questionCount, prev.correctCount + delta));
        if (nextCorrect === prev.correctCount) return prev;

        if (delta > 0) {
          soundEngine.playSupporterChant(team, true);
          if (team === 'red') setRedCheerPulse((p) => p + 1);
          else setBlueCheerPulse((p) => p + 1);
          pushJudgeBulletin(
            `Juri memberi +1 Bonus ke ${teamLabel}!`,
            team,
            `Keputusan Juri: +1 langkah bonus untuk ${teamLabel}.`
          );
        } else {
          soundEngine.playCrowdGroan();
          if (team === 'red') setRedStallPulse((p) => p + 1);
          else setBlueStallPulse((p) => p + 1);
          pushJudgeBulletin(
            `Juri memberi Penalti -1 kepada ${teamLabel}!`,
            'warn',
            `Keputusan Juri: -1 langkah penalti untuk ${teamLabel}.`
          );
        }

        if (delta > 0 && nextCorrect >= questionCount) {
          const finishTimer = window.setTimeout(() => {
            setWinner((currentWinner) => {
              if (currentWinner) return currentWinner;
              soundEngine.updateEngine(0, false);
              soundEngine.playFinishFanfare();
              setIsPaused(false);
              setJudgeOpen(false);
              setPhase('finished');
              pushJudgeBulletin(`FINISH! ${teamLabel} memenangkan lomba!`, team);
              return team;
            });
          }, 950);
          timersRef.current.push(finishTimer);
        }

        return {
          ...prev,
          correctCount: nextCorrect,
        };
      });
    },
    [activeBlueName, activeRedName, pushJudgeBulletin, questionCount]
  );

  const handleJudgeAnnounce = useCallback(
    (text: string) => {
      soundEngine.init();
      soundEngine.playRefereeWhistle(false);
      pushJudgeBulletin(text, 'warn', `Siaran Layar Tribun: "${text}"`);
    },
    [pushJudgeBulletin]
  );

  const handleBlowWhistle = useCallback(() => {
    soundEngine.init();
    soundEngine.playRefereeWhistle(true);
    setJudgeVerdictPulse((p) => p + 1);
  }, []);

  // 50:50 Educational Lifeline Handler (eliminates 2 wrong options)
  const handleUseLifeline = useCallback((team: TeamId) => {
    if (phaseRef.current !== 'racing' || isPausedRef.current) return;
    const setRuntime = team === 'red' ? setRedRuntime : setBlueRuntime;

    setRuntime((prev) => {
      if (prev.locked || prev.lifelinesLeft <= 0 || prev.eliminatedLabels.length > 0) {
        return prev;
      }
      const q = prev.queue[prev.currentIndex];
      if (!q) return prev;
      const wrongLabels = q.options
        .filter((o) => o.label !== q.correctLabel)
        .map((o) => o.label);
      const eliminated = [...wrongLabels].sort(() => Math.random() - 0.5).slice(0, 2);
      soundEngine.init();
      soundEngine.playLifelineSound();
      return {
        ...prev,
        lifelinesLeft: prev.lifelinesLeft - 1,
        eliminatedLabels: eliminated,
      };
    });
  }, []);

  // Core Quiz Answer Handler: Motor moves ONLY when answered correctly!
  const handleAnswer = useCallback(
    (team: TeamId, chosenLabel: 'A' | 'B' | 'C' | 'D', isAiAction = false) => {
      if (phaseRef.current !== 'racing' || isPausedRef.current) return;

      const setRuntime = team === 'red' ? setRedRuntime : setBlueRuntime;
      const teamLabel = team === 'red' ? `${activeRedName} #01` : `${activeBlueName} #02`;

      setRuntime((prev) => {
        if (prev.locked || prev.correctCount >= questionCount) return prev;

        const q = prev.queue[prev.currentIndex];
        const isCorrect = chosenLabel === q.correctLabel;
        const nextCorrect = isCorrect ? prev.correctCount + 1 : prev.correctCount;
        const nextStreak = isCorrect ? prev.streak + 1 : 0;
        const hitNitro = isCorrect && nextStreak > 0 && nextStreak % 3 === 0;

        // Audio & 3D Supporter Crowd Feedback
        if (isCorrect) {
          if (!isAiAction) {
            soundEngine.playCorrectBoost(nextStreak, team);
            if (hitNitro) {
              soundEngine.playNitroBoostSound();
            }
          } else {
            soundEngine.playSupporterChant(team, false);
          }
          if (team === 'red') {
            setRedCheerPulse((p) => p + 1);
            if (hitNitro) setRedNitroPulse((p) => p + 1);
          } else {
            setBlueCheerPulse((p) => p + 1);
            if (hitNitro) setBlueNitroPulse((p) => p + 1);
          }

          pushJudgeBulletin(
            hitNitro
              ? `NITRO TURBO! ${teamLabel} ${nextStreak}x Streak (+1 Bantuan 50:50)!`
              : nextStreak >= 2
                ? `${teamLabel} mencatat ${nextStreak}x Turbo Benar!`
                : `${teamLabel} menjawab benar & melaju!`,
            team
          );

          if (!isAiAction && autoReturnRef.current && activeScreenRef.current === 'quiz') {
            const retTimer = window.setTimeout(() => {
              if (phaseRef.current === 'racing') {
                setActiveScreen('arena');
              }
            }, 900);
            timersRef.current.push(retTimer);
          }
        } else {
          setMissedQuestionIds((ids) => (ids.includes(q.id) ? ids : [...ids, q.id]));
          if (!isAiAction) {
            soundEngine.playWrongStall();
          } else {
            soundEngine.playCrowdGroan();
          }
          if (team === 'red') setRedStallPulse((p) => p + 1);
          else setBlueStallPulse((p) => p + 1);

          pushJudgeBulletin(`${teamLabel} salah jawab — motor tertahan!`, 'warn');
        }

        // Check Finish Line Victory!
        if (isCorrect && nextCorrect >= questionCount) {
          const finishTimer = window.setTimeout(() => {
            setWinner((currentWinner) => {
              if (currentWinner) return currentWinner;
              soundEngine.updateEngine(0, false);
              soundEngine.playFinishFanfare();
              setIsPaused(false);
              setJudgeOpen(false);
              setPhase('finished');
              pushJudgeBulletin(`FINISH! ${teamLabel} memenangkan lomba!`, team);
              return team;
            });
          }, 950);
          timersRef.current.push(finishTimer);
        } else {
          // Schedule next question after brief educational feedback
          const delayMs = isCorrect ? 1050 : 1750;
          const nextTimer = window.setTimeout(() => {
            if (phaseRef.current !== 'racing') return;
            setRuntime((curr) => {
              let nextQueue = curr.queue;
              let nextIdx = curr.currentIndex + 1;
              if (!isCorrect) {
                // Re-insert missed question later so student gets another chance to master it
                nextQueue = [...curr.queue, q];
              }
              if (nextIdx >= nextQueue.length) {
                nextQueue = shuffleQuestions(activeQuestionsRef.current, nextIdx + 13);
                nextIdx = 0;
              }
              return {
                ...curr,
                queue: nextQueue,
                currentIndex: nextIdx,
                eliminatedLabels: [],
                feedback: null,
                locked: false,
              };
            });
          }, delayMs);
          timersRef.current.push(nextTimer);
        }

        return {
          ...prev,
          correctCount: nextCorrect,
          attemptsCount: prev.attemptsCount + 1,
          streak: nextStreak,
          lifelinesLeft: hitNitro ? prev.lifelinesLeft + 1 : prev.lifelinesLeft,
          locked: true,
          feedback: {
            status: isCorrect ? 'correct' : 'wrong',
            chosenLabel,
            correctLabel: q.correctLabel,
            explanation: q.explanation,
          },
        };
      });
    },
    [activeBlueName, activeRedName, pushJudgeBulletin, questionCount]
  );

  // AI Opponent Automation in Solo Mode
  useEffect(() => {
    if (phase !== 'racing' || playMode !== 'solo' || isPaused) return;

    const aiTeam: TeamId = playerTeam === 'red' ? 'blue' : 'red';
    let cancelled = false;

    const scheduleAiMove = () => {
      if (cancelled || phaseRef.current !== 'racing' || isPausedRef.current) return;

      const range =
        aiDifficulty === 'relaxed'
          ? [4600, 7000, 0.72]
          : aiDifficulty === 'competitive'
            ? [3200, 5000, 0.84]
            : [2200, 3600, 0.92];

      const waitMs = range[0] + Math.random() * (range[1] - range[0]);
      const accuracy = range[2];

      const timer = window.setTimeout(() => {
        if (cancelled || phaseRef.current !== 'racing' || isPausedRef.current) return;
        const runtime = aiTeam === 'red' ? redRuntime : blueRuntime;
        const currentQ = runtime.queue[runtime.currentIndex];
        if (!runtime.locked && currentQ) {
          const willAnswerRight = Math.random() < accuracy;
          let picked: 'A' | 'B' | 'C' | 'D' = currentQ.correctLabel;
          if (!willAnswerRight) {
            const wrongOpts = currentQ.options.filter(
              (o) => o.label !== currentQ.correctLabel
            );
            picked = wrongOpts[Math.floor(Math.random() * wrongOpts.length)].label;
          }
          handleAnswer(aiTeam, picked, true);
        }
        scheduleAiMove();
      }, waitMs);

      timersRef.current.push(timer);
    };

    scheduleAiMove();
    return () => {
      cancelled = true;
    };
    // Intentionally re-bind only on phase/mode/difficulty/pause changes; runtime read via latest state in timeout loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, playMode, playerTeam, aiDifficulty, isPaused]);

  // Keyboard shortcuts for crisp classroom / desktop play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') {
        if (e.key === 'Escape') {
          setJudgeOpen(false);
        }
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'm') {
        toggleMute();
        return;
      }
      if (phaseRef.current !== 'racing') return;

      if (key === 'j') {
        setJudgeOpen((open) => !open);
        return;
      }

      if (judgeOpenRef.current) {
        if (e.key === 'Escape') {
          setJudgeOpen(false);
        }
        return;
      }

      if (key === 'v') {
        handleCheerTeam('red');
        return;
      }
      if (key === 'n') {
        handleCheerTeam('blue');
        return;
      }

      if (key === 's') {
        setActiveScreen((prev) => (prev === 'arena' ? 'quiz' : 'arena'));
        return;
      }

      if (isPausedRef.current || activeScreenRef.current !== 'quiz') return;

      if (playMode === 'solo') {
        const map: Record<string, 'A' | 'B' | 'C' | 'D'> = {
          '1': 'A',
          '2': 'B',
          '3': 'C',
          '4': 'D',
          a: 'A',
          b: 'B',
          c: 'C',
          d: 'D',
        };
        if (map[key]) {
          handleAnswer(playerTeam, map[key]);
        }
      } else {
        const redMap: Record<string, 'A' | 'B' | 'C' | 'D'> = {
          '1': 'A',
          '2': 'B',
          '3': 'C',
          '4': 'D',
          q: 'A',
          w: 'B',
          e: 'C',
          r: 'D',
        };
        const blueMap: Record<string, 'A' | 'B' | 'C' | 'D'> = {
          '7': 'A',
          '8': 'B',
          '9': 'C',
          '0': 'D',
          u: 'A',
          i: 'B',
          o: 'C',
          p: 'D',
        };
        if (redMap[key]) handleAnswer('red', redMap[key]);
        if (blueMap[key]) handleAnswer('blue', blueMap[key]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playMode, playerTeam, handleAnswer, toggleMute, handleCheerTeam]);

  // Update real-time motorcycle engine pitch & stadium crowd excitement from 3D telemetry
  const handleTelemetry = useCallback((tel: RaceTelemetry) => {
    setTelemetry(tel);
    const speedKmh = Math.max(tel.redSpeedKmh, tel.blueSpeedKmh);
    const speedRatio = Math.min(1, speedKmh / 210);
    const isRacingNow = phaseRef.current === 'racing' && !isPausedRef.current;
    soundEngine.updateEngine(speedRatio, isRacingNow);
    const maxProgress = Math.max(tel.redProgress, tel.blueProgress);
    soundEngine.updateCrowdAmbience(maxProgress, isRacingNow);
  }, []);

  const visualState: RaceVisualState = {
    phase,
    winner,
    isPaused,
    cameraMode,
    redTeamName: activeRedName,
    blueTeamName: activeBlueName,
    redRoleLabel,
    blueRoleLabel,
    redTargetProgress: Math.min(1, redRuntime.correctCount / questionCount),
    blueTargetProgress: Math.min(1, blueRuntime.correctCount / questionCount),
    redScore: redRuntime.correctCount,
    blueScore: blueRuntime.correctCount,
    totalQuestions: questionCount,
    redCheerBoost: redCheerPulse,
    blueCheerBoost: blueCheerPulse,
    redStallPulse,
    blueStallPulse,
    redNitroPulse,
    blueNitroPulse,
    judgeNotice,
    judgeTone,
    judgeVerdictPulse,
  };

  const fallbackQuestion = activeQuestions[0] ?? INFORMATIKA_QUESTIONS[0];

  const redDeck: TeamQuizDeckState = {
    teamId: 'red',
    question: redRuntime.queue[redRuntime.currentIndex] ?? fallbackQuestion,
    correctCount: redRuntime.correctCount,
    attemptsCount: redRuntime.attemptsCount,
    streak: redRuntime.streak,
    lifelinesLeft: redRuntime.lifelinesLeft,
    eliminatedLabels: redRuntime.eliminatedLabels,
    feedback: redRuntime.feedback,
    locked: redRuntime.locked,
  };

  const blueDeck: TeamQuizDeckState = {
    teamId: 'blue',
    question: blueRuntime.queue[blueRuntime.currentIndex] ?? fallbackQuestion,
    correctCount: blueRuntime.correctCount,
    attemptsCount: blueRuntime.attemptsCount,
    streak: blueRuntime.streak,
    lifelinesLeft: blueRuntime.lifelinesLeft,
    eliminatedLabels: blueRuntime.eliminatedLabels,
    feedback: blueRuntime.feedback,
    locked: blueRuntime.locked,
  };

  const syncSnapshot: SyncSnapshot = {
    phase,
    playMode,
    playerTeam,
    questionCount,
    raceElapsedSec,
    redTeamName: activeRedName,
    blueTeamName: activeBlueName,
    redDeck,
    blueDeck,
    isPaused,
    winner,
  };

  const syncSnapshotRef = useRef(syncSnapshot);
  syncSnapshotRef.current = syncSnapshot;
  const handleAnswerRef = useRef(handleAnswer);
  handleAnswerRef.current = handleAnswer;
  const handleUseLifelineRef = useRef(handleUseLifeline);
  handleUseLifelineRef.current = handleUseLifeline;
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(QUIZ_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (event: MessageEvent<QuizChannelMessage>) => {
      if (event.data?.type === 'REQUEST_STATE') {
        channel.postMessage({
          type: 'STATE_SYNC',
          payload: syncSnapshotRef.current,
        } satisfies QuizChannelMessage);
      } else if (event.data?.type === 'SUBMIT_ANSWER') {
        handleAnswerRef.current(event.data.team, event.data.chosenLabel, false);
      } else if (event.data?.type === 'USE_LIFELINE') {
        handleUseLifelineRef.current(event.data.team);
      }
    };

    channel.postMessage({
      type: 'STATE_SYNC',
      payload: syncSnapshotRef.current,
    } satisfies QuizChannelMessage);

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, []);

  useEffect(() => {
    channelRef.current?.postMessage({
      type: 'STATE_SYNC',
      payload: syncSnapshotRef.current,
    } satisfies QuizChannelMessage);
  }, [
    phase,
    playMode,
    playerTeam,
    questionCount,
    raceElapsedSec,
    activeRedName,
    activeBlueName,
    redRuntime,
    blueRuntime,
    isPaused,
    winner,
  ]);

  const handleAddQuestion = useCallback((q: QuizQuestion) => {
    setActiveQuestions((prev) => {
      const next = [...prev, q];
      saveActiveQuestions(next);
      return next;
    });
  }, []);

  const handleDeleteQuestion = useCallback((id: number) => {
    setActiveQuestions((prev) => {
      if (prev.length <= 4) return prev;
      const next = prev.filter((q) => q.id !== id);
      saveActiveQuestions(next);
      return next;
    });
  }, []);

  const handleResetDefaultQuestions = useCallback(() => {
    const defaults = resetToDefaultQuestions();
    setActiveQuestions(defaults);
  }, []);

  return (
    <main className="w-full h-screen flex flex-col overflow-hidden bg-slate-950">
      {/* Docked Top Race Scoreboard & Screen Switcher */}
      {phase !== 'lobby' && (
        <TopRaceHud
          totalQuestions={questionCount}
          raceElapsedSec={raceElapsedSec}
          redTeamName={activeRedName}
          blueTeamName={activeBlueName}
          redCorrect={redRuntime.correctCount}
          blueCorrect={blueRuntime.correctCount}
          redStreak={redRuntime.streak}
          blueStreak={blueRuntime.streak}
          telemetry={telemetry}
          cameraMode={cameraMode}
          onCycleCamera={cycleCamera}
          activeScreen={activeScreen}
          canOpenQuizScreen={phase === 'racing'}
          onToggleScreen={() =>
            setActiveScreen((s) => (s === 'arena' ? 'quiz' : 'arena'))
          }
          muted={muted}
          onToggleMute={toggleMute}
          crowdMuted={crowdMuted}
          onToggleCrowdMute={toggleCrowdMute}
          onCheerTeam={handleCheerTeam}
          isPaused={isPaused}
          onOpenJudge={() => setJudgeOpen(true)}
          onTogglePause={togglePauseRace}
          onExitToLobby={exitToLobby}
        />
      )}

      {/* Workspace below Top HUD: Pure Unobstructed 3D Arena OR Full-Screen Layar Soal */}
      <div className="relative flex-1 min-h-0">
        {/* 100% Unobstructed 3D Stadium & Motorcycles Viewport */}
        <RaceViewport3D
          visualState={visualState}
          onTelemetry={handleTelemetry}
          resetSignal={resetSignal}
        />

        {/* Starting Lights Countdown */}
        {phase === 'countdown' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
            <div className="rounded-2xl border border-slate-700 bg-[#090e1a]/95 px-10 py-6 text-center shadow-2xl">
              <div className="flex items-center justify-center gap-3 mb-3">
                {[3, 2, 1].map((n) => (
                  <div
                    key={n}
                    className={`w-6 h-6 rounded-full border border-slate-700 ${
                      countdownVal <= n && countdownVal > 0
                        ? 'bg-red-500 shadow-[0_0_16px_rgba(239,68,68,0.8)]'
                        : countdownVal === 0
                          ? 'bg-emerald-500 shadow-[0_0_16px_rgba(16,185,129,0.8)]'
                          : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
              <div className="font-display text-5xl font-bold text-white tabular-nums">
                {countdownVal > 0 ? countdownVal : 'GAS!'}
              </div>
              <div className="text-xs text-slate-300 mt-1">
                Jawab soal di Layar Soal untuk melaju
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Full-Screen Layar Soal (completely separate from 3D Arena view) */}
        {phase === 'racing' && activeScreen === 'quiz' && (
          <QuizScreen
            phase={phase}
            playMode={playMode}
            playerTeam={playerTeam}
            totalQuestions={questionCount}
            raceElapsedSec={raceElapsedSec}
            redDeck={redDeck}
            blueDeck={blueDeck}
            redTeamName={activeRedName}
            blueTeamName={activeBlueName}
            paused={isPaused}
            winner={winner}
            autoReturnToArena={autoReturnToArena}
            onToggleAutoReturn={() => setAutoReturnToArena((v) => !v)}
            onBackToArena={() => setActiveScreen('arena')}
            onUseLifeline={handleUseLifeline}
            onAnswer={(team, label) => handleAnswer(team, label, false)}
          />
        )}
      </div>

      {/* Lobby Overlay */}
      {phase === 'lobby' && (
        <LobbyModal
          playMode={playMode}
          onChangePlayMode={setPlayMode}
          playerTeam={playerTeam}
          onChangePlayerTeam={setPlayerTeam}
          redTeamName={redTeamName}
          blueTeamName={blueTeamName}
          onChangeRedTeamName={setRedTeamName}
          onChangeBlueTeamName={setBlueTeamName}
          aiDifficulty={aiDifficulty}
          onChangeAiDifficulty={setAiDifficulty}
          questionCount={questionCount}
          onChangeQuestionCount={setQuestionCount}
          activeQuestionCount={activeQuestions.length}
          hallOfFame={hallOfFame}
          onOpenQuestionBank={() => setQuestionBankOpen(true)}
          onClearHallOfFame={() => {
            clearHallOfFame();
            setHallOfFame([]);
          }}
          muted={muted}
          onToggleMute={toggleMute}
          onStartRace={startRace}
        />
      )}

      {/* Teacher Custom Question Bank Modal */}
      {questionBankOpen && phase === 'lobby' && (
        <QuestionBankModal
          questions={activeQuestions}
          onAddQuestion={handleAddQuestion}
          onDeleteQuestion={handleDeleteQuestion}
          onResetDefaults={handleResetDefaultQuestions}
          onClose={() => setQuestionBankOpen(false)}
        />
      )}

      {/* Interactive Referee / Juri & 3D Jumbotron Control Panel */}
      {judgeOpen && phase !== 'lobby' && (
        <JudgeModal
          isPaused={isPaused}
          phase={phase}
          redTeamName={activeRedName}
          blueTeamName={activeBlueName}
          redScore={redRuntime.correctCount}
          blueScore={blueRuntime.correctCount}
          totalQuestions={questionCount}
          judgeNotice={judgeNotice}
          judgeLogs={judgeLogs}
          onTogglePause={togglePauseRace}
          onAdjustScore={handleJudgeAdjustScore}
          onAnnounce={handleJudgeAnnounce}
          onBlowWhistle={handleBlowWhistle}
          onClose={() => setJudgeOpen(false)}
        />
      )}

      {/* Podium & Informatics Review Modal */}
      {phase === 'finished' && winner && (
        <VictoryModal
          winner={winner}
          redTeamName={activeRedName}
          blueTeamName={activeBlueName}
          totalQuestions={questionCount}
          raceElapsedSec={raceElapsedSec}
          redCorrect={redRuntime.correctCount}
          redAttempts={redRuntime.attemptsCount}
          blueCorrect={blueRuntime.correctCount}
          blueAttempts={blueRuntime.attemptsCount}
          missedQuestionIds={missedQuestionIds}
          activeQuestions={activeQuestions}
          hallOfFame={hallOfFame}
          onRematch={startRace}
          onBackToLobby={exitToLobby}
        />
      )}
    </main>
  );
}
