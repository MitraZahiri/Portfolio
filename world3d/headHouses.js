/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · HEAD HOUSES
 * ==============================================================================
 * The literal city inside a head: giant faces with rooms cut into them —
 * pink walls with thick orange cut edges, orange-and-black chequered floors,
 * yellow stairs climbing between storeys, a couch, a bed, a television, a
 * plant, tiny yellow people in the windows. Drawn in the illustration's
 * palette and left to the ink pass for their outlines.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { makeFace, surfaceOf } from './face.js';

export const PALETTE = {
  mint: '#a9e6d6',
  pink: '#eaa7a9',
  pinkLight: '#f3c6c2',
  cut: '#e8613f', // the thick orange-red edge where a wall is sliced
  yellow: '#e9e04a',
  mustard: '#e2b13c',
  orange: '#f08a3c',
  checkA: '#e98a2e',
  checkB: '#2a2230',
  water: '#5fc6d6',
  skin: '#efd6cf',
};

function checkerTexture(a, b, n = 8) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const s = 256 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      ctx.fillStyle = (i + j) % 2 ? a : b;
      ctx.fillRect(i * s, j * s, s, s);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.anisotropy = 4;
  return t;
}
export const checker = checkerTexture(PALETTE.checkA, PALETTE.checkB);

const mats = {
  wall: new THREE.MeshStandardMaterial({ color: PALETTE.pink, roughness: 0.9 }),
  wallIn: new THREE.MeshStandardMaterial({ color: PALETTE.pinkLight, roughness: 0.9 }),
  cut: new THREE.MeshStandardMaterial({ color: PALETTE.cut, roughness: 0.8 }),
  yellow: new THREE.MeshStandardMaterial({ color: PALETTE.yellow, roughness: 0.7 }),
  mustard: new THREE.MeshStandardMaterial({ color: PALETTE.mustard, roughness: 0.7 }),
  dark: new THREE.MeshStandardMaterial({ color: '#3a3040', roughness: 0.6 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#8fd36a', roughness: 0.7 }),
  glass: new THREE.MeshStandardMaterial({ color: '#cfeee6', roughness: 0.1, metalness: 0.1 }),
};

const box = (w, h, d, mat, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};

/** A wall with a window hole, pink inside and out, its top sliced orange. */
function wall(w, h, t, { window: win = null } = {}) {
  const g = new THREE.Group();
  if (!win) {
    g.add(box(w, h, t, mats.wall, 0, h / 2, 0));
  } else {
    const { x, y, ww, wh } = win; // window centre (x from wall centre, y from floor) and size
    const left = x - ww / 2 + w / 2;
    const right = w / 2 - (x + ww / 2);
    g.add(box(left, h, t, mats.wall, -w / 2 + left / 2, h / 2, 0));
    g.add(box(right, h, t, mats.wall, w / 2 - right / 2, h / 2, 0));
    g.add(box(ww, y - wh / 2, t, mats.wall, x, (y - wh / 2) / 2, 0));
    g.add(box(ww, h - (y + wh / 2), t, mats.wall, x, (h + y + wh / 2) / 2, 0));
  }
  g.add(box(w + 0.02, 0.12, t + 0.02, mats.cut, 0, h + 0.06, 0)); // the cut edge
  return g;
}

function stairs(steps, rise, run, width) {
  const g = new THREE.Group();
  for (let i = 0; i < steps; i++) g.add(box(width, rise, run, mats.yellow, 0, rise * (i + 0.5), -run * i));
  // Stringer on each side
  [-1, 1].forEach((s) => {
    const len = Math.hypot(steps * rise, steps * run);
    const side = box(0.08, len, 0.18, mats.mustard, (s * width) / 2, (steps * rise) / 2, (-steps * run) / 2 + run / 2);
    side.rotation.x = Math.atan2(steps * run, steps * rise);
    g.add(side);
  });
  return g;
}

function couch() {
  const g = new THREE.Group();
  g.add(box(2.2, 0.45, 0.9, mats.yellow, 0, 0.35, 0));
  g.add(box(2.2, 0.6, 0.25, mats.yellow, 0, 0.75, -0.35));
  g.add(box(0.25, 0.4, 0.9, mats.mustard, -1.1, 0.6, 0));
  g.add(box(0.25, 0.4, 0.9, mats.mustard, 1.1, 0.6, 0));
  return g;
}
function bed() {
  const g = new THREE.Group();
  g.add(box(2.0, 0.45, 2.4, mats.mustard, 0, 0.25, 0));
  g.add(box(1.9, 0.18, 2.2, mats.yellow, 0, 0.55, 0.05));
  g.add(box(2.0, 1.0, 0.12, mats.mustard, 0, 0.6, -1.2));
  return g;
}
function tv() {
  const g = new THREE.Group();
  g.add(box(0.9, 0.7, 0.55, mats.yellow, 0, 0.35, 0));
  g.add(box(0.7, 0.55, 0.5, mats.dark, 0, 0.98, 0));
  g.add(box(0.55, 0.42, 0.02, mats.glass, 0, 0.98, 0.26));
  return g;
}
function plant() {
  const g = new THREE.Group();
  g.add(box(0.45, 0.5, 0.45, mats.cut, 0, 0.25, 0));
  for (let k = 0; k < 6; k++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mats.leaf);
    const a = (k / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.2, 0.9 + (k % 3) * 0.25, Math.sin(a) * 0.2);
    leaf.scale.set(0.6, 1.2, 0.25);
    leaf.rotation.y = a;
    g.add(leaf);
  }
  return g;
}
/** A tiny figure standing at a window, drawn flat yellow like the illustration's. */
function figure() {
  const g = new THREE.Group();
  g.add(box(0.35, 0.9, 0.2, mats.yellow, 0, 0.45, 0));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mats.yellow);
  head.position.y = 1.08;
  g.add(head);
  return g;
}

/** A piece of furniture by name: couch, bed, tv, plant or a small yellow figure. */
export function furnish(kind) {
  return { couch, bed, tv, plant, figure }[kind]();
}

/** The materials rooms are drawn with, for other builders to share. */
export const ROOM_MATS = mats;

/**
 * One cut-away room: chequered floor, two or three walls (some with windows),
 * and whatever furniture it is given.
 */
export function room({ w = 6, d = 5, h = 3, walls = ['back', 'left'], windows = ['back'], furniture = [] } = {}) {
  const g = new THREE.Group();
  const floorTex = checker.clone();
  floorTex.repeat.set(w / 2, d / 2);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), [mats.cut, mats.cut, new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 }), mats.cut, mats.cut, mats.cut]);
  floor.position.y = -0.15;
  floor.receiveShadow = floor.castShadow = true;
  g.add(floor);
  const t = 0.3;
  const place = {
    back: [0, -d / 2 + t / 2, 0, w],
    front: [0, d / 2 - t / 2, 0, w],
    left: [-w / 2 + t / 2, 0, Math.PI / 2, d],
    right: [w / 2 - t / 2, 0, Math.PI / 2, d],
  };
  walls.forEach((name) => {
    const [x, z, rot, len] = place[name];
    const win = windows.includes(name) ? { x: 0, y: h * 0.55, ww: Math.min(1.6, len * 0.35), wh: h * 0.42 } : null;
    const wl = wall(len, h, t, { window: win });
    wl.position.set(x, 0, z);
    wl.rotation.y = rot;
    g.add(wl);
  });
  const kinds = { couch, bed, tv, plant, figure };
  furniture.forEach(({ kind, x = 0, z = 0, rot = 0 }) => {
    const f = kinds[kind]();
    f.position.set(x, 0, z);
    f.rotation.y = rot;
    g.add(f);
  });
  return g;
}

/**
 * A head house: a giant face with a stack of rooms and stairs pushed into it.
 * Rooms are placed in the face's local, unscaled frame (head ≈ 2 units tall),
 * in metres-per-unit given by `scale`.
 */
export function headHouse({ scale = 30, skin, iris, lids, mouthOpen = false, rooms = [], stairsAt = [] } = {}) {
  const g = new THREE.Group();
  const face = makeFace({ skin, iris, lids, mouthOpen });
  face.scale.setScalar(scale);
  g.add(face);
  const inv = 1 / scale;
  // Each room is set into the skin where it lands: turned to face out of the
  // head, and sunk about a third of its depth, so it reads as cut into it
  rooms.forEach(({ on, top = false, sink = 0.35, turn = 0, ...opts }) => {
    const r = room(opts);
    const { point, normal } = surfaceOf(face, on[0], on[1], top);
    if (top) {
      r.position.copy(point).multiplyScalar(scale);
      r.position.y -= (opts.h || 3) * 0.4;
      r.rotation.y = turn;
    } else {
      const out = new THREE.Vector3(normal.x, 0, normal.z).normalize();
      r.rotation.y = Math.atan2(out.x, out.z) + turn;
      r.position.copy(point).multiplyScalar(scale).addScaledVector(out, -(opts.d || 5) * sink);
      r.position.y -= (opts.h || 3) * 0.5;
    }
    g.add(r);
  });
  stairsAt.forEach(({ at, rot = 0, steps = 10 }) => {
    const s = stairs(steps, 0.3, 0.35, 1.4);
    s.position.set(at[0] * scale, at[1] * scale, at[2] * scale);
    s.rotation.y = rot;
    g.add(s);
  });
  g.userData.unit = inv;
  return g;
}
