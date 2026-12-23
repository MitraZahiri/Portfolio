/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE MINDSCAPE
 * ==============================================================================
 * Where the giant heads stand around the town. Each one is a house of rooms:
 * the dreamer behind the Sunlit Hall, a profile on the left spilling cubes
 * from its open mouth, a listener on the right, and an upside-down sleeper
 * over the plaza that you only meet when you turn round.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { headHouse } from './headHouses.js';
import { surfaceOf } from './face.js';
import { pour, frame, cubes } from './streams.js';
import { reducedMotion } from '../world/ui.js';

/** Rooms in face units (the head is ≈ 2 units tall, the face looks along +Z). */
const R = {
  forehead: { on: [0.25, 0.6], sink: -0.1, w: 26, d: 18, h: 9, walls: ['back', 'left', 'right'], windows: ['back', 'left'], furniture: [{ kind: 'figure', x: -2, z: -3.4 }, { kind: 'figure', x: 2.5, z: -3.4 }, { kind: 'plant', x: 4.5, z: 2 }] },
  temple: { on: [-0.6, 0.28], sink: -0.1, w: 24, d: 18, h: 9, walls: ['back', 'right'], windows: ['back'], furniture: [{ kind: 'couch', x: 0, z: -2.5 }, { kind: 'tv', x: 0, z: 2.5, rot: Math.PI }, { kind: 'plant', x: -4, z: -3 }] },
  cheek: { on: [0.58, -0.22], sink: -0.1, w: 26, d: 18, h: 9, walls: ['back', 'left', 'right'], windows: ['right'], furniture: [{ kind: 'bed', x: 2, z: -1.5 }, { kind: 'tv', x: -4, z: -3.5 }] },
  crown: { on: [-0.1, -0.05], top: true, w: 28, d: 22, h: 9, walls: ['back', 'left'], windows: ['back', 'left'], furniture: [{ kind: 'couch', x: 1, z: -3 }, { kind: 'plant', x: -5, z: 4 }, { kind: 'figure', x: 3, z: 3 }] },
};

const HEADS = [
  // The dreamer: behind the Sunlit Hall, looking back down the street at you
  { pos: [-62, 24, -200], rotY: 0.3, rotZ: 0.05, scale: 36, tears: [-1, 1], lids: 0.15, rooms: [R.forehead, R.temple, R.cheek, R.crown], stairs: [{ at: [-0.2, 0.86, 0.5], rot: 0.3, steps: 16 }] },
  // A profile on the left, mouth open
  { pos: [-118, 6, -70], rotY: Math.PI / 2 - 0.25, rotZ: 0, scale: 28, lids: 0.05, mouthOpen: true, spill: true, iris: '#6fb7c0', rooms: [R.crown, R.temple], stairs: [] },
  // A listener on the right, tilted, one storey on its cheek
  { pos: [120, 14, -40], rotY: -Math.PI / 2 + 0.3, rotZ: -0.12, scale: 30, lids: 0.25, tears: [1], rooms: [R.cheek, R.forehead], stairs: [{ at: [0.4, 0.45, 0.55], rot: -0.4, steps: 12 }] },
  // Upside down over the plaza, behind you as you start
  { pos: [10, 70, 175], rotY: Math.PI, rotZ: Math.PI - 0.15, scale: 32, lids: 0.35, rooms: [R.forehead, R.cheek], stairs: [] },
];

export function buildMindscape(scene) {
  const heads = HEADS.map((h) => {
    const house = headHouse({ scale: h.scale, lids: h.lids, mouthOpen: h.mouthOpen, iris: h.iris, rooms: h.rooms, stairsAt: h.stairs });
    house.position.set(...h.pos);
    house.rotation.set(0, h.rotY, h.rotZ, 'YXZ');
    scene.add(house);
    const face = house.children[0];
    const local = (x, y) => {
      const { point, normal } = surfaceOf(face, x, y);
      return { at: point.multiplyScalar(h.scale), out: new THREE.Vector3(normal.x, 0, normal.z).normalize() };
    };
    // Water pours out of the eyes; cubes tumble out of an open mouth
    const flows = (h.tears || []).map((side, k) => {
      const { at, out } = local(side * 0.26, 0.12);
      return pour(house, at, out, { fall: 130, width: h.scale * 0.04, seed: k * 2 + 1 });
    });
    const spill = h.spill ? (() => {
      const { at, out } = local(0, -0.6);
      return cubes(house, at, out, 70, 11);
    })() : null;
    return { house, base: new THREE.Vector3(...h.pos), spec: h, flows, spill };
  });

  // Yellow pipe frames drawn in the air around the town, some open like doorways
  const frames = [
    { at: [-40, 30, -120], rot: [0, 0.6, 0], w: 22, h: 14 },
    { at: [55, 18, -110], rot: [0, -0.4, 0.2], w: 16, h: 26, open: true },
    { at: [-85, 45, -20], rot: [0, 1.2, 0], w: 30, h: 12 },
    { at: [85, 8, 40], rot: [0.3, -1.1, 0], w: 18, h: 18, open: true },
    { at: [-30, 60, 110], rot: [0, 0.3, 0.5], w: 26, h: 16 },
    { at: [40, 40, 140], rot: [0, -0.5, 0], w: 14, h: 30 },
    { at: [-70, -20, -140], rot: [0, 0.9, 0], w: 40, h: 10, open: true },
  ].map((f) => {
    const fr = frame(f.w, f.h, 0.9, f.open);
    fr.position.set(...f.at);
    fr.rotation.set(...f.rot);
    scene.add(fr);
    return fr;
  });
  // A few loose cubes drifting about the town
  const drift = cubes(scene, new THREE.Vector3(0, 40, -60), new THREE.Vector3(0, 0, 1), 40, 29);
  drift.mesh.position.y = 30;
  return {
    heads,
    frames,
    update(dt, t) {
      if (reducedMotion.matches) return;
      heads.forEach(({ flows, spill }) => {
        flows.forEach((f) => (f.tex.offset.x -= dt * 0.35));
        if (spill) spill.place(t);
      });
      drift.place(t);
      // Very slow breathing drift, so the city feels alive but never lurches
      heads.forEach(({ house, base }, i) => {
        house.position.y = base.y + Math.sin(t * 0.15 + i * 1.7) * 1.2;
      });
    },
  };
}
