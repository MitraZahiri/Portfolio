/**
 * The rules of the two lines in the great hall. Ten metres of cloth come along each: one has an
 * empty piece in the middle for whoever is there now, the other has four for what was drawn before.
 * Knows nothing about the page or three.js.
 */
export const LONG = 10; // metres
export const WIDE = 1.8;
export const EMPTY = [4.2, 6.6]; // where nobody has painted yet, in metres from the front
/** The four pieces of the other cloth: the middle of each, in metres from the front, and how large they are. */
export const KEPT = { at: [1.25, 3.75, 6.25, 8.75], w: 1.92, h: 1.44 };
const SPEED = 2.3;
const ENOUGH = 0.22; // so much paint brings all the colour back
const GRID = [40, 30];

/** from, to: the ends of the belt. stop: where the middle of the empty piece comes to rest. */
export function createCloth({ from, to, stop }) {
  const rest = stop + (EMPTY[0] + EMPTY[1]) / 2;
  let stage = 'still';
  let front = from; // where its front edge is
  let strokes = [];
  let made = 0; // pictures that were finished
  const seen = new Set(); // squares of the empty piece that have paint on them

  function wet(size, [x, y]) {
    const r = size / 2;
    const [w, h] = GRID;
    for (let i = Math.floor((x - r) * w); i <= (x + r) * w; i++) {
      for (let k = Math.floor((y - r * 4 / 3) * h); k <= (y + r * 4 / 3) * h; k++) if (i >= 0 && k >= 0 && i < w && k < h) seen.add(i + k * w);
    }
  }

  return {
    get stage() { return stage; },
    get front() { return front; },
    get moving() { return stage === 'comes' || stage === 'goes'; },
    get made() { return made; },
    get strokes() { return strokes; },
    /** How much of the colour has come back, 0 to 1. */
    get share() { return made ? 1 : Math.min(1, seen.size / (GRID[0] * GRID[1]) / ENOUGH); },

    start() { if (stage !== 'still') return false; stage = 'comes'; return true; },
    /** To the cloth, and away from it again without being done. */
    sit() { if (stage !== 'here') return false; stage = 'painting'; return true; },
    rise() { if (stage !== 'painting') return false; stage = 'here'; return true; },

    /** A new stroke. size and places are parts of the width, 0 to 1. */
    begin(colour, size, x, y) {
      if (stage !== 'painting') return null;
      const stroke = { colour, size, points: [[x, y]] };
      strokes.push(stroke);
      wet(size, [x, y]);
      return stroke;
    },
    /** The stroke goes on. False if the hand has not moved. */
    draw(x, y) {
      const last = strokes.at(-1);
      if (stage !== 'painting' || !last) return false;
      const [a, b] = last.points.at(-1);
      const far = Math.hypot(x - a, y - b);
      if (far < 0.002) return false;
      const steps = Math.ceil(far / 0.02);
      for (let i = 1; i <= steps; i++) wet(last.size, [a + ((x - a) * i) / steps, b + ((y - b) * i) / steps]);
      last.points.push([x, y]);
      return true;
    },
    undo() {
      if (stage !== 'painting' || !strokes.length) return false;
      strokes.pop();
      seen.clear();
      for (const s of strokes) s.points.forEach((p) => wet(s.size, p));
      return true;
    },

    /** Done: the cloth goes on. An empty one stays where it is. */
    finish() {
      if (stage !== 'painting') return false;
      if (!strokes.length) { stage = 'here'; return false; }
      stage = 'goes';
      made += 1;
      return true;
    },

    /** Returns 'here' when it has stopped, and 'gone' when it has left the belt and comes again from the start. */
    update(dt) {
      if (stage === 'comes') {
        front = Math.min(rest, front + dt * Math.min(SPEED, 0.12 + (rest - front) * 1.6));
        if (rest - front < 0.004) { front = rest; stage = 'here'; return 'here'; }
      } else if (stage === 'goes') {
        front += dt * SPEED * Math.min(1, 0.15 + (front - rest) * 0.8);
        if (front - LONG > to) {
          front = from;
          strokes = [];
          seen.clear();
          stage = 'comes';
          return 'gone';
        }
      }
      return null;
    },
  };
}
