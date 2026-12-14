import { useEffect, useRef, useState } from 'react';
import { INFORMATIKA_QUESTIONS, TeamId, TEAMS } from '../data/questions';
import { QUIZ_CHANNEL_NAME, QuizChannelMessage, SyncSnapshot } from '../sync/quizChannel';
import { QuizScreen } from './QuizScreen';

const INITIAL_SNAPSHOT: SyncSnapshot = {
  phase: 'lobby',
  playMode: 'solo',
  playerTeam: 'red',
  questionCount: 15,
  raceElapsedSec: 0,
  redTeamName: TEAMS.red.shortName,
  blueTeamName: TEAMS.blue.shortName,
  redDeck: {
    teamId: 'red',
    question: INFORMATIKA_QUESTIONS[0],
    correctCount: 0,
    attemptsCount: 0,
    streak: 0,
    lifelinesLeft: 2,
    eliminatedLabels: [],
    feedback: null,
    locked: false,
  },
  blueDeck: {
    teamId: 'blue',
    question: INFORMATIKA_QUESTIONS[0],
    correctCount: 0,
    attemptsCount: 0,
    streak: 0,
    lifelinesLeft: 2,
    eliminatedLabels: [],
    feedback: null,
    locked: false,
  },
  isPaused: false,
  winner: null,
};

export function StandaloneQuizApp() {
  const [snapshot, setSnapshot] = useState<SyncSnapshot>(INITIAL_SNAPSHOT);
  const [connected, setConnected] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;

    const channel = new BroadcastChannel(QUIZ_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (event: MessageEvent<QuizChannelMessage>) => {
      if (event.data?.type === 'STATE_SYNC') {
        setConnected(true);
        setSnapshot(event.data.payload);
      }
    };

    channel.postMessage({ type: 'REQUEST_STATE' } satisfies QuizChannelMessage);
    const retryId = window.setInterval(() => {
      channel.postMessage({ type: 'REQUEST_STATE' } satisfies QuizChannelMessage);
    }, 1500);

    return () => {
      window.clearInterval(retryId);
      channel.close();
      channelRef.current = null;
    };
  }, []);

  const submitAnswer = (team: TeamId, chosenLabel: 'A' | 'B' | 'C' | 'D') => {
    channelRef.current?.postMessage({
      type: 'SUBMIT_ANSWER',
      team,
      chosenLabel,
    } satisfies QuizChannelMessage);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const st = snapshotRef.current;
      if (st.phase !== 'racing' || st.isPaused) return;
      const key = e.key.toLowerCase();

      if (st.playMode === 'solo') {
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
          submitAnswer(st.playerTeam, map[key]);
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
        if (redMap[key]) submitAnswer('red', redMap[key]);
        if (blueMap[key]) submitAnswer('blue', blueMap[key]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const useLifeline = (team: TeamId) => {
    channelRef.current?.postMessage({
      type: 'USE_LIFELINE',
      team,
    } satisfies QuizChannelMessage);
  };

  return (
    <QuizScreen
      standalone={true}
      connectedToArena={connected}
      phase={snapshot.phase}
      playMode={snapshot.playMode}
      playerTeam={snapshot.playerTeam}
      totalQuestions={snapshot.questionCount}
      raceElapsedSec={snapshot.raceElapsedSec}
      redDeck={snapshot.redDeck}
      blueDeck={snapshot.blueDeck}
      redTeamName={snapshot.redTeamName}
      blueTeamName={snapshot.blueTeamName}
      paused={snapshot.isPaused}
      winner={snapshot.winner}
      onUseLifeline={useLifeline}
      onAnswer={submitAnswer}
    />
  );
}
