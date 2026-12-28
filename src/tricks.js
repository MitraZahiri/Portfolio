/** The things in the room that will not wait. Plain numbers, no three.js. */

/** How high the shutter stands open, `t` seconds after the button was pressed. */
export const SHUTTER_TOP = 2.12;
const UP = 0.6;
const WAIT = 3.2;
const FALL = 4.5;
export function shutterGap(t) {
  if (t < 0 || t >= WAIT + FALL) return 0;
  if (t < UP) return (SHUTTER_TOP * t) / UP;
  return SHUTTER_TOP * Math.min(1, 1 - (t - WAIT) / FALL);
}

/** Is this jet blowing? `soon` is true just before it does. */
export function steamAt(jet, t) {
  if (jet.over) return { on: true, soon: false };
  const p = (t + jet.shift) % (jet.on + jet.off);
  return { on: p < jet.on, soon: p > jet.on + jet.off - 0.25 };
}

/** The jet that hits someone standing at x, or undefined. */
export const steamHits = (jets, x, height, t) => jets.find((j) => Math.abs(x - j.x) < j.half && !(height < j.over) && steamAt(j, t).on);

const FLEE = 4.2;
const SEES = 4.6;

/** Something that runs away around a closed track, faster than anyone walks. */
export function createRunner(track, start = 0) {
  const parts = track.map(([x, z], i) => {
    const [nx, nz] = track[(i + 1) % track.length];
    return { x, z, dx: nx - x, dz: nz - z, length: Math.hypot(nx - x, nz - z) };
  });
  const whole = parts.reduce((sum, p) => sum + p.length, 0);
  const at = (s) => {
    let left = ((s % whole) + whole) % whole;
    for (const p of parts) {
      if (left <= p.length) return { x: p.x + (p.dx * left) / p.length, z: p.z + (p.dz * left) / p.length };
      left -= p.length;
    }
    return { x: track[0][0], z: track[0][1] };
  };
  let where = parts.slice(0, start).reduce((sum, p) => sum + p.length, 0);
  let way = 1;
  let speed = 0;
  let tired = 0;

  return {
    get position() { return at(where); },
    get speed() { return speed; },
    update(dt, me) {
      const p = at(where);
      const far = Math.hypot(me.x - p.x, me.z - p.z);
      const seen = far < SEES + (speed > 0.5 ? 1.5 : 0);
      if (seen) {
        // Whichever way leads away from the visitor; it only turns when that is clearly better
        const gain = (w) => { const q = at(where + w * 1.2); return Math.hypot(me.x - q.x, me.z - q.z); };
        if (gain(-way) > gain(way) + 0.5) way = -way;
        tired += dt;
      } else tired = Math.max(0, tired - dt * 0.2);
      // After a long chase it slows down, so nobody is stuck with it for ever
      const goal = seen ? Math.max(1.6, FLEE - Math.max(0, tired - 8) * 0.12) : 0;
      speed += (goal - speed) * (1 - Math.exp(-dt * 12));
      where += way * speed * dt;
      return at(where);
    },
  };
}
