/** The rules of the grey room. Knows nothing about the page or three.js. */
export const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'];

export function createState() {
  // Every colour goes: stuck -> freed -> carried -> poured
  const stage = Object.fromEntries(COLORS.map((c) => [c, 'stuck']));
  let lit = false;

  const advance = (color, from, to) => {
    if (stage[color] !== from) return false;
    stage[color] = to;
    return true;
  };
  const inStage = (name) => COLORS.filter((c) => stage[c] === name);

  return {
    get lit() { return lit; },
    has: (name, color) => stage[color] === name,
    count: (name) => inStage(name).length,
    free: (color) => advance(color, 'stuck', 'freed'),
    pick: (color) => advance(color, 'freed', 'carried'),

    /** Pours everything carried into the machine and returns what went in. */
    pour() {
      const carried = inStage('carried');
      carried.forEach((c) => advance(c, 'carried', 'poured'));
      return carried;
    },

    /** The lever only works once all seven colours are in. */
    pull() {
      if (inStage('poured').length < COLORS.length) return false;
      lit = true;
      return true;
    },

    /** The next thing worth looking at; a lamp stirs above it. */
    hint() {
      if (lit) return null;
      const next = inStage('freed')[0] ?? inStage('stuck')[0];
      if (next) return next;
      return inStage('carried').length ? 'machine' : 'lever';
    },
  };
}
