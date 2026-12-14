import { PlayMode } from '../components/LobbyModal';
import { TeamQuizDeckState } from '../components/QuizScreen';
import { TeamId } from '../data/questions';

export const QUIZ_CHANNEL_NAME = 'motoquiz_informatika_sync_v1';

export interface SyncSnapshot {
  phase: 'lobby' | 'countdown' | 'racing' | 'finished';
  playMode: PlayMode;
  playerTeam: TeamId;
  questionCount: 8 | 15;
  raceElapsedSec: number;
  redTeamName: string;
  blueTeamName: string;
  redDeck: TeamQuizDeckState;
  blueDeck: TeamQuizDeckState;
  isPaused: boolean;
  winner: TeamId | null;
}

export type QuizChannelMessage =
  | { type: 'REQUEST_STATE' }
  | { type: 'STATE_SYNC'; payload: SyncSnapshot }
  | { type: 'SUBMIT_ANSWER'; team: TeamId; chosenLabel: 'A' | 'B' | 'C' | 'D' }
  | { type: 'USE_LIFELINE'; team: TeamId };
