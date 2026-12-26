/**
 * Renders a piece as absolutely positioned blocks.
 * `cell` and `gap` are CSS lengths so the same component works in the tray
 * (CSS-variable sizes) and while dragging (measured pixel sizes).
 */
export default function PieceView({ piece, cell, gap, className = '', style }) {
  const span = (n) => `calc(${n} * ${cell} + ${Math.max(0, n - 1)} * ${gap})`;
  return (
    <div
      className={`piece ${className}`}
      style={{ width: span(piece.w), height: span(piece.h), ...style }}
    >
      {piece.cells.map(([r, c]) => (
        <div
          key={`${r}-${c}`}
          className={`block c-${piece.color}`}
          style={{
            width: cell,
            height: cell,
            left: `calc(${c} * (${cell} + ${gap}))`,
            top: `calc(${r} * (${cell} + ${gap}))`,
          }}
        />
      ))}
    </div>
  );
}
