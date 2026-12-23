/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE FLOATING ISLAND
 * ==============================================================================
 * The whole town stands on a chunk of land adrift above the clouds: a grassy
 * top with a rounded-square outline (so the promenade's corners fit), and a
 * rocky underside that tapers to a point far below, strata of earth, clay and
 * stone, with roots and grass hanging over the lip.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { grass } from './textures.js';

export const ISLAND = { cx: 0, cz: 11, rx: 80, rz: 90, power: 6, depth: 95 };

/** A point on the island's outline (superellipse) at angle a, scaled by s. */
function outline(a, s = 1) {
  const { cx, cz, rx, rz, power } = ISLAND;
  const c = Math.cos(a);
  const n = Math.sin(a);
  const e = 2 / power;
  return [cx + Math.sign(c) * Math.pow(Math.abs(c), e) * rx * s, cz + Math.sign(n) * Math.pow(Math.abs(n), e) * rz * s];
}

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function grassTop() {
  const shape = new THREE.Shape();
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const [x, z] = outline((i / N) * Math.PI * 2);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  const geo = new THREE.ShapeGeometry(shape, 4);
  geo.rotateX(-Math.PI / 2); // shape y → −z, so z comes back the right way round
  const tex = grass();
  tex.repeat.set(1 / 10, 1 / 10);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  mesh.position.y = -0.03;
  mesh.receiveShadow = true;
  return mesh;
}

/** Strata colours, top to bottom. */
// The island's underside is cut like the illustration's walls: orange edge, pinks, then chequer-dark
const STRATA = ['#e8613f', '#eaa7a9', '#f3c6c2', '#eaa7a9', '#e2b13c', '#f08a3c', '#2a2230'];
function strataColour(v, jitter) {
  const f = THREE.MathUtils.clamp(v + jitter, 0, 0.999) * (STRATA.length - 1);
  const i = Math.floor(f);
  return new THREE.Color(STRATA[i]).lerp(new THREE.Color(STRATA[i + 1]), f - i);
}

function rockUnderside() {
  const N = 96; // around
  const R = 26; // rings down
  const pos = [];
  const col = [];
  const idx = [];
  for (let k = 0; k <= R; k++) {
    const v = k / R;
    // Steep cliff at the lip, then a long tapering keel
    const y = -0.05 - ISLAND.depth * Math.pow(v, 1.35);
    const s = k === 0 ? 1 : (1 - Math.pow(v, 0.62)) * 0.98 + 0.02;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rough = k === 0 ? 0 : (hash(i * 0.7, k) - 0.5) * 0.12 + Math.sin(a * 7 + k) * 0.03;
      const [x, z] = outline(a, Math.max(0.01, s * (1 + rough)));
      pos.push(x, y + (k ? (hash(k, i) - 0.5) * 2.5 : 0), z);
      const c = strataColour(v, (hash(i, k * 3) - 0.5) * 0.12);
      col.push(c.r, c.g, c.b);
    }
  }
  // Tip
  const tip = pos.length / 3;
  pos.push(ISLAND.cx + 4, -ISLAND.depth - 18, ISLAND.cz - 6);
  const tc = new THREE.Color(STRATA[STRATA.length - 1]);
  col.push(tc.r, tc.g, tc.b);
  for (let k = 0; k < R; k++) {
    for (let i = 0; i < N; i++) {
      const a = k * N + i;
      const b = k * N + ((i + 1) % N);
      const c = (k + 1) * N + i;
      const d = (k + 1) * N + ((i + 1) % N);
      idx.push(a, c, b, b, c, d);
    }
  }
  for (let i = 0; i < N; i++) idx.push(R * N + i, tip, R * N + ((i + 1) % N));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  mesh.receiveShadow = true;
  return mesh;
}

/** Roots and tufts of grass hanging over the edge, one instanced mesh. */
function hangingRoots() {
  const geo = new THREE.ConeGeometry(0.18, 1, 5).rotateX(Math.PI).translate(0, -0.5, 0);
  const roots = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#4d3a2a', roughness: 1 }), 220);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (let i = 0; i < 220; i++) {
    const a = (i / 220) * Math.PI * 2 + hash(i, 1) * 0.05;
    const [x, z] = outline(a, 1.003);
    const len = 1.5 + hash(i, 2) * 6;
    m.compose(new THREE.Vector3(x, -0.6, z), q.setFromEuler(e.set((hash(i, 3) - 0.5) * 0.3, 0, (hash(i, 4) - 0.5) * 0.3)), new THREE.Vector3(1, len, 1));
    roots.setMatrixAt(i, m);
  }
  return roots;
}

export function buildIsland(scene) {
  const group = new THREE.Group();
  group.add(grassTop(), rockUnderside(), hangingRoots());
  scene.add(group);
  return group;
}
