/** The rules of the nitrogen plant in the basement. Knows nothing about the page or three.js. */

/** Two pushes too few, one too few, and one that looks right until its neighbour is turned. 0 is right. */
const START = [2, 1, 0];
/** Where the needle must stay to drive the turbine. */
export const BAND = [0.56, 0.8];
/** How near the top the white mark of the flywheel must be for a good push, in turns. */
const SWEET = 0.14;

/** still -> valves -> fill -> spin -> ready -> on */
export function createPlant() {
  let stage = 'still';
  let speed = 0; // of the flywheel, 1 is when it runs by itself
  let angle = 0; // in turns; 0 is the mark at the top
  const needles = [...START];
  let level = 0; // liquid nitrogen in the glass
  let steam = 0; // what the throttle lets through
  let spin = 0; // of the turbine

  return {
    get stage() { return stage; },
    get speed() { return speed; },
    get angle() { return angle; },
    get level() { return level; },
    get steam() { return steam; },
    get spin() { return spin; },
    needles,

    /** One push against the flywheel. Returns how good it was, 0 if it is not needed any more. */
    push() {
      if (stage !== 'still') return 0;
      const good = speed < 0.05 || Math.min(angle, 1 - angle) < SWEET;
      speed = Math.min(1, speed + (good ? 0.24 : 0.11));
      if (speed === 1) stage = 'valves';
      return good ? 1 : 0.5;
    },

    /** A quarter turn. The chain takes the next one along. */
    turn(i) {
      if (stage !== 'valves') return false;
      for (const k of [i, i + 1]) if (k < needles.length) needles[k] = (needles[k] + 1) % 4;
      if (needles.every((n) => n === 0)) stage = 'fill';
      return true;
    },

    /** The main switch does nothing until the turbine is up to speed. */
    pull() {
      if (stage !== 'ready') return false;
      stage = 'on';
      return true;
    },

    /** holding: the throttle is pressed. Returns 'cold', 'blow', 'ready' or null, once each time it happens. */
    update(dt, holding) {
      if (stage === 'still') speed = Math.max(0, speed - dt * 0.05);
      angle = (angle + dt * (speed ? 0.2 + speed * 0.75 : 0)) % 1;
      if (stage === 'fill') {
        level = Math.min(1, level + dt / 6);
        if (level === 1) { stage = 'spin'; return 'cold'; }
      } else if (stage === 'spin') {
        steam = Math.max(0, steam + dt * (holding ? 0.42 : -0.32));
        const right = steam > BAND[0] && steam < BAND[1];
        spin = Math.max(0, Math.min(1, spin + dt * (right ? 0.24 : -0.03)));
        if (spin === 1) { stage = 'ready'; steam = (BAND[0] + BAND[1]) / 2; return 'ready'; }
        if (steam >= 1) { steam = 0.2; return 'blow'; }
      }
      return null;
    },

    /** The next thing that needs a hand. */
    hint() {
      if (stage === 'valves') {
        const i = needles.findIndex((n) => n !== 0);
        return `valve${i}`;
      }
      return { still: 'flywheel', spin: 'throttle', ready: 'main' }[stage] ?? null;
    },
  };
}
