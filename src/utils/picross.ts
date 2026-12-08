export type GridSize = 5 | 10 | 15 | 20;
export type Difficulty = 'facile' | 'moyen' | 'difficile';
export type CellState = 'empty' | 'filled' | 'crossed';

export interface PicrossPuzzle {
  id: string;
  size: GridSize;
  difficulty: Difficulty;
  solution: boolean[][];
  rowClues: number[][];
  colClues: number[][];
  totalFilled: number;
  metrics: {
    passes: number;
    firstPassRatio: number;
  };
}

export interface HintResult {
  r: number;
  c: number;
  target: CellState;
  isCorrection: boolean;
}

type SolverCell = 0 | 1 | -1; // 0 = unknown, 1 = filled, -1 = crossed

export function computeClues(line: boolean[]): number[] {
  const clues: number[] = [];
  let run = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i]) {
      run++;
    } else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length > 0 ? clues : [0];
}

export function cluesEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Exact O(N^2 * K) DP line solver.
 * Determines every cell that MUST be filled or MUST be crossed across all valid clue placements.
 */
export function solveLineDP(
  line: SolverCell[],
  rawClues: number[]
): { valid: boolean; nextLine: SolverCell[]; changed: boolean } {
  const N = line.length;
  const clues = rawClues.length === 1 && rawClues[0] === 0 ? [] : rawClues;
  const K = clues.length;

  // Check if any filled cell exists when clues are empty
  if (K === 0) {
    let changed = false;
    const nextLine = line.slice() as SolverCell[];
    for (let i = 0; i < N; i++) {
      if (line[i] === 1) return { valid: false, nextLine: line, changed: false };
      if (line[i] === 0) {
        nextLine[i] = -1;
        changed = true;
      }
    }
    return { valid: true, nextLine, changed };
  }

  // Prefix sums of crossed (-1) to test block placement in O(1)
  const crossPrefix = new Int32Array(N + 1);
  for (let i = 0; i < N; i++) {
    crossPrefix[i + 1] = crossPrefix[i] + (line[i] === -1 ? 1 : 0);
  }
  const hasCross = (start: number, endExclusive: number) =>
    crossPrefix[endExclusive] - crossPrefix[start] > 0;

  const stride = K + 1;
  const dpF = new Uint8Array((N + 1) * stride);
  const dpB = new Uint8Array((N + 1) * stride);

  dpF[0] = 1; // (0, 0)
  for (let i = 0; i < N; i++) {
    for (let j = 0; j <= K; j++) {
      if (!dpF[i * stride + j]) continue;
      // Option 1: cell i is empty
      if (line[i] !== 1) {
        dpF[(i + 1) * stride + j] = 1;
      }
      // Option 2: place clue j at i
      if (j < K) {
        const L = clues[j];
        if (i + L <= N && !hasCross(i, i + L)) {
          if (j < K - 1) {
            if (i + L < N && line[i + L] !== 1) {
              dpF[(i + L + 1) * stride + (j + 1)] = 1;
            }
          } else {
            dpF[(i + L) * stride + K] = 1;
          }
        }
      }
    }
  }

  if (!dpF[N * stride + K]) {
    return { valid: false, nextLine: line, changed: false };
  }

  dpB[N * stride + K] = 1;
  for (let i = N - 1; i >= 0; i--) {
    for (let j = K; j >= 0; j--) {
      if (line[i] !== 1 && dpB[(i + 1) * stride + j]) {
        dpB[i * stride + j] = 1;
        continue;
      }
      if (j < K) {
        const L = clues[j];
        if (i + L <= N && !hasCross(i, i + L)) {
          if (j < K - 1) {
            if (
              i + L < N &&
              line[i + L] !== 1 &&
              dpB[(i + L + 1) * stride + (j + 1)]
            ) {
              dpB[i * stride + j] = 1;
            }
          } else if (dpB[(i + L) * stride + K]) {
            dpB[i * stride + j] = 1;
          }
        }
      }
    }
  }

  const canEmpty = new Uint8Array(N);
  const fillDiff = new Int32Array(N + 1);

  for (let i = 0; i < N; i++) {
    for (let j = 0; j <= K; j++) {
      if (!dpF[i * stride + j]) continue;
      if (line[i] !== 1 && dpB[(i + 1) * stride + j]) {
        canEmpty[i] = 1;
      }
      if (j < K) {
        const L = clues[j];
        if (i + L <= N && !hasCross(i, i + L)) {
          if (j < K - 1) {
            if (
              i + L < N &&
              line[i + L] !== 1 &&
              dpB[(i + L + 1) * stride + (j + 1)]
            ) {
              fillDiff[i] += 1;
              fillDiff[i + L] -= 1;
              canEmpty[i + L] = 1;
            }
          } else if (dpB[(i + L) * stride + K]) {
            fillDiff[i] += 1;
            fillDiff[i + L] -= 1;
          }
        }
      }
    }
  }

  const nextLine = line.slice() as SolverCell[];
  let changed = false;
  let fillAcc = 0;
  for (let i = 0; i < N; i++) {
    fillAcc += fillDiff[i];
    const canF = fillAcc > 0;
    const canE = canEmpty[i] > 0;
    if (!canF && !canE) {
      return { valid: false, nextLine: line, changed: false };
    }
    if (line[i] === 0) {
      if (canF && !canE) {
        nextLine[i] = 1;
        changed = true;
      } else if (canE && !canF) {
        nextLine[i] = -1;
        changed = true;
      }
    }
  }

  return { valid: true, nextLine, changed };
}

export function solveByLineLogic(
  rowClues: number[][],
  colClues: number[][]
): { solved: boolean; passes: number; firstPassRatio: number; grid: SolverCell[][] } {
  const N = rowClues.length;
  const grid: SolverCell[][] = Array.from({ length: N }, () =>
    Array<SolverCell>(N).fill(0)
  );

  let passes = 0;
  let firstPassDetermined = 0;
  let progress = true;

  while (progress && passes < N * 4) {
    progress = false;
    passes++;

    // Rows
    for (let r = 0; r < N; r++) {
      const res = solveLineDP(grid[r], rowClues[r]);
      if (!res.valid) {
        return { solved: false, passes, firstPassRatio: 0, grid };
      }
      if (res.changed) {
        grid[r] = res.nextLine;
        progress = true;
      }
    }

    // Columns
    for (let c = 0; c < N; c++) {
      const colLine: SolverCell[] = new Array(N);
      for (let r = 0; r < N; r++) colLine[r] = grid[r][c];
      const res = solveLineDP(colLine, colClues[c]);
      if (!res.valid) {
        return { solved: false, passes, firstPassRatio: 0, grid };
      }
      if (res.changed) {
        for (let r = 0; r < N; r++) grid[r][c] = res.nextLine[r];
        progress = true;
      }
    }

    if (passes === 1) {
      let count = 0;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (grid[r][c] !== 0) count++;
        }
      }
      firstPassDetermined = count;
    }
  }

  let totalDetermined = 0;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (grid[r][c] !== 0) totalDetermined++;
    }
  }

  return {
    solved: totalDetermined === N * N,
    passes,
    firstPassRatio: firstPassDetermined / (N * N),
    grid,
  };
}

function generateCandidateGrid(size: GridSize, difficulty: Difficulty): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );

  // Shape block probabilities by difficulty for authentic Picross texture
  if (difficulty === 'facile') {
    const density = 0.66;
    for (let r = 0; r < size; r++) {
      let c = 0;
      while (c < size) {
        if (Math.random() < density * 0.72) {
          const maxRun = Math.max(2, Math.floor(size * 0.55));
          const runLen = Math.min(
            size - c,
            Math.max(2, Math.floor(Math.random() * maxRun) + 2)
          );
          for (let k = 0; k < runLen; k++) grid[r][c + k] = true;
          c += runLen + 1;
        } else {
          c++;
        }
      }
    }
  } else if (difficulty === 'moyen') {
    const density = 0.54;
    for (let r = 0; r < size; r++) {
      let c = 0;
      while (c < size) {
        if (Math.random() < density * 0.85) {
          const runLen = Math.min(
            size - c,
            Math.floor(Math.random() * Math.max(2, Math.floor(size * 0.35))) + 1
          );
          for (let k = 0; k < runLen; k++) grid[r][c + k] = true;
          c += runLen + (Math.random() < 0.7 ? 1 : 2);
        } else {
          c++;
        }
      }
    }
  } else {
    // Difficile: sparser density with shorter, more fragmented runs
    const density = size <= 5 ? 0.44 : 0.45;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        // Mild clustering so it feels like a real Picross rather than pure white noise
        const left = c > 0 && grid[r][c - 1];
        const up = r > 0 && grid[r - 1][c];
        const p = left || up ? density + 0.12 : density - 0.08;
        grid[r][c] = Math.random() < p;
      }
    }
  }

  // Ensure no completely empty rows or columns on smaller grids, and overall healthy fill count
  let filled = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c]) filled++;
    }
  }

  if (filled < Math.ceil(size * size * 0.25)) {
    const mid = Math.floor(size / 2);
    for (let i = 0; i < size; i++) {
      grid[mid][i] = true;
    }
  }

  return grid;
}

export function extractClues(solution: boolean[][]): {
  rowClues: number[][];
  colClues: number[][];
  totalFilled: number;
} {
  const size = solution.length;
  const rowClues: number[][] = [];
  const colClues: number[][] = [];
  let totalFilled = 0;

  for (let r = 0; r < size; r++) {
    rowClues.push(computeClues(solution[r]));
    for (let c = 0; c < size; c++) {
      if (solution[r][c]) totalFilled++;
    }
  }

  for (let c = 0; c < size; c++) {
    const col: boolean[] = new Array(size);
    for (let r = 0; r < size; r++) col[r] = solution[r][c];
    colClues.push(computeClues(col));
  }

  return { rowClues, colClues, totalFilled };
}

/**
 * Generates a guaranteed 100% logically solvable & unique Picross puzzle
 * calibrated to the requested size and difficulty.
 */
export function generatePicrossPuzzle(
  size: GridSize,
  difficulty: Difficulty
): PicrossPuzzle {
  const maxAttempts = size === 20 ? 110 : 85;
  let bestCandidate: PicrossPuzzle | null = null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const solution = generateCandidateGrid(size, difficulty);
    const { rowClues, colClues, totalFilled } = extractClues(solution);

    // Avoid trivial all-full or ultra-empty grids
    const fillRatio = totalFilled / (size * size);
    if (fillRatio < 0.24 || fillRatio > 0.84) continue;

    // Avoid trivial full-row/full-col clues dominating difficult grids
    if (difficulty === 'difficile') {
      const fullLines =
        rowClues.filter((cl) => cl.length === 1 && cl[0] === size).length +
        colClues.filter((cl) => cl.length === 1 && cl[0] === size).length;
      if (fullLines > 0) continue;
    }

    const solveResult = solveByLineLogic(rowClues, colClues);
    if (!solveResult.solved) continue;

    const { passes, firstPassRatio } = solveResult;

    // Score how well this puzzle fits the target difficulty
    let score = 0;
    let exactMatch = false;

    if (difficulty === 'facile') {
      // High first-pass deduction, few passes
      score = firstPassRatio * 10 - passes * 0.6;
      if (passes <= 3 && firstPassRatio >= 0.48) exactMatch = true;
    } else if (difficulty === 'moyen') {
      // Balanced iterative solving
      const targetFirst = 0.35;
      score = 10 - Math.abs(firstPassRatio - targetFirst) * 14 + Math.min(passes, 6) * 0.4;
      if (passes >= 2 && firstPassRatio >= 0.16 && firstPassRatio <= 0.56) {
        exactMatch = true;
      }
    } else {
      // Difficile: low first-pass overlap, deeper propagation chain
      score = (1 - firstPassRatio) * 10 + Math.min(passes, 12) * 0.9;
      if (passes >= (size === 5 ? 2 : 4) && firstPassRatio <= 0.32) {
        exactMatch = true;
      }
    }

    const candidate: PicrossPuzzle = {
      id: `${size}-${difficulty}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      size,
      difficulty,
      solution,
      rowClues,
      colClues,
      totalFilled,
      metrics: { passes, firstPassRatio },
    };

    if (exactMatch) {
      return candidate;
    }

    if (score > bestScore) {
      bestScore = score;
      bestCandidate = candidate;
    }
  }

  if (bestCandidate) return bestCandidate;

  // Deterministic guaranteed-solvable fallback (rarely needed)
  const fallback: boolean[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => (r + c) % 2 === 0 || r === 0)
  );
  const { rowClues, colClues, totalFilled } = extractClues(fallback);
  return {
    id: `${size}-${difficulty}-fallback-${Date.now()}`,
    size,
    difficulty,
    solution: fallback,
    rowClues,
    colClues,
    totalFilled,
    metrics: { passes: 2, firstPassRatio: 0.5 },
  };
}

/**
 * Checks whether the player's current grid satisfies ALL row and column clues.
 * (Works even in Free Mode for any valid solution.)
 */
export function isPuzzleSolved(
  playerGrid: CellState[][],
  rowClues: number[][],
  colClues: number[][]
): boolean {
  const N = playerGrid.length;
  for (let r = 0; r < N; r++) {
    const line = playerGrid[r].map((c) => c === 'filled');
    if (!cluesEqual(computeClues(line), rowClues[r])) return false;
  }
  for (let c = 0; c < N; c++) {
    const line = new Array<boolean>(N);
    for (let r = 0; r < N; r++) line[r] = playerGrid[r][c] === 'filled';
    if (!cluesEqual(computeClues(line), colClues[c])) return false;
  }
  return true;
}

/**
 * Determines which individual clue numbers in a line are reliably completed,
 * plus whether the entire line's clues are satisfied.
 */
export function getLineClueStatus(
  line: CellState[],
  clues: number[]
): { lineComplete: boolean; completedClues: boolean[] } {
  const currentRuns = computeClues(line.map((c) => c === 'filled'));
  if (cluesEqual(currentRuns, clues)) {
    return {
      lineComplete: true,
      completedClues: clues.map(() => true),
    };
  }

  const completed = clues.map(() => false);
  if (clues.length === 1 && clues[0] === 0) {
    const allCrossed = line.every((c) => c === 'crossed');
    return { lineComplete: allCrossed, completedClues: [allCrossed] };
  }

  // Forward scan up to first empty cell
  let clueIdx = 0;
  let i = 0;
  while (i < line.length && clueIdx < clues.length) {
    if (line[i] === 'empty') break;
    if (line[i] === 'crossed') {
      i++;
      continue;
    }
    let run = 0;
    while (i < line.length && line[i] === 'filled') {
      run++;
      i++;
    }
    if (i < line.length && line[i] === 'empty') break; // Unbounded block
    if (run === clues[clueIdx]) {
      completed[clueIdx] = true;
      clueIdx++;
    } else {
      break;
    }
  }

  // Backward scan up to last empty cell
  let backClueIdx = clues.length - 1;
  let j = line.length - 1;
  while (j >= 0 && backClueIdx >= clueIdx) {
    if (line[j] === 'empty') break;
    if (line[j] === 'crossed') {
      j--;
      continue;
    }
    let run = 0;
    while (j >= 0 && line[j] === 'filled') {
      run++;
      j--;
    }
    if (j >= 0 && line[j] === 'empty') break;
    if (run === clues[backClueIdx]) {
      completed[backClueIdx] = true;
      backClueIdx--;
    } else {
      break;
    }
  }

  return { lineComplete: false, completedClues: completed };
}

/**
 * Finds a helpful logical hint (or highlights a mistake to correct in Free mode).
 */
export function findSmartHint(
  playerGrid: CellState[][],
  puzzle: PicrossPuzzle
): HintResult | null {
  const N = puzzle.size;

  // First check if player has any incorrect cell compared to the unique solution
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cell = playerGrid[r][c];
      const shouldFill = puzzle.solution[r][c];
      if (cell === 'filled' && !shouldFill) {
        return { r, c, target: 'crossed', isCorrection: true };
      }
      if (cell === 'crossed' && shouldFill) {
        return { r, c, target: 'filled', isCorrection: true };
      }
    }
  }

  // Convert current player state to SolverCell
  const solverGrid: SolverCell[][] = playerGrid.map((row) =>
    row.map((cell) => (cell === 'filled' ? 1 : cell === 'crossed' ? -1 : 0))
  );

  // Look for a direct DP deduction on any row or column
  for (let r = 0; r < N; r++) {
    const res = solveLineDP(solverGrid[r], puzzle.rowClues[r]);
    if (res.valid && res.changed) {
      for (let c = 0; c < N; c++) {
        if (solverGrid[r][c] === 0 && res.nextLine[c] === 1) {
          return { r, c, target: 'filled', isCorrection: false };
        }
      }
    }
  }

  for (let c = 0; c < N; c++) {
    const colLine: SolverCell[] = new Array(N);
    for (let r = 0; r < N; r++) colLine[r] = solverGrid[r][c];
    const res = solveLineDP(colLine, puzzle.colClues[c]);
    if (res.valid && res.changed) {
      for (let r = 0; r < N; r++) {
        if (solverGrid[r][c] === 0 && res.nextLine[r] === 1) {
          return { r, c, target: 'filled', isCorrection: false };
        }
      }
    }
  }

  // Otherwise reveal an empty solution cell (preferring filled cells)
  const missingFilled: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (playerGrid[r][c] === 'empty' && puzzle.solution[r][c]) {
        missingFilled.push({ r, c });
      }
    }
  }
  if (missingFilled.length > 0) {
    const pick = missingFilled[Math.floor(Math.random() * missingFilled.length)];
    return { r: pick.r, c: pick.c, target: 'filled', isCorrection: false };
  }

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (playerGrid[r][c] === 'empty' && !puzzle.solution[r][c]) {
        return { r, c, target: 'crossed', isCorrection: false };
      }
    }
  }

  return null;
}
