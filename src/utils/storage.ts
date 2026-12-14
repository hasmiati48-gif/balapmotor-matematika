import { INFORMATIKA_QUESTIONS, QuizQuestion, TeamId } from '../data/questions';
import { PlayMode } from '../components/LobbyModal';

const CUSTOM_QUESTIONS_KEY = 'motoquiz_custom_questions_v1';
const HALL_OF_FAME_KEY = 'motoquiz_hall_of_fame_v1';

export interface RaceRecord {
  id: string;
  dateIso: string;
  winnerTeam: TeamId;
  winnerName: string;
  opponentName: string;
  playMode: PlayMode;
  questionCount: number;
  durationSec: number;
  accuracyPct: number;
}

export function loadActiveQuestions(): QuizQuestion[] {
  try {
    const raw = localStorage.getItem(CUSTOM_QUESTIONS_KEY);
    if (!raw) return INFORMATIKA_QUESTIONS;
    const parsed = JSON.parse(raw) as QuizQuestion[];
    if (Array.isArray(parsed) && parsed.length >= 4) {
      return parsed;
    }
    return INFORMATIKA_QUESTIONS;
  } catch {
    return INFORMATIKA_QUESTIONS;
  }
}

export function saveActiveQuestions(questions: QuizQuestion[]): void {
  try {
    localStorage.setItem(CUSTOM_QUESTIONS_KEY, JSON.stringify(questions));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetToDefaultQuestions(): QuizQuestion[] {
  try {
    localStorage.removeItem(CUSTOM_QUESTIONS_KEY);
  } catch {
    // Ignore storage errors
  }
  return INFORMATIKA_QUESTIONS;
}

export function loadHallOfFame(): RaceRecord[] {
  try {
    const raw = localStorage.getItem(HALL_OF_FAME_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RaceRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRaceRecord(record: RaceRecord): RaceRecord[] {
  const existing = loadHallOfFame();
  const next = [record, ...existing]
    .sort((a, b) => a.durationSec - b.durationSec)
    .slice(0, 10);
  try {
    localStorage.setItem(HALL_OF_FAME_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearHallOfFame(): void {
  try {
    localStorage.removeItem(HALL_OF_FAME_KEY);
  } catch {
    // Ignore storage errors
  }
}
