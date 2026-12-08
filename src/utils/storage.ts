import { Difficulty, GridSize } from './picross';

export interface PuzzleRecord {
  id: string;
  size: GridSize;
  difficulty: Difficulty;
  seconds: number;
  mistakes: number;
  hintsUsed: number;
  completedAt: string;
}

export interface PlayerStats {
  totalSolved: number;
  currentStreak: number;
  bestTimes: Record<string, number>; // key: `${size}-${difficulty}`
  recentHistory: PuzzleRecord[];
}

export interface PlayerPreferences {
  size: GridSize;
  difficulty: Difficulty;
  autoCheck: boolean;
  autoCrossCompleted: boolean;
  soundEnabled: boolean;
}

const STATS_KEY = 'kurogrid_stats_v1';
const PREFS_KEY = 'kurogrid_prefs_v1';

const DEFAULT_STATS: PlayerStats = {
  totalSolved: 0,
  currentStreak: 0,
  bestTimes: {},
  recentHistory: [],
};

const DEFAULT_PREFS: PlayerPreferences = {
  size: 10,
  difficulty: 'moyen',
  autoCheck: true,
  autoCrossCompleted: true,
  soundEnabled: true,
};

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      totalSolved: parsed.totalSolved ?? 0,
      currentStreak: parsed.currentStreak ?? 0,
      bestTimes: parsed.bestTimes ?? {},
      recentHistory: Array.isArray(parsed.recentHistory) ? parsed.recentHistory : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordSolvedPuzzle(
  prev: PlayerStats,
  record: PuzzleRecord
): PlayerStats {
  const key = `${record.size}-${record.difficulty}`;
  const prevBest = prev.bestTimes[key];
  const nextBest =
    prevBest === undefined ? record.seconds : Math.min(prevBest, record.seconds);

  const next: PlayerStats = {
    totalSolved: prev.totalSolved + 1,
    currentStreak: record.mistakes === 0 ? prev.currentStreak + 1 : 0,
    bestTimes: {
      ...prev.bestTimes,
      [key]: nextBest,
    },
    recentHistory: [record, ...prev.recentHistory].slice(0, 12),
  };
  saveStats(next);
  return next;
}

export function resetStats(): PlayerStats {
  saveStats(DEFAULT_STATS);
  return DEFAULT_STATS;
}

export function loadPreferences(): PlayerPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PlayerPreferences>;
    return {
      size: ([5, 10, 15, 20].includes(Number(parsed.size)) ? parsed.size : 10) as GridSize,
      difficulty: (['facile', 'moyen', 'difficile'].includes(String(parsed.difficulty))
        ? parsed.difficulty
        : 'moyen') as Difficulty,
      autoCheck: parsed.autoCheck ?? true,
      autoCrossCompleted: parsed.autoCrossCompleted ?? true,
      soundEnabled: parsed.soundEnabled ?? true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: PlayerPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}
