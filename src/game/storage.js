const STATE_KEY = 'blockblaster.state.v1';
const BEST_KEY = 'blockblaster.best';
const MUTED_KEY = 'blockblaster.muted';

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode, quota); the game still works.
  }
};

export const loadBest = () => Number(read(BEST_KEY)) || 0;
export const saveBest = (best) => write(BEST_KEY, best);

export function loadState() {
  const state = read(STATE_KEY);
  if (!state || !Array.isArray(state.board) || !Array.isArray(state.tray) || state.gameOver) return null;
  return state;
}
export const saveState = (state) => write(STATE_KEY, state);

export const loadMuted = () => read(MUTED_KEY) === true;
export const saveMuted = (muted) => write(MUTED_KEY, muted);
