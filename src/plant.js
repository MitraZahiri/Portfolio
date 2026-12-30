/** The rules of the nitrogen plant in the basement. Knows nothing about the page or three.js. */

/** Where the needles of the four valves stand at first, in quarter turns past the green. 0 is right. */
const START = [1, 2, 1, 1];
/** Where the needle must stay to drive the turbine. */
export const BAND = [0.5, 0.82];
/** How near the top the white mark of the flywheel must be for a good push, in turns. */
const SWEET = 0.12;
/** The three voltages swing against each other; the switch takes them only while all are in the green. */
export const VOLTS = { middle: 0.79, green: 0.2, swing: [0.34, -0.29, 0.24], seconds: 5 };

/** still -> valves -> fill -> spin -> ready -> on. Nothing that has been reached is ever lost again. */
export function createPlant() {
  let stage = 'still';
  let speed = 0; // of the flywheel, 1 is when it runs by itself
  let angle = 0; // in turns; 0 is the mark at the top
  const needles = [...START];
  let level = 0; // liquid nitrogen in the glass
  let steam = 0; // what the throttle lets through
  let spin = 0; // of the turbine
  let beat = 0; // seconds the three voltages have been swinging
  let calm = 1; // they swing less after every time it went wrong

  const volts = () => VOLTS.swing.map((k) => spin * (VOLTS.middle + (stage === 'ready' ? k * calm * Math.sin((beat / VOLTS.seconds) * Math.PI * 2) : 0)));
  const together = () => stage === 'ready' && volts().every((v) => Math.abs(v - VOLTS.middle) < VOLTS.green);

  return {
    get stage() { return stage; },
    get speed() { return speed; },
    get angle() { return angle; },
    get level() { return level; },
    get steam() { return steam; },
    get spin() { return spin; },
    /** What the three dials over the switch show, 0 to 1. */
    get volts() { return volts(); },
    /** Now is the moment for the main switch. */
    get together() { return together(); },
    needles,

    /** One push against the flywheel. Returns how good it was, 0 if it is not needed any more. */
    push() {
      if (stage !== 'still') return 0;
      const good = speed < 0.05 || Math.min(angle, 1 - angle) < SWEET;
      speed = Math.min(1, speed + (good ? 0.34 : 0.21));
      if (speed === 1) stage = 'valves';
      return good ? 1 : 0.5;
    },

    /** A quarter turn. A valve that is right stays right. Returns 'green', 'closer' or null if there is nothing to turn. */
    turn(i) {
      if (stage !== 'valves' || !needles[i]) return null;
      needles[i] = (needles[i] + 1) % 4;
      if (needles.every((n) => n === 0)) stage = 'fill';
      return needles[i] ? 'closer' : 'green';
    },

    /** 'on', 'early' (too far apart: try again) or null while there is nothing to switch. */
    pull() {
      if (stage !== 'ready') return null;
      if (together()) { stage = 'on'; return 'on'; }
      calm *= 0.6; // the next try is easier
      return 'early';
    },

    /** holding: the throttle is pressed. Returns 'cold', 'blow', 'ready' or null, once each time it happens. */
    update(dt, holding) {
      if (stage === 'still') speed = Math.max(0, speed - dt * 0.03);
      angle = (angle + dt * (speed ? 0.2 + speed * 0.75 : 0)) % 1;
      if (stage === 'fill') {
        level = Math.min(1, level + dt / 3);
        if (level === 1) { stage = 'spin'; return 'cold'; }
      } else if (stage === 'spin') {
        // The faster it turns, the more it takes: the hand has to learn it again and again
        steam = Math.max(0, steam + dt * (holding ? 0.46 - spin * 0.12 : -0.3 - spin * 0.3));
        const right = steam > BAND[0] && steam < BAND[1];
        spin = Math.max(0, Math.min(1, spin + dt * (right ? 0.3 : -0.02)));
        if (spin === 1) { stage = 'ready'; beat = VOLTS.seconds / 4; steam = (BAND[0] + BAND[1]) / 2; return 'ready'; }
        if (steam >= 1) { steam = 0.35; return 'blow'; }
      } else if (stage === 'ready') beat += dt;
      return null;
    },

    /** The next thing that needs a hand. */
    hint() {
      if (stage === 'valves') return `valve${needles.findIndex((n) => n > 0)}`;
      return { still: 'flywheel', spin: 'throttle', ready: 'main' }[stage] ?? null;
    },
  };
}
