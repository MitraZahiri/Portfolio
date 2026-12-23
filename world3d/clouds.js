/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · CLOUDS
 * ==============================================================================
 * The town floats on a sea of clouds. Puffy cumulus are built from clusters
 * of soft spheres — sunlit white on top, blue-grey underneath — and drawn as
 * instanced meshes: one draw call for the whole cloud floor, one per drifting
 * cloud in the sky.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { SEA_LEVEL } from './environment.js';
import { reducedMotion } from '../world/ui.js';

const TOP = new THREE.Color('#fbfbf7');
const BELLY = new THREE.Color('#a9bccb');
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

/** Small deterministic random, so the sky is the same on every visit. */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export const puffGeometry = new THREE.IcosahedronGeometry(1, 3);
export const cloudMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 1,
  metalness: 0,
  emissive: new THREE.Color('#9fb3c2'),
  emissiveIntensity: 0.28, // light scattered inside the cloud: no black shadows
});

/**
 * Puffs for one cumulus: a flat-bottomed heap, taller in the middle.
 * Returns [{ x, y, z, r }] in the cloud's local frame (metres).
 */
export function cumulus(size, seed, { flat = 0.35, count = 14 } = {}) {
  const rand = rng(seed);
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * size * 0.9;
    const centre = 1 - d / size;
    const r = size * (0.28 + 0.32 * centre + rand() * 0.18);
    const y = r * flat + centre * size * 0.35 * rand();
    puffs.push({ x: Math.cos(a) * d, y, z: Math.sin(a) * d * 0.7, r });
  }
  return puffs;
}

/** Write puffs into an InstancedMesh starting at `offset`; shade by height. */
function placePuffs(mesh, offset, puffs, origin, squash = 0.78) {
  let top = -Infinity;
  let bottom = Infinity;
  puffs.forEach((p) => {
    top = Math.max(top, p.y + p.r);
    bottom = Math.min(bottom, p.y - p.r);
  });
  puffs.forEach((p, k) => {
    _m.compose(_p.set(origin.x + p.x, origin.y + p.y, origin.z + p.z), _q.identity(), _s.set(p.r, p.r * squash, p.r));
    mesh.setMatrixAt(offset + k, _m);
    const h = THREE.MathUtils.clamp((p.y - bottom) / Math.max(1, top - bottom), 0, 1);
    mesh.setColorAt(offset + k, _c.copy(BELLY).lerp(TOP, Math.pow(h, 0.7)));
  });
  return offset + puffs.length;
}

/** Soft cloud-top texture for the flat floor between the puffs. */
function cloudFloorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dfe7ea';
  ctx.fillRect(0, 0, 512, 512);
  const rand = rng(7);
  for (let i = 0; i < 900; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 10 + rand() * 46;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() > 0.35;
    g.addColorStop(0, light ? 'rgba(255,255,252,0.55)' : 'rgba(160,182,198,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    // Draw wrapped so the texture tiles without seams
    [-512, 0, 512].forEach((dx) => [-512, 0, 512].forEach((dy) => {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(14, 14);
  t.anisotropy = 4;
  return t;
}

/** Is this spot under the floating island (where no cloud should poke through)? */
const underIsland = (x, z, pad = 0) => Math.abs(x) < 84 + pad && z > -82 - pad && z < 104 + pad;

export function buildClouds(scene) {
  const updaters = [];

  // --- The cloud floor: a soft sheet with heaps of cumulus rising out of it --------
  const floorTex = cloudFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(5000, 5000),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 1, emissive: '#c7d4dc', emissiveIntensity: 0.35, emissiveMap: floorTex })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = SEA_LEVEL - 1.5;
  scene.add(floor);

  const rand = rng(2026);
  const heaps = [];
  for (let i = 0; i < 170; i++) {
    const a = rand() * Math.PI * 2;
    const d = 70 + Math.pow(rand(), 0.8) * 900;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d - 20;
    if (underIsland(x, z, 6)) continue;
    // Bigger, taller heaps further away, little ones close to the cliff
    const size = 8 + rand() * 14 + d * 0.035;
    heaps.push({ x, z, size, seed: i + 11 });
  }
  const puffTotal = heaps.length * 12;
  const sea = new THREE.InstancedMesh(puffGeometry, cloudMaterial, puffTotal);
  let n = 0;
  heaps.forEach((h) => {
    n = placePuffs(sea, n, cumulus(h.size, h.seed, { count: 12, flat: 0.3 }), { x: h.x, y: SEA_LEVEL - h.size * 0.3, z: h.z }, 0.7);
  });
  sea.count = n;
  sea.instanceMatrix.needsUpdate = true;
  sea.instanceColor.needsUpdate = true;
  sea.frustumCulled = false;
  scene.add(sea);

  // --- Clouds drifting through the sky ------------------------------------------------
  const drifters = [];
  const sky = rng(99);
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.95 + sky() * Math.PI * 1.9; // all round, mostly ahead
    const d = 160 + sky() * 520;
    const size = 18 + sky() * 34;
    const mesh = new THREE.InstancedMesh(puffGeometry, cloudMaterial, 16);
    placePuffs(mesh, 0, cumulus(size, 300 + i, { count: 16 }), { x: 0, y: 0, z: 0 });
    mesh.instanceColor.needsUpdate = true;
    mesh.position.set(Math.sin(a) * d, 30 + sky() * 120, -Math.cos(a) * d);
    mesh.rotation.y = sky() * Math.PI;
    scene.add(mesh);
    drifters.push({ mesh, speed: 0.6 + sky() * 1.2 });
  }
  updaters.push((dt) => {
    if (reducedMotion.matches) return;
    drifters.forEach((c) => {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 800) c.mesh.position.x = -800;
    });
  });

  return { update: (dt, t) => updaters.forEach((fn) => fn(dt, t)) };
}
