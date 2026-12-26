// Piece definitions. Each family lists a base pattern ('#' = filled) and
// whether rotations / mirror images are distinct pieces of that family.

function parse(pattern) {
  const cells = [];
  pattern.split('/').forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === '#') cells.push([r, c]);
    });
  });
  return cells;
}

function normalize(cells) {
  const minR = Math.min(...cells.map(([r]) => r));
  const minC = Math.min(...cells.map(([, c]) => c));
  return cells
    .map(([r, c]) => [r - minR, c - minC])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

const rotate = (cells) => normalize(cells.map(([r, c]) => [c, -r]));
const mirror = (cells) => normalize(cells.map(([r, c]) => [r, -c]));
const keyOf = (cells) => cells.map(([r, c]) => `${r},${c}`).join(';');

function orientations(pattern, { rotations = true, mirrors = false } = {}) {
  const seen = new Map();
  let bases = [normalize(parse(pattern))];
  if (mirrors) bases.push(mirror(bases[0]));
  for (let shape of bases) {
    const turns = rotations ? 4 : 1;
    for (let i = 0; i < turns; i++) {
      seen.set(keyOf(shape), shape);
      shape = rotate(shape);
    }
  }
  return [...seen.values()];
}

// Weights roughly mimic Block Blast: lines and small Ls are common,
// big squares and 5-long bars are rarer.
export const FAMILIES = [
  { name: 'dot', weight: 2, shapes: orientations('#') },
  { name: 'line2', weight: 6, shapes: orientations('##') },
  { name: 'line3', weight: 7, shapes: orientations('###') },
  { name: 'line4', weight: 6, shapes: orientations('####') },
  { name: 'line5', weight: 4, shapes: orientations('#####') },
  { name: 'square2', weight: 7, shapes: orientations('##/##', { rotations: false }) },
  { name: 'square3', weight: 3, shapes: orientations('###/###/###', { rotations: false }) },
  { name: 'rect2x3', weight: 4, shapes: orientations('###/###') },
  { name: 'corner3', weight: 6, shapes: orientations('#./##') },
  { name: 'l4', weight: 7, shapes: orientations('#./#./##', { mirrors: true }) },
  { name: 'bigCorner', weight: 4, shapes: orientations('#../#../###') },
  { name: 't', weight: 5, shapes: orientations('###/.#.') },
  { name: 's', weight: 4, shapes: orientations('.##/##.', { mirrors: true }) },
  { name: 'diag2', weight: 2, shapes: orientations('#./.#') },
  { name: 'diag3', weight: 1, shapes: orientations('#../.#./..#') },
];

export const COLORS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple'];

const TOTAL_WEIGHT = FAMILIES.reduce((sum, f) => sum + f.weight, 0);

let idCounter = 0;
const newId = () => `${Date.now().toString(36)}-${(idCounter++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function makePiece(cells, color) {
  const h = Math.max(...cells.map(([r]) => r)) + 1;
  const w = Math.max(...cells.map(([, c]) => c)) + 1;
  return { id: newId(), cells, w, h, color };
}

export function randomPiece(rng = Math.random) {
  let roll = rng() * TOTAL_WEIGHT;
  let family = FAMILIES[FAMILIES.length - 1];
  for (const f of FAMILIES) {
    roll -= f.weight;
    if (roll < 0) {
      family = f;
      break;
    }
  }
  const cells = family.shapes[Math.floor(rng() * family.shapes.length)];
  const color = COLORS[Math.floor(rng() * COLORS.length)];
  return makePiece(cells, color);
}
