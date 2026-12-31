/**
 * The rules of the three puzzles in the great hall: two cans, a sack with a stone in it, and a broken cable.
 * Nothing can be lost; whoever goes wrong starts again. Know nothing about the page or three.js.
 *
 * The stone and the break are not in one place from the start: every answer leaves as many places
 * open as it honestly can. So a lucky guess never wins, and whoever finds the good way always does.
 */
const largest = (sets, random) => {
  const size = Math.max(...sets.map((s) => s.length));
  const all = sets.map((s, i) => i).filter((i) => sets[i].length === size);
  return all[Math.floor(random() * all.length)];
};

export const LITRES = [5, 3];
export const WANTED = 4;

/** Two cans without any marks on them, and a mixture that needs exactly four litres. */
export function createCans() {
  let holds = [0, 0];
  let moves = 0;
  const done = () => holds[0] === WANTED;
  const set = (next) => {
    if (done() || next.every((v, i) => v === holds[i])) return false;
    holds = next;
    moves += 1;
    return true;
  };
  return {
    get holds() { return holds; },
    get moves() { return moves; },
    get done() { return done(); },
    /** Each returns false if nothing changes. can: 0 the big one, 1 the small one. */
    fill: (can) => set(holds.map((v, i) => (i === can ? LITRES[i] : v))),
    empty: (can) => set(holds.map((v, i) => (i === can ? 0 : v))),
    /** Into the other one, until this one is empty or the other one is full. */
    pour(can) {
      const much = Math.min(holds[can], LITRES[1 - can] - holds[1 - can]);
      return set(holds.map((v, i) => (i === can ? v - much : v + much)));
    },
    reset() { holds = [0, 0]; moves = 0; },
  };
}

export const SACKS = 9;
export const WEIGHINGS = 2;
const PAN = 4; // so many sacks have room on one side

/** Nine sacks, one a little heavier, and an old pair of scales that works twice. */
export function createScales(random = Math.random) {
  let where; // for every sack: 'shelf', 'left' or 'right'
  let left; // weighings
  let suspects;
  let done = false;
  let lean = null; // what the scales show: 'left', 'right', 'level' or null
  const on = (side) => where.flatMap((w, i) => (w === side ? [i] : []));
  const reset = () => { where = Array(SACKS).fill('shelf'); left = WEIGHINGS; suspects = where.map((_, i) => i); done = false; lean = null; };
  reset();
  return {
    get where() { return where; },
    get left() { return left; },
    get lean() { return lean; },
    get done() { return done; },
    /** The one with the stone, once it is found. */
    get heavy() { return done ? suspects[0] : null; },
    /** From the shelf to the left, to the right, and back; a full side is passed over. */
    move(sack) {
      if (done || !left) return false;
      const round = ['shelf', 'left', 'right'];
      let to = where[sack];
      do to = round[(round.indexOf(to) + 1) % 3]; while (to !== 'shelf' && on(to).length >= PAN);
      where[sack] = to;
      lean = null;
      return true;
    },
    clear() {
      if (done || where.every((w) => w === 'shelf')) return false;
      where.fill('shelf');
      lean = null;
      return true;
    },
    /** 'left', 'right' or 'level'; 'uneven' costs nothing; null if it cannot weigh now. */
    weigh() {
      if (done || !left || lean) return null;
      if (!on('left').length || on('left').length !== on('right').length) return 'uneven';
      const sides = ['left', 'right', 'shelf'];
      const parts = sides.map((side) => suspects.filter((i) => where[i] === side));
      const i = largest(parts, random);
      suspects = parts[i];
      left -= 1;
      lean = ['left', 'right', 'level'][i];
      return lean;
    },
    /** Is the stone in this one? Returns null for yes, or the sack it was in; then they are mixed again. */
    choose(sack) {
      if (done) return null;
      if (suspects.length === 1 && suspects[0] === sack) { done = true; return null; }
      const others = suspects.filter((i) => i !== sack);
      const was = others[Math.floor(random() * others.length)];
      reset();
      return was;
    },
    reset,
  };
}

export const CABLE = 16;
export const BATTERY = 4;

/** A cable of sixteen pieces with one break in it. The current comes from piece 1; joint n is behind piece n. */
export function createCable(random = Math.random) {
  let from;
  let to; // the break is in one of these pieces
  let battery;
  let lit; // did the lamp shine at the last joint?
  let at; // that joint, or null
  const reset = () => { from = 1; to = CABLE; battery = BATTERY; lit = false; at = null; };
  reset();
  return {
    get from() { return from; },
    get to() { return to; },
    get battery() { return battery; },
    get at() { return at; },
    get lit() { return lit; },
    get done() { return from === to; },
    /** The lamp is empty, and the break was not found. */
    get over() { return !battery && from !== to; },
    /** Holds the lamp to a joint. 'lit', 'dark', 'found', 'over', 'known' (costs nothing), or null if there is nothing to do. */
    test(joint) {
      if (!battery || from === to) return null;
      if (joint < from || joint >= to) return 'known';
      const near = joint - from + 1;
      const far = to - joint;
      lit = far === near ? random() < 0.5 : far > near;
      if (lit) from = joint + 1; else to = joint;
      at = joint;
      battery -= 1;
      return from === to ? 'found' : !battery ? 'over' : lit ? 'lit' : 'dark';
    },
    reset,
  };
}
