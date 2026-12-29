/** The rules of the line where colours are mixed. Knows nothing about the page or three.js. */

/** Measures of red, yellow and blue. */
export const ORDERS = [
  { name: 'orange', parts: [1, 1, 0] },
  { name: 'green', parts: [0, 1, 1] },
  { name: 'violet', parts: [1, 0, 1] },
  { name: 'lime', parts: [0, 2, 1] },
  { name: 'indigo', parts: [1, 0, 2] },
];
export const BASES = ['red', 'yellow', 'blue'];
const FULL = 3; // measures that fit into a jar
const FAST = 0.8;
const SLOW = 0.4; // metres a second under a spout
const UNDER = 0.45; // how far beside the spout the powder still falls into the jar
const same = (a, b) => a.every((n, i) => n === b[i]);

/** What colour a jar has. Three in one are only mud, and that is a colour too. */
export function mixed(parts) {
  if (!parts.some(Boolean)) return null;
  return { 100: 'red', 200: 'red', 300: 'red', '010': 'yellow', '020': 'yellow', '030': 'yellow', '001': 'blue', '002': 'blue', '003': 'blue',
    110: 'orange', 210: 'flame', 120: 'sun', '011': 'green', '021': 'lime', '012': 'sea', 101: 'violet', 201: 'plum', 102: 'indigo' }[parts.join('')] ?? 'mud';
}

/** long: metres of belt. spouts: how far along it the three of them are. */
export function createLine(long, spouts) {
  let on = false;
  let at = 0;
  let parts = [0, 0, 0];
  let order = 0;
  let misses = 0; // wrong jars for this order
  const spout = (reach) => spouts.findIndex((s) => Math.abs(at - s) < reach);

  return {
    get on() { return on; },
    get at() { return at; },
    get parts() { return parts; },
    get order() { return ORDERS[order] ?? null; },
    get made() { return order; },
    get done() { return order === ORDERS.length; },
    get misses() { return misses; },
    start() { if (on) return false; on = true; return true; },

    /** One pull. 'in': it fell into the jar. 'spill': there was no jar, or it is full. */
    drop(i) {
      if (!on || spout(UNDER) !== i || parts.reduce((a, b) => a + b) === FULL) return 'spill';
      parts = parts.map((n, k) => n + (k === i ? 1 : 0));
      return 'in';
    },

    /** Returns 'good', 'bad', 'empty' or 'done' when a jar has reached the end. */
    update(dt) {
      if (!on) return null;
      at += dt * (spout(UNDER + 0.1) < 0 || this.done ? FAST : SLOW);
      if (at < long) return null;
      at = 0;
      const jar = parts;
      parts = [0, 0, 0];
      if (this.done) return null;
      if (same(jar, ORDERS[order].parts)) {
        order += 1;
        misses = 0;
        return this.done ? 'done' : 'good';
      }
      if (same(jar, parts)) return 'empty';
      misses += 1;
      return 'bad';
    },

    /** Which of the three the jar needs next, or -1. A jar that is spoiled needs nothing: the next one comes by itself. */
    hint() {
      if (!on || this.done) return -1;
      const want = ORDERS[order].parts;
      if (parts.some((n, i) => n > want[i] || (n < want[i] && at > spouts[i] + UNDER))) return want.findIndex((n) => n > 0);
      return want.findIndex((n, i) => n > parts[i]);
    },
  };
}
