/** Pofi's toys: where each of them is, and how far one can be thrown. Knows nothing about the page or three.js. */
import { open } from './lead.js';

export const TOYS = ['ball', 'bone', 'rope', 'duck'];
const FAR = 7; // metres of a good throw
const SHORT = 1.3; // nearer than this it is no throw at all

/** Every toy goes: cage -> bag -> air -> ground -> mouth -> bag. Only one is out of the bag at a time. */
export function createBag() {
  const at = Object.fromEntries(TOYS.map((toy) => [toy, 'cage']));
  const go = (toy, from, to) => {
    if (at[toy] !== from) return false;
    at[toy] = to;
    return true;
  };
  const out = () => TOYS.find((toy) => at[toy] !== 'cage' && at[toy] !== 'bag') ?? null;

  return {
    where: (toy) => at[toy],
    /** The one Pofi is playing with, or null. */
    get out() { return out(); },
    /** How many have been found. */
    get found() { return TOYS.filter((toy) => at[toy] !== 'cage').length; },
    take: (toy) => go(toy, 'cage', 'bag'),
    throw: (toy) => !out() && go(toy, 'bag', 'air'),
    land: (toy) => go(toy, 'air', 'ground'),
    grab: (toy) => go(toy, 'ground', 'mouth'),
    /** Back into the bag, from wherever it is. */
    give(toy) {
      if (at[toy] === 'cage' || at[toy] === 'bag') return false;
      at[toy] = 'bag';
      return true;
    },
  };
}

/**
 * Where a throw comes down: as far as nothing is in the way and the ground is
 * as high as here. A little to the side is better than against a wall. null: no room.
 */
export function landing(me, heading, boxes, bounds, ground = () => 0) {
  const here = ground(me);
  let best = null;
  for (const aside of [0, 0.25, -0.25, 0.55, -0.55]) {
    const way = heading + aside;
    for (let far = FAR; far >= SHORT; far -= 0.3) {
      if (best && far <= best.far + 1.2) break;
      const spot = { x: me.x + Math.sin(way) * far, z: me.z + Math.cos(way) * far };
      if (Math.abs(ground(spot) - here) > 0.05 || !open(me, spot, boxes, bounds)) continue;
      best = { ...spot, far };
      break;
    }
  }
  return best;
}
