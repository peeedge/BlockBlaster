import { forwardRef } from 'react';
import { SIZE } from '../game/logic.js';

/**
 * preview: { cells: Set<key>, rows: number[], cols: number[], color } | null
 * clearing: { id, cells: [{ r, c, color, delay }] } | null
 * placed: { id, keys: Set<key> } | null
 */
const Board = forwardRef(function Board({ board, preview, clearing, placed }, gridRef) {
  const clearRows = new Set(preview?.rows ?? []);
  const clearCols = new Set(preview?.cols ?? []);

  const cells = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const key = r * SIZE + c;
      const filled = board[r][c];
      const ghost = !filled && preview?.cells.has(key);
      const willClear = clearRows.has(r) || clearCols.has(c);
      const justPlaced = placed?.keys.has(key);

      let className = 'cell';
      let color = filled;
      if (ghost) {
        className += willClear ? ' block' : ' ghost';
        color = preview.color;
      } else if (filled) {
        className += ' block';
        if (willClear) {
          color = preview.color;
          className += ' glow';
        }
        if (justPlaced) className += ' placed';
      }
      if (color) className += ` c-${color}`;

      cells.push(
        <div
          key={justPlaced ? `${key}-${placed.id}` : key}
          data-cell={key}
          className={className}
        />,
      );
    }
  }

  return (
    <div className="board">
      <div className="grid" ref={gridRef}>
        {cells}
      </div>
      {clearing && (
        <div className="grid overlay" key={clearing.id}>
          {clearing.cells.map(({ r, c, color, delay }) => (
            <div
              key={`${r}-${c}`}
              className={`cell block c-${color} shatter`}
              style={{ gridRow: r + 1, gridColumn: c + 1, animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
});

export default Board;
