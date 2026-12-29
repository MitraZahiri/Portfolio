import { BoxGeometry, DoubleSide, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import { CELLAR, inLift, LIFT } from './layout.js';

const { damp, smootherstep, smoothstep } = MathUtils;
const DOWN = CELLAR.floor;
const { x0, x1, z, hw, side, wall, door, way } = LIFT;
const MIDDLE = (x0 + x1) / 2;
const SHUT = 1.1; // seconds for the gates
const RIDE = 7;
const FACE = CELLAR.hall.maxX;

/** The lift between the basement and the works. It hangs still until there is electricity. kit: what cellar.js uses to make things that shine. */
export function createLift(parts, { own, add, shine, level }, sound, group) {
  let power = false;
  let up = false; // which storey it stands at, or is leaving
  let since = -1; // seconds since the handle was turned; below 0 it stands still
  let y = 0; // over the floor of the basement
  let turned = 0;
  const wide = { low: 0, high: 0 };
  const at = new Vector3();
  const { cabin, crank, gate_low: low, gate_high: high } = parts;
  const home = { cabin: cabin.position.y, crank: crank.position.y };

  const bulb = own(new MeshBasicMaterial({ color: '#000' }));
  const inside = add(new SphereGeometry(0.06, 18, 12), bulb, [MIDDLE, 0, z], group);
  const halo = shine('#ffbe74', [MIDDLE, 0, z], 0.9, group);
  const signals = [[FACE - 0.15, door + 0.4], [x1 + wall + 0.15, way + door + 0.4]].map(([x, h]) => {
    const m = own(new MeshBasicMaterial({ color: '#000' }));
    add(new SphereGeometry(0.06, 18, 12), m, [x, h, z], group);
    return { m, glow: shine('#ffffff', [x, h, z], 0.75, group) };
  });

  // --- for the camera
  const unseen = own(new MeshBasicMaterial({ side: DoubleSide }));
  const solid = (a, b, h0, h1, c, d) => {
    const mesh = new Mesh(own(new BoxGeometry(b - a, h1 - h0, d - c)), unseen);
    mesh.position.set((a + b) / 2, (h0 + h1) / 2, (c + d) / 2);
    mesh.updateMatrixWorld();
    return mesh;
  };
  const top = way + 2.75 + DOWN;
  const both = [
    solid(FACE, x1 + wall, DOWN - 1, top, z - side - 1, z - side), solid(FACE, x1 + wall, DOWN - 1, top, z + side, z + side + 1),
    ...[FACE, x1].flatMap((x) => [solid(x, x + wall, DOWN - 1, top, z - side, z - hw), solid(x, x + wall, DOWN - 1, top, z + hw, z + side)]),
    solid(FACE, x0, DOWN + door, top, z - hw, z + hw), solid(x1, x1 + wall, DOWN - 1, 0, z - hw, z + hw), solid(x1, x1 + wall, door, top, z - hw, z + hw),
  ];
  const [shutLow, shutHigh] = [solid(FACE, x0, DOWN - 1, DOWN + door, z - hw, z + hw), solid(x1, x1 + wall, 0, door, z - hw, z + hw)];
  const camera = { low: [...both, shutHigh], ride: [...both, shutLow, shutHigh], high: [...both, shutLow] };
  const lamp = { x: MIDDLE, y: 2.2, z, power: 0 };

  return {
    camera, lamp,
    get power() { return power; },
    get moving() { return since >= 0; },
    /** Standing open, below or above. */
    get open() { return power && since < 0; },
    get up() { return up; },
    /** Its floor, in the height of the world. */
    get floor() { return DOWN + y; },
    /** 0 below, 1 above. */
    get share() { return y / way; },

    /** What can be used, for somebody at `me`; true if it is the lift. */
    find(me, spot) {
      if (!power && !(me.x > FACE - 1.5 && Math.abs(me.z - z) < 1)) return false;
      if (power && (since >= 0 || !inLift(me))) return false;
      Object.assign(spot, power
        ? { what: 'crank', x: MIDDLE, z: z - side, reach: 2.6, label: up ? 'Press E to go down' : 'Press E to go up' }
        : { what: 'gate', x: FACE, z, reach: 1.9, label: 'Press E to try the lift' });
      if (power) spot.mark.set(MIDDLE, DOWN + y + 1.35, z - side + 0.15);
      else spot.mark.set(FACE, DOWN + 1.25, z);
      return true;
    },

    go() {
      if (!power || since >= 0) return false;
      since = 0;
      sound.strike('clunk', at.set(MIDDLE, DOWN + y + 1.3, z), 0.8, 1.2);
      return true;
    },

    /** current: there is electricity. Returns 'up' or 'down' once, when it has arrived. */
    update(dt, t, current, heard) {
      let news = null;
      if (current && !power) { power = true; sound.strike('bell', at.set(FACE, DOWN + door, z), 0.7); }
      if (since >= 0) {
        const before = since;
        since += dt;
        if (before < SHUT && since >= SHUT) sound.strike('thunk', at.set(MIDDLE, DOWN + y + 2, z), 0.35, 1.3);
        const k = smootherstep(since - SHUT, 0, RIDE);
        y = way * (up ? 1 - k : k);
        if (since > SHUT + RIDE) {
          since = -1;
          up = !up;
          y = up ? way : 0;
          news = up ? 'up' : 'down';
          sound.strike('bell', at.set(MIDDLE, DOWN + y + door, z), 0.7);
          sound.strike('clunk', at, 0.6);
        }
      }
      const rides = since > SHUT && since < SHUT + RIDE;
      if (heard) sound.drone('winch', at.set(MIDDLE, DOWN + y + 2.5, z), rides ? 0.1 : 0, 74 + 20 * smoothstep(since, SHUT, SHUT + 1.2) - 14 * smoothstep(since, SHUT + RIDE - 1.4, SHUT + RIDE));
      // A little unsteady, as an old one is
      const shiver = rides ? Math.sin(t * 31) * 0.0022 + Math.sin(t * 7) * 0.002 : 0;
      cabin.position.y = home.cabin + y + shiver;
      crank.position.y = home.crank + y + shiver;
      turned = damp(turned, (up ? 1 : 0) + (since >= 0 ? (up ? -1 : 1) : 0), 7, dt);
      crank.rotation.z = 0.9 - turned * 1.8;
      const free = power && since < 0;
      wide.low = damp(wide.low, free && !up ? 1 : 0, 5, dt);
      wide.high = damp(wide.high, free && up ? 1 : 0, 5, dt);
      low.scale.z = 1 - 0.86 * wide.low;
      high.scale.z = 1 - 0.86 * wide.high;
      lamp.power = damp(lamp.power, power ? 0.8 : 0, 5, dt);
      const lit = lamp.power * (rides ? 0.93 + 0.07 * Math.sin(t * 11) : 1);
      bulb.color.setRGB(lit * 7, lit * 4.6, lit * 2.3);
      inside.position.y = y + 2.27;
      halo.position.y = y + 2.24;
      level(halo, lit * 0.6);
      signals.forEach(({ m, glow }, i) => {
        const here = free && up === Boolean(i);
        const [r, g, b] = !power ? [0.25, 0.015, 0.01] : here ? [0.3, 2.4, 0.7] : [2.6, 0.9, 0.12];
        m.color.setRGB(r, g, b);
        glow.userData.tone.setRGB(r / 2.6, g / 2.6, b / 2.6);
        level(glow, power ? 0.7 : 0.25);
      });
      return news;
    },
  };
}
