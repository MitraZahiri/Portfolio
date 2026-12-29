/**
 * Draws the maze of the back garden into src/garden.json.
 *
 *   node tools/maze.mjs
 *
 * Every cage stands at the closed end of an alley and looks out of it. The same number always
 * gives the same maze; afterwards garden.py, ground.py and pictures.py have to run again.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../src/garden.json', import.meta.url);
const plan = JSON.parse(readFileSync(FILE, 'utf8'));
const { minX, maxX, minZ, maxZ } = plan.bounds;
const [COLS, ROWS, HALF] = [9, 6, 0.36];
const [W, D] = [(maxX - minX) / COLS, (maxZ - minZ) / ROWS];
const id = (c, r) => r * COLS + c;
const shut = new Set([id(8, 4), id(8, 5)]); // the greenhouse
const glade = [id(3, 2), id(4, 2), id(3, 3), id(4, 3)]; // an open place with the apple tree
const START = [id(0, 3), id(0, 4)]; // the way in lies between these two
const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const around = (i) => {
  const [c, r] = [i % COLS, Math.floor(i / COLS)];
  return [[c, r + 1], [c, r - 1], [c + 1, r], [c - 1, r]].filter(([x, y]) => x >= 0 && y >= 0 && x < COLS && y < ROWS).map(([x, y]) => id(x, y)).filter((n) => !shut.has(n));
};

function draw(seed) {
  let a = seed;
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ways = new Set([key(...START), key(glade[0], glade[1]), key(glade[2], glade[3]), key(glade[0], glade[2]), key(glade[1], glade[3])]);
  const seen = new Set([START[0], START[1]]);
  const stack = [...START];
  while (stack.length) {
    // Mostly onwards, sometimes from an earlier place: without that the alleys get endless
    const which = next() < 0.55 ? stack.length - 1 : Math.floor(next() * stack.length);
    const here = stack[which];
    const free = around(here).filter((n) => !seen.has(n));
    if (!free.length) { stack.splice(which, 1); continue; }
    const to = free[Math.floor(next() * free.length)];
    ways.add(key(here, to));
    const new_ = glade.includes(to) ? glade : [to];
    for (const n of new_) { seen.add(n); stack.push(n); }
  }
  const doors = (i) => around(i).filter((n) => ways.has(key(i, n)));
  const far = new Map(START.map((s) => [s, 0]));
  for (const list = [...START]; list.length;) { const i = list.shift(); for (const n of doors(i)) if (!far.has(n)) { far.set(n, far.get(i) + 1); list.push(n); } }
  const ends = [...far.keys()].filter((i) => doors(i).length === 1 && doors(i)[0] === i + COLS && far.get(i) >= 6 && !START.includes(i));
  return { ways, doors, far, ends, next };
}

/** Five ends that lie as far from each other as they can. */
function spread(ends) {
  let best = { gap: -1 };
  const gapOf = (list) => { let g = Infinity; for (const a of list) for (const b of list) if (a < b) g = Math.min(g, Math.hypot(a % COLS - b % COLS, Math.floor(a / COLS) - Math.floor(b / COLS))); return g; };
  const pick = (from, list) => {
    if (list.length === 5) { const gap = gapOf(list); if (gap > best.gap) best = { gap, list }; return; }
    for (let i = from; i < ends.length; i++) pick(i + 1, [...list, ends[i]]);
  };
  pick(0, []);
  return best;
}

let best = { score: -Infinity };
for (let seed = 1; seed < 40000; seed++) {
  const m = draw(seed);
  if (m.ends.length < 5) continue;
  const { gap, list } = spread(m.ends);
  const steps = list.map((i) => m.far.get(i));
  const score = gap * 4 - steps.reduce((n, s) => n + Math.max(0, 8 - s) * 2 + Math.max(0, s - 13), 0); // 25 to 45 metres of walking
  if (score > best.score) best = { score, seed, list, steps, gap, m };
}
const { m, list } = best;
const x = (c) => minX + c * W;
const z = (r) => minZ + r * D;
const round = (v) => Math.round(v * 100) / 100;

const hedges = [];
const wall = (a, b) => !(shut.has(a) && shut.has(b)) && !m.ways.has(key(a, b));
for (let r = 1; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const from = c;
  while (c < COLS && wall(id(c, r - 1), id(c, r))) c++;
  if (c > from) hedges.push([x((from + c) / 2), z(r), ((c - from) * W) / 2 + (from ? HALF : 0) / 2 + (c < COLS ? HALF : 0) / 2, HALF, from ? HALF : 0, c < COLS ? HALF : 0]);
}
for (let c = 1; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
  const from = r;
  while (r < ROWS && wall(id(c - 1, r), id(c, r))) r++;
  if (r > from) hedges.push([x(c), z((from + r) / 2), HALF, ((r - from) * D) / 2, 0, 0]);
}
plan.hedges = hedges.map(([hx, hz, hw, hd, a, b]) => [round(hx + (b - a) / 2), round(hz), round(hw), round(hd)]);
plan.tall = 2.4;
plan.cages = list.map((i) => [round(x(i % COLS + 0.5) - 0.3), round(z(Math.floor(i / COLS) + 0.5) - 0.45)]);
plan.greenhouse = [15.6, round(z(5)), 1.4, 2.2];
plan.trees[0] = [round(x(4)), round(z(3)), 6.9, 2.1];

// Beds lie along a wall, in the longest alley beside it
const longest = (cells) => { let run = [cells[0]]; let top = run; for (const i of cells.slice(1)) { if (m.ways.has(key(run.at(-1), i))) run.push(i); else run = [i]; if (run.length > top.length) top = [...run]; } return top; };
const south = longest([1, 2, 3, 4, 5, 6, 7].map((c) => id(c, 5)));
const east = longest([0, 1, 2, 3].map((r) => id(8, r)).filter((i) => !list.includes(i)));
const [s0, s1] = [south[0] % COLS, south.at(-1) % COLS + 1];
const [e0, e1] = [Math.floor(east[0] / COLS), Math.floor(east.at(-1) / COLS) + 1];
plan.beds = [[round(x((s0 + s1) / 2)), maxZ - 0.4, round(((s1 - s0) * W) / 2 - 0.7), 0.32], [maxX - 0.4, round(z((e0 + e1) / 2)), 0.32, round(((e1 - e0) * D) / 2 - 0.7)]];

// Old stepping stones, here and there: they tell nothing about the way
plan.stones = [];
for (const way of m.ways) {
  if (m.next() > 0.45) continue;
  const [a, b] = way.split('-').map(Number).map((i) => [x(i % COLS + 0.5), z(Math.floor(i / COLS) + 0.5)]);
  plan.stones.push([...a, ...b].map(round));
}

const lines = Object.entries(plan).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v).replaceAll(',', ', ').replaceAll(':', ': ')}`);
writeFileSync(FILE, `{\n${lines.join(',\n')}\n}\n`);

// What it looks like
const rows = [];
for (let r = 0; r < ROWS; r++) {
  let [top, mid] = ['', ''];
  for (let c = 0; c < COLS; c++) {
    const i = id(c, r);
    top += `+${r && !wall(i - COLS, i) ? '   ' : '---'}`;
    mid += `${c ? (wall(i - 1, i) ? '|' : ' ') : (START.includes(i) ? '>' : '|')} ${list.includes(i) ? 'C' : shut.has(i) ? '#' : glade.includes(i) ? '*' : ' '} `;
  }
  rows.push(`${top}+`, `${mid}|`);
}
console.log(rows.join('\n'), `\nseed ${best.seed}, steps to the cages ${best.steps}, apart ${best.gap.toFixed(1)}, hedges ${plan.hedges.length}, metres ${plan.hedges.reduce((n, h) => n + 2 * Math.max(h[2], h[3]), 0).toFixed(0)}`);
