import { CellState, Difficulty, extractClues, GridSize, PicrossPuzzle } from './picross';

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
  musicEnabled: boolean;
  musicVolume: number;
}

export type CampaignClassId = 'prospector' | 'warden' | 'runecaster';
export type CampaignRelicId =
  | 'mithril-pickaxe'
  | 'rune-compass'
  | 'ember-heart';
export type CampaignBoostId = 'rune-hint' | 'iron-ward' | 'lucky-ore';

export interface CampaignProfile {
  gold: number;
  bestFloor: number;
  bossSigils: number;
  selectedClass: CampaignClassId;
  ownedRelics: CampaignRelicId[];
  equippedRelic: CampaignRelicId | null;
}

export interface CampaignRunState {
  floor: number;
  hearts: number;
  maxHearts: number;
  freeHints: number;
  wardCharges: number;
  rewardMultiplier: number;
  betweenFloors: boolean;
}

export interface CampaignFloorSave {
  floor: number;
  puzzle: PicrossPuzzle;
  playerGrid: CellState[][];
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
  undoStack: CellState[][][];
  redoStack: CellState[][][];
}

export interface CampaignReward {
  gold: number;
  bossSigils: number;
  floor: number;
  boss: boolean;
}


export function applyCampaignMistakes(
  run: CampaignRunState,
  mistakes: number
): { run: CampaignRunState; defeated: boolean } {
  const absorbed = Math.min(run.wardCharges, mistakes);
  const hearts = Math.max(0, run.hearts - (mistakes - absorbed));
  return {
    run: { ...run, hearts, wardCharges: run.wardCharges - absorbed },
    defeated: hearts === 0,
  };
}

export function resolveCampaignVictory(
  run: CampaignRunState,
  profile: CampaignProfile,
  puzzle: Pick<PicrossPuzzle, 'size' | 'difficulty'>
): { profile: CampaignProfile; run: CampaignRunState; reward: CampaignReward } {
  const boss = run.floor % 5 === 0;
  const classBonus = profile.selectedClass === 'prospector' ? 1.2 : 1;
  const relicBonus = profile.equippedRelic === 'mithril-pickaxe' ? 1.2 : 1;
  const baseGold =
    10 +
    puzzle.size +
    run.floor * 2 +
    (puzzle.difficulty === 'difficile' ? 8 : 0) +
    (boss ? 25 : 0);
  const gold = Math.round(
    baseGold * classBonus * relicBonus * run.rewardMultiplier
  );
  const bossSigils = boss ? 1 : 0;

  return {
    profile: {
      ...profile,
      gold: profile.gold + gold,
      bestFloor: Math.max(profile.bestFloor, run.floor + 1),
      bossSigils: profile.bossSigils + bossSigils,
    },
    run: {
      ...run,
      floor: run.floor + 1,
      hearts: Math.min(run.maxHearts, run.hearts + 1),
      freeHints:
        profile.selectedClass === 'runecaster'
          ? Math.max(run.freeHints, 1)
          : run.freeHints,
      rewardMultiplier: 1,
      betweenFloors: true,
    },
    reward: { gold, bossSigils, floor: run.floor, boss },
  };
}

export const CAMPAIGN_BOOST_COSTS: Record<CampaignBoostId, number> = {
  'rune-hint': 25,
  'iron-ward': 35,
  'lucky-ore': 30,
};

export const CAMPAIGN_RELIC_COSTS: Record<CampaignRelicId, number> = {
  'mithril-pickaxe': 120,
  'rune-compass': 150,
  'ember-heart': 180,
};

const STATS_KEY = 'kurogrid_stats_v1';
const PREFS_KEY = 'kurogrid_prefs_v1';
const CAMPAIGN_KEY = 'kurogrid_campaign_v1';
const CAMPAIGN_RUN_KEY = 'kurogrid_campaign_run_v1';
const CAMPAIGN_FLOOR_KEY = 'kurogrid_campaign_floor_v1';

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
  musicEnabled: true,
  musicVolume: 0.25,
};

const DEFAULT_CAMPAIGN: CampaignProfile = {
  gold: 80,
  bestFloor: 1,
  bossSigils: 0,
  selectedClass: 'prospector',
  ownedRelics: [],
  equippedRelic: null,
};

const CAMPAIGN_CLASSES: CampaignClassId[] = [
  'prospector',
  'warden',
  'runecaster',
];
const CAMPAIGN_RELICS: CampaignRelicId[] = [
  'mithril-pickaxe',
  'rune-compass',
  'ember-heart',
];

const isCampaignClassId = (value: unknown): value is CampaignClassId =>
  typeof value === 'string' &&
  CAMPAIGN_CLASSES.some((classId) => classId === value);
const isCampaignRelicId = (value: unknown): value is CampaignRelicId =>
  typeof value === 'string' &&
  CAMPAIGN_RELICS.some((relicId) => relicId === value);

export function loadCampaignProfile(): CampaignProfile {
  try {
    const raw = localStorage.getItem(CAMPAIGN_KEY);
    if (!raw) return { ...DEFAULT_CAMPAIGN };
    const parsed = JSON.parse(raw) as Partial<CampaignProfile>;
    const ownedRelics = Array.isArray(parsed.ownedRelics)
      ? parsed.ownedRelics.filter(isCampaignRelicId)
      : [];
    const selectedClass = isCampaignClassId(parsed.selectedClass)
      ? parsed.selectedClass
      : DEFAULT_CAMPAIGN.selectedClass;

    return {
      gold: Math.max(0, Math.floor(Number(parsed.gold) || 0)),
      bestFloor: Math.max(1, Math.floor(Number(parsed.bestFloor) || 1)),
      bossSigils: Math.max(0, Math.floor(Number(parsed.bossSigils) || 0)),
      selectedClass,
      ownedRelics,
      equippedRelic:
        isCampaignRelicId(parsed.equippedRelic) &&
        ownedRelics.includes(parsed.equippedRelic)
          ? parsed.equippedRelic
          : null,
    };
  } catch {
    return { ...DEFAULT_CAMPAIGN };
  }
}

export function saveCampaignProfile(profile: CampaignProfile): void {
  try {
    localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCampaignRun(): CampaignRunState | null {
  try {
    const raw = localStorage.getItem(CAMPAIGN_RUN_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<CampaignRunState>;
    const isInteger = (value: unknown): value is number =>
      typeof value === 'number' && Number.isSafeInteger(value);
    if (
      !isInteger(parsed.floor) ||
      parsed.floor < 1 ||
      !isInteger(parsed.hearts) ||
      !isInteger(parsed.maxHearts) ||
      parsed.maxHearts < 1 ||
      parsed.maxHearts > 10 ||
      parsed.hearts < 1 ||
      parsed.hearts > parsed.maxHearts ||
      !isInteger(parsed.freeHints) ||
      parsed.freeHints < 0 ||
      !isInteger(parsed.wardCharges) ||
      parsed.wardCharges < 0 ||
      typeof parsed.rewardMultiplier !== 'number' ||
      !Number.isFinite(parsed.rewardMultiplier) ||
      parsed.rewardMultiplier < 1 ||
      parsed.rewardMultiplier > 10 ||
      typeof parsed.betweenFloors !== 'boolean'
    ) {
      return null;
    }

    return parsed as CampaignRunState;
  } catch {
    return null;
  }
}

export function saveCampaignRun(run: CampaignRunState | null): void {
  try {
    if (run) {
      localStorage.setItem(CAMPAIGN_RUN_KEY, JSON.stringify(run));
    } else {
      localStorage.removeItem(CAMPAIGN_RUN_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function isCellGrid(value: unknown, size: number): value is CellState[][] {
  return (
    Array.isArray(value) &&
    value.length === size &&
    value.every(
      (row) =>
        Array.isArray(row) &&
        row.length === size &&
        row.every((cell) => cell === 'empty' || cell === 'filled' || cell === 'crossed')
    )
  );
}

function isClueList(value: unknown, size: number): value is number[][] {
  return (
    Array.isArray(value) &&
    value.length === size &&
    value.every(
      (line) =>
        Array.isArray(line) &&
        line.length > 0 &&
        line.every(
          (clue) => Number.isSafeInteger(clue) && clue >= 0 && clue <= size
        )
    )
  );
}

export function loadCampaignFloorSave(floor: number): CampaignFloorSave | null {
  try {
    const raw = localStorage.getItem(CAMPAIGN_FLOOR_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<CampaignFloorSave>;
    const puzzle = parsed.puzzle;
    if (
      parsed.floor !== floor ||
      !puzzle ||
      typeof puzzle.id !== 'string' ||
      !([5, 10, 15, 20].includes(puzzle.size)) ||
      !(['facile', 'moyen', 'difficile'].includes(puzzle.difficulty)) ||
      !Array.isArray(puzzle.solution) ||
      puzzle.solution.length !== puzzle.size ||
      !puzzle.solution.every(
        (row) =>
          Array.isArray(row) &&
          row.length === puzzle.size &&
          row.every((cell) => typeof cell === 'boolean')
      ) ||
      !isClueList(puzzle.rowClues, puzzle.size) ||
      !isClueList(puzzle.colClues, puzzle.size) ||
      !Number.isSafeInteger(puzzle.totalFilled) ||
      (puzzle.totalFilled ?? -1) < 0 ||
      !puzzle.metrics ||
      !Number.isSafeInteger(puzzle.metrics.passes) ||
      puzzle.metrics.passes < 1 ||
      !Number.isFinite(puzzle.metrics.firstPassRatio) ||
      puzzle.metrics.firstPassRatio < 0 ||
      puzzle.metrics.firstPassRatio > 1 ||
      !isCellGrid(parsed.playerGrid, puzzle.size) ||
      !Number.isSafeInteger(parsed.elapsedSeconds) ||
      (parsed.elapsedSeconds ?? -1) < 0 ||
      !Number.isSafeInteger(parsed.mistakes) ||
      (parsed.mistakes ?? -1) < 0 ||
      !Number.isSafeInteger(parsed.hintsUsed) ||
      (parsed.hintsUsed ?? -1) < 0 ||
      !Array.isArray(parsed.undoStack) ||
      !parsed.undoStack.every((grid) => isCellGrid(grid, puzzle.size)) ||
      !Array.isArray(parsed.redoStack) ||
      !parsed.redoStack.every((grid) => isCellGrid(grid, puzzle.size))
    ) {
      return null;
    }

    const expectedClues = extractClues(puzzle.solution);
    if (
      puzzle.totalFilled !== expectedClues.totalFilled ||
      JSON.stringify(puzzle.rowClues) !== JSON.stringify(expectedClues.rowClues) ||
      JSON.stringify(puzzle.colClues) !== JSON.stringify(expectedClues.colClues)
    ) {
      return null;
    }

    return parsed as CampaignFloorSave;
  } catch {
    return null;
  }
}

export function saveCampaignFloor(save: CampaignFloorSave | null): void {
  try {
    if (save) {
      localStorage.setItem(CAMPAIGN_FLOOR_KEY, JSON.stringify(save));
    } else {
      localStorage.removeItem(CAMPAIGN_FLOOR_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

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
      musicEnabled: parsed.musicEnabled ?? true,
      musicVolume: typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)
        ? Math.min(1, Math.max(0, parsed.musicVolume))
        : 0.25,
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
