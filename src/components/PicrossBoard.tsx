import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CellState, GridSize, getLineClueStatus } from '../utils/picross';
import crossedCellSprite from '../assets/images/picross-cell-cross.png';
import crossedErrorCellSprite from '../assets/images/picross-cell-cross-error.png';
import filledCellSprite from '../assets/images/picross-cell-filled.png';
import solvedCellSprite from '../assets/images/picross-cell-filled-solved.png';

export type ActiveTool = 'fill' | 'cross';

export interface HoverInspection {
  r: number;
  c: number;
  dragCount: number;
  dragAxis: 'none' | 'row' | 'col';
}

interface PicrossBoardProps {
  size: GridSize;
  generationKey: string;
  playerGrid: CellState[][];
  rowClues: number[][];
  colClues: number[][];
  activeTool: ActiveTool;
  isSolved: boolean;
  errorCell: { r: number; c: number; key: number } | null;
  hintCell: { r: number; c: number; key: number } | null;
  onApplyCells: (
    updates: Array<{ r: number; c: number; next: CellState }>,
    isDragStart: boolean
  ) => void;
  onHoverChange?: (info: HoverInspection | null) => void;
}

type DragAxis = 'none' | 'row' | 'col';

interface DragSession {
  active: boolean;
  pointerId: number | null;
  isTouch: boolean;
  targetState: CellState;
  fromState: CellState;
  anchorR: number;
  anchorC: number;
  lastR: number;
  lastC: number;
  axis: DragAxis;
  visited: Set<string>;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

interface PulseRing {
  r: number;
  c: number;
  startTime: number;
  duration: number;
  color: string;
}

const GRID_SIZE_LIMITS: Record<
  GridSize,
  { mobile: number; tablet: number; desktop: number }
> = {
  5: { mobile: 230, tablet: 260, desktop: 260 },
  10: { mobile: 260, tablet: 360, desktop: 360 },
  15: { mobile: 285, tablet: 420, desktop: 420 },
  20: { mobile: 300, tablet: 460, desktop: 520 },
};

const getMaxGridSize = (size: GridSize, viewportWidth: number) => {
  const limits = GRID_SIZE_LIMITS[size];
  if (viewportWidth < 640) return limits.mobile;
  return viewportWidth < 1024 ? limits.tablet : limits.desktop;
};

const FILL_PARTICLE_COLORS = [
  '#FFFBEB',
  '#FDE68A',
  '#FBBF24',
  '#F59E0B',
  '#FFFFFF',
];

const ERROR_PARTICLE_COLORS = ['#FECACA', '#F87171', '#EF4444'];
const SOLVED_PARTICLE_COLORS = ['#D1FAE5', '#6EE7B7', '#34D399', '#FDE68A'];

const CROSS_RECTS: Array<[number, number, number, number]> = [
  [2, 2, 3, 2],
  [11, 2, 3, 2],
  [4, 4, 2, 2],
  [10, 4, 2, 2],
  [6, 6, 4, 4],
  [4, 10, 2, 2],
  [10, 10, 2, 2],
  [2, 12, 3, 2],
  [11, 12, 3, 2],
];

const CROSS_RIVET_POINTS: Array<[number, number]> = [
  [3, 3],
  [13, 3],
  [3, 13],
  [13, 13],
];

const FILLED_RUNE_RECTS: Array<[number, number, number, number]> = [
  [7, 1, 2, 2],
  [5, 3, 6, 2],
  [3, 5, 10, 2],
  [5, 7, 6, 2],
  [7, 9, 2, 2],
  [7, 11, 2, 4],
  [5, 14, 6, 2],
];

type CellSpriteKey = 'filled' | 'filledSolved' | 'crossed' | 'crossedError';

const CELL_SPRITE_SOURCES: Record<CellSpriteKey, string> = {
  filled: filledCellSprite,
  filledSolved: solvedCellSprite,
  crossed: crossedCellSprite,
  crossedError: crossedErrorCellSprite,
};

const MAX_PARTICLES = 280;
const GENERATION_ANIMATION_DURATION = 780;
const VICTORY_ANIMATION_DURATION = 1300;

export const PicrossBoard: React.FC<PicrossBoardProps> = ({
  size,
  generationKey,
  playerGrid,
  rowClues,
  colClues,
  activeTool,
  isSolved,
  errorCell,
  hintCell,
  onApplyCells,
  onHoverChange,
}) => {
  const [hovered, setHovered] = useState<{ r: number; c: number } | null>(null);
  const [keyboardFocused, setKeyboardFocused] = useState<boolean>(false);
  const [dragCount, setDragCount] = useState<number>(0);
  const [dragAxis, setDragAxis] = useState<DragAxis>('none');

  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const rowClueBedRef = useRef<HTMLDivElement | null>(null);
  const coordinateBedRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cellSpritesRef = useRef<
    Partial<Record<CellSpriteKey, HTMLImageElement>>
  >({});
  const [gridSizePx, setGridSizePx] = useState(() =>
    typeof window === 'undefined'
      ? GRID_SIZE_LIMITS[size].mobile
      : getMaxGridSize(size, window.innerWidth)
  );
  const maxColumnClueCount = Math.max(
    1,
    ...colClues.map((clues) => clues.length)
  );
  const cellSizePx = gridSizePx / size;
  const minClueFontSize = size >= 15 ? 8 : size === 10 ? 9 : 12;
  const maxClueFontSize =
    size === 5 ? 18 : size === 10 ? 16 : size === 15 ? 14 : 12;
  const clueFontSize = Math.max(
    minClueFontSize,
    Math.min(maxClueFontSize, Math.round(cellSizePx * 0.62))
  );
  const canvasCssSizeRef = useRef<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const playerGridRef = useRef(playerGrid);
  playerGridRef.current = playerGrid;

  const prevGridRef = useRef<CellState[][] | null>(null);
  const prevSizeRef = useRef<GridSize>(size);
  const prevSolvedRef = useRef<boolean>(isSolved);
  const seenGenerationKeyRef = useRef<string | null>(null);
  const gridGenerationStartRef = useRef<number>(0);
  const victoryStartRef = useRef<number>(0);

  const hoveredRef = useRef(hovered);
  hoveredRef.current = hovered;

  const keyboardFocusedRef = useRef(keyboardFocused);
  keyboardFocusedRef.current = keyboardFocused;

  const isSolvedRef = useRef(isSolved);
  isSolvedRef.current = isSolved;

  const errorCellRef = useRef(errorCell);
  errorCellRef.current = errorCell;
  const errorStartRef = useRef<number>(0);
  const lastErrorKeyRef = useRef<number | null>(null);

  const hintCellRef = useRef(hintCell);
  hintCellRef.current = hintCell;
  const hintStartRef = useRef<number>(0);
  const lastHintKeyRef = useRef<number | null>(null);

  useEffect(() => {
    const container = boardContainerRef.current;
    if (!container) return;

    const updateGridSize = () => {
      const containerWidth = container.getBoundingClientRect().width;
      if (containerWidth <= 0) return;

      const fallbackClueWidth = { 5: 38, 10: 46, 15: 56, 20: 64 }[size];
      const rowClueWidth = rowClueBedRef.current?.getBoundingClientRect().width ?? 0;
      const coordinateWidth =
        coordinateBedRef.current?.getBoundingClientRect().width ?? 0;
      const clueWidth = Math.max(
        fallbackClueWidth,
        rowClueWidth,
        coordinateWidth
      );
      const widthLimit = containerWidth - clueWidth - 24;
      const chromeHeight = window.innerWidth < 1024 ? 250 : 220;
      const heightLimit =
        (window.innerHeight - chromeHeight - 24) /
        (1 + maxColumnClueCount / size);
      const minimumGridSize = size * 8;
      const nextGridSize = Math.floor(
        Math.max(
          minimumGridSize,
          Math.min(
            getMaxGridSize(size, window.innerWidth),
            widthLimit,
            heightLimit
          )
        )
      );

      setGridSizePx((current) =>
        Math.abs(current - nextGridSize) > 1 ? nextGridSize : current
      );
    };

    updateGridSize();
    window.addEventListener('resize', updateGridSize);

    if (typeof ResizeObserver === 'undefined') {
      return () => window.removeEventListener('resize', updateGridSize);
    }

    const resizeObserver = new ResizeObserver(updateGridSize);
    resizeObserver.observe(container);
    if (rowClueBedRef.current) resizeObserver.observe(rowClueBedRef.current);
    if (coordinateBedRef.current) resizeObserver.observe(coordinateBedRef.current);

    return () => {
      window.removeEventListener('resize', updateGridSize);
      resizeObserver.disconnect();
    };
  }, [colClues, maxColumnClueCount, size]);

  const particlesRef = useRef<Particle[]>([]);
  const pulseRingsRef = useRef<PulseRing[]>([]);
  const cellPopStartRef = useRef<Map<string, number>>(new Map());
  const rafIdRef = useRef<number | null>(null);

  const dragRef = useRef<DragSession>({
    active: false,
    pointerId: null,
    isTouch: false,
    targetState: 'filled',
    fromState: 'empty',
    anchorR: -1,
    anchorC: -1,
    lastR: -1,
    lastC: -1,
    axis: 'none',
    visited: new Set(),
  });

  const prefersReducedMotion = useCallback(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const spawnCellParticles = useCallback(
    (
      r: number,
      c: number,
      palette: string[],
      count: number,
      ringColor?: string
    ) => {
      if (prefersReducedMotion()) return;
      const { width, height } = canvasCssSizeRef.current;
      if (width <= 0 || height <= 0) return;

      const cellW = width / size;
      const cellH = height / size;
      const cx = (c + 0.5) * cellW;
      const cy = (r + 0.5) * cellH;
      const baseSpeed = Math.max(1.2, Math.min(3.4, cellW * 0.085));
      const pxSizeBase = cellW >= 34 ? 4 : cellW >= 22 ? 3 : 2;

      const list = particlesRef.current;
      for (let i = 0; i < count; i++) {
        if (list.length >= MAX_PARTICLES) {
          list.shift();
        }
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
        const speed = baseSpeed * (0.55 + Math.random() * 0.95);
        list.push({
          x: cx + (Math.random() - 0.5) * cellW * 0.35,
          y: cy + (Math.random() - 0.5) * cellH * 0.35,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - baseSpeed * 0.35,
          size: Math.random() > 0.6 ? pxSizeBase + 1 : pxSizeBase,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 0,
          maxLife: 18 + Math.floor(Math.random() * 14),
          gravity: 0.09,
        });
      }

      if (ringColor) {
        pulseRingsRef.current.push({
          r,
          c,
          startTime: performance.now(),
          duration: 240,
          color: ringColor,
        });
      }
    },
    [prefersReducedMotion, size]
  );

  const drawCanvas = useCallback(
    (now: number): boolean => {
      const canvas = canvasRef.current;
      if (!canvas) return false;
      const { width, height } = canvasCssSizeRef.current;
      if (width <= 0 || height <= 0) return false;

      const ctx = canvas.getContext('2d');
      if (!ctx) return false;

      const dpr = window.devicePixelRatio || 1;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      const grid = playerGridRef.current;
      const currentHover = hoveredRef.current;
      const solved = isSolvedRef.current;
      const err = errorCellRef.current;
      const hint = hintCellRef.current;
      const kbFocus = keyboardFocusedRef.current;

      const cellW = width / size;
      const cellH = height / size;
      const reduced = prefersReducedMotion();

      let needsMoreFrames = false;
      const animateHover = currentHover !== null && !reduced && !solved;
      const hoverWave = (Math.sin(now / 260) + 1) / 2;
      const generationElapsed =
        gridGenerationStartRef.current > 0
          ? now - gridGenerationStartRef.current
          : GENERATION_ANIMATION_DURATION;
      const generationActive =
        !reduced &&
        generationElapsed >= 0 &&
        generationElapsed < GENERATION_ANIMATION_DURATION;
      const victoryElapsed =
        victoryStartRef.current > 0 ? now - victoryStartRef.current : Infinity;
      const victoryActive =
        !reduced &&
        victoryElapsed >= 0 &&
        victoryElapsed < VICTORY_ANIMATION_DURATION;
      if (animateHover) {
        needsMoreFrames = true;
      }
      if (generationActive || victoryActive) {
        needsMoreFrames = true;
      }

      // 1. Clear the canvas so the forged-iron texture beneath it remains visible.
      ctx.clearRect(0, 0, width, height);

      const crossMetalGradient = ctx.createLinearGradient(0, 0, width, height);
      crossMetalGradient.addColorStop(0, '#F1F5F9');
      crossMetalGradient.addColorStop(0.45, '#94A3B8');
      crossMetalGradient.addColorStop(0.8, '#475569');
      crossMetalGradient.addColorStop(1, '#B7792D');

      const errorCrossGradient = ctx.createLinearGradient(0, 0, width, height);
      errorCrossGradient.addColorStop(0, '#FECACA');
      errorCrossGradient.addColorStop(0.5, '#F87171');
      errorCrossGradient.addColorStop(1, '#991B1B');

      const filledGoldGradient = ctx.createLinearGradient(0, 0, width, height);
      filledGoldGradient.addColorStop(0, '#FDE68A');
      filledGoldGradient.addColorStop(0.4, '#F59E0B');
      filledGoldGradient.addColorStop(0.78, '#D97706');
      filledGoldGradient.addColorStop(1, '#78350F');

      const solvedGreenGradient = ctx.createLinearGradient(0, 0, width, height);
      solvedGreenGradient.addColorStop(0, '#A7F3D0');
      solvedGreenGradient.addColorStop(0.45, '#10B981');
      solvedGreenGradient.addColorStop(1, '#047857');

      // 2. Cells (backgrounds, hover states, filled blocks, crossed marks)
      for (let r = 0; r < size; r++) {
        const y = Math.round(r * cellH);
        const h = Math.round((r + 1) * cellH) - y;

        for (let c = 0; c < size; c++) {
          const x = Math.round(c * cellW);
          const w = Math.round((c + 1) * cellW) - x;
          const cell = grid[r]?.[c] ?? 'empty';

          const isRowOrColHovered =
            currentHover !== null &&
            (currentHover.r === r || currentHover.c === c);
          const isExactHover =
            currentHover !== null && currentHover.r === r && currentHover.c === c;
          const isError = err !== null && err.r === r && err.c === c;

          // Cell background & inner stone bevel
          if (isError) {
            ctx.fillStyle = 'rgba(127, 29, 29, 0.65)';
            ctx.fillRect(x, y, w, h);
          } else if (isExactHover && cell === 'empty') {
            const hoverAlpha = reduced ? 0.2 : 0.12 + hoverWave * 0.1;
            ctx.fillStyle = `rgba(245, 158, 11, ${hoverAlpha.toFixed(2)})`;
            ctx.fillRect(x, y, w, h);
          } else if (isRowOrColHovered && cell === 'empty') {
            ctx.fillStyle = '#19202F';
            ctx.fillRect(x, y, w, h);
          } else {
            ctx.fillStyle = 'rgba(9, 15, 23, 0.22)';
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = 'rgba(182, 198, 219, 0.045)';
            ctx.fillRect(x + 1, y + 1, Math.max(0, w - 1), 1);
            ctx.fillRect(x + 1, y + 1, 1, Math.max(0, h - 1));
          }

          // Error shake offset
          let shakeX = 0;
          if (isError && !reduced) {
            const elapsedErr = now - errorStartRef.current;
            if (elapsedErr < 220) {
              shakeX = Math.sin((elapsedErr / 220) * Math.PI * 4) * 2.5;
              needsMoreFrames = true;
            }
          }

          if (cell === 'filled') {
            const sprite =
              cellSpritesRef.current[solved ? 'filledSolved' : 'filled'];
            if (sprite) {
              const popKey = `${r},${c}`;
              const popStart = cellPopStartRef.current.get(popKey);
              let scale = 1;
              if (popStart !== undefined && !reduced) {
                const t = Math.min(1, (now - popStart) / 160);
                if (t < 1) {
                  needsMoreFrames = true;
                  scale =
                    t < 0.7
                      ? 0.62 + (t / 0.7) * 0.44
                      : 1.06 - ((t - 0.7) / 0.3) * 0.06;
                } else {
                  cellPopStartRef.current.delete(popKey);
                }
              }

              const pad = Math.max(1, Math.round(Math.min(w, h) * 0.07));
              const tileW = Math.max(4, Math.round((w - pad * 2) * scale));
              const tileH = Math.max(4, Math.round((h - pad * 2) * scale));
              const tileX = Math.round(x + (w - tileW) / 2 + shakeX);
              const tileY = Math.round(y + (h - tileH) / 2);
              ctx.drawImage(sprite, tileX, tileY, tileW, tileH);
              continue;
            }
          }

          if (cell === 'crossed') {
            const sprite = cellSpritesRef.current[
              isError ? 'crossedError' : 'crossed'
            ];
            if (sprite) {
              const markBox = Math.max(
                8,
                Math.round(Math.min(w, h) * 0.72)
              );
              const markX = x + (w - markBox) / 2 + shakeX;
              const markY = y + (h - markBox) / 2;
              ctx.drawImage(sprite, markX, markY, markBox, markBox);
              continue;
            }
          }

          // Filled Rune Tile
          if (cell === 'filled') {
            const popKey = `${r},${c}`;
            const popStart = cellPopStartRef.current.get(popKey);
            let scale = 1;
            if (popStart !== undefined && !reduced) {
              const t = Math.min(1, (now - popStart) / 160);
              if (t < 1) {
                needsMoreFrames = true;
                scale =
                  t < 0.7
                    ? 0.62 + (t / 0.7) * 0.44
                    : 1.06 - ((t - 0.7) / 0.3) * 0.06;
              } else {
                cellPopStartRef.current.delete(popKey);
              }
            }

            const pad = Math.max(1, Math.round(Math.min(w, h) * 0.07));
            const baseW = w - pad * 2;
            const baseH = h - pad * 2;
            const tileW = Math.max(4, Math.round(baseW * scale));
            const tileH = Math.max(4, Math.round(baseH * scale));
            const tileX = Math.round(x + (w - tileW) / 2 + shakeX);
            const tileY = Math.round(y + (h - tileH) / 2);

            const bevel = Math.max(1, Math.min(2, Math.floor(tileW / 8)));

            // Tile body
            ctx.fillStyle = solved ? solvedGreenGradient : filledGoldGradient;
            ctx.fillRect(tileX, tileY, tileW, tileH);

            // Top & Left bright pixel bevel
            ctx.fillStyle = solved ? '#6EE7B7' : '#FDE68A';
            ctx.fillRect(tileX, tileY, tileW, bevel);
            ctx.fillRect(tileX, tileY, bevel, tileH);

            // Bottom & Right deep pixel bevel
            ctx.fillStyle = solved ? '#047857' : '#B45309';
            ctx.fillRect(tileX, tileY + tileH - bevel, tileW, bevel);
            ctx.fillRect(tileX + tileW - bevel, tileY, bevel, tileH);

            const frameInset = bevel + 1;
            ctx.fillStyle = solved
              ? 'rgba(209, 250, 229, 0.55)'
              : 'rgba(255, 251, 235, 0.55)';
            ctx.fillRect(
              tileX + frameInset,
              tileY + frameInset,
              Math.max(0, tileW - frameInset * 2),
              1
            );
            ctx.fillRect(
              tileX + frameInset,
              tileY + frameInset,
              1,
              Math.max(0, tileH - frameInset * 2)
            );
            ctx.fillStyle = solved
              ? 'rgba(6, 78, 59, 0.55)'
              : 'rgba(120, 53, 15, 0.55)';
            ctx.fillRect(
              tileX + frameInset,
              tileY + tileH - frameInset - 1,
              Math.max(0, tileW - frameInset * 2),
              1
            );
            ctx.fillRect(
              tileX + tileW - frameInset - 1,
              tileY + frameInset,
              1,
              Math.max(0, tileH - frameInset * 2)
            );

            // Top-left specular gleam pixel
            const gleam = Math.max(1, Math.round(tileW * 0.14));
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.fillRect(tileX + bevel + 1, tileY + bevel + 1, gleam, gleam);

            // Subtle center glint on larger tiles
            if (size <= 10) {
              const glint = Math.max(2, Math.round(tileW * 0.16));
              ctx.fillStyle = solved
                ? 'rgba(167, 243, 208, 0.35)'
                : 'rgba(254, 243, 199, 0.3)';
              ctx.fillRect(
                Math.round(tileX + (tileW - glint) / 2),
                Math.round(tileY + (tileH - glint) / 2),
                glint,
                glint
              );
            }

            const runeWidth = Math.round(tileW * 0.6);
            const runeHeight = Math.round(tileH * 0.6);
            if (Math.min(runeWidth, runeHeight) >= 12) {
              const runeUnit = Math.min(
                1,
                Math.min(runeWidth, runeHeight) / 16
              );
              const runeSize = runeUnit * 16;
              const runeOriginX = Math.round(tileX + (tileW - runeSize) / 2);
              const runeOriginY = Math.round(tileY + (tileH - runeSize) / 2);
              const centerX = tileX + tileW / 2;
              const centerY = tileY + tileH / 2;
              const sealRadius = Math.min(tileW, tileH) * 0.24;
              ctx.beginPath();
              ctx.arc(centerX + 1, centerY + 1, sealRadius + 1, 0, Math.PI * 2);
              ctx.fillStyle = solved ? '#064E3B' : '#78350F';
              ctx.fill();
              ctx.beginPath();
              ctx.arc(centerX, centerY, sealRadius, 0, Math.PI * 2);
              ctx.fillStyle = solved ? '#065F46' : '#92400E';
              ctx.fill();
              ctx.strokeStyle = solved ? '#6EE7B7' : '#FCD34D';
              ctx.lineWidth = Math.max(1, runeUnit * 0.7);
              ctx.stroke();
              ctx.fillStyle = solved ? '#064E3B' : '#78350F';
              for (const [rx, ry, rw, rh] of FILLED_RUNE_RECTS) {
                ctx.fillRect(
                  runeOriginX + rx * runeUnit + 1,
                  runeOriginY + ry * runeUnit + 1,
                  rw * runeUnit,
                  rh * runeUnit
                );
              }
              ctx.fillStyle = solved ? '#D1FAE5' : '#FDE68A';
              for (const [rx, ry, rw, rh] of FILLED_RUNE_RECTS) {
                ctx.fillRect(
                  runeOriginX + rx * runeUnit,
                  runeOriginY + ry * runeUnit,
                  rw * runeUnit,
                  rh * runeUnit
                );
              }
              ctx.fillStyle = solved ? '#ECFDF5' : '#FFFBEB';
              ctx.fillRect(
                runeOriginX + 7 * runeUnit,
                runeOriginY + 5 * runeUnit,
                2 * runeUnit,
                2 * runeUnit
              );

              const rivetRadius = Math.max(1, tileW * 0.025);
              const rivetInset = bevel + rivetRadius * 2;
              const rivetCenters = [
                [tileX + rivetInset, tileY + rivetInset],
                [tileX + tileW - rivetInset, tileY + rivetInset],
                [tileX + rivetInset, tileY + tileH - rivetInset],
                [tileX + tileW - rivetInset, tileY + tileH - rivetInset],
              ];
              ctx.fillStyle = solved ? '#064E3B' : '#78350F';
              for (const [rivetX, rivetY] of rivetCenters) {
                ctx.beginPath();
                ctx.arc(rivetX, rivetY, rivetRadius, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = solved ? '#D1FAE5' : '#FDE68A';
              for (const [rivetX, rivetY] of rivetCenters) {
                ctx.beginPath();
                ctx.arc(
                  rivetX - rivetRadius * 0.25,
                  rivetY - rivetRadius * 0.25,
                  rivetRadius * 0.42,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
              }
            } else {
              const centerX = Math.round(tileX + tileW / 2);
              const centerY = Math.round(tileY + tileH / 2);
              const spark = Math.max(2, Math.round(Math.min(tileW, tileH) * 0.18));
              ctx.fillStyle = solved ? '#064E3B' : '#78350F';
              ctx.fillRect(
                centerX - spark,
                centerY - Math.max(1, Math.floor(spark / 2)),
                spark * 2 + 1,
                Math.max(1, spark)
              );
              ctx.fillRect(
                centerX - Math.max(1, Math.floor(spark / 2)),
                centerY - spark,
                Math.max(1, spark),
                spark * 2 + 1
              );
              ctx.fillStyle = solved ? '#D1FAE5' : '#FDE68A';
              ctx.fillRect(
                centerX - Math.max(1, Math.floor(spark / 2)),
                centerY - Math.max(1, Math.floor(spark / 2)),
                Math.max(1, spark),
                Math.max(1, spark)
              );
            }
          }

          // Crossed Pixel Mark
          if (cell === 'crossed') {
            const markBox = Math.max(8, Math.round(Math.min(w, h) * 0.68));
            const ox = x + (w - markBox) / 2 + shakeX;
            const oy = y + (h - markBox) / 2;
            const unit = markBox / 16;
            const outline = Math.max(1, Math.round(unit));

            ctx.fillStyle = isError ? '#450A0A' : '#0B0E14';
            for (const [rx, ry, rw, rh] of CROSS_RECTS) {
              const rectX = Math.round(ox + rx * unit);
              const rectY = Math.round(oy + ry * unit);
              const rectW = Math.max(1, Math.round(rw * unit));
              const rectH = Math.max(1, Math.round(rh * unit));
              ctx.fillRect(
                rectX - outline,
                rectY - outline,
                rectW + outline * 2,
                rectH + outline * 2
              );
            }

            ctx.fillStyle = isError ? errorCrossGradient : crossMetalGradient;
            for (const [rx, ry, rw, rh] of CROSS_RECTS) {
              const rectX = Math.round(ox + rx * unit);
              const rectY = Math.round(oy + ry * unit);
              const rectW = Math.max(1, Math.round(rw * unit));
              const rectH = Math.max(1, Math.round(rh * unit));
              ctx.fillRect(
                rectX,
                rectY,
                rectW,
                rectH
              );
              ctx.fillStyle = isError
                ? 'rgba(255, 241, 242, 0.55)'
                : 'rgba(255, 255, 255, 0.55)';
              ctx.fillRect(
                rectX,
                rectY,
                rectW,
                Math.max(1, Math.round(unit * 0.45))
              );
              ctx.fillStyle = isError ? errorCrossGradient : crossMetalGradient;
            }

            const centerX = Math.round(ox + markBox / 2);
            const centerY = Math.round(oy + markBox / 2);
            const coreSize = Math.max(2, Math.round(unit * 3));
            ctx.fillStyle = isError ? '#7F1D1D' : '#78350F';
            ctx.fillRect(
              centerX - Math.ceil(coreSize / 2) - 1,
              centerY - Math.ceil(coreSize / 2) - 1,
              coreSize + 2,
              coreSize + 2
            );
            ctx.fillStyle = isError ? '#FECACA' : '#FBBF24';
            ctx.fillRect(
              centerX - Math.floor(coreSize / 2),
              centerY - Math.floor(coreSize / 2),
              coreSize,
              coreSize
            );
            ctx.fillStyle = isError ? '#FEF2F2' : '#FFFBEB';
            ctx.fillRect(
              centerX,
              centerY,
              Math.max(1, Math.round(unit)),
              Math.max(1, Math.round(unit))
            );

            const rivetSize = Math.max(1, Math.round(unit));
            ctx.fillStyle = isError ? '#7F1D1D' : '#78350F';
            for (const [rx, ry] of CROSS_RIVET_POINTS) {
              ctx.fillRect(
                Math.round(ox + rx * unit),
                Math.round(oy + ry * unit),
                rivetSize + 1,
                rivetSize + 1
              );
            }
            ctx.fillStyle = isError ? '#FECACA' : '#FCD34D';
            for (const [rx, ry] of CROSS_RIVET_POINTS) {
              ctx.fillRect(
                Math.round(ox + rx * unit),
                Math.round(oy + ry * unit),
                rivetSize,
                rivetSize
              );
            }
          }
        }
      }

      // 3. Grid Lines & 5x5 Dividers
      for (let i = 1; i < size; i++) {
        const isFive = i % 5 === 0;
        const px = Math.round(i * cellW);
        const py = Math.round(i * cellH);

        ctx.fillStyle = isFive
          ? 'rgba(174, 132, 76, 0.62)'
          : 'rgba(97, 113, 135, 0.48)';
        const lineThick = isFive ? 2 : 1;

        ctx.fillRect(px - 1, 0, lineThick, height);
        ctx.fillRect(0, py - 1, width, lineThick);
      }

      // Run a forge-light scan across the board as a new puzzle appears.
      if (generationActive) {
        const progress = generationElapsed / GENERATION_ANIMATION_DURATION;
        const scanY = progress * height;
        const glowHeight = Math.max(4, cellH * 0.8);
        const alpha = 0.14 * (1 - progress);
        ctx.save();
        ctx.fillStyle = `rgba(245, 158, 11, ${alpha.toFixed(2)})`;
        ctx.fillRect(
          0,
          Math.max(0, scanY - glowHeight / 2),
          width,
          Math.min(glowHeight, height - Math.max(0, scanY - glowHeight / 2))
        );
        ctx.shadowColor = '#FDE68A';
        ctx.shadowBlur = 7;
        ctx.fillStyle = `rgba(253, 230, 138, ${(0.45 * (1 - progress)).toFixed(2)})`;
        ctx.fillRect(0, Math.max(0, scanY - 1), width, 2);
        ctx.restore();
      }

      // Layer expanding emerald and gold seals over the completed grid.
      if (victoryActive) {
        const progress = victoryElapsed / VICTORY_ANIMATION_DURATION;
        ctx.save();
        ctx.globalAlpha = (1 - progress) * 0.12;
        ctx.fillStyle = '#34D399';
        ctx.fillRect(0, 0, width, height);

        for (let ring = 0; ring < 3; ring++) {
          const ringProgress = (victoryElapsed - ring * 150) / 900;
          if (ringProgress < 0 || ringProgress >= 1) continue;

          const ringWidth = width * ringProgress;
          const ringHeight = height * ringProgress;
          ctx.globalAlpha = (1 - ringProgress) * 0.8;
          ctx.strokeStyle = ring % 2 === 0 ? '#FDE68A' : '#6EE7B7';
          ctx.lineWidth = Math.max(1, cellW * 0.08);
          ctx.strokeRect(
            (width - ringWidth) / 2,
            (height - ringHeight) / 2,
            ringWidth,
            ringHeight
          );
        }
        ctx.restore();
      }

      // 4. Hint Pulse Highlight
      if (hint) {
        const x = Math.round(hint.c * cellW);
        const y = Math.round(hint.r * cellH);
        const w = Math.round((hint.c + 1) * cellW) - x;
        const h = Math.round((hint.r + 1) * cellH) - y;

        const elapsedHint = now - hintStartRef.current;
        const pulse = reduced
          ? 0.95
          : 0.55 + 0.45 * Math.sin((elapsedHint / 220) * Math.PI);
        if (!reduced) {
          needsMoreFrames = true;
        }

        ctx.strokeStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2));
      }

      // 5. Animated Rune Focus
      if (currentHover && !solved) {
        const x = Math.round(currentHover.c * cellW);
        const y = Math.round(currentHover.r * cellH);
        const w = Math.round((currentHover.c + 1) * cellW) - x;
        const h = Math.round((currentHover.r + 1) * cellH) - y;
        const pulse = reduced ? 0.9 : 0.52 + hoverWave * 0.34;
        ctx.save();
        ctx.shadowColor = 'rgba(245, 158, 11, 0.7)';
        ctx.shadowBlur = animateHover ? 3 + hoverWave * 4 : 0;
        ctx.strokeStyle = `rgba(253, 230, 138, ${pulse.toFixed(2)})`;
        ctx.lineWidth = kbFocus ? 2 : 1.5;
        ctx.strokeRect(x + 1.5, y + 1.5, Math.max(2, w - 3), Math.max(2, h - 3));
        ctx.restore();
      }

      // 6. Expanding Pixel Shockwave Rings on Fill
      if (pulseRingsRef.current.length > 0) {
        const nextRings: PulseRing[] = [];
        for (const ring of pulseRingsRef.current) {
          const t = (now - ring.startTime) / ring.duration;
          if (t < 1) {
            needsMoreFrames = true;
            const x = Math.round(ring.c * cellW);
            const y = Math.round(ring.r * cellH);
            const w = Math.round((ring.c + 1) * cellW) - x;
            const h = Math.round((ring.r + 1) * cellH) - y;
            const expand = Math.round(t * Math.min(cellW, cellH) * 0.28);
            const alpha = Math.max(0, 1 - t);

            ctx.save();
            ctx.globalAlpha = alpha * 0.85;
            ctx.strokeStyle = ring.color;
            ctx.lineWidth = 2;
            ctx.strokeRect(
              x - expand + 1,
              y - expand + 1,
              w + expand * 2 - 2,
              h + expand * 2 - 2
            );
            ctx.restore();
            nextRings.push(ring);
          }
        }
        pulseRingsRef.current = nextRings;
      }

      // 7. Pixel-Art Particle Effects
      if (particlesRef.current.length > 0) {
        const alive: Particle[] = [];
        for (const p of particlesRef.current) {
          p.life += 1;
          if (p.life < p.maxLife) {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.92;
            p.vy = p.vy * 0.92 + p.gravity;

            const progress = p.life / p.maxLife;
            const alpha = progress < 0.6 ? 1 : Math.max(0, (1 - progress) / 0.4);
            const drawSize =
              progress > 0.72 ? Math.max(1, p.size - 1) : p.size;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), drawSize, drawSize);
            ctx.restore();

            alive.push(p);
          }
        }
        particlesRef.current = alive;
        if (alive.length > 0) {
          needsMoreFrames = true;
        }
      }

      ctx.restore();
      return needsMoreFrames;
    },
    [prefersReducedMotion, size]
  );

  const scheduleRender = useCallback(() => {
    if (rafIdRef.current !== null) return;
    const tick = (now: number) => {
      rafIdRef.current = null;
      const keepRunning = drawCanvas(now);
      if (keepRunning) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [drawCanvas]);

  useEffect(() => {
    let cancelled = false;
    const images: HTMLImageElement[] = [];

    for (const key of Object.keys(CELL_SPRITE_SOURCES) as CellSpriteKey[]) {
      const image = new Image();
      const source = CELL_SPRITE_SOURCES[key];
      image.onload = () => {
        if (cancelled) return;
        cellSpritesRef.current[key] = image;
        scheduleRender();
      };
      image.onerror = () => {
        if (cancelled) return;
        console.error(`Failed to load Picross cell sprite "${key}": ${source}`);
      };
      image.src = source;
      images.push(image);
    }

    return () => {
      cancelled = true;
      for (const image of images) {
        image.onload = null;
        image.onerror = null;
      }
    };
  }, [scheduleRender]);

  useEffect(() => {
    if (seenGenerationKeyRef.current === generationKey) return;
    seenGenerationKeyRef.current = generationKey;
    gridGenerationStartRef.current = prefersReducedMotion()
      ? 0
      : performance.now();
    scheduleRender();
  }, [generationKey, prefersReducedMotion, scheduleRender]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  // Keep canvas backing store synchronized with responsive CSS size & DPR
  useEffect(() => {
    const container = gridRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = window.devicePixelRatio || 1;
      canvasCssSizeRef.current = { width: rect.width, height: rect.height };
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      scheduleRender();
    };

    updateCanvasSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateCanvasSize);
      ro.observe(container);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateCanvasSize);
    return () => window.removeEventListener('resize', updateCanvasSize);
  }, [size, scheduleRender]);

  // Detect newly filled cells & spawn pixel particles
  useEffect(() => {
    if (prevSizeRef.current !== size) {
      prevSizeRef.current = size;
      prevGridRef.current = playerGrid.map((row) => row.slice());
      particlesRef.current = [];
      pulseRingsRef.current = [];
      cellPopStartRef.current.clear();
      scheduleRender();
      return;
    }

    const prevGrid = prevGridRef.current;
    const now = performance.now();

    if (prevGrid) {
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const prevVal = prevGrid[r]?.[c];
          const nextVal = playerGrid[r]?.[c];
          if (nextVal === 'filled' && prevVal !== 'filled') {
            cellPopStartRef.current.set(`${r},${c}`, now);
            spawnCellParticles(r, c, FILL_PARTICLE_COLORS, 12, '#FDE68A');
          }
        }
      }
    }

    prevGridRef.current = playerGrid.map((row) => row.slice());
    scheduleRender();
  }, [playerGrid, size, spawnCellParticles, scheduleRender]);

  // Trigger celebratory emerald burst when puzzle is solved
  useEffect(() => {
    if (isSolved && !prevSolvedRef.current) {
      victoryStartRef.current = prefersReducedMotion() ? 0 : performance.now();
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (playerGridRef.current[r]?.[c] === 'filled' && Math.random() < 0.38) {
            spawnCellParticles(r, c, SOLVED_PARTICLE_COLORS, 4);
          }
        }
      }
    } else if (!isSolved) {
      victoryStartRef.current = 0;
    }
    prevSolvedRef.current = isSolved;
    scheduleRender();
  }, [isSolved, prefersReducedMotion, size, spawnCellParticles, scheduleRender]);

  // Trigger error spark & shake animation
  useEffect(() => {
    if (errorCell && errorCell.key !== lastErrorKeyRef.current) {
      lastErrorKeyRef.current = errorCell.key;
      errorStartRef.current = performance.now();
      spawnCellParticles(
        errorCell.r,
        errorCell.c,
        ERROR_PARTICLE_COLORS,
        10,
        '#F87171'
      );
    }
    scheduleRender();
  }, [errorCell, spawnCellParticles, scheduleRender]);

  // Trigger hint pulse animation
  useEffect(() => {
    if (hintCell && hintCell.key !== lastHintKeyRef.current) {
      lastHintKeyRef.current = hintCell.key;
      hintStartRef.current = performance.now();
    }
    scheduleRender();
  }, [hintCell, scheduleRender]);

  // Redraw on hover / focus changes
  useEffect(() => {
    scheduleRender();
  }, [hovered, keyboardFocused, scheduleRender]);

  useEffect(() => {
    if (!onHoverChange) return;
    if (!hovered) {
      onHoverChange(null);
    } else {
      onHoverChange({
        r: hovered.r,
        c: hovered.c,
        dragCount,
        dragAxis,
      });
    }
  }, [hovered, dragCount, dragAxis, onHoverChange]);

  const endDrag = useCallback(() => {
    if (dragRef.current.active) {
      const wasTouch = dragRef.current.isTouch;
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
      dragRef.current.visited.clear();
      setDragCount(0);
      setDragAxis('none');
      if (wasTouch) {
        setHovered(null);
      }
    }
  }, []);

  useEffect(() => {
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    return () => {
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  }, [endDrag]);

  const rowStatuses = useMemo(
    () => rowClues.map((clues, r) => getLineClueStatus(playerGrid[r], clues)),
    [playerGrid, rowClues]
  );

  const colStatuses = useMemo(
    () =>
      colClues.map((clues, c) => {
        const colLine = playerGrid.map((row) => row[c]);
        return getLineClueStatus(colLine, clues);
      }),
    [playerGrid, colClues]
  );

  const getCellFromCoordinates = useCallback(
    (clientX: number, clientY: number, clampBounds: boolean) => {
      const el = gridRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      let c = Math.floor(((clientX - rect.left) / rect.width) * size);
      let r = Math.floor(((clientY - rect.top) / rect.height) * size);

      if (clampBounds) {
        c = Math.max(0, Math.min(size - 1, c));
        r = Math.max(0, Math.min(size - 1, r));
        return { r, c };
      }

      if (r < 0 || r >= size || c < 0 || c >= size) return null;
      return { r, c };
    },
    [size]
  );

  const handleGridPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isSolved) return;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;

    const coords = getCellFromCoordinates(e.clientX, e.clientY, false);
    if (!coords) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if unsupported
    }

    const { r, c } = coords;
    const isRightClick = e.pointerType === 'mouse' && e.button === 2;
    const intendedMode: 'fill' | 'cross' = isRightClick
      ? 'cross'
      : activeTool;
    const current = playerGridRef.current[r][c];

    let targetState: CellState;
    if (intendedMode === 'fill') {
      targetState = current === 'filled' ? 'empty' : 'filled';
    } else {
      targetState = current === 'crossed' ? 'empty' : 'crossed';
    }

    if (intendedMode === 'fill' && current === 'crossed') {
      targetState = 'empty';
    } else if (intendedMode === 'cross' && current === 'filled') {
      targetState = 'empty';
    }

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      isTouch: e.pointerType === 'touch',
      targetState,
      fromState: current,
      anchorR: r,
      anchorC: c,
      lastR: r,
      lastC: c,
      axis: 'none',
      visited: new Set([`${r},${c}`]),
    };

    setHovered({ r, c });
    setDragCount(1);
    setDragAxis('none');
    onApplyCells([{ r, c, next: targetState }], true);
  };

  const handleGridPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const session = dragRef.current;
    if (!session.active) {
      if (e.pointerType === 'mouse') {
        const hoverCoords = getCellFromCoordinates(e.clientX, e.clientY, false);
        if (hoverCoords) {
          setHovered((prev) =>
            prev && prev.r === hoverCoords.r && prev.c === hoverCoords.c
              ? prev
              : hoverCoords
          );
        }
      }
      return;
    }

    if (session.pointerId !== null && e.pointerId !== session.pointerId) return;
    if (isSolved) return;

    const coords = getCellFromCoordinates(e.clientX, e.clientY, true);
    if (!coords) return;

    const { r, c } = coords;
    let axis = session.axis;
    if (axis === 'none') {
      if (r === session.anchorR && c !== session.anchorC) {
        axis = 'row';
      } else if (c === session.anchorC && r !== session.anchorR) {
        axis = 'col';
      } else if (r !== session.anchorR && c !== session.anchorC) {
        axis =
          Math.abs(c - session.anchorC) >= Math.abs(r - session.anchorR)
            ? 'row'
            : 'col';
      } else {
        return;
      }
      session.axis = axis;
      setDragAxis(axis);
    }

    const clampedR = axis === 'row' ? session.anchorR : r;
    const clampedC = axis === 'col' ? session.anchorC : c;

    setHovered({ r: clampedR, c: clampedC });

    if (clampedR === session.lastR && clampedC === session.lastC) return;

    const updates: Array<{ r: number; c: number; next: CellState }> = [];
    const stepR =
      clampedR === session.lastR ? 0 : clampedR > session.lastR ? 1 : -1;
    const stepC =
      clampedC === session.lastC ? 0 : clampedC > session.lastC ? 1 : -1;

    let curR = session.lastR;
    let curC = session.lastC;
    let steps = 0;

    while ((curR !== clampedR || curC !== clampedC) && steps < size) {
      curR += stepR;
      curC += stepC;
      steps++;
      const key = `${curR},${curC}`;
      if (session.visited.has(key)) continue;
      session.visited.add(key);

      const cellVal = playerGridRef.current[curR][curC];
      if (session.targetState === 'empty') {
        if (cellVal === session.fromState) {
          updates.push({ r: curR, c: curC, next: 'empty' });
        }
      } else if (cellVal === 'empty') {
        updates.push({ r: curR, c: curC, next: session.targetState });
      }
    }

    session.lastR = clampedR;
    session.lastC = clampedC;

    if (axis === 'row') {
      setDragCount(Math.abs(clampedC - session.anchorC) + 1);
    } else if (axis === 'col') {
      setDragCount(Math.abs(clampedR - session.anchorR) + 1);
    }

    if (updates.length > 0) {
      onApplyCells(updates, false);
    }
  };

  const handleGridPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    endDrag();
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const cur = hovered ?? { r: 0, c: 0 };

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHovered({ r: Math.max(0, cur.r - 1), c: cur.c });
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHovered({ r: Math.min(size - 1, cur.r + 1), c: cur.c });
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHovered({ r: cur.r, c: Math.max(0, cur.c - 1) });
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHovered({ r: cur.r, c: Math.min(size - 1, cur.c + 1) });
      return;
    }

    if (isSolved) return;

    const cell = playerGrid[cur.r]?.[cur.c] ?? 'empty';
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      const mode = activeTool === 'cross' ? 'cross' : 'fill';
      const next: CellState =
        mode === 'fill'
          ? cell === 'filled'
            ? 'empty'
            : 'filled'
          : cell === 'crossed'
            ? 'empty'
            : 'crossed';
      onApplyCells([{ r: cur.r, c: cur.c, next }], true);
    } else if (e.key === 'x' || e.key === 'X') {
      e.preventDefault();
      const next: CellState = cell === 'crossed' ? 'empty' : 'crossed';
      onApplyCells([{ r: cur.r, c: cur.c, next }], true);
    }
  };

  return (
    <div
      ref={boardContainerRef}
      className="w-full overflow-x-auto"
      onMouseLeave={() => {
        if (!dragRef.current.active && !keyboardFocused) setHovered(null);
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="relative mx-auto w-max overflow-hidden p-0 nine-slice-board select-none">
        <div className="inline-grid grid-cols-[auto_auto] gap-0">
          {/* Top-Left Corner: Carved coordinate / drag span indicator */}
          <div
            ref={coordinateBedRef}
            className="flex flex-col items-end justify-end pr-2 pb-1.5 sm:pr-2.5 sm:pb-2 dwarf-coordinate-bed"
          >
            <span className="inline-grid font-mono tabular-nums text-xs sm:text-sm font-semibold text-[#FBBF24] whitespace-nowrap">
              <span aria-hidden="true" className="col-start-1 row-start-1 invisible">
                {`L${size}·C${size}`}
              </span>
              <span className="col-start-1 row-start-1 text-right">
                {dragCount > 1
                  ? `×${dragCount}`
                  : hovered
                    ? `L${hovered.r + 1}·C${hovered.c + 1}`
                    : `${size}×${size}`}
              </span>
            </span>
          </div>

          {/* Top Column Clues */}
          <div className="flex dwarf-clue-bed">
            {colClues.map((clues, c) => {
              const isColHovered = hovered?.c === c;
              const status = colStatuses[c];
              return (
                <div
                  key={c}
                  className={`dwarf-clue-cell dwarf-column-clue-cell relative flex flex-col items-center justify-end py-1 sm:py-1.5 px-0.5 transition-colors duration-100 ${
                    isColHovered
                      ? 'dwarf-clue-cell-hover'
                      : status.lineComplete
                        ? 'dwarf-clue-cell-complete'
                        : ''
                  }`}
                  style={{ width: `${cellSizePx}px`, flexShrink: 0 }}
                >
                  {status.lineComplete && (
                    <span
                      aria-hidden="true"
                      className="w-1 h-1 bg-[#34D399] mb-1"
                    />
                  )}
                  {clues.map((num, idx) => {
                    const done = status.completedClues[idx];
                    return (
                      <span
                        key={idx}
                        className={`font-mono tabular-nums leading-[1.15] font-bold transition-opacity duration-150 ${
                          done
                            ? 'text-[#8A9B8D] opacity-75'
                            : isColHovered
                              ? 'text-[#FDE68A]'
                              : 'text-[#E8DFC9]'
                        }`}
                        style={{ fontSize: `${clueFontSize}px` }}
                      >
                        {num}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Left Row Clues */}
          <div ref={rowClueBedRef} className="flex flex-col dwarf-clue-bed">
            {rowClues.map((clues, r) => {
              const isRowHovered = hovered?.r === r;
              const status = rowStatuses[r];
              return (
                <div
                  key={r}
                  className={`dwarf-clue-cell dwarf-row-clue-cell flex items-center justify-end gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 transition-colors duration-100 ${
                    isRowHovered
                      ? 'dwarf-clue-cell-hover'
                      : status.lineComplete
                        ? 'dwarf-clue-cell-complete'
                        : ''
                  }`}
                  style={{ height: `${cellSizePx}px` }}
                >
                  {status.lineComplete && (
                    <span
                      aria-hidden="true"
                      className="w-1 h-1 bg-[#34D399] mr-auto"
                    />
                  )}
                  {clues.map((num, idx) => {
                    const done = status.completedClues[idx];
                    return (
                      <span
                        key={idx}
                        className={`font-mono tabular-nums leading-none font-bold transition-opacity duration-150 ${
                          done
                            ? 'text-[#8A9B8D] opacity-75'
                            : isRowHovered
                              ? 'text-[#FDE68A]'
                              : 'text-[#E8DFC9]'
                        }`}
                        style={{ fontSize: `${clueFontSize}px` }}
                      >
                        {num}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Interactive Canvas Puzzle Grid with Pixel-Art Particles */}
          <div
            ref={gridRef}
            onPointerDown={handleGridPointerDown}
            onPointerMove={handleGridPointerMove}
            onPointerUp={handleGridPointerUp}
            onPointerCancel={handleGridPointerUp}
            className="relative touch-none cursor-crosshair"
            style={{ width: `${gridSizePx}px`, height: `${gridSizePx}px` }}
          >
            <canvas
              ref={canvasRef}
              tabIndex={0}
              role="grid"
              aria-label={`Grille Picross ${size} par ${size}${
                hovered
                  ? `, ligne ${hovered.r + 1}, colonne ${hovered.c + 1}`
                  : ''
              }`}
              onFocus={() => {
                setKeyboardFocused(true);
                setHovered((prev) => prev ?? { r: 0, c: 0 });
              }}
              onBlur={() => {
                setKeyboardFocused(false);
              }}
              onKeyDown={handleCanvasKeyDown}
              className="dwarf-grid-canvas block w-full h-full focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
