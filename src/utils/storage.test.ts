import * as assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  CampaignFloorSave,
  CampaignRunState,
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
