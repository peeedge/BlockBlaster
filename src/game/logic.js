import { randomPiece } from './shapes.js';

export const SIZE = 8;
export const TRAY_SIZE = 3;
// A combo survives this many consecutive placements without a clear.
export const COMBO_GRACE_MOVES = 3;

export const emptyBoard = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(null));

export function canPlace(board, cells, row, col) {
  for (const [r, c] of cells) {
    const rr = row + r;
    const cc = col + c;
    if (rr < 0 || rr >= SIZE || cc < 0 || cc >= SIZE || board[rr][cc]) return false;
  }
  return true;
}

export function anyFit(board, cells) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (canPlace(board, cells, r, c)) return true;
    }
  }
  return false;
}

export function findFullLines(board) {
  const rows = [];
  const cols = [];
  for (let i = 0; i < SIZE; i++) {
    if (board[i].every(Boolean)) rows.push(i);
    if (board.every((row) => row[i])) cols.push(i);
  }
  return { rows, cols };
}

/** Places a piece and resolves line clears. Assumes the placement is valid. */
export function placeAndClear(board, piece, row, col) {
  const next = board.map((r) => r.slice());
  for (const [r, c] of piece.cells) next[row + r][col + c] = piece.color;

  const { rows, cols } = findFullLines(next);
  const cleared = [];
  const clearedKeys = new Set();
  const mark = (r, c) => {
    const key = r * SIZE + c;
    if (!clearedKeys.has(key)) {
      clearedKeys.add(key);
      cleared.push({ r, c, color: next[r][c] });
    }
  };
  rows.forEach((r) => {
    for (let c = 0; c < SIZE; c++) mark(r, c);
  });
  cols.forEach((c) => {
    for (let r = 0; r < SIZE; r++) mark(r, c);
  });
  cleared.forEach(({ r, c }) => {
    next[r][c] = null;
  });

  return { board: next, rows, cols, lines: rows.length + cols.length, cleared };
}

/** Cells that would be cleared if `piece` were dropped at (row, col). */
export function previewClears(board, piece, row, col) {
  if (!canPlace(board, piece.cells, row, col)) return null;
  const { rows, cols } = placeAndClear(board, piece, row, col);
  return { rows, cols };
}

export const isBoardEmpty = (board) => board.every((row) => row.every((cell) => !cell));

export const PERFECT_CLEAR_BONUS = 300;

/**
 * Score for one move:
 * - 1 point per block placed
 * - line clears: 10 points per cleared block-line, scaled up for multi-line clears
 * - multiplied by the current combo streak
 */
export function scoreMove({ blocks, lines, combo, perfect }) {
  let points = blocks;
  if (lines > 0) {
    const lineBase = 10 * SIZE * lines * (lines + 1) / 2;
    points += lineBase * Math.max(1, combo);
  }
  if (perfect) points += PERFECT_CLEAR_BONUS;
  return points;
}

/**
 * Deals a new tray. Tries to hand out three pieces that each fit somewhere,
 * falls back to a tray where at least one fits, and only then gives up.
 */
export function generateTray(board, rng = Math.random, attempts = 40) {
  let fallback = null;
  for (let i = 0; i < attempts; i++) {
    const tray = Array.from({ length: TRAY_SIZE }, () => randomPiece(rng));
    const fitting = tray.filter((p) => anyFit(board, p.cells)).length;
    if (fitting === TRAY_SIZE) return tray;
    if (fitting > 0 && !fallback) fallback = tray;
  }
  return fallback ?? Array.from({ length: TRAY_SIZE }, () => randomPiece(rng));
}

export const hasAnyMove = (board, tray) => tray.some((p) => p && anyFit(board, p.cells));

export function newGame(best = 0, rng = Math.random) {
  const board = emptyBoard();
  return {
    board,
    tray: generateTray(board, rng),
    score: 0,
    best,
    combo: 0,
    movesSinceClear: 0,
    moves: 0,
    gameOver: false,
  };
}

/**
 * Applies a move. Returns null for an invalid move, otherwise
 * `{ state, result }` where result describes what happened (for UI effects).
 */
export function applyMove(state, trayIndex, row, col, rng = Math.random) {
  const piece = state.tray[trayIndex];
  if (state.gameOver || !piece || !canPlace(state.board, piece.cells, row, col)) return null;

  const { board, lines, cleared, rows, cols } = placeAndClear(state.board, piece, row, col);

  let combo = state.combo;
  let movesSinceClear = state.movesSinceClear;
  if (lines > 0) {
    combo += 1;
    movesSinceClear = 0;
  } else {
    movesSinceClear += 1;
    if (movesSinceClear >= COMBO_GRACE_MOVES) combo = 0;
  }

  const perfect = lines > 0 && isBoardEmpty(board);
  const points = scoreMove({ blocks: piece.cells.length, lines, combo, perfect });

  let tray = state.tray.map((p, i) => (i === trayIndex ? null : p));
  if (tray.every((p) => !p)) tray = generateTray(board, rng);

  const score = state.score + points;
  const best = Math.max(state.best, score);
  const gameOver = !hasAnyMove(board, tray);

  return {
    state: { board, tray, score, best, combo, movesSinceClear, moves: state.moves + 1, gameOver },
    result: { points, lines, rows, cols, cleared, combo, perfect, piece, row, col },
  };
}
