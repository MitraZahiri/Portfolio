/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · STREET LIFE
 * ==============================================================================
 * Everything that makes the town feel lived in: trees, street lamps, benches,
 * flower planters, bunting fluttering across the street, a fountain in the
 * plaza, neighbours strolling the sidewalks, gulls over the promenade and
 * sailboats bobbing on the sea. Repeated things are instanced.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wood } from './textures.js';
import { BOOKS, STREET, COAST_Z } from './layout.js';
import { SEA_LEVEL } from './environment.js';
import { makeHuman, walk, idle, SKIN_TONES, HAIR_COLOURS } from './people.js';
import { reducedMotion } from '../world/ui.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();

/** Real clothes are rarely crayon-bright: soften a colour toward fabric. */
const muted = (hex) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#6b6660'), 0.35).getHexString();

const WARDROBE = [
  { bottom: '#2d3142', shoes: '#2b2522', hairStyle: 'short' },
  { bottom: '#3f5b7a', shoes: '#e8e4dc', hairStyle: 'long', skirt: true, shortSleeves: true },
  { bottom: '#5a4a3a', shoes: '#3a2a20', hairStyle: 'short', shortSleeves: true },
  { bottom: '#1f2a3a', shoes: '#1d1d1d', hairStyle: 'bun' },
  { bottom: '#8a7a64', shoes: '#5a3e2b', hairStyle: 'bald' },
  { bottom: '#2f3f5f', shoes: '#f1efe9', hairStyle: 'short', shortSleeves: true },
];

function nearADoor(x, z) {
  return BOOKS.some((b) => {
    if (b.front === '+z') return Math.abs(x - b.anchor.x) < 3 && Math.abs(z - b.anchor.z) < 3;
    return Math.sign(x) === Math.sign(b.anchor.x) && Math.abs(z - b.anchor.z) < 3;
  });
}

export function buildLife(scene) {
  const colliders = [];
  const updaters = [];

  // --- Trees ------------------------------------------------------------------------
  const treeSpots = [];
  for (let z = 22; z > -46; z -= 8.5) {
    [-1, 1].forEach((side) => {
      const x = side * (STREET.halfWidth + 1.3);
      if (!nearADoor(x, z)) treeSpots.push([x, z]);
    });
  }
  [[-22, 34], [-22, 50], [22, 34], [22, 50], [-10, 58], [10, 58], [-30, -58], [30, -58], [-46, -64], [46, -64]].forEach((p) => treeSpots.push(p));

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 2.6, 8);
  const crownGeo = new THREE.IcosahedronGeometry(1.5, 1);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ map: wood('#7a5132'), roughness: 0.9 }), treeSpots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }), treeSpots.length * 2);
  const greens = ['#4f9a3f', '#5fae4a', '#3f8a3a', '#6cb84f'];
  treeSpots.forEach(([x, z], i) => {
    const s = 0.85 + ((i * 37) % 10) / 25;
    _m.compose(_p.set(x, 1.3 * s, z), _q.identity(), _s.set(s, s, s));
    trunks.setMatrixAt(i, _m);
    _m.compose(_p.set(x, 3.2 * s, z), _q.setFromEuler(_e.set(0, i, 0)), _s.set(s, s * 0.95, s));
    crowns.setMatrixAt(i * 2, _m);
    _m.compose(_p.set(x + 0.4 * s, 3.9 * s, z - 0.3 * s), _q.setFromEuler(_e.set(0.4, i * 2, 0)), _s.set(s * 0.7, s * 0.7, s * 0.7));
    crowns.setMatrixAt(i * 2 + 1, _m);
    crowns.setColorAt(i * 2, new THREE.Color(greens[i % greens.length]));
    crowns.setColorAt(i * 2 + 1, new THREE.Color(greens[(i + 1) % greens.length]));
    colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3 });
  });
  trunks.castShadow = crowns.castShadow = true;
  trunks.receiveShadow = crowns.receiveShadow = true;
  scene.add(trunks, crowns);

  // --- Street lamps -------------------------------------------------------------------
  const lampSpots = [];
  for (let z = 18; z > -48; z -= 13) {
    lampSpots.push([-(STREET.halfWidth + 0.45), z], [STREET.halfWidth + 0.45, z - 6.5]);
  }
  for (let x = -40; x <= 40; x += 16) lampSpots.push([x, COAST_Z + 1.2]);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2b4b3e, roughness: 0.5, metalness: 0.6 });
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.11, 4.2, 10), postMat, lampSpots.length);
  const heads = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffe2a8, emissiveIntensity: 0.6, roughness: 0.3 }),
    lampSpots.length
  );
  lampSpots.forEach(([x, z], i) => {
    _m.compose(_p.set(x, 2.1, z), _q.identity(), _s.set(1, 1, 1));
    posts.setMatrixAt(i, _m);
    _m.compose(_p.set(x, 4.35, z), _q, _s);
    heads.setMatrixAt(i, _m);
    colliders.push({ minX: x - 0.15, maxX: x + 0.15, minZ: z - 0.15, maxZ: z + 0.15 });
  });
  posts.castShadow = true;
  scene.add(posts, heads);

  // --- Benches facing the sea & flower planters -------------------------------------
  const benchMat = new THREE.MeshStandardMaterial({ map: wood('#b07a4a'), roughness: 0.7 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2b4b3e, roughness: 0.5, metalness: 0.5 });
  [-34, -22, 22, 34].forEach((x) => {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 0.5), benchMat);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2, 0.45, 0.07), benchMat);
    back.position.set(0, 0.78, 0.24);
    back.rotation.x = -0.15;
    bench.add(seat, back);
    [-0.85, 0.85].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 0.45), ironMat);
      leg.position.set(lx, 0.24, 0);
      bench.add(leg);
    });
    bench.position.set(x, 0, COAST_Z + 3);
    bench.rotation.y = Math.PI;
    bench.traverse((o) => o.isMesh && (o.castShadow = true));
    scene.add(bench);
    colliders.push({ minX: x - 1.1, maxX: x + 1.1, minZ: COAST_Z + 2.6, maxZ: COAST_Z + 3.4 });
  });

  const planterSpots = [[-24, 31], [24, 31], [-12, -52], [12, -52]];
  const flowerColors = ['#f2553c', '#ffc93c', '#f59ac0', '#ffffff', '#7b6cf6'];
  planterSpots.forEach(([x, z], i) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 1.0), new THREE.MeshStandardMaterial({ color: 0xd9cbb2, roughness: 0.8 }));
    box.position.set(x, 0.35, z);
    box.castShadow = box.receiveShadow = true;
    scene.add(box);
    const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 26);
    for (let k = 0; k < 26; k++) {
      _m.compose(_p.set(x - 1.05 + ((k * 0.37) % 2.1), 0.78 + (k % 3) * 0.06, z - 0.38 + ((k * 0.29) % 0.76)), _q.identity(), _s.set(1, 1, 1));
      flowers.setMatrixAt(k, _m);
      flowers.setColorAt(k, new THREE.Color(flowerColors[(k + i) % flowerColors.length]));
    }
    scene.add(flowers);
    colliders.push({ minX: x - 1.2, maxX: x + 1.2, minZ: z - 0.5, maxZ: z + 0.5 });
  });

  // --- Bunting across the street ------------------------------------------------------
  const flagColors = ['#f2553c', '#ffc93c', '#2ec4b6', '#f59ac0', '#4f8be6', '#8ccf4d'];
  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0, 0, 0.22, 0, 0, 0, -0.5, 0], 3));
  flagGeo.computeVertexNormals();
  const strings = [];
  for (let z = 20; z > -46; z -= 11) strings.push(z);
  const perString = 16;
  const flags = new THREE.InstancedMesh(flagGeo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), strings.length * perString);
  const flagBase = [];
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x4a4360 });
  strings.forEach((z, si) => {
    const span = STREET.halfWidth * 2 + 5;
    const pts = [];
    for (let k = 0; k <= 20; k++) {
      const t = k / 20;
      pts.push(new THREE.Vector3(-span / 2 + span * t, 7.2 - Math.sin(t * Math.PI) * 1.1, z));
    }
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.02, 4), ropeMat));
    for (let k = 0; k < perString; k++) {
      const t = (k + 0.5) / perString;
      const i = si * perString + k;
      flagBase.push({ x: -span / 2 + span * t, y: 7.2 - Math.sin(t * Math.PI) * 1.1, z, phase: k * 0.7 + si });
      flags.setColorAt(i, new THREE.Color(flagColors[(k + si) % flagColors.length]));
    }
  });
  scene.add(flags);
  const applyFlags = (t) => {
    flagBase.forEach((f, i) => {
      _m.compose(_p.set(f.x, f.y, f.z), _q.setFromEuler(_e.set(Math.sin(t * 2.2 + f.phase) * 0.35, 0, 0)), _s.set(1, 1, 1));
      flags.setMatrixAt(i, _m);
    });
    flags.instanceMatrix.needsUpdate = true;
  };
  applyFlags(0);
  updaters.push((dt, t) => !reducedMotion.matches && applyFlags(t));

  // --- Strings of lights over the street, between the bunting --------------------------
  const bulbPts = [];
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x2b2838, roughness: 0.7 });
  for (let z = 25.5; z > -46; z -= 11) {
    const span = STREET.halfWidth * 2 + 5;
    const n = 30;
    const wire = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      // Slung diagonally across the street, sagging in the middle
      const pt = [-span / 2 + span * t, 8.3 - Math.sin(t * Math.PI) * 1.4, z - 1.5 + t * 3];
      bulbPts.push(pt);
      wire.push(new THREE.Vector3(pt[0], pt[1] + 0.1, pt[2]));
    }
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 40, 0.015, 4), wireMat));
  }
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.09, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc46b, emissiveIntensity: 2.2, roughness: 0.4 }),
    bulbPts.length
  );
  bulbPts.forEach(([x, y, z], i) => bulbs.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.identity(), _s.set(1, 1, 1))));
  scene.add(bulbs);

  // --- Book stalls and chalk boards outside the bookshop doors --------------------------
  const spineColors = ['#c8321f', '#1f6f63', '#2f3f8f', '#e0a526', '#8a2e5e', '#3f7d3a', '#f3ead2'];
  const stallMat = new THREE.MeshStandardMaterial({ map: wood('#6b4a2e'), roughness: 0.8 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x2b3a33, roughness: 0.9 });
  const chalkMat = new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.9 });
  const stallSpots = BOOKS.filter((b) => b.front !== '+z').map((b, i) => ({
    side: Math.sign(b.anchor.x),
    x: b.anchor.x - Math.sign(b.anchor.x) * 0.65,
    z: b.anchor.z + (i % 2 ? -3.2 : 3.2),
    boardZ: b.anchor.z + (i % 2 ? 2.9 : -2.9),
  }));
  // Every stall and board is merged into one mesh per material (a handful of draw calls)
  const parts = new Map([[stallMat, []], [boardMat, []], [chalkMat, []]]);
  const keepPart = (mesh) => {
    mesh.updateMatrixWorld(true);
    parts.get(mesh.material).push(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    mesh.geometry.dispose();
  };
  const stallBooks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), stallSpots.length * 14);
  stallSpots.forEach(({ side, x, z, boardZ }, si) => {
    const table = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 1.8), stallMat);
    table.position.set(x, 0.85, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 1.7), stallMat);
    base.position.set(x, 0.42, z);
    keepPart(table);
    keepPart(base);
    for (let k = 0; k < 14; k++) {
      const h = 0.22 + ((k * 7 + si) % 5) * 0.03;
      _m.compose(_p.set(x - side * 0.1, 0.89 + h / 2, z - 0.8 + k * 0.118), _q.setFromEuler(_e.set((k % 4 === 3 ? 0.25 : 0), 0, 0)), _s.set(0.5, h, 0.1));
      stallBooks.setMatrixAt(si * 14 + k, _m);
      stallBooks.setColorAt(si * 14 + k, new THREE.Color(spineColors[(k + si * 3) % spineColors.length]));
    }
    colliders.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 0.95, maxZ: z + 0.95 });

    // A-frame chalk board, leaning toward the street
    const bx = x - side * 0.3;
    const frame = new THREE.Group();
    [-1, 1].forEach((f) => {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.62), boardMat);
      leaf.position.set(f * 0.17, 0.5, 0);
      leaf.rotation.z = -f * 0.2;
      const scribble = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.06, 0.4), chalkMat);
      scribble.position.set(f * 0.2, 0.72, 0);
      scribble.rotation.z = -f * 0.2;
      frame.add(leaf, scribble);
    });
    frame.position.set(bx, 0, boardZ);
    frame.updateMatrixWorld(true);
    [...frame.children].forEach(keepPart);
    colliders.push({ minX: bx - 0.3, maxX: bx + 0.3, minZ: boardZ - 0.35, maxZ: boardZ + 0.35 });
  });
  stallBooks.castShadow = true;
  scene.add(stallBooks);
  parts.forEach((geos, mat) => {
    const merged = new THREE.Mesh(mergeGeometries(geos), mat);
    merged.castShadow = merged.receiveShadow = true;
    scene.add(merged);
    geos.forEach((g) => g.dispose());
  });

  // --- Fountain in the plaza -----------------------------------------------------------
  const stone = new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.6 });
  const fountain = new THREE.Group();
  fountain.position.set(14, 0, 44);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.7, 40, 1, true), stone);
  basin.position.y = 0.35;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.16, 10, 48), stone);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.7;
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(3.15, 40),
    new THREE.MeshStandardMaterial({ color: 0x2ec4b6, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.5 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.55;
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.2, 20), stone);
  column.position.y = 1.1;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stone);
  bowl.position.y = 2.5;
  bowl.scale.set(1, 0.35, 1);
  const spray = new THREE.Mesh(
    new THREE.ConeGeometry(0.9, 1.6, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })
  );
  spray.position.y = 3.1;
  spray.rotation.x = Math.PI;
  fountain.add(basin, rim, water, column, bowl, spray);
  fountain.traverse((o) => o.isMesh && o !== spray && (o.castShadow = o.receiveShadow = true));
  scene.add(fountain);
  colliders.push({ minX: 10.6, maxX: 17.4, minZ: 40.6, maxZ: 47.4 });
  updaters.push((dt, t) => {
    if (reducedMotion.matches) return;
    spray.scale.set(1 + Math.sin(t * 6) * 0.04, 1 + Math.sin(t * 4.3) * 0.08, 1 + Math.cos(t * 6) * 0.04);
  });

  // --- Neighbours strolling ------------------------------------------------------------
  const walkers = [
    { path: [[-7.3, 24], [-7.3, -46]], shirt: '#2ec4b6', speed: 1.2 },
    { path: [[7.3, -46], [7.3, 24]], shirt: '#f2553c', speed: 1.0, ponytail: true },
    { path: [[-3.5, 34], [-3.5, -44]], shirt: '#7b6cf6', speed: 1.35 },
    // Promenade walkers stay either side of the Sunlit Hall
    { path: [[-50, -70], [-12, -70]], shirt: '#f59ac0', speed: 0.9, ponytail: true },
    { path: [[46, -66], [12, -66]], shirt: '#ffc93c', speed: 1.1 },
    { path: [[-14, -54], [14, -54]], shirt: '#4f8be6', speed: 0.8 },
    { path: [[-20, 52], [20, 36]], shirt: '#8ccf4d', speed: 1.0 },
    // More neighbours: a child racing ahead, window shoppers, an evening stroll
    { path: [[-2.5, 26], [-2.5, -40]], shirt: '#ffc93c', speed: 1.7, scale: 0.66 },
    { path: [[3.4, -42], [3.4, 30]], shirt: '#c8321f', speed: 0.9, ponytail: true },
    { path: [[-24, 40], [-6, 58]], shirt: '#1f6f63', speed: 0.85, ponytail: true },
    { path: [[30, -60], [56, -72]], shirt: '#9b8cf7', speed: 1.05 },
    { path: [[-56, -70], [-36, -62]], shirt: '#2ec4b6', speed: 0.95, scale: 0.7 },
  ].map((w, i) => {
    // Every neighbour is someone different: skin, hair, clothes, height and build
    const child = (w.scale || 1) < 0.8;
    const look = WARDROBE[i % WARDROBE.length];
    const person = makeHuman({
      ...look,
      top: w.shirt ? muted(w.shirt) : look.top,
      skin: SKIN_TONES[(i * 5 + 2) % SKIN_TONES.length],
      hair: HAIR_COLOURS[(i * 3) % (HAIR_COLOURS.length - (child ? 1 : 0))],
      hairStyle: w.ponytail ? (i % 2 ? 'ponytail' : 'long') : look.hairStyle,
      height: child ? 1.18 : 1.6 + ((i * 7) % 6) * 0.045,
      build: child ? 0.9 : 0.94 + ((i * 3) % 5) * 0.045,
    });
    scene.add(person);
    const [a, b] = w.path.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const stride = child ? 0.9 : 1.35; // metres per full gait cycle
    return { person, a, b, len: a.distanceTo(b), speed: w.speed, t: (i * 0.37) % 1, dir: 1, stride, phase: i, pause: 0 };
  });
  updaters.push((dt, t) => {
    walkers.forEach((w) => {
      // Now and then someone stops at the end of their path, looks around, turns back
      if (w.pause > 0) {
        w.pause -= dt;
        idle(w.person, t + w.phase);
        walk(w.person, w.phase, 0);
        return;
      }
      w.t += (w.dir * w.speed * dt) / w.len;
      if (w.t > 1 || w.t < 0) {
        w.dir *= -1;
        w.t = THREE.MathUtils.clamp(w.t, 0, 1);
        w.pause = 1.2 + (w.phase % 3);
      }
      w.person.position.lerpVectors(w.a, w.b, w.t);
      const to = w.dir > 0 ? w.b : w.a;
      const want = Math.atan2(to.x - w.person.position.x, to.z - w.person.position.z);
      // Turn smoothly instead of snapping round
      const turn = Math.atan2(Math.sin(want - w.person.rotation.y), Math.cos(want - w.person.rotation.y));
      w.person.rotation.y += turn * Math.min(1, dt * 4);
      w.phase += ((w.speed * dt) / w.stride) * Math.PI * 2;
      walk(w.person, w.phase, reducedMotion.matches ? 0 : Math.min(1, w.speed / 1.2));
    });
  });

  // --- Gulls over the promenade ------------------------------------------------------------
  const gullMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide });
  const wingGeo = new THREE.BoxGeometry(0.9, 0.03, 0.28);
  wingGeo.translate(0.45, 0, 0);
  const gulls = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.35, 4, 8), gullMat);
    body.rotation.x = Math.PI / 2;
    const left = new THREE.Mesh(wingGeo, gullMat);
    const right = new THREE.Mesh(wingGeo, gullMat);
    right.scale.x = -1;
    g.add(body, left, right);
    scene.add(g);
    return { g, left, right, r: 10 + i * 4, h: 12 + (i % 3) * 3, cx: (i - 2.5) * 12, speed: 0.18 + i * 0.03, phase: i * 1.7 };
  });
  updaters.push((dt, t) => {
    gulls.forEach((gl) => {
      const a = t * gl.speed + gl.phase;
      gl.g.position.set(gl.cx + Math.cos(a) * gl.r, gl.h + Math.sin(a * 2) * 0.6, COAST_Z - 18 + Math.sin(a) * gl.r * 0.6);
      gl.g.rotation.y = -a;
      const flap = reducedMotion.matches ? 0.1 : Math.sin(t * 7 + gl.phase) * 0.5;
      gl.left.rotation.z = flap;
      gl.right.rotation.z = -flap;
    });
  });

  // --- Sailboats on the sea ---------------------------------------------------------------------
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const sailMats = ['#f2553c', '#ffc93c', '#fff8e8'].map((c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.7 }));
  const sailGeo = new THREE.BufferGeometry();
  sailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.6, 0, 0, 6, 0, 0, 0.6, 3.2], 3));
  sailGeo.computeVertexNormals();
  const boats = [[-70, -170], [40, -230], [110, -320], [-150, -280]].map(([x, z], i) => {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 4.4), hullMat);
    hull.position.y = 0.2;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6.4), hullMat);
    mast.position.y = 3.6;
    const sail = new THREE.Mesh(sailGeo, sailMats[i % sailMats.length]);
    sail.position.set(0, 0.4, -1.4);
    boat.add(hull, mast, sail);
    boat.position.set(x, SEA_LEVEL, z);
    boat.rotation.y = i * 1.3;
    scene.add(boat);
    return { boat, phase: i * 2.1 };
  });
  updaters.push((dt, t) => {
    if (reducedMotion.matches) return;
    boats.forEach(({ boat, phase }) => {
      boat.position.y = SEA_LEVEL + Math.sin(t * 0.9 + phase) * 0.18;
      boat.rotation.z = Math.sin(t * 0.7 + phase) * 0.06;
    });
  });

  return {
    colliders,
    update: (dt, t) => updaters.forEach((fn) => fn(dt, t)),
  };
}
