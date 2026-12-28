const TICK = 0.075; // how far one notch of a mouse wheel goes
const NOTCH = 100; // what most browsers call one notch, in pixels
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
  let leaving = false;
  const clamp = (x) => Math.min(open ? 1 : gate, Math.max(0, x));

  return {
    /** Turns of the wheel: towards you goes in, away from you goes back. */
    wheel(delta, mode = 0) {
      if (leaving) return;
      gliding = false;
      // A wild spin still leaves time to look around
      const notches = Math.max(-3, Math.min(3, (delta * (mode === 1 ? LINE : mode === 2 ? NOTCH * 3 : 1)) / NOTCH));
      goal = clamp(goal + notches * TICK);
    },
    /** Goes all the way by itself. */
    glide() { gliding = !leaving; },
    /** Back out into the yard, by itself. Nobody can turn round until it is over. */
    leave(atOnce = false) {
      gliding = false;
      leaving = !atOnce;
      if (atOnce) goal = at = 0;
    },
    unlock() { open = true; },
    update(dt) {
      if (gliding) goal = clamp(goal + dt * 0.17);
      if (leaving) goal = clamp(goal - dt * 0.15);
      at += (goal - at) * (1 - Math.exp(-dt * 3.2));
      if (Math.abs(goal - at) < 0.0015) at = goal;
      if (at === 0) leaving = false;
      return at;
    },
    jump() { goal = at = clamp(1); return at; },
    get at() { return at; },
    get started() { return gliding || goal > 0; },
    get waiting() { return !open && goal >= gate; },
    get leaving() { return leaving; },
    get done() { return at === 1 && !leaving; },
  };
}
