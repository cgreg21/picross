import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CellState, GridSize, getLineClueStatus } from '../utils/picross';

export type ActiveTool = 'fill' | 'cross';

export interface HoverInspection {
  r: number;
  c: number;
  dragCount: number;
  dragAxis: 'none' | 'row' | 'col';
}

interface PicrossBoardProps {
  size: GridSize;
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

interface SizeStyleConfig {
  gridBox: string;
  rowH: string;
  colClueW: string;
  clueText: string;
}

const SIZE_CLASSES_STANDARD: Record<GridSize, SizeStyleConfig> = {
  5: {
    gridBox: 'w-[230px] h-[230px] sm:w-[260px] sm:h-[260px]',
    rowH: 'h-[46px] sm:h-13',
    colClueW: 'w-[46px] sm:w-13',
    clueText: 'text-base sm:text-lg',
  },
  10: {
    gridBox: 'w-[260px] h-[260px] sm:w-[360px] sm:h-[360px]',
    rowH: 'h-[26px] sm:h-9',
    colClueW: 'w-[26px] sm:w-9',
    clueText: 'text-sm sm:text-base',
  },
  15: {
    gridBox: 'w-[285px] h-[285px] sm:w-[420px] sm:h-[420px]',
    rowH: 'h-[19px] sm:h-7',
    colClueW: 'w-[19px] sm:w-7',
    clueText: 'text-xs sm:text-sm',
  },
  20: {
    gridBox:
      'w-[300px] h-[300px] sm:w-[460px] sm:h-[460px] lg:w-[520px] lg:h-[520px]',
    rowH: 'h-[15px] sm:h-[23px] lg:h-[26px]',
    colClueW: 'w-[15px] sm:w-[23px] lg:w-[26px]',
    clueText: 'text-[10px] sm:text-xs lg:text-sm tracking-[-0.04em] sm:tracking-normal',
  },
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

const MAX_PARTICLES = 280;

export const PicrossBoard: React.FC<PicrossBoardProps> = ({
  size,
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

  const gridRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasCssSizeRef = useRef<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const playerGridRef = useRef(playerGrid);
  playerGridRef.current = playerGrid;

  const prevGridRef = useRef<CellState[][] | null>(null);
  const prevSizeRef = useRef<GridSize>(size);
  const prevSolvedRef = useRef<boolean>(isSolved);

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

      // 1. Base stone background
      ctx.fillStyle = '#0F131C';
      ctx.fillRect(0, 0, width, height);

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
            ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
            ctx.fillRect(x, y, w, h);
          } else if (isRowOrColHovered && cell === 'empty') {
            ctx.fillStyle = '#19202F';
            ctx.fillRect(x, y, w, h);
          } else {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fillRect(x, y, w, 1);
            ctx.fillRect(x, y, 1, h);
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
            ctx.fillStyle = solved ? '#10B981' : '#F59E0B';
            ctx.fillRect(tileX, tileY, tileW, tileH);

            // Top & Left bright pixel bevel
            ctx.fillStyle = solved ? '#6EE7B7' : '#FDE68A';
            ctx.fillRect(tileX, tileY, tileW, bevel);
            ctx.fillRect(tileX, tileY, bevel, tileH);

            // Bottom & Right deep pixel bevel
            ctx.fillStyle = solved ? '#047857' : '#B45309';
            ctx.fillRect(tileX, tileY + tileH - bevel, tileW, bevel);
            ctx.fillRect(tileX + tileW - bevel, tileY, bevel, tileH);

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
          }

          // Crossed Pixel Mark
          if (cell === 'crossed') {
            const markBox = Math.max(8, Math.round(Math.min(w, h) * 0.56));
            const ox = x + (w - markBox) / 2 + shakeX;
            const oy = y + (h - markBox) / 2;
            const unit = markBox / 16;

            ctx.fillStyle = isError ? '#F87171' : '#64748B';
            for (const [rx, ry, rw, rh] of CROSS_RECTS) {
              ctx.fillRect(
                Math.round(ox + rx * unit),
                Math.round(oy + ry * unit),
                Math.max(1, Math.round(rw * unit)),
                Math.max(1, Math.round(rh * unit))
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

        ctx.fillStyle = isFive ? '#53627E' : '#222A3B';
        const lineThick = isFive ? 2 : 1;

        ctx.fillRect(px - 1, 0, lineThick, height);
        ctx.fillRect(0, py - 1, width, lineThick);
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

      // 5. Keyboard Focus Indicator
      if (kbFocus && currentHover) {
        const x = Math.round(currentHover.c * cellW);
        const y = Math.round(currentHover.r * cellH);
        const w = Math.round((currentHover.c + 1) * cellW) - x;
        const h = Math.round((currentHover.r + 1) * cellH) - y;
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2));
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
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (playerGridRef.current[r]?.[c] === 'filled' && Math.random() < 0.38) {
            spawnCellParticles(r, c, SOLVED_PARTICLE_COLORS, 4);
          }
        }
      }
    }
    prevSolvedRef.current = isSolved;
    scheduleRender();
  }, [isSolved, size, spawnCellParticles, scheduleRender]);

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

  const sizeCfg = SIZE_CLASSES_STANDARD[size];

  return (
    <div
      className="w-full overflow-x-auto"
      onMouseLeave={() => {
        if (!dragRef.current.active && !keyboardFocused) setHovered(null);
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="relative mx-auto w-max overflow-hidden p-0 nine-slice-board select-none">
        <div className="inline-grid grid-cols-[auto_auto] gap-0">
          {/* Top-Left Corner: Carved coordinate / drag span indicator */}
          <div className="flex flex-col items-end justify-end pr-2 pb-1.5 sm:pr-2.5 sm:pb-2 bg-[#141A26]">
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
          <div className="flex bg-[#161D2B]">
            {colClues.map((clues, c) => {
              const isColHovered = hovered?.c === c;
              const status = colStatuses[c];
              return (
                <div
                  key={c}
                  className={`${sizeCfg.colClueW} relative flex flex-col items-center justify-end py-1 sm:py-1.5 px-0.5 transition-colors duration-100 ${
                    isColHovered
                      ? 'bg-[#F59E0B]/15'
                      : status.lineComplete
                        ? 'bg-[#10B981]/12'
                        : c % 2 === 1
                          ? 'bg-[#1D2536]'
                          : 'bg-[#161D2B]'
                  }`}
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
                        className={`font-mono tabular-nums leading-[1.15] font-bold ${sizeCfg.clueText} transition-opacity duration-150 ${
                          done
                            ? 'text-[#64748B] opacity-45'
                            : isColHovered
                              ? 'text-[#FDE68A]'
                              : 'text-[#F8FAFC]'
                        }`}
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
          <div className="flex flex-col bg-[#161D2B]">
            {rowClues.map((clues, r) => {
              const isRowHovered = hovered?.r === r;
              const status = rowStatuses[r];
              return (
                <div
                  key={r}
                  className={`flex items-center justify-end gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 transition-colors duration-100 ${sizeCfg.rowH} ${
                    isRowHovered
                      ? 'bg-[#F59E0B]/15'
                      : status.lineComplete
                        ? 'bg-[#10B981]/12'
                        : r % 2 === 1
                          ? 'bg-[#1D2536]'
                          : 'bg-[#161D2B]'
                  }`}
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
                        className={`font-mono tabular-nums leading-none font-bold ${sizeCfg.clueText} transition-opacity duration-150 ${
                          done
                            ? 'text-[#64748B] opacity-45'
                            : isRowHovered
                              ? 'text-[#FDE68A]'
                              : 'text-[#F8FAFC]'
                        }`}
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
            className={`relative ${sizeCfg.gridBox} touch-none cursor-crosshair`}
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
              className="block w-full h-full focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
