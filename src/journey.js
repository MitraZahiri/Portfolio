const TICK = 0.075; // how far one notch of a mouse wheel goes
const NOTCH = 100; // what most browsers call one notch, in pixels
const SWIPE = 2.2; // a finger moves less than a wheel turns
const LINE = 33; // some browsers count in lines instead

/**
 * The way from the yard into the room, from 0 to 1. The wheel sets the goal and
 * the visitor drifts after it. Until the room is ready the gate stays shut.
 */
export function createJourney(gate = 0.55) {
  let goal = 0;
  let at = 0;
  let open = false;
  let gliding = false;
  const clamp = (x) => Math.min(open ? 1 : gate, Math.max(0, x));

  return {
    /** Turns of the wheel: towards you goes in, away from you goes back. */
    wheel(delta, mode = 0) {
      gliding = false;
      // A wild spin still leaves time to look around
      const notches = Math.max(-3, Math.min(3, (delta * (mode === 1 ? LINE : mode === 2 ? NOTCH * 3 : 1)) / NOTCH));
      goal = clamp(goal + notches * TICK);
    },
    /** A finger that goes up the screen goes in. pixels: how far up since the last time. */
    swipe(pixels) {
      gliding = false;
      goal = clamp(goal + ((pixels * SWIPE) / NOTCH) * TICK);
    },
    /** Goes all the way by itself. */
    glide() { gliding = true; },
    unlock() { open = true; },
    update(dt) {
      if (gliding) goal = clamp(goal + dt * 0.17);
      at += (goal - at) * (1 - Math.exp(-dt * 3.2));
      if (Math.abs(goal - at) < 0.0015) at = goal;
      return at;
    },
    jump() { goal = at = clamp(1); return at; },
    get at() { return at; },
    get started() { return gliding || goal > 0; },
    get waiting() { return !open && goal >= gate; },
    get done() { return at === 1; },
  };
}
