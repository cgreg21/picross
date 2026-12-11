import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveTool,
  HoverInspection,
  PicrossBoard,
} from './components/PicrossBoard';
import {
  RulesModal,
  RunDefeatModal,
  StatsModal,
  VictoryModal,
  formatDuration,
} from './components/GameModals';
import {
  CampaignPanel,
  GeneratorPanel,
  PIXEL_ASSETS,
  PixelSprite,
  SettingsRulesPanel,
  StatsPanel,
} from './components/AppPanels';
import {
  PixelCrossToolIcon,
  PixelRedoToolIcon,
  PixelUndoToolIcon,
} from './components/PixelIcons';
import {
  CellState,
  Difficulty,
  GridSize,
  PicrossPuzzle,
  findSmartHint,
  generatePicrossPuzzle,
  getLineClueStatus,
  isPuzzleSolved,
} from './utils/picross';
import { soundEngine } from './utils/sound';
import {
  CampaignBoostId,
  CampaignClassId,
  CampaignProfile,
  CampaignReward,
  CampaignRelicId,
  CampaignRunState,
  CampaignFloorSave,
  applyCampaignMistakes,
  resolveCampaignVictory,
  CAMPAIGN_BOOST_COSTS,
  CAMPAIGN_RELIC_COSTS,
  PlayerStats,
  loadCampaignProfile,
  loadCampaignFloorSave,
  loadCampaignRun,
  loadPreferences,
  loadStats,
  recordSolvedPuzzle,
  resetStats,
  saveCampaignProfile,
  saveCampaignFloor,
  saveCampaignRun,
  savePreferences,
} from './utils/storage';
import {
  PWA_SKIP_WAITING_MESSAGE,
  PWA_UPDATE_READY_EVENT,
} from './utils/pwaUpdates';

declare const __APP_VERSION__: string;

type MobileTab = 'play' | 'new' | 'campaign' | 'stats' | 'settings';

function getExpeditionPuzzle(floor: number): {
  size: GridSize;
  difficulty: Difficulty;
} {
  const size: GridSize =
    floor < 5 ? 5 : floor < 10 ? 10 : floor < 15 ? 15 : 20;
  return {
    size,
    difficulty: floor % 5 === 0 ? 'difficile' : floor < 4 ? 'facile' : 'moyen',
  };
}

function createEmptyGrid(size: GridSize): CellState[][] {
  return Array.from({ length: size }, () => Array<CellState>(size).fill('empty'));
}

function cloneGrid(grid: CellState[][]): CellState[][] {
  return grid.map((row) => row.slice());
}

export default function App() {
  const initialPrefs = useMemo(() => loadPreferences(), []);
  const restoredCampaignRun = useMemo(() => loadCampaignRun(), []);
  const restoredFloorSave = useMemo(
    () =>
      restoredCampaignRun && !restoredCampaignRun.betweenFloors
        ? loadCampaignFloorSave(restoredCampaignRun.floor)
        : null,
    []
  );
  const initialPuzzleSpec = restoredFloorSave
    ? { size: restoredFloorSave.puzzle.size, difficulty: restoredFloorSave.puzzle.difficulty }
    : restoredCampaignRun
      ? getExpeditionPuzzle(restoredCampaignRun.floor)
      : initialPrefs;

  const [size, setSize] = useState<GridSize>(initialPuzzleSpec.size);
  const [difficulty, setDifficulty] = useState<Difficulty>(
    initialPuzzleSpec.difficulty
  );
  const [draftSize, setDraftSize] = useState<GridSize>(initialPuzzleSpec.size);
  const [draftDifficulty, setDraftDifficulty] = useState<Difficulty>(
    initialPuzzleSpec.difficulty
  );

  const [autoCheck, setAutoCheck] = useState<boolean>(initialPrefs.autoCheck);
  const [autoCrossCompleted, setAutoCrossCompleted] = useState<boolean>(
    initialPrefs.autoCrossCompleted
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    initialPrefs.soundEnabled
  );
  const [musicEnabled, setMusicEnabled] = useState<boolean>(
    initialPrefs.musicEnabled
  );
  const [musicVolume, setMusicVolume] = useState<number>(
    initialPrefs.musicVolume
  );
  const [campaignProfile, setCampaignProfile] = useState<CampaignProfile>(() =>
    loadCampaignProfile()
  );
  const [campaignRun, setCampaignRun] = useState<CampaignRunState | null>(
    restoredCampaignRun
  );
  const [runFailed, setRunFailed] = useState<boolean>(false);
  const [failedFloor, setFailedFloor] = useState<number | null>(null);
  const [campaignReward, setCampaignReward] = useState<CampaignReward | null>(
    null
  );

  const [puzzle, setPuzzle] = useState<PicrossPuzzle>(
    () =>
      restoredFloorSave?.puzzle ??
      generatePicrossPuzzle(initialPuzzleSpec.size, initialPuzzleSpec.difficulty)
  );
  const [playerGrid, setPlayerGrid] = useState<CellState[][]>(
    () => restoredFloorSave?.playerGrid ?? createEmptyGrid(initialPuzzleSpec.size)
  );
  const [undoStack, setUndoStack] = useState<CellState[][][]>(
    () => restoredFloorSave?.undoStack ?? []
  );
  const [redoStack, setRedoStack] = useState<CellState[][][]>(
    () => restoredFloorSave?.redoStack ?? []
  );

  const [mobileTab, setMobileTab] = useState<MobileTab>(
    restoredCampaignRun?.betweenFloors ? 'campaign' : 'play'
  );
  const [prestartStep, setPrestartStep] = useState<
    'choice' | 'revealing' | null
  >(restoredFloorSave ? null : 'choice');
  const [selectedHintRow, setSelectedHintRow] = useState<number | null>(null);
  const [selectedHintColumn, setSelectedHintColumn] = useState<number | null>(
    null
  );
  const [hintRevealPath, setHintRevealPath] = useState<
    Array<{ r: number; c: number }>
  >([]);
  const [hintRevealIndex, setHintRevealIndex] = useState<number>(0);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);
  const [activeTool, setActiveTool] = useState<ActiveTool>('fill');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(
    restoredFloorSave?.elapsedSeconds ?? 0
  );
  const [mistakes, setMistakes] = useState<number>(restoredFloorSave?.mistakes ?? 0);
  const [normalHearts, setNormalHearts] = useState<number>(3);
  const [normalDefeated, setNormalDefeated] = useState<boolean>(false);
  const [hintsUsed, setHintsUsed] = useState<number>(restoredFloorSave?.hintsUsed ?? 0);
  const [isSolved, setIsSolved] = useState<boolean>(false);

  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [showStatsModal, setShowStatsModal] = useState<boolean>(false);

  const [stats, setStats] = useState<PlayerStats>(() => loadStats());
  const [hoverInfo, setHoverInfo] = useState<HoverInspection | null>(null);
  const [errorCell, setErrorCell] = useState<{
    r: number;
    c: number;
    key: number;
  } | null>(null);
  const [hintCell, setHintCell] = useState<{
    r: number;
    c: number;
    key: number;
  } | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [waitingServiceWorker, setWaitingServiceWorker] =
    useState<ServiceWorker | null>(null);

  const victoryTimeoutRef = useRef<number | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const musicEnabledRef = useRef(musicEnabled);
  musicEnabledRef.current = musicEnabled;
  const dismissedUpdateWorkerRef = useRef<ServiceWorker | null>(null);

  const enterPlayTab = useCallback(() => {
    if (mobileTab !== 'play' && prestartStep === null) {
      setCountdownSeconds(5);
    }
    setMobileTab('play');
  }, [mobileTab, prestartStep]);

  const startWithoutHint = useCallback(() => {
    setPrestartStep(null);
  }, []);

  const startWithHint = useCallback(() => {
    const row = Math.floor(Math.random() * puzzle.size);
    const column = Math.floor(Math.random() * puzzle.size);
    const path = Array.from({ length: puzzle.size }, (_, r) => ({
      r,
      c: column,
    }));
    for (let c = 0; c < puzzle.size; c++) {
      if (c !== column) path.push({ r: row, c });
    }
    setSelectedHintRow(row);
    setSelectedHintColumn(column);
    setHintRevealPath(path);
    setHintRevealIndex(0);
    setPlayerGrid(createEmptyGrid(puzzle.size));
    setUndoStack([]);
    setRedoStack([]);
    setHintsUsed(1);
    setFeedbackMessage(null);
    setPrestartStep('revealing');
  }, [puzzle]);

  const toggleSound = useCallback(() => {
    const nextEnabled = !soundEnabled;
    soundEngine.enabled = nextEnabled;
    if (nextEnabled) soundEngine.unlock();
    setSoundEnabled(nextEnabled);
  }, [soundEnabled]);

  const toggleMusic = useCallback(() => {
    const nextEnabled = !musicEnabled;
    setMusicEnabled(nextEnabled);
    if (nextEnabled) {
      void musicRef.current?.play().catch(() => undefined);
    } else {
      musicRef.current?.pause();
    }
  }, [musicEnabled]);

  const applyPwaUpdate = useCallback(() => {
    waitingServiceWorker?.postMessage({ type: PWA_SKIP_WAITING_MESSAGE });
  }, [waitingServiceWorker]);

  const dismissPwaUpdate = useCallback(() => {
    dismissedUpdateWorkerRef.current = waitingServiceWorker;
    setWaitingServiceWorker(null);
  }, [waitingServiceWorker]);

  useEffect(() => {
    const music = new Audio(
      'https://opengameart.org/sites/default/files/The_Old_Tower_Inn.mp3'
    );
    music.loop = true;
    music.preload = 'none';
    musicRef.current = music;

    const isAppActive = () =>
      document.visibilityState === 'visible' && document.hasFocus();

    const resumeMusic = () => {
      if (musicEnabledRef.current && isAppActive() && music.paused) {
        void music.play().catch(() => undefined);
      }
    };
    const pauseMusic = () => music.pause();
    const unlockAudio = () => {
      soundEngine.unlock();
      resumeMusic();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') pauseMusic();
      else resumeMusic();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', pauseMusic);
    window.addEventListener('focus', resumeMusic);
    window.addEventListener('pagehide', pauseMusic);
    window.addEventListener('pageshow', resumeMusic);
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', pauseMusic);
      window.removeEventListener('focus', resumeMusic);
      window.removeEventListener('pagehide', pauseMusic);
      window.removeEventListener('pageshow', resumeMusic);
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      music.pause();
      music.removeAttribute('src');
      music.load();
      musicRef.current = null;
    };
  }, []);

  useEffect(() => {
    const music = musicRef.current;
    if (!music) return;
    music.volume = musicVolume;
    const isAppActive =
      document.visibilityState === 'visible' && document.hasFocus();
    if (!musicEnabled || !isAppActive) {
      music.pause();
      return;
    }
    void music.play().catch(() => undefined);
  }, [musicEnabled, musicVolume]);

  useEffect(() => {
    const showUpdate = (worker: ServiceWorker | null | undefined) => {
      if (
        worker &&
        navigator.serviceWorker.controller &&
        worker !== dismissedUpdateWorkerRef.current
      ) {
        setWaitingServiceWorker(worker);
      }
    };
    const handleUpdateReady = (event: Event) => {
      showUpdate((event as CustomEvent<ServiceWorker>).detail);
    };

    window.addEventListener(PWA_UPDATE_READY_EVENT, handleUpdateReady);
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker
        .getRegistration()
        .then((registration) => showUpdate(registration?.waiting))
        .catch((error: unknown) => {
          console.error('Unable to inspect Kurogrid service worker updates.', error);
        });
    }
    return () => {
      window.removeEventListener(PWA_UPDATE_READY_EVENT, handleUpdateReady);
    };
  }, []);

  useEffect(() => {
    soundEngine.enabled = soundEnabled;
    savePreferences({
      size,
      difficulty,
      autoCheck,
      autoCrossCompleted,
      soundEnabled,
      musicEnabled,
      musicVolume,
    });
  }, [size, difficulty, autoCheck, autoCrossCompleted, soundEnabled, musicEnabled, musicVolume]);

  useEffect(() => {
    saveCampaignProfile(campaignProfile);
  }, [campaignProfile]);

  useEffect(() => {
    saveCampaignRun(campaignRun);
  }, [campaignRun]);

  useEffect(() => {
    if (!campaignRun || campaignRun.betweenFloors || isSolved || runFailed) {
      saveCampaignFloor(null);
      return;
    }
    saveCampaignFloor({
      floor: campaignRun.floor,
      puzzle,
      playerGrid,
      elapsedSeconds,
      mistakes,
      hintsUsed,
      undoStack,
      redoStack,
    });
  }, [
    campaignRun,
    puzzle,
    playerGrid,
    elapsedSeconds,
    mistakes,
    hintsUsed,
    undoStack,
    redoStack,
    isSolved,
    runFailed,
  ]);

  useEffect(() => {
    if (
      isSolved ||
      runFailed ||
      normalDefeated ||
      showRulesModal ||
      showStatsModal ||
      prestartStep !== null ||
      countdownSeconds !== null ||
      mobileTab !== 'play'
    ) {
      return;
    }
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [
    isSolved,
    runFailed,
    normalDefeated,
    showRulesModal,
    showStatsModal,
    prestartStep,
    countdownSeconds,
    mobileTab,
  ]);

  useEffect(() => {
    if (
      countdownSeconds === null ||
      prestartStep !== null ||
      mobileTab !== 'play'
    ) {
      return;
    }
    const timeout = window.setTimeout(() => {
      setCountdownSeconds((remaining) =>
        remaining === null || remaining <= 1 ? null : remaining - 1
      );
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [countdownSeconds, mobileTab, prestartStep]);

  useEffect(() => {
    if (prestartStep !== 'revealing' || mobileTab !== 'play') {
      return;
    }

    const timeout = window.setTimeout(() => {
      if (hintRevealIndex >= hintRevealPath.length) {
        setPrestartStep(null);
        return;
      }

      const { r, c } = hintRevealPath[hintRevealIndex];
      const nextRevealIndex = hintRevealIndex + 1;
      setPlayerGrid((current) => {
        const next = cloneGrid(current);
        next[r][c] = puzzle.solution[r][c] ? 'filled' : 'crossed';
        return next;
      });
      setHintCell({ r, c, key: Date.now() + hintRevealIndex });
      setHintRevealIndex(nextRevealIndex);
      if (nextRevealIndex >= hintRevealPath.length) {
        setFeedbackMessage(
          `Ligne ${(selectedHintRow ?? 0) + 1} et colonne ${
            (selectedHintColumn ?? 0) + 1
          } révélées.`
        );
        setPrestartStep(null);
      }
    }, 85);

    return () => window.clearTimeout(timeout);
  }, [
    hintRevealIndex,
    hintRevealPath,
    mobileTab,
    prestartStep,
    puzzle.solution,
    selectedHintColumn,
    selectedHintRow,
  ]);

  useEffect(() => {
    if (!errorCell) return;
    const t = window.setTimeout(() => setErrorCell(null), 650);
    return () => window.clearTimeout(t);
  }, [errorCell]);

  useEffect(() => {
    if (!hintCell) return;
    const t = window.setTimeout(() => setHintCell(null), 1800);
    return () => window.clearTimeout(t);
  }, [hintCell]);

  const startNewPuzzle = useCallback(
    (
      nextSize: GridSize,
      nextDiff: Difficulty,
      keepCampaignRun = false
    ) => {
      if (victoryTimeoutRef.current) {
        window.clearTimeout(victoryTimeoutRef.current);
      }
      if (!keepCampaignRun) setCampaignRun(null);
      const nextPuzzle = generatePicrossPuzzle(nextSize, nextDiff);
      setSize(nextSize);
      setDifficulty(nextDiff);
      setDraftSize(nextSize);
      setDraftDifficulty(nextDiff);
      setPuzzle(nextPuzzle);
      setPlayerGrid(createEmptyGrid(nextSize));
      setUndoStack([]);
      setRedoStack([]);
      setElapsedSeconds(0);
      setPrestartStep('choice');
      setSelectedHintRow(null);
      setSelectedHintColumn(null);
      setHintRevealPath([]);
      setHintRevealIndex(0);
      setCountdownSeconds(null);
      setMistakes(0);
      setNormalHearts(3);
      setNormalDefeated(false);
      setHintsUsed(0);
      setIsSolved(false);
      setRunFailed(false);
      setFailedFloor(null);
      setCampaignReward(null);
      setShowVictoryModal(false);
      setErrorCell(null);
      setHintCell(null);
      setFeedbackMessage(null);
      setMobileTab('play');
    },
    []
  );

  const handleRestartCurrent = useCallback(() => {
    if (victoryTimeoutRef.current) {
      window.clearTimeout(victoryTimeoutRef.current);
    }
    setPlayerGrid(createEmptyGrid(puzzle.size));
    setUndoStack([]);
    setRedoStack([]);
    setElapsedSeconds(0);
    setPrestartStep('choice');
    setSelectedHintRow(null);
    setSelectedHintColumn(null);
    setHintRevealPath([]);
    setHintRevealIndex(0);
    setCountdownSeconds(null);
    setMistakes(0);
    setNormalHearts(3);
    setNormalDefeated(false);
    setHintsUsed(0);
    setIsSolved(false);
    setRunFailed(false);
    setCampaignReward(null);
    setShowVictoryModal(false);
    setErrorCell(null);
    setHintCell(null);
    setFeedbackMessage('Stèle réinitialisée.');
  }, [puzzle.size]);

  const startExpeditionFloor = useCallback(
    (run: CampaignRunState, floor: number) => {
      const puzzleSpec = getExpeditionPuzzle(floor);
      setCampaignRun({ ...run, floor, betweenFloors: false });
      startNewPuzzle(puzzleSpec.size, puzzleSpec.difficulty, true);
    },
    [startNewPuzzle]
  );

  const handleStartExpedition = useCallback(() => {
    const maxHearts =
      3 +
      (campaignProfile.selectedClass === 'warden' ? 1 : 0) +
      (campaignProfile.equippedRelic === 'ember-heart' ? 1 : 0);
    const run: CampaignRunState = {
      floor: 1,
      hearts: maxHearts,
      maxHearts,
      freeHints: campaignProfile.selectedClass === 'runecaster' ? 1 : 0,
      wardCharges: 0,
      rewardMultiplier: 1,
      betweenFloors: false,
    };
    startExpeditionFloor(run, 1);
  }, [campaignProfile.equippedRelic, campaignProfile.selectedClass, startExpeditionFloor]);

  const handleContinueExpedition = useCallback(() => {
    if (!campaignRun) return;
    if (!campaignRun.betweenFloors) {
      enterPlayTab();
      return;
    }
    startExpeditionFloor(campaignRun, campaignRun.floor);
  }, [campaignRun, enterPlayTab, startExpeditionFloor]);

  const handleAbandonExpedition = useCallback(() => {
    setCampaignRun(null);
    setRunFailed(false);
    setCampaignReward(null);
    setMobileTab('campaign');
  }, []);

  const handleSelectCampaignClass = useCallback((classId: CampaignClassId) => {
    if (campaignRun) return;
    setCampaignProfile((previous) => ({
      ...previous,
      selectedClass: classId,
    }));
  }, [campaignRun]);

  const handleBuyCampaignBoost = useCallback(
    (boostId: CampaignBoostId) => {
      if (!campaignRun?.betweenFloors) return;
      const discount =
        campaignProfile.equippedRelic === 'rune-compass' ? 0.8 : 1;
      const cost = Math.ceil(CAMPAIGN_BOOST_COSTS[boostId] * discount);
      if (campaignProfile.gold < cost) return;

      setCampaignProfile((previous) => ({
        ...previous,
        gold: previous.gold - cost,
      }));
      setCampaignRun((previous) => {
        if (!previous) return previous;
        if (boostId === 'rune-hint') {
          return { ...previous, freeHints: previous.freeHints + 1 };
        }
        if (boostId === 'iron-ward') {
          return { ...previous, wardCharges: previous.wardCharges + 1 };
        }
        return {
          ...previous,
          rewardMultiplier: previous.rewardMultiplier + 0.5,
        };
      });
    },
    [campaignProfile.equippedRelic, campaignProfile.gold, campaignRun]
  );

  const handleBuyCampaignRelic = useCallback(
    (relicId: CampaignRelicId) => {
      const cost = CAMPAIGN_RELIC_COSTS[relicId];
      if (
        (campaignRun !== null && !campaignRun.betweenFloors) ||
        campaignProfile.ownedRelics.includes(relicId) ||
        campaignProfile.gold < cost
      ) {
        return;
      }
      setCampaignProfile((previous) => ({
        ...previous,
        gold: previous.gold - cost,
        ownedRelics: [...previous.ownedRelics, relicId],
        equippedRelic: relicId,
      }));
    },
    [campaignProfile.gold, campaignProfile.ownedRelics, campaignRun]
  );

  const handleEquipCampaignRelic = useCallback(
    (relicId: CampaignRelicId) => {
      if (
        (campaignRun !== null && !campaignRun.betweenFloors) ||
        !campaignProfile.ownedRelics.includes(relicId)
      ) {
        return;
      }
      setCampaignProfile((previous) => ({
        ...previous,
        equippedRelic: relicId,
      }));
    },
    [campaignProfile.ownedRelics, campaignRun]
  );

  const triggerVictory = useCallback(
    (finalMistakes: number, finalHints: number, finalSeconds: number) => {
      setIsSolved(true);
      soundEngine.playVictory();
      soundEngine.vibrate([15, 40, 25]);
      if (campaignRun) {
        const result = resolveCampaignVictory(
          campaignRun,
          campaignProfile,
          puzzle
        );
        setCampaignReward(result.reward);
        setCampaignProfile(result.profile);
        setCampaignRun(result.run);
      } else {
        setCampaignReward(null);
      }
      setStats((prev) =>
        recordSolvedPuzzle(prev, {
          id: puzzle.id,
          size: puzzle.size,
          difficulty: puzzle.difficulty,
          seconds: finalSeconds,
          mistakes: finalMistakes,
          hintsUsed: finalHints,
          completedAt: new Date().toISOString(),
        })
      );
      victoryTimeoutRef.current = window.setTimeout(() => {
        setShowVictoryModal(true);
      }, 700);
    },
    [
      campaignProfile.equippedRelic,
      campaignProfile.selectedClass,
      campaignRun,
      puzzle.id,
      puzzle.size,
      puzzle.difficulty,
    ]
  );

  const handleApplyCells = useCallback(
    (
      updates: Array<{ r: number; c: number; next: CellState }>,
      isDragStart: boolean
    ) => {
      if (
        isSolved ||
        normalDefeated ||
        prestartStep !== null ||
        countdownSeconds !== null ||
        updates.length === 0
      ) {
        return;
      }

      const snapshotBefore = cloneGrid(playerGrid);
      const nextGrid = cloneGrid(playerGrid);
      let anyChanged = false;
      let newMistakes = 0;
      let playedSound: 'fill' | 'cross' | 'erase' | 'error' | null = null;
      const touchedRows = new Set<number>();
      const touchedCols = new Set<number>();

      for (const { r, c, next } of updates) {
        if (nextGrid[r][c] === next) continue;

        if (
          (autoCheck || campaignRun !== null) &&
          next === 'filled' &&
          !puzzle.solution[r][c]
        ) {
          nextGrid[r][c] = 'crossed';
          anyChanged = true;
          newMistakes++;
          playedSound = 'error';
          setErrorCell({ r, c, key: Date.now() + r * 31 + c });
          setFeedbackMessage(
            `Coup à faux L${r + 1}, C${c + 1} · marquée ×`
          );
          touchedRows.add(r);
          touchedCols.add(c);
          continue;
        }

        nextGrid[r][c] = next;
        anyChanged = true;
        touchedRows.add(r);
        touchedCols.add(c);
        if (playedSound !== 'error') {
          playedSound =
            next === 'filled' ? 'fill' : next === 'crossed' ? 'cross' : 'erase';
        }
      }

      if (!anyChanged) return;

      let completedRowIdx: number | null = null;
      let completedColIdx: number | null = null;
      let lineCompletedChime = false;

      if (autoCrossCompleted) {
        for (const r of touchedRows) {
          const wasComplete = getLineClueStatus(
            playerGrid[r],
            puzzle.rowClues[r]
          ).lineComplete;
          const status = getLineClueStatus(nextGrid[r], puzzle.rowClues[r]);
          if (status.lineComplete) {
            if (!wasComplete) completedRowIdx = r;
            for (let c = 0; c < puzzle.size; c++) {
              if (nextGrid[r][c] === 'empty') {
                nextGrid[r][c] = 'crossed';
                lineCompletedChime = true;
              }
            }
          }
        }
        for (const c of touchedCols) {
          const prevCol = playerGrid.map((row) => row[c]);
          const wasComplete = getLineClueStatus(
            prevCol,
            puzzle.colClues[c]
          ).lineComplete;
          const colLine = nextGrid.map((row) => row[c]);
          const status = getLineClueStatus(colLine, puzzle.colClues[c]);
          if (status.lineComplete) {
            if (!wasComplete) completedColIdx = c;
            for (let r = 0; r < puzzle.size; r++) {
              if (nextGrid[r][c] === 'empty') {
                nextGrid[r][c] = 'crossed';
                lineCompletedChime = true;
              }
            }
          }
        }
      }

      if (isDragStart) {
        setUndoStack((prev) => [...prev.slice(-60), snapshotBefore]);
        setRedoStack([]);
      }

      if (newMistakes > 0) {
        setMistakes((prev) => prev + newMistakes);
        if (!campaignRun) {
          setNormalHearts((remaining) => {
            const next = Math.max(0, remaining - newMistakes);
            if (next === 0) setNormalDefeated(true);
            return next;
          });
        }
      } else if (completedRowIdx !== null) {
        setFeedbackMessage(`Ligne ${completedRowIdx + 1} forgée.`);
      } else if (completedColIdx !== null) {
        setFeedbackMessage(`Colonne ${completedColIdx + 1} forgée.`);
      } else if (feedbackMessage) {
        setFeedbackMessage(null);
      }

      setPlayerGrid(nextGrid);

      let expeditionDefeated = false;
      if (campaignRun && newMistakes > 0) {
        const damage = applyCampaignMistakes(campaignRun, newMistakes);
        setCampaignRun(damage.run);
        if (damage.defeated) {
          expeditionDefeated = true;
          setFailedFloor(campaignRun.floor);
          setCampaignRun(null);
          setRunFailed(true);
          setMobileTab('campaign');
        }
      }

      if (playedSound === 'error') {
        soundEngine.playError();
        soundEngine.vibrate([25, 30, 25]);
      } else if (lineCompletedChime || completedRowIdx !== null || completedColIdx !== null) {
        soundEngine.playLineComplete();
        soundEngine.vibrate(12);
      } else if (playedSound === 'fill') {
        soundEngine.playFill();
        soundEngine.vibrate(7);
      } else if (playedSound === 'cross') {
        soundEngine.playCross();
        soundEngine.vibrate(5);
      } else if (playedSound === 'erase') {
        soundEngine.playErase();
      }

      if (
        !expeditionDefeated &&
        isPuzzleSolved(nextGrid, puzzle.rowClues, puzzle.colClues)
      ) {
        triggerVictory(mistakes + newMistakes, hintsUsed, elapsedSeconds);
      }
    },
    [
      isSolved,
      normalDefeated,
      prestartStep,
      countdownSeconds,
      playerGrid,
      autoCheck,
      campaignRun,
      autoCrossCompleted,
      puzzle,
      feedbackMessage,
      mistakes,
      hintsUsed,
      elapsedSeconds,
      triggerVictory,
    ]
  );

  const handleUndo = useCallback(() => {
    if (
      undoStack.length === 0 ||
      isSolved ||
      prestartStep !== null ||
      countdownSeconds !== null
    ) {
      return;
    }
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [...prev, cloneGrid(playerGrid)]);
    setUndoStack((prev) => prev.slice(0, -1));
    setPlayerGrid(previous);
    soundEngine.playErase();
  }, [undoStack, isSolved, prestartStep, countdownSeconds, playerGrid]);

  const handleRedo = useCallback(() => {
    if (
      redoStack.length === 0 ||
      isSolved ||
      prestartStep !== null ||
      countdownSeconds !== null
    ) {
      return;
    }
    const next = redoStack[redoStack.length - 1];
    setUndoStack((prev) => [...prev, cloneGrid(playerGrid)]);
    setRedoStack((prev) => prev.slice(0, -1));
    setPlayerGrid(next);
    soundEngine.playFill();
  }, [redoStack, isSolved, prestartStep, countdownSeconds, playerGrid]);

  const handleHint = useCallback(() => {
    if (isSolved || prestartStep !== null || countdownSeconds !== null) return;
    if (campaignRun && campaignRun.freeHints <= 0) return;
    const hint = findSmartHint(playerGrid, puzzle);
    if (!hint) return;

    const snapshotBefore = cloneGrid(playerGrid);
    const nextGrid = cloneGrid(playerGrid);
    nextGrid[hint.r][hint.c] = hint.target;

    if (autoCrossCompleted) {
      const rStatus = getLineClueStatus(nextGrid[hint.r], puzzle.rowClues[hint.r]);
      if (rStatus.lineComplete) {
        for (let c = 0; c < puzzle.size; c++) {
          if (nextGrid[hint.r][c] === 'empty') nextGrid[hint.r][c] = 'crossed';
        }
      }
      const colLine = nextGrid.map((row) => row[hint.c]);
      const cStatus = getLineClueStatus(colLine, puzzle.colClues[hint.c]);
      if (cStatus.lineComplete) {
        for (let r = 0; r < puzzle.size; r++) {
          if (nextGrid[r][hint.c] === 'empty') nextGrid[r][hint.c] = 'crossed';
        }
      }
    }

    setUndoStack((prev) => [...prev.slice(-60), snapshotBefore]);
    setRedoStack([]);
    setPlayerGrid(nextGrid);
    if (campaignRun) {
      setCampaignRun({
        ...campaignRun,
        freeHints: campaignRun.freeHints - 1,
      });
    }
    setHintCell({ r: hint.r, c: hint.c, key: Date.now() });
    setHintsUsed((prev) => prev + 1);
    setFeedbackMessage(
      hint.isCorrection
        ? `Correction L${hint.r + 1}, C${hint.c + 1}`
        : `Rune révélée L${hint.r + 1}, C${hint.c + 1}`
    );
    soundEngine.playLineComplete();
    soundEngine.vibrate(10);

    if (isPuzzleSolved(nextGrid, puzzle.rowClues, puzzle.colClues)) {
      triggerVictory(mistakes, hintsUsed + 1, elapsedSeconds);
    }
  }, [
    isSolved,
    prestartStep,
    countdownSeconds,
    playerGrid,
    puzzle,
    autoCrossCompleted,
    campaignRun,
    mistakes,
    hintsUsed,
    elapsedSeconds,
    triggerVictory,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showRulesModal || showStatsModal) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (!e.metaKey && !e.ctrlKey && e.key.toLowerCase() === 'x') {
        setActiveTool((prev) => (prev === 'fill' ? 'cross' : 'fill'));
      } else if (!e.metaKey && !e.ctrlKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        handleHint();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showRulesModal, showStatsModal, handleUndo, handleRedo, handleHint]);

  const currentBestTime =
    stats.bestTimes[`${puzzle.size}-${puzzle.difficulty}`];

  const inspectorText = useMemo(() => {
    if (!hoverInfo) {
      return null;
    }
    if (hoverInfo.dragCount > 1) {
      const axisLabel =
        hoverInfo.dragAxis === 'row'
          ? `Ligne ${hoverInfo.r + 1}`
          : hoverInfo.dragAxis === 'col'
            ? `Col. ${hoverInfo.c + 1}`
            : '';
      return `${axisLabel} · Sélection : ${hoverInfo.dragCount} cases`;
    }
    const rClue = puzzle.rowClues[hoverInfo.r].join(' ');
    const cClue = puzzle.colClues[hoverInfo.c].join(' ');
    return `L${hoverInfo.r + 1} [${rClue}] · C${hoverInfo.c + 1} [${cClue}]`;
  }, [hoverInfo, puzzle]);

  const campaignBoardFloor = campaignReward?.floor ?? campaignRun?.floor;
  const isCampaignBoss =
    campaignRun !== null &&
    campaignBoardFloor !== undefined &&
    campaignBoardFloor % 5 === 0;

  useEffect(() => {
    soundEngine.setMusicScene(isCampaignBoss ? 'boss' : 'forge');
  }, [isCampaignBoss]);

  const playSurface = (
    <div className="relative w-full flex flex-col items-center gap-2 sm:gap-3">
      <div className="w-full max-w-xl px-2">
        <div className="dwarf-stela-heading flex items-center justify-center gap-2.5 py-1.5 sm:py-2">
          <span
            aria-hidden="true"
            className="h-px flex-1 max-w-16 bg-gradient-to-r from-transparent to-[#80603A]"
          />
          <PixelSprite
            src={PIXEL_ASSETS.scroll}
            alt=""
            className="w-8 h-8 shrink-0"
          />
          <div className="text-center">
            <h1 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.14em] leading-tight text-[#FDE68A]">
              {isCampaignBoss
                ? `Boss · Étage ${campaignBoardFloor}`
                : 'Stèle de la Forge'}
            </h1>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#A7A19A]">
              {campaignRun
                ? `Expédition · étage ${
                    campaignBoardFloor ?? campaignRun.floor
                  } · ${puzzle.size} × ${puzzle.size}`
                : `Sceau runique · ${puzzle.size} × ${puzzle.size}`}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="h-px flex-1 max-w-16 bg-gradient-to-l from-transparent to-[#80603A]"
          />
        </div>
        <div
          aria-hidden="true"
          className="h-1 w-full dwarf-frieze-strip opacity-80"
        />
      </div>

      {/* Centered Obsidian Picross Grid */}
      <PicrossBoard
        size={puzzle.size}
        generationKey={puzzle.id}
        playerGrid={playerGrid}
        rowClues={puzzle.rowClues}
        colClues={puzzle.colClues}
        activeTool={activeTool}
        isSolved={isSolved}
        errorCell={errorCell}
        hintCell={hintCell}
        onApplyCells={handleApplyCells}
        onHoverChange={setHoverInfo}
      />

      {/* Active Line Inspector & Contextual Status */}
      <div className="w-full max-w-xl h-6 flex items-center justify-center text-xs text-[#94A3B8] text-center px-2 font-mono tabular-nums overflow-hidden">
        {feedbackMessage ? (
          <span className="font-bold text-[#FDE68A] truncate block max-w-full">
            {feedbackMessage}
          </span>
        ) : isSolved ? (
          <button
            type="button"
            onClick={() => setShowVictoryModal(true)}
            className="font-bold text-[#34D399] hover:underline underline-offset-4 truncate max-w-full"
          >
            Forgée en {formatDuration(elapsedSeconds)} — Ouvrir le coffre
          </button>
        ) : (
          inspectorText && (
            <span className="truncate block max-w-full">{inspectorText}</span>
          )
        )}
      </div>
      {(prestartStep === 'choice' || countdownSeconds !== null) && (
        <div
          role="group"
          aria-label="Préparation de la grille"
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-[#0B0E14]/75 p-4 text-center backdrop-blur-md"
        >
          {prestartStep === 'choice' && (
            <>
              <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#C49A52]">
                Choisis ton départ
              </span>
              <span className="max-w-xs text-sm text-[#E8DFC9]">
                Avec aide, une ligne et une colonne seront révélées avant la
                forge.
              </span>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={startWithHint}
                  className="min-h-11 px-4 font-bold text-[#1A1208] nine-slice-btn-gold"
                >
                  Avec aide
                </button>
                <button
                  type="button"
                  onClick={startWithoutHint}
                  className="min-h-11 px-4 font-bold text-[#E8DFC9] nine-slice-btn-iron"
                >
                  Sans aide
                </button>
              </div>
            </>
          )}
          {prestartStep === null && countdownSeconds !== null && (
            <>
              <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#C49A52]">
                La grille commence dans
              </span>
              <span
                role="timer"
                aria-live="polite"
                aria-label={`Départ dans ${countdownSeconds} secondes`}
                className="font-display text-7xl font-bold leading-none text-[#FDE68A]"
              >
                {countdownSeconds}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#CBD5E1]">
                Prépare ta pioche
              </span>
            </>
          )}
        </div>
      )}
      {prestartStep === 'revealing' &&
        selectedHintRow !== null &&
        selectedHintColumn !== null && (
          <div className="w-full max-w-xl flex flex-col items-center gap-1 px-2 text-center">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#C49A52]">
              Parcours de la{' '}
              {hintRevealIndex < puzzle.size ? 'colonne' : 'ligne'} en cours
            </span>
            <span className="font-mono text-xs text-[#E8DFC9]">
              Colonne {selectedHintColumn + 1} · Ligne {selectedHintRow + 1}
            </span>
            <div
              role="progressbar"
              aria-label="Révélation des lignes aidées"
              aria-valuemin={0}
              aria-valuemax={hintRevealPath.length}
              aria-valuenow={hintRevealIndex}
              className="h-1 w-32 overflow-hidden bg-[#1A2233]"
            >
              <div
                className="h-full bg-[#F59E0B] transition-[width] duration-100"
                style={{
                  width: `${
                    (hintRevealIndex / Math.max(hintRevealPath.length, 1)) *
                    100
                  }%`,
                }}
              />
            </div>
          </div>
        )}
    </div>
  );

  const campaignPanel = (
    <CampaignPanel
      profile={campaignProfile}
      run={campaignRun}
      onStartRun={handleStartExpedition}
      onContinueRun={handleContinueExpedition}
      onAbandonRun={handleAbandonExpedition}
      onSelectClass={handleSelectCampaignClass}
      onBuyBoost={handleBuyCampaignBoost}
      onBuyRelic={handleBuyCampaignRelic}
      onEquipRelic={handleEquipCampaignRelic}
    />
  );

  const gameControlDock = (
    <div className="w-full max-w-md mx-auto flex items-center gap-1.5">
      <div
        className="grid grid-cols-2 gap-1.5 shrink-0"
        role="group"
        aria-label="Outil de jeu actif"
      >
        <button
          type="button"
          onClick={() => setActiveTool('fill')}
          aria-label="Remplir"
          aria-pressed={activeTool === 'fill'}
          title="Remplir"
          className={`relative min-w-[48px] min-h-[46px] inline-flex items-center justify-center transition-all active:translate-y-[1px] ${
            activeTool === 'fill'
              ? 'nine-slice-btn-active'
              : 'nine-slice-btn-iron opacity-75 hover:opacity-100'
          }`}
        >
          <PixelSprite
            src={PIXEL_ASSETS.pickaxe}
            alt=""
            className="dwarf-icon-sprite w-8 h-8"
          />
        </button>
        <button
          type="button"
          onClick={() => setActiveTool('cross')}
          aria-label="Barrer"
          aria-pressed={activeTool === 'cross'}
          title="Barrer"
          className={`relative min-w-[48px] min-h-[46px] inline-flex items-center justify-center transition-all active:translate-y-[1px] ${
            activeTool === 'cross'
              ? 'nine-slice-btn-active'
              : 'nine-slice-btn-iron opacity-75 hover:opacity-100'
          }`}
        >
          <PixelCrossToolIcon className="w-6 h-6 shrink-0" />
        </button>
      </div>

      <span aria-hidden="true" className="w-0.5 h-7 bg-[#3A4763]/70 shrink-0" />

      <div className="grid grid-cols-4 gap-1.5 flex-1">
        <button
          type="button"
          onClick={handleUndo}
          disabled={
            undoStack.length === 0 ||
            isSolved ||
            prestartStep !== null ||
            countdownSeconds !== null
          }
          aria-label="Annuler"
          title="Annuler"
          className="relative min-h-[46px] flex items-center justify-center nine-slice-btn-iron hover:brightness-110 active:translate-y-[1px] disabled:opacity-35 transition-all"
        >
          <PixelUndoToolIcon className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={handleRedo}
          disabled={
            redoStack.length === 0 ||
            isSolved ||
            prestartStep !== null ||
            countdownSeconds !== null
          }
          aria-label="Rétablir"
          title="Rétablir"
          className="relative min-h-[46px] flex items-center justify-center nine-slice-btn-iron hover:brightness-110 active:translate-y-[1px] disabled:opacity-35 transition-all"
        >
          <PixelRedoToolIcon className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={handleHint}
          disabled={
            isSolved ||
            prestartStep !== null ||
            countdownSeconds !== null ||
            (campaignRun !== null && campaignRun.freeHints <= 0)
          }
          aria-label="Indice"
          title={
            campaignRun ? `Indice · ${campaignRun.freeHints} disponible(s)` : 'Indice'
          }
          className="relative min-h-[46px] flex items-center justify-center nine-slice-btn-iron hover:brightness-110 active:translate-y-[1px] disabled:opacity-35 transition-all"
        >
          <PixelSprite
            src={PIXEL_ASSETS.scroll}
            alt=""
            className="dwarf-icon-sprite w-8 h-8"
          />
        </button>
        <button
          type="button"
          onClick={handleRestartCurrent}
          disabled={prestartStep !== null || countdownSeconds !== null}
          aria-label="Vider la grille"
          title="Vider la grille"
          className="relative min-h-[46px] flex items-center justify-center nine-slice-btn-iron hover:brightness-110 active:translate-y-[1px] transition-all"
        >
          <PixelSprite
            src={PIXEL_ASSETS.quest}
            alt=""
            className="dwarf-icon-sprite w-8 h-8"
          />
        </button>
      </div>
    </div>
  );

  return (
    <div className="dwarf-app-shell min-h-screen flex flex-col text-[#F1F5F9]">
      {/* Fixed App Header */}
      <header className="dwarf-app-header fixed top-0 left-0 right-0 z-40 bg-[#121722]/95 backdrop-blur-md flex flex-col">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-8 flex-1 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              enterPlayTab();
            }}
            aria-label="Kurogrid — Picross nain"
            className="group flex items-center gap-2.5 shrink-0"
          >
            <span className="dwarf-brand-mark w-10 h-10 shrink-0">
              <PixelSprite
                src={PIXEL_ASSETS.crest}
                alt=""
                className="w-full h-full scale-110 transition-transform duration-200 group-hover:scale-125"
              />
            </span>
            <span className="flex flex-col gap-1">
              <span className="dwarf-wordmark inline-flex items-baseline gap-1 font-display text-lg sm:text-xl font-bold leading-none whitespace-nowrap">
                Kurogrid
                <span className="font-mono text-[8px] sm:text-[9px] font-medium tracking-normal text-[#C49A52]">
                  v{__APP_VERSION__}
                </span>
              </span>
              <span className="dwarf-brand-subtitle font-mono text-[8px] sm:text-[9px] uppercase leading-none whitespace-nowrap">
                Picross nain
              </span>
            </span>
          </a>

          <nav
            aria-label="Navigation principale"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#CBD5E1]"
          >
            <button
              type="button"
              onClick={() => setShowStatsModal(true)}
              className="hover:text-[#FDE68A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Annales
            </button>
            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="hover:text-[#FDE68A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Grimoire
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className="hover:text-[#FDE68A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {soundEnabled ? 'Son : Oui' : 'Son : Non'}
            </button>
          </nav>

          <div
            aria-label="Chronomètre et cœurs"
            className="flex flex-col items-end justify-center font-mono tabular-nums leading-tight whitespace-nowrap shrink-0"
          >
            <span className="text-base sm:text-lg font-bold text-[#FDE68A]">
              {formatDuration(elapsedSeconds)}
            </span>
            <div className="flex items-center gap-1" role="img" aria-label={`${campaignRun ? campaignRun.hearts : normalHearts} cœurs restants`}>
              {Array.from({ length: campaignRun?.maxHearts ?? 3 }, (_, index) => (
                <span key={index} aria-hidden="true" className={`text-base leading-none ${index < (campaignRun?.hearts ?? normalHearts) ? 'text-[#F87171]' : 'text-[#64748B]'}`}>
                  {index < (campaignRun?.hearts ?? normalHearts) ? '♥' : '♡'}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-1.5 w-full dwarf-frieze-strip shrink-0"
        />
      </header>

      {/* Mobile Tabbed App Screens (< lg) */}
      <main
        className={`flex-1 lg:hidden w-full max-w-lg mx-auto ${
          mobileTab === 'play' ? 'pb-48 flex flex-col' : 'pb-32'
        }`}
      >
        {mobileTab === 'play' && (
          <div className="my-auto w-full dwarf-page-enter">{playSurface}</div>
        )}

        {mobileTab === 'new' && (
          <div className="px-4 pt-4 space-y-4 dwarf-page-enter">
            <div>
              <h1 className="text-2xl font-bold text-[#FDE68A]">
                Grande Forge
              </h1>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Choisissez le format de la galerie et votre rang.
              </p>
            </div>
            <GeneratorPanel
              selectedSize={draftSize}
              selectedDifficulty={draftDifficulty}
              onSelectSize={setDraftSize}
              onSelectDifficulty={setDraftDifficulty}
              onGenerate={() => startNewPuzzle(draftSize, draftDifficulty)}
            />
          </div>
        )}

        {mobileTab === 'campaign' && (
          <div className="px-4 pt-4 space-y-4 dwarf-page-enter">
            <h1 className="text-2xl font-bold text-[#FDE68A]">
              Expédition du Mont
            </h1>
            {campaignPanel}
          </div>
        )}

        {mobileTab === 'stats' && (
          <div className="px-4 pt-4 space-y-4 dwarf-page-enter">
            <h1 className="text-2xl font-bold text-[#FDE68A]">
              Annales des Nains
            </h1>
            <StatsPanel
              stats={stats}
              onResetStats={() => setStats(resetStats())}
            />
          </div>
        )}

        {mobileTab === 'settings' && (
          <div className="px-4 pt-4 space-y-4 dwarf-page-enter">
            <h1 className="text-2xl font-bold text-[#FDE68A]">
              Codex & Règles
            </h1>
            <SettingsRulesPanel
              autoCheck={autoCheck}
              autoCrossCompleted={autoCrossCompleted}
              soundEnabled={soundEnabled}
              musicEnabled={musicEnabled}
              musicVolume={musicVolume}
              onToggleAutoCheck={() => setAutoCheck((prev) => !prev)}
              onToggleAutoCross={() => setAutoCrossCompleted((prev) => !prev)}
              onToggleSound={toggleSound}
              onToggleMusic={toggleMusic}
              onMusicVolumeChange={setMusicVolume}
            />
          </div>
        )}
      </main>

      {/* Desktop 2-Column App Workspace (lg+) */}
      <main className="hidden lg:grid flex-1 max-w-6xl w-full mx-auto px-6 py-4 grid-cols-[1fr_340px] items-start gap-6">
        <section
          aria-label="Plateau de jeu"
          className="flex flex-col items-center justify-between gap-4 min-h-[calc(100vh-6rem)]"
        >
          <div className="flex-1 w-full flex flex-col items-center">
            <div className="my-auto w-full">{playSurface}</div>
          </div>
          <div className="sticky bottom-4 z-30 w-full flex justify-center pt-1">
            {gameControlDock}
          </div>
        </section>

        <aside
          aria-label="Expédition, générateur et préférences"
          className="relative p-3 pt-4 space-y-5 nine-slice-panel max-h-[calc(100vh-6rem)] overflow-y-auto"
        >
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-2 dwarf-frieze-strip"
          />
          {campaignPanel}
          <div aria-hidden="true" className="border-t border-[#64748B]/25" />
          <GeneratorPanel
            compact
            selectedSize={draftSize}
            selectedDifficulty={draftDifficulty}
            onSelectSize={(s) => {
              setDraftSize(s);
              startNewPuzzle(s, draftDifficulty);
            }}
            onSelectDifficulty={(d) => {
              setDraftDifficulty(d);
              startNewPuzzle(draftSize, d);
            }}
            onGenerate={() => startNewPuzzle(draftSize, draftDifficulty)}
          />

          <div className="pt-2 space-y-2">
            <h2 className="text-xs font-semibold text-[#94A3B8]">
              Assistance de forge
            </h2>
            <button
              type="button"
              onClick={() => setAutoCheck((prev) => !prev)}
              aria-pressed={autoCheck}
              className={`relative w-full py-1.5 px-2.5 flex items-center justify-between text-xs font-medium transition-colors ${
                autoCheck
                  ? 'nine-slice-btn-active'
                  : 'nine-slice-btn-iron opacity-85 hover:opacity-100'
              }`}
            >
              <span className="flex items-center gap-2 text-[#CBD5E1]">
                <span className="w-6 h-6 overflow-hidden bg-[#10141D] shrink-0">
                  <PixelSprite
                    src={PIXEL_ASSETS.shield}
                    alt=""
                    className="w-full h-full scale-110"
                  />
                </span>
                Bouclier du clan
              </span>
              <span
                className={
                  autoCheck ? 'font-bold text-[#FBBF24]' : 'text-[#64748B]'
                }
              >
                {autoCheck ? 'Oui' : 'Libre'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setAutoCrossCompleted((prev) => !prev)}
              aria-pressed={autoCrossCompleted}
              className={`relative w-full py-1.5 px-2.5 flex items-center justify-between text-xs font-medium transition-colors ${
                autoCrossCompleted
                  ? 'nine-slice-btn-active'
                  : 'nine-slice-btn-iron opacity-85 hover:opacity-100'
              }`}
            >
              <span className="flex items-center gap-2 text-[#CBD5E1]">
                <span className="w-6 h-6 overflow-hidden bg-[#10141D] shrink-0">
                  <PixelSprite
                    src={PIXEL_ASSETS.scroll}
                    alt=""
                    className="w-full h-full scale-110"
                  />
                </span>
                Burin auto
              </span>
              <span
                className={
                  autoCrossCompleted
                    ? 'font-bold text-[#FBBF24]'
                    : 'text-[#64748B]'
                }
              >
                {autoCrossCompleted ? 'Oui' : 'Non'}
              </span>
            </button>
          </div>
        </aside>
      </main>

      {/* Fixed Mobile Bottom Dock: Icon-Only Game Controls + Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none">
        {mobileTab === 'play' && (
          <div className="px-2 pb-2 pointer-events-auto">
            {gameControlDock}
          </div>
        )}
        <nav
          aria-label="Navigation mobile"
          className="bg-[#101520]/95 backdrop-blur-md pointer-events-auto pb-safe"
        >
          <div
            aria-hidden="true"
            className="h-1.5 w-full dwarf-frieze-strip"
          />
          <div className="max-w-lg mx-auto grid grid-cols-5 items-center h-16 px-1.5 gap-1">
          <button
            type="button"
            onClick={enterPlayTab}
            className={`relative min-h-[50px] flex flex-col items-center justify-center transition-all ${
              mobileTab === 'play'
                ? 'text-[#FBBF24] nine-slice-tab-active'
                : 'text-[#94A3B8] opacity-75 hover:opacity-100 active:bg-[#1A2233]'
            }`}
          >
            <PixelSprite
              src={PIXEL_ASSETS.dungeon}
              alt=""
              className="dwarf-icon-sprite w-7 h-7"
            />
            <span className="text-[11px] font-bold mt-0.5 tracking-tight whitespace-nowrap">
              Jouer
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('new')}
            className={`relative min-h-[50px] flex flex-col items-center justify-center transition-all ${
              mobileTab === 'new'
                ? 'text-[#FBBF24] nine-slice-tab-active'
                : 'text-[#94A3B8] opacity-75 hover:opacity-100 active:bg-[#1A2233]'
            }`}
          >
            <PixelSprite
              src={PIXEL_ASSETS.quest}
              alt=""
              className="dwarf-icon-sprite w-7 h-7"
            />
            <span className="text-[11px] font-bold mt-0.5 tracking-tight whitespace-nowrap">
              Forger
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('campaign')}
            className={`relative min-h-[50px] flex flex-col items-center justify-center transition-all ${
              mobileTab === 'campaign'
                ? 'text-[#FBBF24] nine-slice-tab-active'
                : 'text-[#94A3B8] opacity-75 hover:opacity-100 active:bg-[#1A2233]'
            }`}
          >
            <PixelSprite
              src={PIXEL_ASSETS.citadel}
              alt=""
              className="dwarf-icon-sprite w-7 h-7"
            />
            <span className="text-[11px] font-bold mt-0.5 tracking-tight whitespace-nowrap">
              Expédition
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('stats')}
            className={`relative min-h-[50px] flex flex-col items-center justify-center transition-all ${
              mobileTab === 'stats'
                ? 'text-[#FBBF24] nine-slice-tab-active'
                : 'text-[#94A3B8] opacity-75 hover:opacity-100 active:bg-[#1A2233]'
            }`}
          >
            <PixelSprite
              src={PIXEL_ASSETS.trophy}
              alt=""
              className="dwarf-icon-sprite w-7 h-7"
            />
            <span className="text-[11px] font-bold mt-0.5 tracking-tight whitespace-nowrap">
              Annales
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('settings')}
            className={`relative min-h-[50px] flex flex-col items-center justify-center transition-all ${
              mobileTab === 'settings'
                ? 'text-[#FBBF24] nine-slice-tab-active'
                : 'text-[#94A3B8] opacity-75 hover:opacity-100 active:bg-[#1A2233]'
            }`}
          >
            <PixelSprite
              src={PIXEL_ASSETS.scroll}
              alt=""
              className="dwarf-icon-sprite w-7 h-7"
            />
            <span className="text-[11px] font-bold mt-0.5 tracking-tight whitespace-nowrap">
              Codex
            </span>
          </button>
          </div>
        </nav>
      </div>

      {waitingServiceWorker && (
        <div
          className="dwarf-pwa-update-banner p-3 sm:p-4 nine-slice-panel"
          role="region"
          aria-label="Mise à jour de Kurogrid"
          aria-live="polite"
        >
          <div className="flex items-start gap-3">
            <PixelSprite
              src={PIXEL_ASSETS.scroll}
              alt=""
              className="dwarf-icon-sprite w-8 h-8 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#FDE68A]">
                Une mise à jour est prête
              </p>
              <p className="mt-1 text-xs text-[#CBD5E1]">
                Le rechargement réinitialisera la grille en cours.
              </p>
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={dismissPwaUpdate}
              className="min-h-11 px-3 text-xs font-semibold text-[#CBD5E1] hover:text-white"
            >
              Plus tard
            </button>
            <button
              type="button"
              onClick={applyPwaUpdate}
              className="min-h-11 px-4 text-xs font-bold text-[#1A1208] nine-slice-btn-gold"
            >
              Recharger
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showVictoryModal && (
        <VictoryModal
          puzzle={puzzle}
          elapsedSeconds={elapsedSeconds}
          mistakes={mistakes}
          hintsUsed={hintsUsed}
          bestTimeForCategory={currentBestTime}
          campaignReward={campaignReward}
          replayLabel={campaignRun ? 'Retour à la carte' : 'Rejouer'}
          nextLabel={campaignRun ? 'Boutique & suite' : 'Suivante'}
          onReplaySame={
            campaignRun
              ? () => {
                  setShowVictoryModal(false);
                  setMobileTab('campaign');
                }
              : handleRestartCurrent
          }
          onNewPuzzle={() => {
            if (campaignRun) {
              setShowVictoryModal(false);
              setMobileTab('campaign');
            } else {
              startNewPuzzle(size, difficulty);
            }
          }}
          onCloseInspect={() => setShowVictoryModal(false)}
        />
      )}

      {normalDefeated && !campaignRun && (
        <div className="dwarf-modal-enter fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4" role="dialog" aria-modal="true" aria-labelledby="normal-defeat-title">
          <div className="max-w-sm w-full p-5 text-center nine-slice-panel">
            <PixelSprite src={PIXEL_ASSETS.dragon} alt="Dragon" className="mx-auto mb-3 w-16 h-16" />
            <h2 id="normal-defeat-title" className="font-display text-xl font-bold text-[#FCA5A5]">Plus de cœurs !</h2>
            <p className="mt-2 text-sm text-[#CBD5E1]">Les trois erreurs ont épuisé vos forces. Recommencez cette grille pour retenter votre chance.</p>
            <button type="button" onClick={handleRestartCurrent} className="mt-5 min-h-11 w-full px-3 text-sm font-bold text-[#451A03] nine-slice-btn-gold">Recommencer</button>
          </div>
        </div>
      )}

      {runFailed && failedFloor !== null && (
        <RunDefeatModal
          floor={failedFloor}
          onReturn={() => {
            setRunFailed(false);
            setMobileTab('campaign');
          }}
          onRestart={handleStartExpedition}
        />
      )}

      {showRulesModal && (
        <RulesModal onClose={() => setShowRulesModal(false)} />
      )}

      {showStatsModal && (
        <StatsModal
          stats={stats}
          onResetStats={() => setStats(resetStats())}
          onClose={() => setShowStatsModal(false)}
        />
      )}
    </div>
  );
}
