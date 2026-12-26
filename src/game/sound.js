// Tiny WebAudio synth so the game has feedback without shipping audio files.
let ctx = null;
let muted = false;

export const setMuted = (value) => {
  muted = value;
};

function audio() {
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { start = 0, duration = 0.12, type = 'sine', gain = 0.15 } = {}) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export const sounds = {
  pick: () => tone(520, { duration: 0.06, type: 'triangle', gain: 0.08 }),
  place: () => tone(220, { duration: 0.1, type: 'square', gain: 0.06 }),
  invalid: () => tone(140, { duration: 0.12, type: 'sawtooth', gain: 0.05 }),
  clear: (lines, combo) => {
    const base = 440 * Math.pow(2, Math.min(combo, 8) / 12);
    const notes = [0, 4, 7, 12, 16, 19].slice(0, Math.min(2 + lines, 6));
    notes.forEach((n, i) =>
      tone(base * Math.pow(2, n / 12), { start: i * 0.06, duration: 0.18, type: 'triangle', gain: 0.12 }),
    );
  },
  gameOver: () => {
    [392, 330, 262, 196].forEach((f, i) => tone(f, { start: i * 0.15, duration: 0.3, type: 'triangle', gain: 0.12 }));
  },
};

export const vibrate = (ms) => {
  if (!muted && navigator.vibrate) navigator.vibrate(ms);
};
