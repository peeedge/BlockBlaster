import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Board from './components/Board.jsx';
import PieceView from './components/PieceView.jsx';
import useCountUp from './hooks/useCountUp.js';
import { SIZE, anyFit, applyMove, newGame, previewClears } from './game/logic.js';
import { setMuted, sounds, vibrate } from './game/sound.js';
import { loadBest, loadMuted, loadState, saveBest, saveMuted, saveState } from './game/storage.js';

const PRAISE = ['', 'Good!', 'Great!', 'Excellent!', 'Amazing!', 'Unbelievable!', 'Legendary!'];

function initialState() {
  const best = loadBest();
  const saved = loadState();
  return saved ? { ...saved, best: Math.max(best, saved.best ?? 0) } : newGame(best);
}

/** Reads cell geometry from the rendered grid so dragging lines up exactly. */
function measureGrid(grid) {
  const first = grid.querySelector('[data-cell="0"]').getBoundingClientRect();
  const second = grid.querySelector('[data-cell="1"]').getBoundingClientRect();
  const step = second.left - first.left;
  return { left: first.left, top: first.top, step, cell: first.width, gap: step - first.width };
}

/** Where the dragged piece is drawn and which board cell it snaps to. */
function dragGeometry(drag, piece, m) {
  const width = piece.w * m.step - m.gap;
  const height = piece.h * m.step - m.gap;
  const lift = drag.pointerType === 'mouse' ? 0 : height / 2 + m.step * 1.2;
  const left = drag.x - width / 2;
  const top = drag.y - height / 2 - lift;
  return {
    left,
    top,
    row: Math.round((top - m.top) / m.step),
    col: Math.round((left - m.left) / m.step),
  };
}

let effectId = 0;

export default function App() {
  const [game, setGame] = useState(initialState);
  const [drag, setDrag] = useState(null);
  const [clearing, setClearing] = useState(null);
  const [placed, setPlaced] = useState(null);
  const [popups, setPopups] = useState([]);
  const [showGameOver, setShowGameOver] = useState(game.gameOver);
  const [muted, setMutedState] = useState(loadMuted);

  const gridRef = useRef(null);
  const metricsRef = useRef(null);
  const dragRef = useRef(null);
  const gameRef = useRef(game);
  const bestAtStartRef = useRef(game.best);
  gameRef.current = game;
  dragRef.current = drag;

  const displayScore = useCountUp(game.score);

  useEffect(() => {
    saveState(game);
    saveBest(game.best);
  }, [game]);

  useEffect(() => {
    setMuted(muted);
    saveMuted(muted);
  }, [muted]);

  const dragPiece = drag ? game.tray[drag.index] : null;
  const geometry = drag && dragPiece && metricsRef.current ? dragGeometry(drag, dragPiece, metricsRef.current) : null;

  const preview = useMemo(() => {
    if (!geometry || !dragPiece) return null;
    const clears = previewClears(game.board, dragPiece, geometry.row, geometry.col);
    if (!clears) return null;
    const cells = new Set(dragPiece.cells.map(([r, c]) => (geometry.row + r) * SIZE + geometry.col + c));
    return { cells, rows: clears.rows, cols: clears.cols, color: dragPiece.color };
  }, [game.board, dragPiece, geometry?.row, geometry?.col]);

  const addPopup = useCallback((popup) => {
    const id = ++effectId;
    setPopups((list) => [...list, { ...popup, id }]);
    setTimeout(() => setPopups((list) => list.filter((p) => p.id !== id)), 1300);
  }, []);

  const commitMove = useCallback(
    (index, row, col) => {
      const outcome = applyMove(gameRef.current, index, row, col);
      if (!outcome) return false;
      const { state, result } = outcome;
      setGame(state);

      const id = ++effectId;
      setPlaced({ id, keys: new Set(result.piece.cells.map(([r, c]) => (row + r) * SIZE + col + c)) });

      if (result.lines > 0) {
        const cr = row + result.piece.h / 2;
        const cc = col + result.piece.w / 2;
        setClearing({
          id,
          cells: result.cleared.map((cell) => ({
            ...cell,
            delay: Math.round(Math.hypot(cell.r - cr, cell.c - cc) * 35),
          })),
        });
        setTimeout(() => setClearing((current) => (current?.id === id ? null : current)), 900);

        const praise = result.perfect ? 'Perfect Clear!' : PRAISE[Math.min(result.lines, PRAISE.length - 1)];
        addPopup({
          title: result.combo > 1 ? `Combo ${result.combo}` : praise,
          subtitle: result.combo > 1 ? praise : '',
          points: result.points,
          big: result.lines > 1 || result.combo > 1 || result.perfect,
        });
        sounds.clear(result.lines, result.combo);
        vibrate(result.lines > 1 ? [20, 30, 40] : 25);
      } else {
        sounds.place();
      }

      if (state.gameOver) {
        setTimeout(() => {
          sounds.gameOver();
          setShowGameOver(true);
        }, 900);
      }
      return true;
    },
    [addPopup],
  );

  const onPiecePointerDown = (index) => (e) => {
    const piece = game.tray[index];
    if (!piece || game.gameOver || drag) return;
    e.preventDefault();
    metricsRef.current = measureGrid(gridRef.current);
    setDrag({ index, x: e.clientX, y: e.clientY, pointerId: e.pointerId, pointerType: e.pointerType });
    sounds.pick();
  };

  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return undefined;

    const onMove = (e) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      e.preventDefault();
      setDrag({ ...current, x: e.clientX, y: e.clientY });
    };
    const onUp = (e) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      const piece = gameRef.current.tray[current.index];
      const m = metricsRef.current;
      if (piece && m) {
        const { row, col } = dragGeometry({ ...current, x: e.clientX, y: e.clientY }, piece, m);
        const overBoard = row > -piece.h && row < SIZE && col > -piece.w && col < SIZE;
        if (!commitMove(current.index, row, col) && overBoard) sounds.invalid();
      }
      setDrag(null);
    };
    const onCancel = () => setDrag(null);

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [dragging, commitMove]);

  const restart = (askFirst) => {
    if (askFirst && game.moves > 0 && !game.gameOver && !window.confirm('Start a new game? Current progress will be lost.')) {
      return;
    }
    bestAtStartRef.current = game.best;
    setGame(newGame(game.best));
    setShowGameOver(false);
    setClearing(null);
    setPlaced(null);
    setPopups([]);
  };

  const newRecord = game.score > 0 && game.score > bestAtStartRef.current;
  const comboActive = game.combo > 1;

  return (
    <div className="app">
      <header className="topbar">
        <div className="best" title="Best score">
          <span className="crown" aria-hidden>♛</span>
          {game.best.toLocaleString()}
        </div>
        <div className="actions">
          <button type="button" className="icon-btn" onClick={() => setMutedState((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'}>
            {muted ? '🔇' : '🔊'}
          </button>
          <button type="button" className="icon-btn" onClick={() => restart(true)} aria-label="New game">
            ↻
          </button>
        </div>
      </header>

      <div className="score-area">
        <div className="score">{displayScore.toLocaleString()}</div>
        <div className={`combo-badge ${comboActive ? 'on' : ''}`}>Combo ×{game.combo}</div>
      </div>

      <main className="board-wrap">
        <Board ref={gridRef} board={game.board} preview={preview} clearing={clearing} placed={placed} />
        <div className="popups">
          {popups.map((p) => (
            <div key={p.id} className={`popup ${p.big ? 'big' : ''}`}>
              {p.title && <div className="popup-title">{p.title}</div>}
              {p.subtitle && <div className="popup-sub">{p.subtitle}</div>}
              <div className="popup-points">+{p.points}</div>
            </div>
          ))}
        </div>
        {game.gameOver && !showGameOver && <div className="no-space">No more space!</div>}
      </main>

      <section className="tray">
        {game.tray.map((piece, i) => {
          const fits = piece && anyFit(game.board, piece.cells);
          const hidden = drag?.index === i;
          return (
            <div
              key={piece?.id ?? `empty-${i}`}
              className={`slot ${piece ? 'has-piece' : ''} ${piece && !fits ? 'blocked' : ''}`}
              role={piece ? 'button' : undefined}
              aria-label={piece ? `Piece ${i + 1} (${piece.cells.length} blocks${fits ? '' : ', does not fit'})` : undefined}
              onPointerDown={onPiecePointerDown(i)}
            >
              {piece && (
                <PieceView
                  piece={piece}
                  cell="var(--tray-cell)"
                  gap="var(--tray-gap)"
                  className={`tray-piece ${hidden ? 'hidden' : ''}`}
                />
              )}
            </div>
          );
        })}
      </section>

      {geometry && dragPiece && (
        <PieceView
          piece={dragPiece}
          cell={`${metricsRef.current.cell}px`}
          gap={`${metricsRef.current.gap}px`}
          className="drag-piece"
          style={{ transform: `translate3d(${geometry.left}px, ${geometry.top}px, 0)` }}
        />
      )}

      {showGameOver && (
        <div className="modal-backdrop">
          <div className="modal">
            <h2>{newRecord ? 'New Best!' : 'Game Over'}</h2>
            <div className="modal-label">Score</div>
            <div className="modal-score">{game.score.toLocaleString()}</div>
            <div className="modal-best">
              <span className="crown" aria-hidden>♛</span> Best {game.best.toLocaleString()}
            </div>
            <button type="button" className="play-btn" onClick={() => restart(false)}>
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
