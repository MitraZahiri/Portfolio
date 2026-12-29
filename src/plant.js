/** The rules of the nitrogen plant in the basement. Knows nothing about the page or three.js. */

/** Where the needles of the four valves stand at first, in quarter turns past the green. 0 is right. */
const START = [1, 3, 0, 2];
/** Where the needle must stay to drive the turbine. */
export const BAND = [0.58, 0.78];
/** How near the top the white mark of the flywheel must be for a good push, in turns. */
const SWEET = 0.12;
/** The three voltages swing against each other; the switch takes them only while all are in the green. */
export const VOLTS = { middle: 0.79, green: 0.13, swing: [0.34, -0.29, 0.24], seconds: 8 };
const PATIENCE = 14; // turns at the valves before somebody comes to help

/** A valve takes its neighbours along, on both sides. */
const joined = (i, n) => [i - 1, i, i + 1].filter((k) => k >= 0 && k < n);

/** How often each valve has to be turned. There is always exactly one answer, whatever has been done before. */
export function turnsLeft(needles) {
  const n = needles.length;
  for (let first = 0; first < 4; first++) {
    // The first valve decides about the second, the second about the third, and so on
    const turns = [first];
    for (let i = 0; i < n - 1; i++) turns.push((12 - needles[i] - turns[i] - (turns[i - 1] ?? 0)) % 4);
    if ((needles[n - 1] + turns[n - 1] + (turns[n - 2] ?? 0)) % 4 === 0) return turns;
  }
  return needles.map(() => 0);
}

/** still -> valves -> fill -> spin -> ready -> on. A switch pulled at the wrong moment leads back from ready to spin. */
export function createPlant() {
  let stage = 'still';
  let speed = 0; // of the flywheel, 1 is when it runs by itself
  let angle = 0; // in turns; 0 is the mark at the top
  const needles = [...START];
  let turned = 0;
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
    /** Turned and turned, and still not right: this is when Pofi comes without waiting. */
    get lost() { return stage === 'valves' && turned >= PATIENCE; },
    needles,

    /** One push against the flywheel. Returns how good it was, 0 if it is not needed any more. */
    push() {
      if (stage !== 'still') return 0;
      const good = speed < 0.05 || Math.min(angle, 1 - angle) < SWEET;
      speed = Math.min(1, speed + (good ? 0.2 : 0.07));
      if (speed === 1) stage = 'valves';
      return good ? 1 : 0.5;
    },

    /** A quarter turn. The chains take the neighbours along. Returns which ones moved. */
    turn(i) {
      if (stage !== 'valves') return null;
      const moved = joined(i, needles.length);
      for (const k of moved) needles[k] = (needles[k] + 1) % 4;
      turned += 1;
      if (needles.every((n) => n === 0)) stage = 'fill';
      return moved;
    },

    /** 'on', 'early' (too far apart: the turbine is thrown back) or null while there is nothing to switch. */
    pull() {
      if (stage !== 'ready') return null;
      if (together()) { stage = 'on'; return 'on'; }
      stage = 'spin';
      spin = 0.6;
      steam = 0.3;
      calm *= 0.75;
      return 'early';
    },

    /** holding: the throttle is pressed. Returns 'cold', 'blow', 'ready' or null, once each time it happens. */
    update(dt, holding) {
      if (stage === 'still') speed = Math.max(0, speed - dt * 0.05);
      angle = (angle + dt * (speed ? 0.2 + speed * 0.75 : 0)) % 1;
      if (stage === 'fill') {
        level = Math.min(1, level + dt / 6);
        if (level === 1) { stage = 'spin'; return 'cold'; }
      } else if (stage === 'spin') {
        // The faster it turns, the more it takes: the hand has to learn it again and again
        steam = Math.max(0, steam + dt * (holding ? 0.46 - spin * 0.12 : -0.3 - spin * 0.3));
        const right = steam > BAND[0] && steam < BAND[1];
        spin = Math.max(0, Math.min(1, spin + dt * (right ? 0.17 : -0.05)));
        if (spin === 1) { stage = 'ready'; beat = VOLTS.seconds / 4; steam = (BAND[0] + BAND[1]) / 2; return 'ready'; }
        if (steam >= 1) { steam = 0.2; spin = Math.max(0, spin - 0.15); return 'blow'; }
      } else if (stage === 'ready') beat += dt;
      return null;
    },

    /** The next thing that needs a hand. */
    hint() {
      if (stage === 'valves') return `valve${turnsLeft(needles).findIndex((n) => n > 0)}`;
      return { still: 'flywheel', spin: 'throttle', ready: 'main' }[stage] ?? null;
    },
  };
}
