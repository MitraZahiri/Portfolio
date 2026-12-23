/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · HOT-AIR BALLOONS
 * ==============================================================================
 * Balloons drift around the island the way they do in the painting: a
 * teardrop envelope sewn from coloured gores, a skirt, cables, a wicker
 * basket with a burner that flares now and then. They bob, turn slowly and
 * ride the same breeze as the clouds.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { reducedMotion } from '../world/ui.js';

// Gore colours, read off the painting: mustard/slate, coral, blush, lemon stripes
const PALETTES = [
  { gores: ['#e7b13c', '#e7b13c'], crown: '#7f9aa8' },
  { gores: ['#ec8a68', '#f29c7c'], crown: '#ec8a68' },
  { gores: ['#e79aa8', '#f2b5bf'], crown: '#e79aa8' },
  { gores: ['#f2c94c', '#f6dc8a'], crown: '#f2c94c' },
  { gores: ['#7fa7b8', '#e9a35a', '#f2eee4'], crown: '#7fa7b8' },
  { gores: ['#c8432f', '#f2eee4'], crown: '#c8432f' },
];

/** Envelope texture: vertical gores, an optional crown band, seams. */
function envelopeTexture({ gores, crown }) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const n = 16;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = gores[i % gores.length];
    ctx.fillRect((i / n) * 512, 0, 512 / n + 1, 256);
  }
  // Crown band (v = 1 is the top of the lathe)
  ctx.fillStyle = crown;
  ctx.fillRect(0, 0, 512, 86);
  // Seams and a little fabric shading
  ctx.strokeStyle = 'rgba(40,30,20,0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= n; i++) {
    ctx.beginPath();
    ctx.moveTo((i / n) * 512, 0);
    ctx.lineTo((i / n) * 512, 256);
    ctx.stroke();
  }
  [86, 160, 220].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Teardrop profile (radius, height) from the mouth up to the crown, metres
const PROFILE = [
  [1.6, 0], [2.4, 1.6], [4.2, 4.5], [6.6, 8.5], [8.2, 12.5], [8.9, 16], [8.7, 18.6], [7.6, 21], [5.6, 22.8], [3.0, 23.8], [0.01, 24.1],
].map(([r, y]) => new THREE.Vector2(r, y));
const envelopeGeo = new THREE.LatheGeometry(PROFILE, 32);
const skirtGeo = new THREE.CylinderGeometry(1.6, 1.0, 1.4, 20, 1, true);
const basketGeo = new THREE.BoxGeometry(1.5, 1.1, 1.5);
const cableGeo = new THREE.CylinderGeometry(0.02, 0.02, 1, 4).translate(0, 0.5, 0);
const wicker = new THREE.MeshStandardMaterial({ color: '#8a6438', roughness: 1 });
const cableMat = new THREE.MeshStandardMaterial({ color: '#3a332c', roughness: 0.8 });
const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb547', transparent: true, opacity: 0.9 });
const flameGeo = new THREE.ConeGeometry(0.35, 1.4, 10).translate(0, 0.7, 0);

function makeBalloon(palette) {
  const g = new THREE.Group();
  const env = new THREE.Mesh(envelopeGeo, new THREE.MeshStandardMaterial({ map: envelopeTexture(palette), roughness: 0.75, side: THREE.DoubleSide }));
  env.position.y = 5.2;
  env.castShadow = true;
  const skirt = new THREE.Mesh(skirtGeo, env.material);
  skirt.position.y = 4.6;
  const basket = new THREE.Mesh(basketGeo, wicker);
  basket.position.y = 0.55;
  basket.castShadow = true;
  g.add(env, skirt, basket);
  // Cables from the basket corners up to the mouth
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const from = new THREE.Vector3(sx * 0.7, 1.1, sz * 0.7);
    const to = new THREE.Vector3(sx * 1.15, 4.0, sz * 1.15);
    const cable = new THREE.Mesh(cableGeo, cableMat);
    cable.position.copy(from);
    cable.scale.y = from.distanceTo(to);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    g.add(cable);
  });
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.y = 2.6;
  flame.visible = false;
  g.add(flame);
  g.userData.flame = flame;
  return g;
}

export function buildBalloons(scene) {
  // [x, y, z, scale] — a few near enough to read the basket, the rest far off
  const spots = [
    [-70, 34, -150, 1],
    [55, 48, -175, 1.1],
    [120, 70, -260, 1.2],
    [-170, 82, -310, 1.3],
    [-30, 95, -380, 1.2],
    [180, 40, -120, 1],
    [-130, 28, 60, 0.9],
    [140, 55, 140, 1.1],
    [-220, 60, -140, 1.2],
  ];
  const balloons = spots.map(([x, y, z, s], i) => {
    const b = makeBalloon(PALETTES[i % PALETTES.length]);
    b.position.set(x, y, z);
    b.scale.setScalar(s);
    b.rotation.y = i;
    scene.add(b);
    return { b, x, y, z, phase: i * 1.37, drift: 0.8 + (i % 3) * 0.35, nextBurn: 2 + i * 1.3 };
  });

  return {
    update(dt, t) {
      if (reducedMotion.matches) return;
      balloons.forEach((bl) => {
        bl.x += bl.drift * dt; // same breeze as the clouds
        if (bl.x > 420) bl.x = -420;
        bl.b.position.set(bl.x, bl.y + Math.sin(t * 0.25 + bl.phase) * 2.5, bl.z + Math.sin(t * 0.07 + bl.phase) * 6);
        bl.b.rotation.y += dt * 0.03;
        // The burner roars for a second every so often
        const flame = bl.b.userData.flame;
        if (t > bl.nextBurn) {
          flame.visible = !flame.visible;
          bl.nextBurn = t + (flame.visible ? 1.2 : 6 + (bl.phase % 5));
        }
        if (flame.visible) flame.scale.set(1, 0.8 + Math.random() * 0.5, 1);
      });
    },
  };
}
