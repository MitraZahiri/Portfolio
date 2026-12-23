/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE SKY TOWER
 * ==============================================================================
 * Out over the clouds, a city grows upward: weathered apartment blocks
 * stacked on one another, cantilevered on steel stilts, hung with balconies,
 * air-conditioners and washing lines, with clouds caught between the floors
 * and a flag on the roof. Every façade is a painted texture (plaster, real
 * window frames, some panes lit), so the whole tower costs a few draw calls.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { SEA_LEVEL } from './environment.js';
import { cumulus, puffGeometry, cloudMaterial } from './clouds.js';
import { reducedMotion } from '../world/ui.js';

const PLASTER = ['#e9dcc6', '#d8a46a', '#e3a283', '#c9d3d6', '#f0ece2', '#9fb6c4', '#d9b98d', '#b8c1b5'];
const FLOOR = 3.1; // metres per storey
const BAY = 2.6; // metres per window bay

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/** One storey × one bay of façade per tile: plaster, a framed window, stains. */
function facadeTexture(colour, seed) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256; // 4 × 4 bays
  const ctx = c.getContext('2d');
  const rand = rng(seed);
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 256, 256);
  // Weathering: soft blotches and rain streaks
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(${rand() > 0.5 ? '60,50,40' : '255,255,255'},${0.03 + rand() * 0.05})`;
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 6 + rand() * 30, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let bx = 0; bx < 4; bx++) {
    for (let by = 0; by < 4; by++) {
      const x = bx * 64;
      const y = by * 64;
      // Floor line
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(x, y + 60, 64, 4);
      // Window: frame, panes, sill
      const lit = rand() < 0.16;
      const shade = rand();
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(x + 16, y + 14, 32, 38);
      const g = ctx.createLinearGradient(x, y + 16, x, y + 50);
      g.addColorStop(0, lit ? '#f6c77a' : '#5b6f7d');
      g.addColorStop(1, lit ? '#c98a3e' : '#24333d');
      ctx.fillStyle = g;
      ctx.fillRect(x + 19, y + 17, 26, 32);
      // Curtains or blinds in some
      if (shade < 0.4) {
        ctx.fillStyle = shade < 0.2 ? 'rgba(236,226,206,0.85)' : 'rgba(180,90,70,0.6)';
        ctx.fillRect(x + 19, y + 17, 26, 8 + shade * 30);
      }
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(x + 31, y + 17, 2, 32); // mullion
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x + 14, y + 52, 36, 3); // sill shadow
      // Rust streak under some sills
      if (rand() < 0.3) {
        ctx.fillStyle = 'rgba(110,70,40,0.12)';
        ctx.fillRect(x + 20 + rand() * 20, y + 55, 2, 8);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

const roofMat = new THREE.MeshStandardMaterial({ color: '#7d7a74', roughness: 0.95 });
const steelMat = new THREE.MeshStandardMaterial({ color: '#4a4f55', roughness: 0.6, metalness: 0.5 });
const slabMat = new THREE.MeshStandardMaterial({ color: '#d6d1c7', roughness: 0.9 });
const acMat = new THREE.MeshStandardMaterial({ color: '#e7e5df', roughness: 0.6 });

/** A box whose four sides show the façade at true scale and whose top is roof. */
function block(w, h, d, facade) {
  const sides = [w, d].map((len) => {
    const t = facade.clone();
    t.repeat.set(len / (BAY * 4), h / (FLOOR * 4));
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 });
  });
  const mats = [sides[1], sides[1], roofMat, roofMat, sides[0], sides[0]];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/**
 * Build one tower of stacked buildings rising out of the cloud sea.
 * @param {THREE.Scene} scene
 * @param {{x:number,z:number}} at   base position
 * @param {number} seed
 * @param {number} levels            how many blocks to stack
 */
export function buildSkyTower(scene, at, seed = 1, levels = 14) {
  const rand = rng(seed);
  const tower = new THREE.Group();
  tower.position.set(at.x, SEA_LEVEL - 8, at.z);
  const facades = PLASTER.map((c, i) => facadeTexture(c, seed * 10 + i));

  const stilts = [];
  const balconies = [];
  const units = [];
  const cloudPuffs = [];
  let y = 0;
  let radius = 22; // the stack wanders but stays roughly balanced

  for (let L = 0; L < levels; L++) {
    // Two or three blocks share each level, jostling for room
    const count = L < levels - 3 ? 2 + Math.floor(rand() * 2) : 1 + Math.floor(rand() * 2);
    let levelTop = 0;
    for (let k = 0; k < count; k++) {
      const floors = 2 + Math.floor(rand() * 4);
      const w = BAY * (3 + Math.floor(rand() * 4));
      const d = BAY * (3 + Math.floor(rand() * 3));
      const h = floors * FLOOR;
      const a = rand() * Math.PI * 2;
      const r = rand() * radius * 0.6;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const lift = rand() < 0.35 ? FLOOR * (0.6 + rand()) : 0; // some perch on stilts
      const b = block(w, h, d, facades[Math.floor(rand() * facades.length)]);
      b.position.set(bx, y + lift + h / 2, bz);
      b.rotation.y = Math.floor(rand() * 4) * (Math.PI / 2) + (rand() - 0.5) * 0.08;
      tower.add(b);
      levelTop = Math.max(levelTop, lift + h);

      if (lift > 0) {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          stilts.push({ x: bx + sx * (w / 2 - 0.4), z: bz + sz * (d / 2 - 0.4), y: y + lift / 2 - 1, h: lift + 2 });
        });
      }
      // Balconies & AC units on the front face
      const cos = Math.cos(b.rotation.y);
      const sin = Math.sin(b.rotation.y);
      const toWorld = (lx, lz) => [bx + lx * cos + lz * sin, bz - lx * sin + lz * cos];
      for (let f = 0; f < floors; f++) {
        for (let bay = 0; bay < Math.round(w / BAY); bay++) {
          const lx = -w / 2 + BAY * (bay + 0.5);
          const fy = y + lift + f * FLOOR;
          const roll = rand();
          if (roll < 0.22) {
            const [wx, wz] = toWorld(lx, d / 2 + 0.6);
            balconies.push({ x: wx, y: fy + 0.1, z: wz, rot: b.rotation.y });
          } else if (roll < 0.34) {
            const [wx, wz] = toWorld(lx + 0.7, d / 2 + 0.3);
            units.push({ x: wx, y: fy + 1.0, z: wz, rot: b.rotation.y });
          }
        }
      }
    }
    // Clouds snag on the tower every few levels
    if (L > 1 && L % 3 === 1) {
      const side = rand() < 0.5 ? -1 : 1;
      cumulus(9 + rand() * 6, seed * 100 + L, { count: 10 }).forEach((p) =>
        cloudPuffs.push({ ...p, x: p.x + side * (radius * 0.8 + 6), y: p.y + y - 2, z: p.z + (rand() - 0.5) * 10 })
      );
    }
    y += levelTop;
    radius = Math.max(8, radius * 0.93);
  }

  // Instanced detail: stilts, balcony slabs + rails, air-conditioners
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const stiltMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 8), steelMat, stilts.length);
  stilts.forEach((st, i) => stiltMesh.setMatrixAt(i, m.compose(p.set(st.x, st.y, st.z), q.identity(), s.set(1, st.h, 1))));
  const slab = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.18, 1.2), slabMat, balconies.length);
  const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.9, 0.05).translate(0, 0.45, 0.58), steelMat, balconies.length);
  balconies.forEach((bl, i) => {
    m.compose(p.set(bl.x, bl.y, bl.z), q.setFromAxisAngle(up, bl.rot), s.set(1, 1, 1));
    slab.setMatrixAt(i, m);
    rail.setMatrixAt(i, m);
  });
  const ac = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.6, 0.4), acMat, units.length);
  units.forEach((u, i) => ac.setMatrixAt(i, m.compose(p.set(u.x, u.y, u.z), q.setFromAxisAngle(up, u.rot), s.set(1, 1, 1))));
  [stiltMesh, slab, rail, ac].forEach((mesh) => {
    mesh.castShadow = true;
    tower.add(mesh);
  });

  const clouds = new THREE.InstancedMesh(puffGeometry, cloudMaterial, cloudPuffs.length);
  const white = new THREE.Color('#fbfbf7');
  const belly = new THREE.Color('#aebfcc');
  cloudPuffs.forEach((c, i) => {
    clouds.setMatrixAt(i, m.compose(p.set(c.x, c.y, c.z), q.identity(), s.set(c.r, c.r * 0.75, c.r)));
    clouds.setColorAt(i, belly.clone().lerp(white, 0.55 + (i % 4) * 0.12));
  });
  tower.add(clouds);

  // Rooftop: water tank, antenna and a flag in the wind
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 16), steelMat);
  tank.position.set(-1.5, y + 1.1, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7, 6), steelMat);
  mast.position.set(1.5, y + 3.5, 0);
  const flagGeo = new THREE.PlaneGeometry(2.4, 1.4, 8, 1).translate(1.2, 0, 0);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color: '#c8432f', side: THREE.DoubleSide, roughness: 0.8 }));
  flag.position.set(1.5, y + 6.2, 0);
  tower.add(tank, mast, flag);

  // The base disappears into a thick bank of cloud
  const skirt = new THREE.InstancedMesh(puffGeometry, cloudMaterial, 18);
  cumulus(30, seed + 7, { count: 18, flat: 0.2 }).forEach((c, i) => {
    skirt.setMatrixAt(i, m.compose(p.set(c.x, c.y + 2, c.z), q.identity(), s.set(c.r, c.r * 0.6, c.r)));
    skirt.setColorAt(i, belly.clone().lerp(white, 0.4 + (i % 5) * 0.12));
  });
  tower.add(skirt);

  scene.add(tower);
  const flagPos = flagGeo.attributes.position;
  const flagBase = Float32Array.from(flagPos.array);
  return {
    group: tower,
    top: y,
    update(dt, t) {
      if (reducedMotion.matches) return;
      for (let i = 0; i < flagPos.count; i++) {
        const x = flagBase[i * 3];
        flagPos.setZ(i, Math.sin(t * 4 + x * 2) * 0.12 * x);
      }
      flagPos.needsUpdate = true;
    },
  };
}
