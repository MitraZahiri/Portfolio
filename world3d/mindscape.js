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
  { pos: [-62, 24, -200], rotY: 0.3, rotZ: 0.05, scale: 36, lids: 0.15, rooms: [R.forehead, R.temple, R.cheek, R.crown], stairs: [{ at: [-0.2, 0.86, 0.5], rot: 0.3, steps: 16 }] },
  // A profile on the left, mouth open
  { pos: [-118, 6, -70], rotY: Math.PI / 2 - 0.25, rotZ: 0, scale: 28, lids: 0.05, mouthOpen: true, iris: '#6fb7c0', rooms: [R.crown, R.temple], stairs: [] },
  // A listener on the right, tilted, one storey on its cheek
  { pos: [120, 14, -40], rotY: -Math.PI / 2 + 0.3, rotZ: -0.12, scale: 30, lids: 0.25, rooms: [R.cheek, R.forehead], stairs: [{ at: [0.4, 0.45, 0.55], rot: -0.4, steps: 12 }] },
  // Upside down over the plaza, behind you as you start
  { pos: [10, 70, 175], rotY: Math.PI, rotZ: Math.PI - 0.15, scale: 32, lids: 0.35, rooms: [R.forehead, R.cheek], stairs: [] },
];

export function buildMindscape(scene) {
  const heads = HEADS.map((h) => {
    const house = headHouse({ scale: h.scale, lids: h.lids, mouthOpen: h.mouthOpen, iris: h.iris, rooms: h.rooms, stairsAt: h.stairs });
    house.position.set(...h.pos);
    house.rotation.set(0, h.rotY, h.rotZ, 'YXZ');
    scene.add(house);
    return { house, base: new THREE.Vector3(...h.pos), spec: h };
  });
  return {
    heads,
    update(dt, t) {
      if (reducedMotion.matches) return;
      // Very slow breathing drift, so the city feels alive but never lurches
      heads.forEach(({ house, base }, i) => {
        house.position.y = base.y + Math.sin(t * 0.15 + i * 1.7) * 1.2;
      });
    },
  };
}
