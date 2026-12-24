/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · WATER, FRAMES & CUBES
 * ==============================================================================
 * The illustration's loose parts: water pouring out of the heads' eyes in
 * long braided strands, yellow pipe frames hanging in the air, and small
 * orange cubes tumbling out of an open mouth and drifting around.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { PALETTE } from './headHouses.js';

/** Streaky water running along a tube (u runs along the stream). */
function waterTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(0, 0, 256, 64);
  let s = 3;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const y = rand() * 64;
    const x = rand() * 256;
    const len = 30 + rand() * 120;
    ctx.fillStyle = rand() > 0.4 ? 'rgba(255,255,255,0.55)' : 'rgba(30,110,130,0.45)';
    ctx.fillRect(x, y, len, 1 + rand() * 2.5);
    ctx.fillRect(x - 256, y, len, 1 + rand() * 2.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Water pouring from `from` (local to `parent`), first outward along `out`,
 * then falling, braided into a few strands.
 */
export function pour(parent, from, out, { strands = 4, fall = 90, width = 1.4, seed = 1 } = {}) {
  const tex = waterTexture();
  tex.repeat.set(6, 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex, color: '#ffffff', roughness: 0.25, emissive: PALETTE.water, emissiveIntensity: 0.15 });
  const meshes = [];
  for (let k = 0; k < strands; k++) {
    const pts = [];
    const twist = (k / strands) * Math.PI * 2 + seed;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const spread = 1 + t * 3;
      const p = from.clone()
        .addScaledVector(out, 4 + 10 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) - t * 3)
        .add(new THREE.Vector3(Math.cos(twist + t * 4) * spread, -fall * t * t - t * 4, Math.sin(twist + t * 4) * spread));
      pts.push(p);
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, width * (0.55 + (k % 3) * 0.25), 8);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    parent.add(mesh);
    meshes.push(mesh);
  }
  return { meshes, tex };
}

/** The moving water: scroll its map's offset.x to make it run. */
export function waterMaterial() {
  const map = waterTexture();
  map.repeat.set(6, 1);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.25, emissive: PALETTE.water, emissiveIntensity: 0.15 });
}

const frameMat = new THREE.MeshStandardMaterial({ color: PALETTE.yellow, roughness: 0.6 });
/** A rectangular yellow pipe frame, open on one side, like a doorway drawn in the air. */
export function frame(w, h, t = 0.7, open = false) {
  const g = new THREE.Group();
  const bar = (len, horizontal, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? len + t : t, horizontal ? t : len, t), frameMat);
    m.position.set(x, y, 0);
    m.castShadow = true;
    g.add(m);
  };
  bar(w, true, 0, h / 2);
  if (!open) bar(w, true, 0, -h / 2);
  bar(h, false, -w / 2, 0);
  bar(h, false, w / 2, 0);
  return g;
}

/** Cubes tumbling from a point and drifting off, in the illustration's oranges. */
export function cubes(parent, from, dir, count = 60, seed = 5) {
  const colours = ['#f08a3c', '#e2b13c', '#e9e04a', '#e8613f'];
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), count);
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const items = [];
  for (let i = 0; i < count; i++) {
    const t = rand();
    const p = from.clone().addScaledVector(dir, 3 + t * 40).add(new THREE.Vector3((rand() - 0.5) * 10 * t, -t * t * 45 + (rand() - 0.5) * 6, (rand() - 0.5) * 10 * t));
    items.push({ p, size: 0.6 + rand() * 1.8, spin: new THREE.Vector3(rand(), rand(), rand()).multiplyScalar(0.6), phase: rand() * 6 });
    mesh.setColorAt(i, new THREE.Color(colours[i % colours.length]));
  }
  mesh.castShadow = true;
  parent.add(mesh);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const place = (t) => {
    items.forEach((it, i) => {
      e.set(it.spin.x * t + it.phase, it.spin.y * t, it.spin.z * t);
      pos.copy(it.p);
      pos.y += Math.sin(t * 0.6 + it.phase) * 0.8;
      mesh.setMatrixAt(i, m.compose(pos, q.setFromEuler(e), sc.setScalar(it.size)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  place(0);
  return { mesh, place };
}
