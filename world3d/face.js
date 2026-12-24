/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · GIANT FACES
 * ==============================================================================
 * The tower is built out of Mitra's own head, again and again. The shape is
 * lofted from the proportions of her portrait (see world/portrait.js) and the
 * drawn face is projected onto the front of it, so brows, winged eyes, nose
 * and lips land exactly where they are in the photo. Long hair is a separate
 * set of waving locks.
 *
 * A face is built at unit size (chin −1.05, crown +1.05) facing +Z; scale it up.
 * Geometry, textures and materials are shared by every head.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintFace, paintHairline, seeded, SKIN, HAIR, INK } from '../world/portrait.js';

const K = 0.0062; // photo pixels → head units
const CHIN = -1.05;
// The part of the head the front texture covers
const HALF_W = 0.86;
const HALF_H = 1.1;

/** Smooth interpolation through [y, value] pairs, y descending. */
function profile(points) {
  const p = [...points].reverse();
  const slope = (i) => {
    const a = p[Math.max(0, i - 1)];
    const b = p[Math.min(p.length - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  return (y) => {
    let i = 0;
    while (i < p.length - 2 && y > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0];
    const t = THREE.MathUtils.clamp((y - p[i][0]) / h, 0, 1);
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * slope(i) + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * slope(i + 1);
  };
}
// Half width, front depth and back depth of the head at each height
const widthAt = profile([[1.05, 0], [1.02, 0.2], [0.95, 0.37], [0.8, 0.55], [0.55, 0.69], [0.25, 0.73], [0, 0.72], [-0.3, 0.68], [-0.5, 0.63], [-0.7, 0.54], [-0.85, 0.42], [-0.95, 0.29], [-1.02, 0.15], [-1.05, 0]]);
const frontAt = profile([[1.05, 0], [1.02, 0.2], [0.95, 0.38], [0.8, 0.58], [0.55, 0.74], [0.25, 0.8], [0, 0.79], [-0.3, 0.77], [-0.6, 0.74], [-0.8, 0.69], [-0.95, 0.52], [-1.02, 0.3], [-1.05, 0]]);
const backAt = profile([[1.05, 0], [1.02, 0.24], [0.95, 0.44], [0.8, 0.66], [0.55, 0.84], [0.25, 0.9], [0, 0.84], [-0.3, 0.68], [-0.6, 0.5], [-0.85, 0.32], [-1.02, 0.12], [-1.05, 0]]);

const g2 = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));

/** How far the features stand out of the plain head at (x, y). */
function relief(x, y) {
  const a = Math.abs(x);
  let d = 0;
  // Nose: a ridge that rises from between the eyes to a round tip, cut off below
  const ridge = THREE.MathUtils.smoothstep(-y, 0.0, 0.32);
  const under = 1 - THREE.MathUtils.smoothstep(-y, 0.36, 0.47);
  if (y < 0.12) d += Math.exp(-((x / (0.062 + ridge * 0.05)) ** 2)) * (0.045 + ridge * 0.12) * under * THREE.MathUtils.smoothstep(-y, -0.12, 0.04);
  d += g2(x, y, -0.02, -0.3, 0.1, 0.075) * 0.07 * under;
  d += g2(a, y, 0.135, -0.325, 0.055, 0.055) * 0.07 * under;
  // Eye sockets with the ball of the eye inside them
  d -= g2(a, y, 0.29, -0.03, 0.2, 0.11) * 0.07;
  d += g2(a, y, 0.29, -0.055, 0.13, 0.065) * 0.05;
  d += g2(a, y, 0.27, 0.15, 0.24, 0.06) * 0.03;
  d += g2(a, y, 0.42, -0.3, 0.17, 0.14) * 0.045;
  // Lips, the line between them, the dip below and the chin
  d += g2(x, y, 0, -0.57, 0.17, 0.045) * 0.055;
  d += g2(x, y, 0, -0.67, 0.15, 0.045) * 0.06;
  d -= g2(x, y, 0, -0.622, 0.22, 0.014) * 0.03;
  d -= g2(x, y, 0, -0.78, 0.16, 0.04) * 0.02;
  d += g2(x, y, 0, -0.92, 0.16, 0.08) * 0.05;
  return d;
}

function headGeometry(cols = 144, rows = 116) {
  const pos = [];
  const uv = [];
  const front = [];
  const back = [];
  for (let j = 0; j <= rows; j++) {
    const y = 1.05 * Math.cos((j / rows) * Math.PI);
    const w = widthAt(y);
    const f = frontAt(y);
    const b = backAt(y);
    for (let i = 0; i <= cols; i++) {
      const a = (i / cols) * Math.PI * 2 - Math.PI; // −π at the back seam, 0 at the nose
      const s = Math.sin(a);
      const c = Math.cos(a);
      const x = Math.sign(s) * Math.abs(s) ** 0.92 * w;
      const flat = Math.abs(c) ** 0.86;
      let z = c > 0 ? flat * f : -flat * b;
      if (c > 0) z += relief(x, y) * THREE.MathUtils.smoothstep(c, 0.05, 0.5);
      pos.push(x, y, z);
      uv.push((x + HALF_W) / (2 * HALF_W), (y + HALF_H) / (2 * HALF_H));
    }
  }
  const row = cols + 1;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * row + i;
      const quad = [a, a + row, a + 1, a + 1, a + row, a + row + 1];
      (i >= cols * 0.25 && i < cols * 0.75 ? front : back).push(...quad);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex([...front, ...back]);
  geo.addGroup(0, front.length, 0);
  geo.addGroup(front.length, back.length, 1);
  geo.computeVertexNormals();
  return geo;
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Her face, drawn onto the front of the head. */
function frontTexture(closed) {
  const w = 1280;
  const pxWide = (2 * HALF_W) / K;
  const scale = w / pxWide;
  const h = Math.round(((2 * HALF_H) / K) * scale);
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = SKIN;
    ctx.fillRect(0, 0, w, h);
    ctx.scale(scale, scale);
    ctx.translate(-(325 - HALF_W / K), -(357 - (HALF_H - CHIN) / K));
    paintFace(ctx, { closed });
    paintHairline(ctx);
  });
}

/** Hair seen from outside: strands running down (v). */
function strandTexture() {
  return canvasTexture(256, 512, (ctx, w, h) => {
    const rand = seeded(9);
    ctx.fillStyle = HAIR;
    ctx.fillRect(0, 0, w, h);
    const colours = [INK, '#371d1a', '#371d1a', '#9a5534', '#b0683f', '#7a4229'];
    for (let i = 0; i < 150; i++) {
      const x = rand() * w;
      const sway = (rand() - 0.5) * 18;
      ctx.strokeStyle = colours[Math.floor(rand() * colours.length)];
      ctx.lineWidth = 0.8 + rand() * 3;
      ctx.beginPath();
      ctx.moveTo(x, -10);
      ctx.bezierCurveTo(x + sway, h * 0.33, x - sway, h * 0.66, x, h + 10);
      ctx.stroke();
    }
  });
}

let shared = null;
function parts() {
  if (shared) return shared;
  const strands = strandTexture();
  strands.wrapS = strands.wrapT = THREE.RepeatWrapping;
  const skin = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.16 });
  shared = {
    head: headGeometry(),
    open: skin(frontTexture(false)),
    closed: skin(frontTexture(true)),
    hair: new THREE.MeshStandardMaterial({ map: strands, roughness: 0.7, emissive: '#ffffff', emissiveMap: strands, emissiveIntensity: 0.22 }),
    locks: null,
  };
  return shared;
}

/**
 * Long hair: flat waving locks from the parting, over the temples and down
 * past the chin on both sides, like in the portrait.
 */
function locksGeometry() {
  const rand = seeded(31);
  const geos = [];
  const N = 6;
  [-1, 1].forEach((side) => {
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1); // 0 frames the face, 1 is by the ear
      const len = 2.15 + rand() * 0.45;
      const depth = 0.42 - t * 0.5;
      const wave = 0.07 + rand() * 0.07;
      const phase = rand() * 6;
      const pts = [];
      pts.push(new THREE.Vector3(side * -0.01, 1.03 - Math.abs(t - 0.35) * 0.1, 0.34 - t * 0.5));
      pts.push(new THREE.Vector3(side * 0.34, 0.97, 0.36 - t * 0.48));
      pts.push(new THREE.Vector3(side * 0.62, 0.72, 0.4 - t * 0.5));
      for (let i = 0; i <= 7; i++) {
        const u = i / 7;
        const y = 0.35 - u * len;
        const out = 0.77 + Math.sin(u * 8 + phase) * wave * (0.35 + u) + u * 0.14 - (t < 0.3 ? u * 0.1 : 0);
        pts.push(new THREE.Vector3(side * out, y, depth + Math.cos(u * 8 + phase) * wave * u));
      }
      const path = new THREE.CatmullRomCurve3(pts);
      const seg = 44;
      const tube = new THREE.TubeGeometry(path, seg, 1, 7);
      // Taper to a point and flatten against the head
      const p = tube.attributes.position;
      const c = new THREE.Vector3();
      for (let i = 0; i <= seg; i++) {
        path.getPointAt(i / seg, c);
        const u = i / seg;
        const r = 0.115 * Math.min(1, 0.6 + u * 2.2) * (1 - Math.max(0, (u - 0.72) / 0.28) ** 1.6 * 0.96);
        for (let q = 0; q <= 7; q++) {
          const n = i * 8 + q;
          p.setXYZ(n, c.x + (p.getX(n) - c.x) * r * 0.62, c.y + (p.getY(n) - c.y) * r, c.z + (p.getZ(n) - c.z) * r * 1.25);
        }
      }
      const uv = tube.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) + k * 0.13, uv.getX(i) * 3);
      tube.computeVertexNormals();
      geos.push(tube);
    }
  });
  const merged = mergeGeometries(geos);
  geos.forEach((g) => g.dispose());
  return merged;
}

/**
 * One giant head of Mitra.
 * @param {object} o
 * @param {boolean} [o.closed]  eyes closed, dreaming
 * @param {number} [o.long]     her long hair down both sides: 1 is full length, 0 none
 * @param {THREE.Plane[]} [o.cut]  planes that together slice a corner out of the head
 */
export function makeFace({ closed = false, long = 0, cut = null } = {}) {
  const p = parts();
  const face = new THREE.Group();
  let front = closed ? p.closed : p.open;
  let hair = p.hair;
  if (cut) {
    const slice = (m) => {
      const c = m.clone();
      c.clippingPlanes = cut;
      c.clipIntersection = true;
      c.clipShadows = true;
      c.side = THREE.DoubleSide;
      return c;
    };
    front = slice(front);
    hair = slice(hair);
  }
  const head = new THREE.Mesh(p.head, [front, hair]);
  head.castShadow = head.receiveShadow = true;
  face.add(head);
  if (long) {
    if (!p.locks) p.locks = locksGeometry();
    const locks = new THREE.Mesh(p.locks, hair);
    // Shortened from the crown, so the parting stays where it is
    locks.scale.y = long;
    locks.position.y = 1.03 * (1 - long);
    locks.castShadow = locks.receiveShadow = true;
    face.add(locks);
  }
  face.userData.head = head;
  return face;
}
