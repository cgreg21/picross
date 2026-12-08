import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveTool,
  HoverInspection,
  PicrossBoard,
} from './components/PicrossBoard';
import {
  RulesModal,
  StatsModal,
  VictoryModal,
  formatDuration,
} from './components/GameModals';
import {
  GeneratorPanel,
  PIXEL_ASSETS,
  PixelSprite,
  SettingsRulesPanel,
  StatsPanel,
} from './components/AppPanels';
import {
  PixelBulbToolIcon,
  PixelCodexTabIcon,
  PixelCrossToolIcon,
  PixelCrownTabIcon,
  PixelFillToolIcon,
  PixelForgeTabIcon,
  PixelGridTabIcon,
  PixelRedoToolIcon,
  PixelResetToolIcon,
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
  PlayerStats,
  loadPreferences,
  loadStats,
  recordSolvedPuzzle,
  resetStats,
  savePreferences,
} from './utils/storage';

type MobileTab = 'play' | 'new' | 'stats' | 'settings';

function createEmptyGrid(size: GridSize): CellState[][] {
  return Array.from({ length: size }, () => Array<CellState>(size).fill('empty'));
}

function cloneGrid(grid: CellState[][]): CellState[][] {
  return grid.map((row) => row.slice());
}

export default function App() {
  const initialPrefs = useMemo(() => loadPreferences(), []);

  const [size, setSize] = useState<GridSize>(initialPrefs.size);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialPrefs.difficulty);
  const [draftSize, setDraftSize] = useState<GridSize>(initialPrefs.size);
  const [draftDifficulty, setDraftDifficulty] = useState<Difficulty>(
    initialPrefs.difficulty
  );

  const [autoCheck, setAutoCheck] = useState<boolean>(initialPrefs.autoCheck);
  const [autoCrossCompleted, setAutoCrossCompleted] = useState<boolean>(
    initialPrefs.autoCrossCompleted
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    initialPrefs.soundEnabled
  );

  const [puzzle, setPuzzle] = useState<PicrossPuzzle>(() =>
    generatePicrossPuzzle(initialPrefs.size, initialPrefs.difficulty)
  );
  const [playerGrid, setPlayerGrid] = useState<CellState[][]>(() =>
    createEmptyGrid(initialPrefs.size)
  );
  const [undoStack, setUndoStack] = useState<CellState[][][]>([]);
  const [redoStack, setRedoStack] = useState<CellState[][][]>([]);

  const [mobileTab, setMobileTab] = useState<MobileTab>('play');
  const [activeTool, setActiveTool] = useState<ActiveTool>('fill');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [mistakes, setMistakes] = useState<number>(0);
  const [hintsUsed, setHintsUsed] = useState<number>(0);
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

  const victoryTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    soundEngine.enabled = soundEnabled;
    savePreferences({
      size,
      difficulty,
      autoCheck,
      autoCrossCompleted,
      soundEnabled,
    });
  }, [size, difficulty, autoCheck, autoCrossCompleted, soundEnabled]);

  useEffect(() => {
    if (
      isSolved ||
      showRulesModal ||
      showStatsModal ||
      mobileTab !== 'play'
    ) {
      return;
    }
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isSolved, showRulesModal, showStatsModal, mobileTab]);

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
    (nextSize: GridSize, nextDiff: Difficulty) => {
      if (victoryTimeoutRef.current) {
        window.clearTimeout(victoryTimeoutRef.current);
      }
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
      setMistakes(0);
      setHintsUsed(0);
      setIsSolved(false);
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
    setMistakes(0);
    setHintsUsed(0);
    setIsSolved(false);
    setShowVictoryModal(false);
    setErrorCell(null);
    setHintCell(null);
    setFeedbackMessage('Stèle réinitialisée.');
  }, [puzzle.size]);

  const triggerVictory = useCallback(
    (finalMistakes: number, finalHints: number, finalSeconds: number) => {
      setIsSolved(true);
      soundEngine.playVictory();
      soundEngine.vibrate([15, 40, 25]);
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
      }, 280);
    },
    [puzzle.id, puzzle.size, puzzle.difficulty]
  );

  const handleApplyCells = useCallback(
    (
      updates: Array<{ r: number; c: number; next: CellState }>,
      isDragStart: boolean
    ) => {
      if (isSolved || updates.length === 0) return;

      const snapshotBefore = cloneGrid(playerGrid);
      const nextGrid = cloneGrid(playerGrid);
      let anyChanged = false;
      let newMistakes = 0;
      let playedSound: 'fill' | 'cross' | 'erase' | 'error' | null = null;
      const touchedRows = new Set<number>();
      const touchedCols = new Set<number>();

      for (const { r, c, next } of updates) {
        if (nextGrid[r][c] === next) continue;

        if (autoCheck && next === 'filled' && !puzzle.solution[r][c]) {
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
      } else if (completedRowIdx !== null) {
        setFeedbackMessage(`Ligne ${completedRowIdx + 1} forgée.`);
      } else if (completedColIdx !== null) {
        setFeedbackMessage(`Colonne ${completedColIdx + 1} forgée.`);
      } else if (feedbackMessage) {
        setFeedbackMessage(null);
      }

      setPlayerGrid(nextGrid);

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

      if (isPuzzleSolved(nextGrid, puzzle.rowClues, puzzle.colClues)) {
        triggerVictory(mistakes + newMistakes, hintsUsed, elapsedSeconds);
      }
    },
    [
      isSolved,
      playerGrid,
      autoCheck,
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
    if (undoStack.length === 0 || isSolved) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [...prev, cloneGrid(playerGrid)]);
    setUndoStack((prev) => prev.slice(0, -1));
    setPlayerGrid(previous);
    soundEngine.playErase();
  }, [undoStack, isSolved, playerGrid]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0 || isSolved) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((prev) => [...prev, cloneGrid(playerGrid)]);
    setRedoStack((prev) => prev.slice(0, -1));
    setPlayerGrid(next);
    soundEngine.playFill();
  }, [redoStack, isSolved, playerGrid]);

  const handleHint = useCallback(() => {
    if (isSolved) return;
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
    playerGrid,
    puzzle,
    autoCrossCompleted,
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

  const playSurface = (
    <div className="w-full flex flex-col items-center gap-2 sm:gap-3">
      {/* Centered Obsidian Picross Grid */}
      <PicrossBoard
        size={puzzle.size}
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
    </div>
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
          <PixelFillToolIcon className="w-6 h-6 shrink-0" />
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
          disabled={undoStack.length === 0 || isSolved}
          aria-label="Annuler"
          title="Annuler"
          className="relative min-h-[46px] flex items-center justify-center nine-slice-btn-iron hover:brightness-110 active:translate-y-[1px] disabled:opacity-35 transition-all"
        >
          <PixelUndoToolIcon className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={handleRedo}
          disabled={redoStack.length === 0 || isSolved}
          aria-label="Rétablir"
          title="Rétablir"
          className="relative min-h-[46px] flex items-center justify-center nine-slice-btn-iron hover:brightness-110 active:translate-y-[1px] disabled:opacity-35 transition-all"
        >
          <PixelRedoToolIcon className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={handleHint}
          disabled={isSolved}
          aria-label="Indice"
          title="Indice"
          className="relative min-h-[46px] flex items-center justify-center nine-slice-btn-iron hover:brightness-110 active:translate-y-[1px] disabled:opacity-35 transition-all"
        >
          <PixelBulbToolIcon className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={handleRestartCurrent}
          aria-label="Vider la grille"
          title="Vider la grille"
          className="relative min-h-[46px] flex items-center justify-center nine-slice-btn-iron hover:brightness-110 active:translate-y-[1px] transition-all"
        >
          <PixelResetToolIcon className="w-6 h-6" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col pt-14 sm:pt-16 text-[#F1F5F9]">
      {/* Fixed App Header */}
      <header className="fixed top-0 left-0 right-0 z-40 h-14 sm:h-16 bg-[#121722]/95 backdrop-blur-md flex flex-col">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-8 flex-1 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 overflow-hidden bg-[#0B0E14] shrink-0">
              <PixelSprite
                src={PIXEL_ASSETS.crest}
                alt="Blason des Nains"
                className="w-full h-full scale-105"
              />
            </div>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setMobileTab('play');
              }}
              className="font-display text-xl font-bold tracking-wide text-[#FDE68A] whitespace-nowrap"
            >
              Kurogrid
            </a>
          </div>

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
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="hover:text-[#FDE68A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {soundEnabled ? 'Son : Oui' : 'Son : Non'}
            </button>
          </nav>

          <div
            aria-label="Chronomètre et erreurs"
            className="flex flex-col items-end justify-center font-mono tabular-nums leading-tight whitespace-nowrap shrink-0"
          >
            <span className="text-base sm:text-lg font-bold text-[#FDE68A]">
              {formatDuration(elapsedSeconds)}
            </span>
            <span
              className={`text-[11px] sm:text-xs ${
                mistakes > 0
                  ? 'font-bold text-[#F87171]'
                  : 'text-[#94A3B8]'
              }`}
            >
              {mistakes} {mistakes > 1 ? 'erreurs' : 'erreur'}
            </span>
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
          mobileTab === 'play' ? 'pb-36 flex flex-col' : 'pb-20'
        }`}
      >
        {mobileTab === 'play' && <div className="my-auto w-full">{playSurface}</div>}

        {mobileTab === 'new' && (
          <div className="px-4 pt-4 space-y-4">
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

        {mobileTab === 'stats' && (
          <div className="px-4 pt-4 space-y-4">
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
          <div className="px-4 pt-4 space-y-4">
            <h1 className="text-2xl font-bold text-[#FDE68A]">
              Codex & Règles
            </h1>
            <SettingsRulesPanel
              autoCheck={autoCheck}
              autoCrossCompleted={autoCrossCompleted}
              soundEnabled={soundEnabled}
              onToggleAutoCheck={() => setAutoCheck((prev) => !prev)}
              onToggleAutoCross={() => setAutoCrossCompleted((prev) => !prev)}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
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
          aria-label="Générateur et préférences"
          className="relative p-3 pt-4 space-y-5 nine-slice-panel overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-2 dwarf-frieze-strip"
          />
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
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe pointer-events-none">
        {mobileTab === 'play' && (
          <div className="px-2 pb-2 pointer-events-auto">
            {gameControlDock}
          </div>
        )}
        <nav
          aria-label="Navigation mobile"
          className="bg-[#101520]/95 backdrop-blur-md pointer-events-auto"
        >
          <div
            aria-hidden="true"
            className="h-1.5 w-full dwarf-frieze-strip"
          />
          <div className="max-w-lg mx-auto grid grid-cols-4 items-center h-16 px-1.5 gap-1">
          <button
            type="button"
            onClick={() => setMobileTab('play')}
            className={`relative min-h-[50px] flex flex-col items-center justify-center transition-all ${
              mobileTab === 'play'
                ? 'text-[#FBBF24] nine-slice-tab-active'
                : 'text-[#94A3B8] opacity-75 hover:opacity-100 active:bg-[#1A2233]'
            }`}
          >
            <PixelGridTabIcon className="w-6 h-6" />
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
            <PixelForgeTabIcon className="w-6 h-6" />
            <span className="text-[11px] font-bold mt-0.5 tracking-tight whitespace-nowrap">
              Forger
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
            <PixelCrownTabIcon className="w-6 h-6" />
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
            <PixelCodexTabIcon className="w-6 h-6" />
            <span className="text-[11px] font-bold mt-0.5 tracking-tight whitespace-nowrap">
              Codex
            </span>
          </button>
          </div>
        </nav>
      </div>

      {/* Modals */}
      {showVictoryModal && (
        <VictoryModal
          puzzle={puzzle}
          elapsedSeconds={elapsedSeconds}
          mistakes={mistakes}
          hintsUsed={hintsUsed}
          bestTimeForCategory={currentBestTime}
          onReplaySame={handleRestartCurrent}
          onNewPuzzle={() => startNewPuzzle(size, difficulty)}
          onCloseInspect={() => setShowVictoryModal(false)}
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
