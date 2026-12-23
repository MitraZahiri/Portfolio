/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · LIFE IN THE HOUSE
 * ==============================================================================
 * The open floors are rooms too: a living room where the plaza was, with a
 * couch, a television, a bed and plants, low pink walls with orange cut tops
 * between the spaces, and people walking through them. Repeated things are instanced.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { furnish, ROOM_MATS } from './headHouses.js';
import { makeHuman, walk, idle, SKIN_TONES, HAIR_COLOURS } from './people.js';
import { reducedMotion } from '../world/ui.js';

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

export function buildLife(scene) {
  const colliders = [];
  const updaters = [];

  // --- The plaza is a living room now: furniture on the chequer, low cut walls ------------
  const furniture = [
    { kind: 'couch', x: -14, z: 47, rot: Math.PI / 2, box: [1.0, 1.3] },
    { kind: 'tv', x: -7.5, z: 47, rot: -Math.PI / 2, box: [0.5, 0.5] },
    { kind: 'plant', x: -14, z: 43, box: [0.35, 0.35] },
    { kind: 'plant', x: 22, z: 58, box: [0.35, 0.35] },
    { kind: 'bed', x: 19, z: 50, rot: Math.PI, box: [1.1, 1.3] },
    { kind: 'plant', x: -10, z: -55, box: [0.35, 0.35] },
    { kind: 'couch', x: 22, z: -56, rot: Math.PI, box: [1.2, 0.6] },
  ];
  furniture.forEach(({ kind, x, z, rot = 0, box }) => {
    const f = furnish(kind);
    f.position.set(x, 0, z);
    f.rotation.y = rot;
    f.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
    scene.add(f);
    const [hx, hz] = Math.abs(Math.sin(rot)) > 0.5 ? [box[1], box[0]] : box;
    colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, maxY: 1.5 });
  });

  // Low pink partition walls with orange cut tops, so the open floor reads as rooms
  const partitions = [
    [-26, 30, -26, 41], // plaza, left side, leaving the way to the stairs open
    [26, 34, 26, 62],
    [-26, 62, -8, 62],
    [8, 62, 26, 62],
    [-58, -52, -30, -52], // promenade, either side
    [30, -52, 58, -52],
  ];
  partitions.forEach(([x0, z0, x1, z1]) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const g = new THREE.Group();
    const h = 2.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.35), ROOM_MATS.wall);
    body.position.y = h / 2;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.12, 0.37), ROOM_MATS.cut);
    cap.position.y = h + 0.06;
    g.add(body, cap);
    g.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
    g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    scene.add(g);
    colliders.push({ minX: Math.min(x0, x1) - 0.2, maxX: Math.max(x0, x1) + 0.2, minZ: Math.min(z0, z1) - 0.2, maxZ: Math.max(z0, z1) + 0.2, maxY: 2.4 });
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
    { path: [[-4, 55], [14, 36]], shirt: '#8ccf4d', speed: 1.0 },
    // More neighbours: a child racing ahead, window shoppers, an evening stroll
    { path: [[-2.5, 26], [-2.5, -40]], shirt: '#ffc93c', speed: 1.7, scale: 0.66 },
    { path: [[3.4, -42], [3.4, 30]], shirt: '#c8321f', speed: 0.9, ponytail: true },
    { path: [[-4, 34], [6, 58]], shirt: '#1f6f63', speed: 0.85, ponytail: true },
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

  return {
    colliders,
    update: (dt, t) => updaters.forEach((fn) => fn(dt, t)),
  };
}
