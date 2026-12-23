/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE UPPER ROOMS
 * ==============================================================================
 * Rooms on stilts above the floor, reached by yellow stairs, as in the
 * illustration: a chequered floor cut orange at its edges, pink walls, a yellow
 * pipe rail, and furniture. Each loft gives the player surfaces to stand on and
 * colliders that only stop a body at the right height.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { PALETTE, checker, furnish, ROOM_MATS } from './headHouses.js';

const SLAB = 0.45; // floor thickness
const RAIL = 1.05;
const STAIR_W = 2.4;
const TREAD = 0.5;

/**
 * The lofts. `stair` climbs along `axis` from `from` (ground) to `to` (the loft's
 * edge), centred on `at` across it. `open` names the loft edge the stair meets.
 */
export const LOFTS = [
  {
    id: 'bedroom',
    name: 'The Bedroom Loft',
    minX: -25, maxX: -13, minZ: 44, maxZ: 58, y: 4.2,
    stair: { axis: 'x', from: -3.5, to: -13, at: 53 },
    walls: ['-x', '+z'],
    furniture: [['bed', -20, 50, Math.PI / 2], ['plant', -23.5, 56.5, 0], ['figure', -17, 55.5, Math.PI]],
  },
  {
    id: 'lookout',
    name: 'The Lookout',
    minX: 13, maxX: 25, minZ: 50, maxZ: 61, y: 7.6,
    stair: { axis: 'z', from: 33, to: 50, at: 23.6 },
    walls: ['+x'],
    furniture: [['couch', 18, 58.5, Math.PI], ['tv', 18, 52.2, 0], ['plant', 14, 60, 0]],
  },
  {
    id: 'balcony',
    name: 'The Balcony',
    minX: 34, maxX: 56, minZ: -75, maxZ: -62, y: 5,
    stair: { axis: 'x', from: 22, to: 34, at: -68.5 },
    walls: ['+x'],
    furniture: [['couch', 50, -66, -Math.PI / 2], ['plant', 54.5, -73.5, 0], ['figure', 44, -72, 0]],
  },
];

const mats = {
  floor: (() => {
    const t = checker.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
  })(),
  pipe: new THREE.MeshStandardMaterial({ color: PALETTE.yellow, roughness: 0.6 }),
};

function addBox(group, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  group.add(m);
  return m;
}

function pipe(group, from, to, r = 0.08) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mats.pipe);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  m.castShadow = true;
  group.add(m);
}

/** A loft with its floor, rails, walls, stair and furniture. */
function buildLoft(L, surfaces, colliders) {
  const g = new THREE.Group();
  const w = L.maxX - L.minX;
  const d = L.maxZ - L.minZ;
  const cx = (L.minX + L.maxX) / 2;
  const cz = (L.minZ + L.maxZ) / 2;

  // Floor: chequer on top, orange cut on every side and underneath pink
  const floorTex = mats.floor.map;
  floorTex.repeat.set(1 / 2, 1 / 2);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, SLAB, d), [ROOM_MATS.cut, ROOM_MATS.cut, mats.floor, ROOM_MATS.wallIn, ROOM_MATS.cut, ROOM_MATS.cut]);
  slab.position.set(cx, L.y - SLAB / 2, cz);
  slab.geometry.attributes.uv.array.forEach((_, i, arr) => {
    // Scale the top face's UVs to the slab's size, one square per metre
    if (i >= 16 && i < 24) arr[i] *= i % 2 === 0 ? w : d;
  });
  slab.castShadow = slab.receiveShadow = true;
  g.add(slab);
  surfaces.push({ minX: L.minX, maxX: L.maxX, minZ: L.minZ, maxZ: L.maxZ, y: L.y });

  // Yellow pipe legs; walk under the loft, stand on top of them
  [[L.minX + 0.3, L.minZ + 0.3], [L.maxX - 0.3, L.minZ + 0.3], [L.minX + 0.3, L.maxZ - 0.3], [L.maxX - 0.3, L.maxZ - 0.3], [cx, L.minZ + 0.3], [cx, L.maxZ - 0.3]].forEach(([x, z]) => {
    pipe(g, [x, 0, z], [x, L.y - SLAB, z], 0.16);
    colliders.push({ minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2, maxY: L.y - SLAB });
  });

  // Where the stair meets the loft, leave the rail open
  const s = L.stair;
  const gapLo = s.at - STAIR_W / 2;
  const gapHi = s.at + STAIR_W / 2;
  const meets = s.axis === 'x' ? (s.to <= L.minX + 0.01 ? '-x' : '+x') : s.to <= L.minZ + 0.01 ? '-z' : '+z';

  const edges = {
    '-x': { fixed: L.minX, lo: L.minZ, hi: L.maxZ, alongZ: true },
    '+x': { fixed: L.maxX, lo: L.minZ, hi: L.maxZ, alongZ: true },
    '-z': { fixed: L.minZ, lo: L.minX, hi: L.maxX, alongZ: false },
    '+z': { fixed: L.maxZ, lo: L.minX, hi: L.maxX, alongZ: false },
  };
  const railH = L.y + RAIL;
  Object.entries(edges).forEach(([side, e]) => {
    const spans = side === meets ? [[e.lo, gapLo], [gapHi, e.hi]] : [[e.lo, e.hi]];
    const isWall = L.walls.includes(side);
    spans.forEach(([a, b]) => {
      if (b - a < 0.1) return;
      const P = (t, y) => (e.alongZ ? [e.fixed, y, t] : [t, y, e.fixed]);
      if (isWall) {
        // A low pink wall, its top cut orange
        const h = 2.6;
        const len = b - a;
        const mid = (a + b) / 2;
        const [x, , z] = P(mid, 0);
        addBox(g, e.alongZ ? 0.3 : len, h, e.alongZ ? len : 0.3, ROOM_MATS.wall, x, L.y + h / 2, z);
        addBox(g, e.alongZ ? 0.32 : len + 0.02, 0.1, e.alongZ ? len + 0.02 : 0.32, ROOM_MATS.cut, x, L.y + h + 0.05, z);
      } else {
        pipe(g, P(a, railH), P(b, railH));
        pipe(g, P(a, L.y + 0.5), P(b, L.y + 0.5), 0.06);
        for (let t = a; t <= b + 0.01; t += Math.max(1, (b - a) / Math.ceil((b - a) / 2))) pipe(g, P(t, L.y), P(t, railH), 0.06);
      }
      const lo = e.alongZ ? { minX: e.fixed - 0.15, maxX: e.fixed + 0.15, minZ: a, maxZ: b } : { minX: a, maxX: b, minZ: e.fixed - 0.15, maxZ: e.fixed + 0.15 };
      colliders.push({ ...lo, minY: L.y - 0.2, maxY: L.y + 3 });
    });
  });

  // The stair: solid yellow treads with orange risers, one surface and one wall per tread
  const run = s.to - s.from;
  const dir = Math.sign(run);
  const count = Math.round(Math.abs(run) / TREAD);
  const rise = L.y / count;
  for (let i = 0; i < count; i++) {
    const h = rise * (i + 1);
    const t0 = s.from + dir * i * TREAD;
    const t1 = t0 + dir * TREAD;
    const lo = Math.min(t0, t1);
    const hi = Math.max(t0, t1);
    const mid = (lo + hi) / 2;
    const [x, z] = s.axis === 'x' ? [mid, s.at] : [s.at, mid];
    const [bw, bd] = s.axis === 'x' ? [TREAD, STAIR_W] : [STAIR_W, TREAD];
    addBox(g, bw, 0.12, bd, ROOM_MATS.yellow, x, h - 0.06, z);
    addBox(g, s.axis === 'x' ? TREAD : STAIR_W, h - 0.12, s.axis === 'x' ? STAIR_W : TREAD, i % 2 ? ROOM_MATS.cut : ROOM_MATS.mustard, x, (h - 0.12) / 2, z);
    const rect = s.axis === 'x' ? { minX: lo, maxX: hi, minZ: s.at - STAIR_W / 2, maxZ: s.at + STAIR_W / 2 } : { minX: s.at - STAIR_W / 2, maxX: s.at + STAIR_W / 2, minZ: lo, maxZ: hi };
    surfaces.push({ ...rect, y: h });
    colliders.push({ ...rect, maxY: h });
  }
  // Handrails up both sides of the stair
  [-1, 1].forEach((k) => {
    const off = s.at + k * (STAIR_W / 2 + 0.05);
    const A = s.axis === 'x' ? [s.from, RAIL, off] : [off, RAIL, s.from];
    const B = s.axis === 'x' ? [s.to, L.y + RAIL, off] : [off, L.y + RAIL, s.to];
    pipe(g, A, B);
    pipe(g, s.axis === 'x' ? [s.from, 0, off] : [off, 0, s.from], A, 0.06);
  });

  // Furniture
  L.furniture.forEach(([kind, x, z, rot]) => {
    const f = furnish(kind);
    f.position.set(x, L.y, z);
    f.rotation.y = rot;
    f.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
    g.add(f);
    const r = kind === 'plant' || kind === 'figure' ? 0.35 : 1.2;
    colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, minY: L.y - 0.2, maxY: L.y + 1.5 });
  });

  return g;
}

/** Builds every loft. Returns surfaces and colliders for the player, and the lofts for the place labels. */
export function buildLevels(scene) {
  const surfaces = [];
  const colliders = [];
  const group = new THREE.Group();
  group.name = 'upper-rooms';
  LOFTS.forEach((L) => group.add(buildLoft(L, surfaces, colliders)));
  scene.add(group);
  return { group, surfaces, colliders, lofts: LOFTS };
}
