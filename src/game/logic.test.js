import { describe, expect, it } from 'vitest';
import {
  SIZE,
  applyMove,
  canPlace,
  emptyBoard,
  generateTray,
  hasAnyMove,
  newGame,
  placeAndClear,
  scoreMove,
} from './logic.js';
import { FAMILIES, makePiece } from './shapes.js';

const line = (n) => makePiece(Array.from({ length: n }, (_, c) => [0, c]), 'red');
const dot = () => makePiece([[0, 0]], 'blue');

describe('shapes', () => {
  it('generates the expected number of orientations', () => {
    const count = (name) => FAMILIES.find((f) => f.name === name).shapes.length;
    expect(count('dot')).toBe(1);
    expect(count('line3')).toBe(2);
    expect(count('square2')).toBe(1);
    expect(count('corner3')).toBe(4);
    expect(count('l4')).toBe(8);
    expect(count('t')).toBe(4);
    expect(count('s')).toBe(4);
  });
});

describe('placement', () => {
  it('rejects out-of-bounds and overlapping placements', () => {
    const board = emptyBoard();
    expect(canPlace(board, line(3).cells, 0, 5)).toBe(true);
    expect(canPlace(board, line(3).cells, 0, 6)).toBe(false);
    board[0][1] = 'red';
    expect(canPlace(board, line(3).cells, 0, 0)).toBe(false);
  });

  it('clears a full row and a full column simultaneously', () => {
    const board = emptyBoard();
    for (let c = 0; c < SIZE; c++) if (c !== 3) board[2][c] = 'green';
    for (let r = 0; r < SIZE; r++) if (r !== 2) board[r][3] = 'green';
    const { board: next, lines, cleared } = placeAndClear(board, dot(), 2, 3);
    expect(lines).toBe(2);
    expect(cleared).toHaveLength(SIZE * 2 - 1);
    expect(next.flat().every((cell) => cell === null)).toBe(true);
  });
});

describe('scoring and combos', () => {
  it('scores blocks, lines, and combo multiplier', () => {
    expect(scoreMove({ blocks: 4, lines: 0, combo: 0 })).toBe(4);
    expect(scoreMove({ blocks: 4, lines: 1, combo: 1 })).toBe(84);
    expect(scoreMove({ blocks: 4, lines: 2, combo: 1 })).toBe(244);
    expect(scoreMove({ blocks: 4, lines: 1, combo: 3 })).toBe(244);
  });

  it('builds a combo and drops it after three moves without a clear', () => {
    let state = newGame();
    state.board = emptyBoard();
    for (let c = 0; c < SIZE - 1; c++) state.board[0][c] = 'red';
    state.tray = [dot(), dot(), dot()];

    state = applyMove(state, 0, 0, 7).state;
    expect(state.combo).toBe(1);

    state.tray = [dot(), dot(), dot()];
    state = applyMove(state, 0, 5, 5).state;
    state = applyMove(state, 1, 5, 6).state;
    expect(state.combo).toBe(1);
    state = applyMove(state, 2, 5, 7).state;
    expect(state.combo).toBe(0);
  });

  it('refills the tray once all three pieces are used', () => {
    let state = newGame();
    state.tray = [dot(), dot(), dot()];
    state = applyMove(state, 0, 0, 0).state;
    state = applyMove(state, 1, 0, 1).state;
    expect(state.tray.filter(Boolean)).toHaveLength(1);
    state = applyMove(state, 2, 0, 2).state;
    expect(state.tray.filter(Boolean)).toHaveLength(3);
  });
});

describe('game over', () => {
  it('detects when no piece fits', () => {
    const board = emptyBoard().map((row, r) => row.map((_, c) => ((r + c) % 2 === 0 ? 'red' : null)));
    expect(hasAnyMove(board, [line(2), null, null])).toBe(false);
    expect(hasAnyMove(board, [line(2), dot(), null])).toBe(true);
  });

  it('deals trays that fit an open board', () => {
    const tray = generateTray(emptyBoard());
    expect(tray).toHaveLength(3);
    expect(hasAnyMove(emptyBoard(), tray)).toBe(true);
  });
});
