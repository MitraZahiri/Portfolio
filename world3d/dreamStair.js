/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE STAIRCASE OF BOOKS
 * ==============================================================================
 * Out at sea, behind the Sunlit Hall, a crooked pile of giant books turns into
 * a staircase that spirals up into the clouds, toward a small floating island
 * with a stone arch. Through the arch: a sunlit meadow — the next room.
 *
 * The staircase grows with the visitor's progress: every thought found in the
 * hall adds a flight of books, and when the last one is found the doorway at
 * the top fills with light.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { SEA_LEVEL } from './environment.js';
import { makePerson } from './hall.js';
import { reducedMotion } from '../world/ui.js';

export const STAIR_BASE = new THREE.Vector3(0, SEA_LEVEL, -122);
const STEPS = 72;
const RISE = 0.92;
const COVERS = ['#c8321f', '#1f6f63', '#2f3f8f', '#e0a526', '#8a2e5e', '#3f7d3a', '#d9719b', '#6b4a2e', '#4f8be6', '#f2553c'];

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

/** Where step i sits: a helix that drifts and tightens as it climbs. */
function stepPose(i) {
  const a = i * 0.24;
  const r = 10 - i * 0.07;
  const drift = i * 0.05;
  return {
    x: STAIR_BASE.x + Math.cos(a) * r + drift,
    y: STAIR_BASE.y + 9 + i * RISE,
    z: STAIR_BASE.z + Math.sin(a) * r * 0.85,
    yaw: -a,
  };
}

function meadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 260);
  sky.addColorStop(0, '#6cc3f0');
  sky.addColorStop(1, '#fff1c4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 384);
  const glow = ctx.createRadialGradient(128, 230, 4, 128, 230, 140);
  glow.addColorStop(0, 'rgba(255,250,220,1)');
  glow.addColorStop(1, 'rgba(255,250,220,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = '#ffffff';
  [[60, 80, 34], [180, 120, 26], [110, 50, 20]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.6, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#5fae4a';
  ctx.beginPath();
  ctx.moveTo(0, 270);
  ctx.quadraticCurveTo(80, 240, 150, 262);
  ctx.quadraticCurveTo(210, 280, 256, 255);
  ctx.lineTo(256, 384);
  ctx.lineTo(0, 384);
  ctx.fill();
  ctx.fillStyle = '#8ccf4d';
  ctx.fillRect(0, 300, 256, 84);
  ctx.strokeStyle = '#3a2a20';
  ctx.lineWidth = 2;
  [[40, 120], [70, 110], [200, 140]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.quadraticCurveTo(x, y - 5, x + 6, y);
    ctx.stroke();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A stone arch with a doorway cut through it. */
function archGeometry(w, h, doorW, doorH) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
  s.lineTo(-w / 2, 0);
  const hole = new THREE.Path();
  hole.moveTo(-doorW / 2, 0.01);
  hole.lineTo(-doorW / 2, doorH - doorW / 2);
  hole.absarc(0, doorH - doorW / 2, doorW / 2, Math.PI, 0, true);
  hole.lineTo(doorW / 2, 0.01);
  hole.lineTo(-doorW / 2, 0.01);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 20 });
  g.translate(0, 0, -0.55);
  return g;
}

/**
 * @param {THREE.Scene} scene
 * @returns {{ group: THREE.Group, setProgress(found:number, total:number, animate?:boolean):void, update(dt:number, t:number):void, state():{built:number,total:number,open:boolean} }}
 */
export function buildDreamStair(scene) {
  const group = new THREE.Group();
  group.name = 'staircase-of-books';
  scene.add(group);
  const disposables = [];
  const keep = (x) => (disposables.push(x), x);

  const pagesMat = keep(new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.95 }));
  const coverMat = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));

  // --- A rocky islet and the crooked pile of giant books it holds -----------------
  const rock = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(9, 12, 6, 9, 1)),
    keep(new THREE.MeshStandardMaterial({ color: 0x8c8172, roughness: 1, flatShading: true }))
  );
  rock.position.set(STAIR_BASE.x, SEA_LEVEL - 1.5, STAIR_BASE.z);
  group.add(rock);

  const pile = [];
  let y = SEA_LEVEL + 1.5;
  for (let k = 0; k < 6; k++) {
    const th = 1.6 - k * 0.12;
    const w = 15 - k * 1.3;
    const d = 11 - k * 0.9;
    pile.push({ x: STAIR_BASE.x + Math.sin(k * 2.1) * 0.8, y: y + th / 2, z: STAIR_BASE.z + Math.cos(k * 1.7) * 0.6, w, th, d, yaw: k * 0.33 });
    y += th;
  }

  // --- The flights of books --------------------------------------------------------
  const total = pile.length + STEPS;
  const boxGeo = keep(new THREE.BoxGeometry(1, 1, 1));
  const covers = new THREE.InstancedMesh(boxGeo, coverMat, total);
  const pages = new THREE.InstancedMesh(boxGeo, pagesMat, total);
  const color = new THREE.Color();
  const put = (i, x, py, z, yaw, w, th, d) => {
    _q.setFromEuler(_e.set(0, yaw, (i % 3) * 0.012 - 0.012));
    covers.setMatrixAt(i, _m.compose(_p.set(x, py, z), _q, _s.set(w, th, d)));
    // The page block shows on three sides, a little inset from the covers
    pages.setMatrixAt(i, _m.compose(_p.set(x, py, z), _q, _s.set(w * 1.012, th * 0.74, d * 0.96)));
    covers.setColorAt(i, color.set(COVERS[(i * 7) % COVERS.length]));
  };
  pile.forEach((b, i) => put(i, b.x, b.y, b.z, b.yaw, b.w, b.th, b.d));
  for (let i = 0; i < STEPS; i++) {
    const s = stepPose(i);
    const th = 0.55 + ((i * 5) % 3) * 0.12;
    put(pile.length + i, s.x, s.y, s.z, s.yaw, 1.5 + ((i * 3) % 4) * 0.12, th, 3.4 - ((i * 7) % 5) * 0.12);
  }
  // A tall column of books carries the first step up from the pile
  [covers, pages].forEach((m) => {
    m.castShadow = false;
    m.receiveShadow = true;
    group.add(m);
  });

  // The steps not built yet are already sketched in pencil against the sky
  const corners = [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].flatMap((y) => [-0.5, 0.5].map((z) => new THREE.Vector3(x, y, z))));
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const sketchPts = new Float32Array(STEPS * EDGES.length * 2 * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < STEPS; i++) {
    covers.getMatrixAt(pile.length + i, _m);
    EDGES.forEach(([a, b], e) => {
      [a, b].forEach((c, k) => {
        v.copy(corners[c]).applyMatrix4(_m);
        sketchPts.set([v.x, v.y, v.z], ((i * EDGES.length + e) * 2 + k) * 3);
      });
    });
  }
  const sketchGeo = keep(new THREE.BufferGeometry());
  sketchGeo.setAttribute('position', new THREE.BufferAttribute(sketchPts, 3));
  const sketch = new THREE.LineSegments(sketchGeo, keep(new THREE.LineBasicMaterial({ color: 0x3a3550, transparent: true, opacity: 0.4 })));
  group.add(sketch);

  const column = [];
  const first = stepPose(0);
  for (let cy = SEA_LEVEL + 1.5; cy < first.y - 0.6; cy += 0.7) column.push(cy);
  const colCovers = new THREE.InstancedMesh(boxGeo, coverMat, column.length);
  const colPages = new THREE.InstancedMesh(boxGeo, pagesMat, column.length);
  column.forEach((cy, k) => {
    _q.setFromEuler(_e.set(0, k * 0.5, 0));
    colCovers.setMatrixAt(k, _m.compose(_p.set(first.x, cy + 0.35, first.z), _q, _s.set(2.4, 0.66, 3.2)));
    colPages.setMatrixAt(k, _m.compose(_p, _q, _s.set(2.43, 0.5, 3.1)));
    colCovers.setColorAt(k, color.set(COVERS[(k * 3 + 1) % COVERS.length]));
  });
  group.add(colCovers, colPages);

  // --- The floating island and its arch ----------------------------------------------
  const top = stepPose(STEPS - 1);
  const island = new THREE.Group();
  // The island sits just beyond the last step, its turf level with it
  const out = new THREE.Vector3(top.x - STAIR_BASE.x, 0, top.z - STAIR_BASE.z).normalize();
  const islandY = top.y + 0.6;
  island.position.set(top.x + out.x * 9.4, islandY, top.z + out.z * 9.4);
  const under = new THREE.Mesh(
    keep(new THREE.ConeGeometry(9, 14, 10, 3)),
    keep(new THREE.MeshStandardMaterial({ color: 0x6f6658, roughness: 1, flatShading: true }))
  );
  under.rotation.x = Math.PI;
  under.position.y = -7.2;
  const turf = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(9.2, 9, 0.6, 18)),
    keep(new THREE.MeshStandardMaterial({ color: 0x6cb84f, roughness: 0.95 }))
  );
  turf.position.y = -0.3;
  island.add(under, turf);

  const trunkMat = keep(new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 }));
  const leafMat = keep(new THREE.MeshStandardMaterial({ color: 0x4f9a3f, roughness: 0.9, flatShading: true }));
  const trunkGeo = keep(new THREE.CylinderGeometry(0.18, 0.25, 2.2));
  const leafGeo = keep(new THREE.IcosahedronGeometry(1.4, 0));
  [[-5.5, -1.5, 1.1], [5.2, 2.4, 0.9], [-3.8, 4.4, 0.8], [4.6, -3.6, 1]].forEach(([x, z, sc]) => {
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, 1.1 * sc, z);
    trunk.scale.setScalar(sc);
    const leaves = new THREE.Mesh(leafGeo, leafMat);
    leaves.position.set(x, 2.8 * sc, z);
    leaves.scale.setScalar(sc);
    island.add(trunk, leaves);
  });

  const stoneMat = keep(new THREE.MeshStandardMaterial({ color: 0xc98a5a, roughness: 0.9 }));
  const arch = new THREE.Mesh(keep(archGeometry(5.6, 8, 3, 6)), stoneMat);
  // The doorway faces the top of the staircase
  arch.rotation.y = Math.atan2(-out.x, -out.z);
  island.add(arch);

  // The doorway: dusky until the hall is complete, then a sunlit meadow
  const meadow = keep(meadowTexture());
  const doorMat = keep(new THREE.MeshBasicMaterial({ color: 0x2a3550, side: THREE.DoubleSide }));
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-1.5, 0);
  doorShape.lineTo(1.5, 0);
  doorShape.lineTo(1.5, 4.5);
  doorShape.absarc(0, 4.5, 1.5, 0, Math.PI, false);
  doorShape.lineTo(-1.5, 0);
  const doorGeo = keep(new THREE.ShapeGeometry(doorShape, 20));
  // Map UVs to the meadow picture (ShapeGeometry UVs are in shape units)
  const uv = doorGeo.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + 1.5) / 3, uv.getY(k) / 6);
  const door = new THREE.Mesh(doorGeo, doorMat);
  door.rotation.y = arch.rotation.y;
  island.add(door);

  // Someone has already reached the top
  const climber = makePerson({ shirt: '#f2553c', pants: '#fff1c4', ponytail: true, hair: '#3a2a20' });
  climber.position.set(Math.sin(arch.rotation.y) * 1.6, 0, Math.cos(arch.rotation.y) * 1.6);
  climber.rotation.y = arch.rotation.y + Math.PI;
  climber.visible = false;
  island.add(climber);
  group.add(island);

  island.traverse((o) => {
    if (o.isMesh) o.receiveShadow = true;
  });

  // --- Growing with progress ---------------------------------------------------------------
  let shown = 0; // books currently visible (pile + steps)
  let target = 0;
  let open = false;
  let acc = 0;
  covers.count = pages.count = 0;
  colCovers.visible = colPages.visible = false;

  function apply() {
    covers.count = pages.count = shown;
    const drawn = Math.max(0, shown - pile.length) * EDGES.length * 2;
    sketch.geometry.setDrawRange(drawn, STEPS * EDGES.length * 2 - drawn);
    sketch.visible = drawn < STEPS * EDGES.length * 2;
    colCovers.visible = colPages.visible = shown > pile.length;
  }

  function setProgress(found, totalThoughts, animate = true) {
    // The pile and a first flight are always there; each thought adds a flight
    const frac = totalThoughts ? (found + 1) / (totalThoughts + 1) : 1;
    target = pile.length + Math.round(STEPS * frac);
    open = totalThoughts > 0 && found >= totalThoughts;
    if (!animate || reducedMotion.matches) shown = target;
    apply();
    doorMat.map = open ? meadow : null;
    doorMat.color.set(open ? 0xffffff : 0x2a3550);
    doorMat.needsUpdate = true;
    climber.visible = open;
  }

  function update(dt, t) {
    if (shown < target) {
      acc += dt;
      while (acc > 0.05 && shown < target) {
        acc -= 0.05;
        shown++;
      }
      apply();
    } else acc = 0;
    if (!reducedMotion.matches) {
      island.position.y = islandY + Math.sin(t * 0.5) * 0.35;
      island.rotation.z = Math.sin(t * 0.3) * 0.01;
    }
  }

  function dispose() {
    scene.remove(group);
    [covers, pages, colCovers, colPages].forEach((m) => m.dispose());
    disposables.forEach((d) => d.dispose());
  }

  return {
    group,
    setProgress,
    update,
    dispose,
    state: () => ({ built: Math.max(0, shown - pile.length), total: STEPS, open }),
    lookout: new THREE.Vector3(14, 0, -75.5),
  };
}
