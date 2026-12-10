import * as assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  CampaignFloorSave,
  CampaignProfile,
  CampaignRunState,
  applyCampaignMistakes,
  resolveCampaignVictory,
  loadCampaignFloorSave,
  loadCampaignRun,
  saveCampaignFloor,
  saveCampaignRun,
} from './storage';

const size = 5;
const emptyLine = [0];
const emptySolution = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

const validSave: CampaignFloorSave = {
  floor: 2,
  puzzle: {
    id: 'test-floor-2',
    size,
    difficulty: 'facile',
    solution: emptySolution,
    rowClues: Array.from({ length: size }, () => [...emptyLine]),
    colClues: Array.from({ length: size }, () => [...emptyLine]),
    totalFilled: 0,
    metrics: { passes: 1, firstPassRatio: 0 },
  },
  playerGrid: Array.from({ length: size }, () => Array(size).fill('empty')),
  elapsedSeconds: 42,
  mistakes: 1,
  hintsUsed: 0,
  undoStack: [],
  redoStack: [],
};

beforeEach(() => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
      clear: () => values.clear(),
    },
  });
});

describe('loadCampaignFloorSave', () => {
  it('restores a valid floor save', () => {
    localStorage.setItem('kurogrid_campaign_floor_v1', JSON.stringify(validSave));

    assert.deepEqual(loadCampaignFloorSave(2), validSave);
  });

  it('rejects a save belonging to another floor', () => {
    localStorage.setItem('kurogrid_campaign_floor_v1', JSON.stringify(validSave));

    assert.equal(loadCampaignFloorSave(3), null);
  });

  it('rejects solution data that does not match its clues', () => {
    const corrupted = structuredClone(validSave);
    corrupted.puzzle.solution[0][0] = true;
    localStorage.setItem('kurogrid_campaign_floor_v1', JSON.stringify(corrupted));

    assert.equal(loadCampaignFloorSave(2), null);
  });

  it('rejects invalid puzzle metrics', () => {
    const corrupted = structuredClone(validSave);
    corrupted.puzzle.metrics.passes = 0;
    localStorage.setItem('kurogrid_campaign_floor_v1', JSON.stringify(corrupted));

    assert.equal(loadCampaignFloorSave(2), null);
  });
});


const validRun: CampaignRunState = {
  floor: 3,
  hearts: 2,
  maxHearts: 3,
  freeHints: 1,
  wardCharges: 0,
  rewardMultiplier: 1,
  betweenFloors: false,
};

describe('campaign run persistence', () => {
  it('restores a run in progress', () => {
    saveCampaignRun(validRun);
    assert.deepEqual(loadCampaignRun(), validRun);
  });

  it('restores a run between floors', () => {
    const betweenFloors = { ...validRun, floor: 4, betweenFloors: true };
    saveCampaignRun(betweenFloors);
    assert.deepEqual(loadCampaignRun(), betweenFloors);
  });

  it('rejects invalid run resources', () => {
    saveCampaignRun({ ...validRun, hearts: 4 });
    assert.equal(loadCampaignRun(), null);
  });

  it('clears the previous floor save when moving to the next floor', () => {
    saveCampaignFloor(validSave);
    saveCampaignFloor(null);
    assert.equal(loadCampaignFloorSave(2), null);
  });
});

describe('expedition progression rules', () => {
  const profile: CampaignProfile = {
    gold: 80,
    bestFloor: 1,
    bossSigils: 0,
    selectedClass: 'prospector',
    ownedRelics: [],
    equippedRelic: null,
  };

  it('grants floor rewards and advances the run after a victory', () => {
    const result = resolveCampaignVictory(validRun, profile, {
      size: 5,
      difficulty: 'facile',
    });

    assert.equal(result.reward.floor, 3);
    assert.equal(result.reward.gold, 25);
    assert.equal(result.reward.boss, false);
    assert.equal(result.profile.gold, 105);
    assert.equal(result.profile.bestFloor, 4);
    assert.equal(result.run.floor, 4);
    assert.equal(result.run.betweenFloors, true);
  });

  it('awards a sigil for the fifth-floor boss', () => {
    const bossRun = { ...validRun, floor: 5 };
    const result = resolveCampaignVictory(bossRun, profile, {
      size: 10,
      difficulty: 'difficile',
    });

    assert.equal(result.reward.boss, true);
    assert.equal(result.reward.bossSigils, 1);
    assert.equal(result.profile.bossSigils, 1);
    assert.equal(result.run.floor, 6);
  });

  it('restores one heart after victory without exceeding the maximum', () => {
    const damagedRun = { ...validRun, hearts: 1 };
    const result = resolveCampaignVictory(damagedRun, profile, {
      size: 5,
      difficulty: 'facile',
    });

    assert.equal(result.run.hearts, 2);
    assert.equal(
      resolveCampaignVictory(validRun, profile, { size: 5, difficulty: 'facile' }).run.hearts,
      3
    );
  });

  it('applies the relic and temporary reward multiplier', () => {
    const boostedRun = { ...validRun, rewardMultiplier: 1.5 };
    const boostedProfile = {
      ...profile,
      selectedClass: 'warden' as const,
      equippedRelic: 'mithril-pickaxe' as const,
    };
    const result = resolveCampaignVictory(boostedRun, boostedProfile, {
      size: 5,
      difficulty: 'facile',
    });

    assert.equal(result.reward.gold, 38);
    assert.equal(result.run.rewardMultiplier, 1);
  });


  it('persists a victory transition and clears the completed floor save', () => {
    saveCampaignFloor(validSave);
    const result = resolveCampaignVictory(validRun, profile, {
      size: 5,
      difficulty: 'facile',
    });

    saveCampaignRun(result.run);
    saveCampaignFloor(null);

    assert.deepEqual(loadCampaignRun(), result.run);
    assert.equal(loadCampaignFloorSave(result.run.floor), null);
  });

  it('clears the run and floor save after defeat or abandonment', () => {
    saveCampaignRun(validRun);
    saveCampaignFloor(validSave);

    saveCampaignRun(null);
    saveCampaignFloor(null);

    assert.equal(loadCampaignRun(), null);
    assert.equal(loadCampaignFloorSave(validRun.floor), null);
  });

  it('restores a free hint for the runecaster after victory', () => {
    const runecasterProfile = {
      ...profile,
      selectedClass: 'runecaster' as const,
    };
    const result = resolveCampaignVictory(
      { ...validRun, freeHints: 0 },
      runecasterProfile,
      { size: 5, difficulty: 'facile' }
    );

    assert.equal(result.run.freeHints, 1);
  });

  it('uses ward charges before removing hearts', () => {
    const result = applyCampaignMistakes(
      { ...validRun, hearts: 2, wardCharges: 1 },
      2
    );

    assert.deepEqual(result, {
      run: { ...validRun, hearts: 1, wardCharges: 0 },
      defeated: false,
    });
  });

  it('marks the expedition as defeated when all hearts are lost', () => {
    const result = applyCampaignMistakes(
      { ...validRun, hearts: 1 },
      1
    );

    assert.equal(result.run.hearts, 0);
    assert.equal(result.defeated, true);
  });
});
