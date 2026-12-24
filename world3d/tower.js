/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE TOWER OF HEADS
 * ==============================================================================
 * The illustration, built so you can walk into it: a tower of giant Mitras
 * looking every way at once, rooms cut into them, water pouring from an eye,
 * and one long yellow staircase that winds up around the outside. Every
 * landing is a small open room about one part of her.
 *
 *      D ───── C        The path climbs A → B → C → D → A …, one floor per
 *      │ heads │        side, two times round. Corners are landings, sides
 *      A ───── B        are stairs, the heads stand in the middle.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { makeFace } from './face.js';
import { PALETTE, ROOM_MATS as M, checker, furnish, room } from './headHouses.js';
import { frame, cubes, waterMaterial } from './streams.js';
import { drawPortrait } from '../world/portrait.js';
import { reducedMotion } from '../world/ui.js';

/** Where the tower stands: far from the town, which is never seen from here. */
export const TOWER = new THREE.Vector3(0, 0, 1000);
export const FLOOR_RISE = 7.5;
const R = 15; // corner landings sit this far out on both axes
const HALF = 5.5; // half a landing
const STAIR_HALF = 1.6;
const STEPS = 26;
const RUN = 2 * (R - HALF);
const SLAB = 0.5;
const WALL_H = 4.6;
const SIDE = 2 * R; // path length from one landing to the next

const CORNERS = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
const cornerOf = (i) => CORNERS[i % 4];
/** Unit direction walked from landing i to landing i + 1. */
const headingFrom = (i) => {
  const a = cornerOf(i);
  const b = cornerOf(i + 1);
  return [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
};

const pipeMat = new THREE.MeshStandardMaterial({ color: PALETTE.yellow, roughness: 0.6 });

function box(parent, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function pipe(parent, a, b, r = 0.07) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, from.distanceTo(to), 8), pipeMat);
  m.position.copy(from).lerp(to, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
  m.castShadow = true;
  parent.add(m);
}
function picture(w, h, px, draw) {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = Math.round((px * h) / w);
  draw(c.getContext('2d'), c.width, c.height, c);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.35 }));
  m.receiveShadow = true;
  return m;
}
function wrap(ctx, text, x, y, max, lead) {
  let row = '';
  text.split(' ').forEach((word) => {
    if (row && ctx.measureText(`${row} ${word}`).width > max) {
      ctx.fillText(row, x, y);
      row = word;
      y += lead;
    } else row = row ? `${row} ${word}` : word;
  });
  ctx.fillText(row, x, y);
  return y + lead;
}

/** The painted title on a landing's wall. */
function titleBoard(floor, number) {
  return picture(4.3, 2.7, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#fdf1ea';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = PALETTE.cut;
    ctx.fillRect(0, h - 26, w, 26);
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#2a2230';
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = PALETTE.yellow;
    ctx.beginPath();
    ctx.arc(110, 120, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a2230';
    ctx.textAlign = 'center';
    ctx.font = '700 78px Fredoka, sans-serif';
    ctx.fillText(String(number), 110, 148);
    ctx.textAlign = 'left';
    ctx.font = '700 128px Caveat, cursive';
    const y = wrap(ctx, floor.name, 60, 320, w - 110, 118);
    ctx.font = '600 50px Fredoka, sans-serif';
    ctx.fillStyle = '#4d3f4f';
    wrap(ctx, floor.part, 62, Math.max(y, 440), w - 120, 58);
  });
}

function projectPoster(project, colour) {
  return picture(2.1, 2.9, 512, (ctx, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 12;
    ctx.strokeStyle = ctx.fillStyle = '#2a2230';
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.font = '700 64px Fredoka, sans-serif';
    const y = wrap(ctx, project.title, 40, 100, w - 70, 66);
    ctx.font = '500 34px Fredoka, sans-serif';
    wrap(ctx, project.text, 40, y + 20, w - 70, 43);
  });
}

function lamp() {
  const g = new THREE.Group();
  box(g, 0.6, 0.08, 0.6, M.mustard, 0, 0.04, 0);
  pipe(g, [0, 0, 0], [0, 2, 0], 0.04);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.5, 16, 1, true), new THREE.MeshStandardMaterial({ color: PALETTE.yellow, side: THREE.DoubleSide, emissive: PALETTE.yellow, emissiveIntensity: 0.4 }));
  shade.position.y = 2.1;
  shade.castShadow = true;
  g.add(shade);
  return g;
}

/** What stands on each landing: [kind, along, across, turn], in the landing's own frame. */
const FURNITURE = {
  hello: [['couch', 3.2, -3.4, -Math.PI / 2], ['plant', 4.4, 4.4, 0], ['tv', -4.2, -4.3, Math.PI / 2]],
  design: [['plant', 4.4, 4.4, 0], ['lamp', 4.4, -4.4, 0]],
  images: [['tv', 4.2, -4, 0], ['lamp', 4.4, 4.4, 0]],
  posters: [['plant', 4.4, -4.4, 0], ['couch', -3.6, -4.2, 0]],
  code: [['lamp', 4.4, 4.4, 0], ['tv', 4.2, -4, 0]],
  projects: [['plant', 4.4, 4.4, 0]],
  growing: [['bed', 3.4, -3.6, 0], ['lamp', 4.4, 4.4, 0]],
  contact: [['couch', -3.6, -4.2, 0], ['plant', 4.4, 4.4, 0], ['lamp', 4.4, -4.4, 0]],
};

/**
 * Gather a placed head's hair against the inner edges of the stairs and the
 * landings, so it never hangs across the way up.
 */
function tuckHair(face) {
  const corner = R - HALF - 0.4;
  const side = R - 3;
  const SOFT = 0.75; // how far out the squeeze begins
  face.updateMatrix();
  face.children.filter((m) => m.name.startsWith('hair')).forEach((mesh) => {
    mesh.updateMatrix();
    const toTower = new THREE.Matrix4().multiplyMatrices(face.matrix, mesh.matrix);
    const back = toTower.clone().invert();
    const from = mesh.geometry.attributes.position;
    const to = new Float32Array(from.count * 3);
    const p = new THREE.Vector3();
    for (let i = 0; i < from.count; i++) {
      p.fromBufferAttribute(from, i).applyMatrix4(toTower);
      // Squeezed towards the middle, never folded: neighbours stay neighbours
      const r = Math.hypot(p.x, p.z) || 1;
      const x = Math.abs(p.x) / r;
      const z = Math.abs(p.z) / r;
      const limit = Math.min(side / Math.max(x, z), corner / Math.max(Math.min(x, z), 1e-4));
      const over = r / limit - SOFT;
      if (over > 0) {
        const fit = (limit * (SOFT + (1 - SOFT) * (1 - Math.exp(-over / (1 - SOFT))))) / r;
        p.x *= fit;
        p.z *= fit;
      }
      p.applyMatrix4(back).toArray(to, i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(mesh.geometry.index);
    ['normal', 'uv'].forEach((n) => geometry.setAttribute(n, mesh.geometry.attributes[n]));
    geometry.setAttribute('position', new THREE.BufferAttribute(to, 3));
    mesh.geometry = geometry;
  });
}

/**
 * @param {THREE.Scene} scene
 * @param {{ floors: object[], projects: object[], rooms: Record<string, {color: string}> }} content
 */
export function buildTower(scene, { floors, projects, rooms }) {
  const group = new THREE.Group();
  group.name = 'tower';
  group.position.copy(TOWER);
  scene.add(group);
  const surfaces = [];
  const colliders = [];
  const top = floors.length;

  /** A solid or a floor given in tower space. */
  const rect = (x0, x1, z0, z1) => ({
    minX: Math.min(x0, x1) + TOWER.x, maxX: Math.max(x0, x1) + TOWER.x,
    minZ: Math.min(z0, z1) + TOWER.z, maxZ: Math.max(z0, z1) + TOWER.z,
  });

  // --- The heads ---------------------------------------------------------------------
  const heads = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const addHead = ({ at, s, rot = [0, 0, 0], ...look }) => {
    const face = makeFace(look);
    face.position.set(...at);
    face.rotation.set(...rot, 'YXZ');
    face.scale.setScalar(s);
    group.add(face);
    heads.push(face);
    tuckHair(face);
    return face;
  };
  const P = Math.PI;
  // The big one you meet first has a corner of her crown lifted out, and a room in it
  const cutAt = V(1.5, 24.2, 1.2);
  const w = cutAt.clone().add(TOWER);
  const cut = [new THREE.Plane(V(-1, 0, 0), w.x), new THREE.Plane(V(0, -1, 0), w.y), new THREE.Plane(V(0, 0, -1), w.z)];
  addHead({ at: [-1.5, 16, 0.8], s: 13, rot: [0, 0.02, 0.05], long: true, cut });
  // One face beside every flight of stairs, her nose just short of the steps
  addHead({ at: [2.6, 18, -2], s: 11, rot: [0, P / 2 - 0.1, 0] });
  addHead({ at: [0, 25.5, -2.6], s: 11, rot: [0, P + 0.12, 0], closed: true });
  addHead({ at: [-2.6, 33, -1.6], s: 11, rot: [0, -P / 2 + 0.1, 0] });
  addHead({ at: [-2.4, 58, -3.4], s: 9.6, rot: [0, -P / 2 + 0.06, 0], closed: true });
  // The top one looks up a little, with a room in the other side of her crown
  const cutTop = V(-1, 55.6, 0.6);
  const t = cutTop.clone().add(TOWER);
  const cut2 = [new THREE.Plane(V(1, 0, 0), -t.x), new THREE.Plane(V(0, -1, 0), t.y), new THREE.Plane(V(0, 0, -1), t.z)];
  addHead({ at: [0.5, 48, 0.4], s: 12.6, rot: [-0.16, 0.16, -0.05], long: true, cut: cut2 });
  const crown = room({ w: 8, d: 8, h: 4, walls: ['back', 'right'], windows: ['back'], furniture: [{ kind: 'bed', x: 1.6, z: -1.8 }, { kind: 'figure', x: -2, z: 1.5 }, { kind: 'plant', x: -3, z: -3 }] });
  crown.position.set(cutTop.x - 4, cutTop.y + 0.3, cutTop.z + 4);
  group.add(crown);
  addHead({ at: [3, 47.5, -2.4], s: 10.8, rot: [0, P / 2 - 0.06, 0] });
  addHead({ at: [0.4, 54.5, -4.2], s: 10.4, rot: [0, P - 0.1, 0] });
  addHead({ at: [5, 60, -3.4], s: 8, rot: [-0.1, P / 2 + 0.1, 0], closed: true });
  addHead({ at: [2.5, -9, 1], s: 9, rot: [0.1, 0.4, 0.08], closed: true });

  // The room in the corner that was lifted out
  const inner = room({ w: 9, d: 9.5, h: 4.2, walls: ['back', 'left'], windows: ['back', 'left'], furniture: [{ kind: 'couch', x: 0.5, z: -2.6 }, { kind: 'plant', x: -3.2, z: -3 }, { kind: 'figure', x: 2.8, z: 1.4 }] });
  inner.position.set(cutAt.x + 4.5, cutAt.y + 0.3, cutAt.z + 4.75);
  group.add(inner);
  // More rooms pushed in between the heads
  [
    { at: [-6.6, 32.4, 8], turn: 0, w: 7.5, d: 5, h: 3.4, walls: ['back', 'left', 'front'], windows: ['front', 'left'], furniture: [{ kind: 'figure', x: 0, z: 1.2 }] },
    { at: [7.4, 41.4, 6.6], turn: 0, w: 6, d: 6, h: 3.6, walls: ['back', 'left'], windows: ['back'], furniture: [{ kind: 'bed', x: 0.4, z: -0.6 }, { kind: 'lamp' }] },
    { at: [3.4, 0.4, 8.4], turn: 0, w: 8, d: 5.5, h: 3.2, walls: ['back', 'right'], windows: ['back'], furniture: [{ kind: 'tv', x: -2, z: -1.4 }, { kind: 'couch', x: 1, z: 0.8, rot: P }] },
    { at: [-3.5, -7, 7], turn: 0, w: 7, d: 6, h: 3.4, walls: ['back', 'left'], windows: ['back'], furniture: [{ kind: 'bed', x: 0.6, z: -1 }, { kind: 'lamp' }] },
    { at: [6.4, 18.6, 9.6], turn: 0, w: 6, d: 5.4, h: 3.8, walls: ['back', 'left', 'right'], windows: ['back', 'right'], furniture: [{ kind: 'tv', x: -1.6, z: -1.4 }, { kind: 'figure', x: 1.2, z: 1 }] },
    { at: [8, 11.8, -7], turn: P / 2, w: 6, d: 5, h: 3.4, walls: ['back', 'left'], windows: ['back'], furniture: [{ kind: 'plant', x: -1.6, z: -1 }] },
    { at: [-7.8, 25.4, -6], turn: -P / 2, w: 6.5, d: 5, h: 3.4, walls: ['back', 'right'], windows: ['back'], furniture: [{ kind: 'bed', x: 0, z: 0 }] },
  ].forEach(({ at, turn, furniture, ...o }) => {
    const r = room({ ...o, furniture: furniture.filter((f) => f.kind !== 'lamp') });
    if (furniture.some((f) => f.kind === 'lamp')) {
      const l = lamp();
      l.position.set(-2.2, 0, 2);
      r.add(l);
    }
    r.position.set(...at);
    r.rotation.y = turn;
    group.add(r);
  });

  // --- Water: from the top head's eye, down over the faces, into the pool -----------
  const water = waterMaterial();
  const stream = (points, width, strands = 5) => {
    for (let k = 0; k < strands; k++) {
      const off = (k / strands) * P * 2;
      const pts = points.map((p, i) => V(p[0] + Math.cos(off + i) * width * 0.9, p[1], p[2] + Math.sin(off + i) * width * 0.6));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), points.length * 9, width * (0.42 + (k % 3) * 0.16), 7), water);
      mesh.castShadow = true;
      group.add(mesh);
    }
  };
  stream([[-2.2, 47.4, 11], [-2.7, 46.2, 12.2], [-4.6, 42, 12.2], [-6.8, 37, 11.8], [-8.6, 32, 11.8], [-9, 26, 11.8], [-9, 18, 12], [-8.4, 9, 12], [-5, 2, 12.4], [0, -4, 11.6], [3, -11, 8]], 0.7);
  stream([[-10.6, 41.6, 3], [-11.6, 39, 3.4], [-11.4, 33, 2], [-10.8, 26, 3], [-11, 18, 1.4], [-10.4, 9, 3], [-9.4, 1, 2], [-6, -9, 3]], 0.5, 4);
  stream([[11.8, 26.6, -3.6], [12.6, 24.6, -3.6], [12, 19, -2], [11.6, 12, -3.4], [11, 4, -2], [7, -7, -1]], 0.42, 4);
  // The pool everything lands in, and what drips from it
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(9.8, 6.5, 2.4, 48), water);
  pool.position.y = -3.2;
  pool.receiveShadow = true;
  group.add(pool);

  // --- Loose parts: frames in the air, cubes falling off the left side -----------------
  const looseFrames = [
    { at: [25, 10, 8], rot: [0, -0.5, 0.1], w: 9, h: 15 },
    { at: [-25, 24, 4], rot: [0, 0.5, 0], w: 8, h: 6, open: true },
    { at: [24, 47, -4], rot: [0, -0.3, 0], w: 7, h: 12, open: true },
    { at: [10, -12, 9], rot: [0, 0.3, 0.05], w: 7, h: 8 },
    { at: [-23, 52, -8], rot: [0, 0.2, 0.2], w: 6, h: 9 },
  ];
  looseFrames.forEach((f) => {
    const fr = frame(f.w, f.h, 0.55, f.open);
    fr.position.set(...f.at);
    fr.rotation.set(...f.rot);
    group.add(fr);
  });
  const loose = [cubes(group, V(-12, 18, 6), V(-0.5, -0.1, 0.2), 46, 5), cubes(group, V(8, -4, 8), V(0.5, -0.1, 0.4), 34, 17)];
  loose.forEach((c) => c.mesh.traverse((o) => (o.raycast = () => {})));

  // --- Stairs ------------------------------------------------------------------------------
  const stepGeo = new THREE.BoxGeometry(1, 1, 1);
  const steps = new THREE.InstancedMesh(stepGeo, M.yellow, STEPS * top);
  steps.castShadow = steps.receiveShadow = true;
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < top; i++) {
    const [cx, cz] = cornerOf(i);
    const [dx, dz] = headingFrom(i);
    const y0 = i * FLOOR_RISE;
    const x0 = cx * R + dx * HALF;
    const z0 = cz * R + dz * HALF;
    const tread = RUN / STEPS;
    for (let k = 0; k < STEPS; k++) {
      const y = y0 + ((k + 1) * FLOOR_RISE) / STEPS;
      const a = k * tread;
      const mid = a + tread / 2;
      const long = tread + 0.12;
      m4.makeScale(dx ? long : STAIR_HALF * 2, 0.5, dz ? long : STAIR_HALF * 2);
      m4.setPosition(x0 + dx * mid, y - 0.25, z0 + dz * mid);
      steps.setMatrixAt(i * STEPS + k, m4);
      const side = [dz * STAIR_HALF, dx * STAIR_HALF];
      surfaces.push({ ...rect(x0 + dx * a - side[0], x0 + dx * (a + tread) + side[0], z0 + dz * a - side[1], z0 + dz * (a + tread) + side[1]), y });
    }
    // Rails: a yellow pipe on the outside, only an invisible edge toward the faces
    const out = [cx && !dx ? cx : 0, cz && !dz ? cz : 0]; // the side facing away from the heads
    [1, -1].forEach((s) => {
      const ox = out[0] * s * (STAIR_HALF + 0.05);
      const oz = out[1] * s * (STAIR_HALF + 0.05);
      const x1 = x0 + dx * RUN;
      const z1 = z0 + dz * RUN;
      colliders.push({ ...rect(x0 + ox - out[0] * 0.05, x1 + ox + out[0] * 0.05, z0 + oz - out[1] * 0.05, z1 + oz + out[1] * 0.05), minY: y0 - 0.3, maxY: y0 + FLOOR_RISE + 2.2, noCamera: true });
      if (s < 0) return;
      pipe(group, [x0 + ox, y0 + 1.05, z0 + oz], [x1 + ox, y0 + FLOOR_RISE + 1.05, z1 + oz]);
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        const px = x0 + ox + dx * RUN * t;
        const pz = z0 + oz + dz * RUN * t;
        pipe(group, [px, y0 + FLOOR_RISE * t - 0.1, pz], [px, y0 + FLOOR_RISE * t + 1.05, pz], 0.045);
      }
    });
  }
  group.add(steps);

  // --- Landings ----------------------------------------------------------------------------
  const floorTex = checker.clone();
  floorTex.repeat.set((HALF * 2) / 8, (HALF * 2) / 8); // eight squares per tile of the texture, one metre each
  const slabMats = [M.cut, M.cut, new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 }), M.wall, M.cut, M.cut];
  const doors = [];
  const landings = [];

  for (let i = 0; i <= top; i++) {
    const [cx, cz] = cornerOf(i);
    const y = i * FLOOR_RISE;
    const X = cx * R;
    const Z = cz * R;
    const ahead = headingFrom(i + 3); // the way you were walking when you arrived
    const away = headingFrom(i).map((v) => -v); // the outer side you turn your back on
    const floor = i > 0 ? floors[i - 1] : null;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2, SLAB, HALF * 2), slabMats);
    slab.position.set(X, y - SLAB / 2, Z);
    slab.castShadow = slab.receiveShadow = true;
    group.add(slab);
    surfaces.push({ ...rect(X - HALF, X + HALF, Z - HALF, Z + HALF), y });

    /** One edge of the landing, `n` pointing outward; `gap` leaves the stair's width open. */
    const edge = (n, { gap = false, height = 0 }) => {
      const t = [Math.abs(n[1]), Math.abs(n[0])]; // along the edge
      const spans = gap ? [[-HALF, -STAIR_HALF], [STAIR_HALF, HALF]] : [[-HALF, HALF]];
      spans.forEach(([a, b]) => {
        const at = (s, o = 0) => [X + n[0] * (HALF - 0.15 + o) + t[0] * s, Z + n[1] * (HALF - 0.15 + o) + t[1] * s];
        const [x0, z0] = at(a);
        const [x1, z1] = at(b);
        colliders.push({ ...rect(x0 - Math.abs(n[0]) * 0.15, x1 + Math.abs(n[0]) * 0.15, z0 - Math.abs(n[1]) * 0.15, z1 + Math.abs(n[1]) * 0.15), minY: y - 0.3, maxY: y + Math.max(2.2, height), noCamera: height < 3 });
        if (height) {
          const [mx, mz] = at((a + b) / 2);
          const len = b - a;
          box(group, t[0] ? len : 0.3, height, t[1] ? len : 0.3, M.wall, mx, y + height / 2, mz);
          box(group, t[0] ? len + 0.02 : 0.36, 0.16, t[1] ? len + 0.02 : 0.36, M.cut, mx, y + height + 0.08, mz);
        } else {
          pipe(group, [x0, y + 1.05, z0], [x1, y + 1.05, z1]);
          pipe(group, [x0, y + 0.55, z0], [x1, y + 0.55, z1], 0.045);
          for (let k = 0; k <= 2; k++) {
            const [px, pz] = at(a + ((b - a) * k) / 2);
            pipe(group, [px, y, pz], [px, y + 1.05, pz], 0.05);
          }
        }
      });
    };
    edge(ahead, { height: i ? WALL_H : 0 });
    edge(away, { height: i ? 1.1 : 0 });
    edge(ahead.map((v) => -v), { gap: i > 0 });
    edge(away.map((v) => -v), { gap: i < top });

    // A pink block of house between the landing and the heads
    if (i > 0) {
      const bx = cx * (R - HALF - 2.6);
      const bz = cz * (R - HALF - 2.6);
      box(group, 5, 5.4, 5, i % 2 ? M.wallIn : M.wall, bx, y + 1.4, bz);
      box(group, 5.2, 0.18, 5.2, M.cut, bx, y + 4.2, bz);
      [[cx, 0], [0, cz]].forEach(([nx, nz]) => {
        box(group, nx ? 0.1 : 1.3, 1.8, nz ? 0.1 : 1.3, M.dark, bx + nx * 2.5, y + 2, bz + nz * 2.5);
        const f = furnish('figure');
        f.position.set(bx + nx * 2.62, y + 1.1, bz + nz * 2.62);
        f.scale.set(nx ? 0.4 : 1, 1, nz ? 0.4 : 1);
        if ((i + (nx ? 1 : 0)) % 2) group.add(f);
      });
    }
    if (!floor) {
      landings.push({ y, x: X, z: Z, floor: null });
      continue;
    }

    // A furnished storey hangs under every landing, open to the outside
    const lower = room({
      w: 9.4, d: 9.4, h: 3.5, walls: ['back', 'left'], windows: ['back', 'left'],
      furniture: [
        [{ kind: 'bed', x: -1.6, z: -1.8 }, { kind: 'plant', x: 3, z: -3 }],
        [{ kind: 'couch', x: 0.5, z: -3 }, { kind: 'tv', x: -3.4, z: 2, rot: P / 2 }],
        [{ kind: 'figure', x: 1, z: 2.6 }, { kind: 'couch', x: -3.2, z: 0, rot: P / 2 }, { kind: 'plant', x: 3, z: -3.2 }],
      ][i % 3],
    });
    lower.position.set(X, y - SLAB - 3.6, Z);
    lower.rotation.y = ((i % 4) - 1) * (P / 2);
    group.add(lower);

    // The far wall: her title, and a door or a picture. (along = ahead, across = away)
    const yaw = Math.atan2(-ahead[0], -ahead[1]); // facing back at the visitor
    const onWall = (obj, across, h, lift = 0.32) => {
      obj.position.set(X + ahead[0] * (HALF - lift) + away[0] * across, y + h, Z + ahead[1] * (HALF - lift) + away[1] * across);
      obj.rotation.y = yaw;
      group.add(obj);
      return obj;
    };
    // From outside: three dark windows with small yellow people in them
    [-3.4, 0, 3.4].forEach((s, k) => {
      const out = (o, h) => [X + ahead[0] * (HALF + o) + away[0] * s, y + h, Z + ahead[1] * (HALF + o) + away[1] * s];
      box(group, ahead[0] ? 0.08 : 1.5, 1.9, ahead[1] ? 0.08 : 1.5, M.dark, ...out(0.02, 2.5));
      const who = furnish('figure');
      who.position.set(...out(0.06, 1.55));
      who.scale.set(ahead[0] ? 0.4 : 1, 1.1, ahead[1] ? 0.4 : 1);
      if ((i + k) % 4) group.add(who);
      box(group, ahead[0] ? 0.3 : 1.8, 0.14, ahead[1] ? 0.3 : 1.8, M.cut, ...out(0.1, 1.5));
    });
    const board = titleBoard(floor, i);
    onWall(board, -1.9, 2.75);

    if (floor.room) {
      const door = new THREE.Group();
      const look = rooms[floor.room];
      box(door, 2.3, 3.5, 0.08, M.dark, 0, 1.75, 0);
      box(door, 0.22, 3.7, 0.3, M.cut, -1.2, 1.85, 0.05);
      box(door, 0.22, 3.7, 0.3, M.cut, 1.2, 1.85, 0.05);
      box(door, 2.62, 0.22, 0.3, M.cut, 0, 3.75, 0.05);
      // The room's own colour glowing at the end of a few steps
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.1), new THREE.MeshBasicMaterial({ color: look.color }));
      glow.position.set(0, 2.05, 0.06);
      door.add(glow);
      [0, 1, 2].forEach((k) => box(door, 2 - k * 0.35, 0.3, 0.12, M.yellow, 0, 0.16 + k * 0.32, 0.14 - k * 0.03));
      onWall(door, 2.5, 0, 0.36);
      doors.push({ room: floor.room, floor: i, objects: [door], at: new THREE.Vector3(X + ahead[0] * 4.6 + away[0] * 2.5, y, Z + ahead[1] * 4.6 + away[1] * 2.5).add(TOWER) });
    }
    const posters = [];
    if (floor.id === 'hello' || floor.id === 'contact') {
      onWall(picture(2.6, 2.6, 768, (_ctx, _w, _h, canvas) => drawPortrait(canvas, 1, 1)), 2.6, 2.6);
    }
    if (floor.id === 'projects') {
      projects.forEach((p, k) => {
        const poster = projectPoster(p, [PALETTE.yellow, '#8fd6df', '#f6b48c'][k % 3]);
        if (k === 0) onWall(poster, 1.7, 2.3);
        else if (k === 1) onWall(poster, 4.05, 2.3);
        else {
          // The third stands on an easel beside them
          poster.position.set(X + ahead[0] * 2.6 + away[0] * 4.6, y + 1.9, Z + ahead[1] * 2.6 + away[1] * 4.6);
          poster.rotation.y = Math.atan2(-away[0], -away[1]);
          group.add(poster);
        }
        posters.push({ project: p, objects: [poster], at: poster.position.clone().add(TOWER).setY(y) });
      });
    }

    (FURNITURE[floor.id] || []).forEach(([kind, along, across, turn]) => {
      const f = kind === 'lamp' ? lamp() : furnish(kind);
      const x = X + ahead[0] * along + away[0] * across;
      const z = Z + ahead[1] * along + away[1] * across;
      // Keep the stair openings clear: nothing on the middle lines
      f.position.set(x, y, z);
      f.rotation.y = yaw + turn;
      group.add(f);
      const r = kind === 'couch' || kind === 'bed' ? 1.1 : 0.4;
      colliders.push({ ...rect(x - r, x + r, z - r, z + r), minY: y - 0.2, maxY: y + 1.6, noCamera: true });
    });
    landings.push({ y, x: X, z: Z, floor, posters });
  }

  group.traverse((o) => {
    if (o.isInstancedMesh) o.frustumCulled = false;
  });

  // --- The path up, as one long line --------------------------------------------------------
  const pathLength = top * SIDE;
  /** World point at distance s along the path (height left to the player's feet). */
  function pointAt(s, target = new THREE.Vector3()) {
    const c = THREE.MathUtils.clamp(s, 0, pathLength);
    const i = Math.min(top - 1, Math.floor(c / SIDE));
    const [cx, cz] = cornerOf(i);
    const [dx, dz] = headingFrom(i);
    const d = c - i * SIDE;
    const climb = THREE.MathUtils.clamp((d - HALF) / RUN, 0, 1);
    return target.set(cx * R + dx * d, (i + climb) * FLOOR_RISE, cz * R + dz * d).add(TOWER);
  }
  const probe = new THREE.Vector3();
  /** How far along the path someone standing at p is. */
  function distanceAt(p) {
    let best = 0;
    let bestScore = Infinity;
    for (let i = 0; i < top; i++) {
      const [cx, cz] = cornerOf(i);
      const [dx, dz] = headingFrom(i);
      const d = THREE.MathUtils.clamp((p.x - TOWER.x - cx * R) * dx + (p.z - TOWER.z - cz * R) * dz, 0, SIDE);
      pointAt(i * SIDE + Math.min(d, SIDE - 0.001), probe);
      const score = Math.hypot(p.x - probe.x, p.z - probe.z) + Math.abs(p.y - probe.y) * 3;
      if (score < bestScore - 1e-6) {
        bestScore = score;
        best = i * SIDE + d;
      }
    }
    return best;
  }

  const lookA = new THREE.Vector3();
  const lookB = new THREE.Vector3();
  /** For the player: which way to step and look to follow the stairs. */
  const guide = {
    /** Between landings, where walking can only mean up or down. */
    onStairs(p) {
      const d = distanceAt(p) % SIDE;
      return d > HALF + 0.3 && d < SIDE - HALF - 0.3;
    },
    /** Step `travel` metres along the path (negative goes down); returns the way to look. */
    follow(p, travel, step) {
      const s = distanceAt(p);
      const goal = pointAt(s + Math.sign(travel) * 1.6, lookA);
      step.set(goal.x - p.x, 0, goal.z - p.z);
      if (step.lengthSq() < 0.01) step.set(0, 0, 0);
      else step.normalize().multiplyScalar(Math.abs(travel));
      pointAt(Math.min(s, pathLength - 3.5), lookA);
      pointAt(Math.min(s, pathLength - 3.5) + 3.5, lookB);
      const d = s % SIDE;
      // On the stairs, look a little toward the faces you are passing
      const lean = 0.42 * THREE.MathUtils.smoothstep(d, HALF, HALF + 5) * (1 - THREE.MathUtils.smoothstep(d, SIDE - HALF - 6, SIDE - HALF));
      return Math.atan2(-(lookB.x - lookA.x), -(lookB.z - lookA.z)) + lean;
    },
    distanceAt,
    /** Someone who slipped below the stairs is set back on them; true if it had to. */
    rescue(p) {
      pointAt(distanceAt(p), lookA);
      if (p.y > lookA.y - 1.2) return false;
      p.set(lookA.x, lookA.y + 0.3, lookA.z);
      return true;
    },
  };

  return {
    group,
    surfaces,
    colliders,
    doors,
    landings,
    guide,
    top,
    contains: (p) => p.z > TOWER.z - 200,
    /** Which landing you are standing on (0 is the foot), or null on the stairs. */
    floorAt(p) {
      const i = Math.round(p.y / FLOOR_RISE);
      const l = landings[i];
      if (!l || Math.abs(p.y - l.y) > 0.3) return null;
      return Math.abs(p.x - TOWER.x - l.x) <= HALF && Math.abs(p.z - TOWER.z - l.z) <= HALF ? i : null;
    },
    /** Where to stand on landing i: `door` puts you in front of its door. */
    standAt(i, { door = false } = {}) {
      const l = landings[i];
      const up = headingFrom(i % 4);
      const ahead = headingFrom(i + 3);
      const x = TOWER.x + l.x + (door ? ahead[0] * 2.4 - up[0] * 2.2 : 0);
      const z = TOWER.z + l.z + (door ? ahead[1] * 2.4 - up[1] * 2.2 : 0);
      const look = i < top ? up : ahead;
      return { x, y: l.y, z, yaw: Math.atan2(-look[0], -look[1]) };
    },
    floorDistance: (i) => i * SIDE,
    update(dt, t) {
      if (reducedMotion.matches || !group.visible) return;
      water.map.offset.x -= dt * 0.3;
      loose.forEach((c) => c.place(t));
    },
  };
}
