/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · PEOPLE
 * ==============================================================================
 * Life-size people with real proportions (about seven and a half heads tall):
 * jointed hips, knees, shoulders and elbows, clothes with sleeves and hems,
 * shoes, hair and a calm face instead of a cartoon one. `walk()` drives a
 * natural gait — heel strike, bent knee on the swing, counter-swinging arms
 * and a slight bob — so the town's neighbours stroll instead of marching.
 *
 * Materials are shared per colour, so a crowd costs only a handful of them.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';

export const SKIN_TONES = ['#f1c7a5', '#e0ac85', '#c68863', '#9c6644', '#6f4630', '#f6d5bf'];
export const HAIR_COLOURS = ['#2a1d16', '#3b2a20', '#14110f', '#6b4a2e', '#a77a4b', '#c9c2b8'];

const materials = new Map();
function mat(color, roughness = 0.8, sheen = 0) {
  const key = `${color}|${roughness}|${sheen}`;
  if (!materials.has(key)) {
    materials.set(
      key,
      sheen
        ? new THREE.MeshPhysicalMaterial({ color, roughness, sheen, sheenRoughness: 0.8, sheenColor: new THREE.Color(color).offsetHSL(0, 0, 0.15) })
        : new THREE.MeshStandardMaterial({ color, roughness })
    );
  }
  return materials.get(key);
}

// Shared geometry (a crowd re-uses the same buffers)
const geo = {
  thigh: new THREE.CapsuleGeometry(0.072, 0.34, 4, 10).translate(0, -0.21, 0),
  shin: new THREE.CapsuleGeometry(0.056, 0.36, 4, 10).translate(0, -0.22, 0),
  upperArm: new THREE.CapsuleGeometry(0.05, 0.24, 4, 10).translate(0, -0.15, 0),
  forearm: new THREE.CapsuleGeometry(0.042, 0.22, 4, 10).translate(0, -0.14, 0),
  hand: new THREE.SphereGeometry(0.045, 12, 8).scale(0.8, 1.25, 0.5),
  shoe: new THREE.BoxGeometry(0.1, 0.07, 0.26, 1, 1, 1).translate(0, -0.03, 0.05),
  neck: new THREE.CylinderGeometry(0.05, 0.058, 0.12, 12),
  head: new THREE.SphereGeometry(0.11, 24, 18).scale(0.86, 1.08, 0.98),
  ear: new THREE.SphereGeometry(0.022, 8, 6).scale(0.5, 1, 0.8),
  nose: new THREE.ConeGeometry(0.016, 0.04, 8).rotateX(Math.PI / 2),
  eye: new THREE.SphereGeometry(0.012, 8, 6),
  brow: new THREE.BoxGeometry(0.035, 0.006, 0.01),
  hairCap: new THREE.SphereGeometry(0.118, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.88, 1.08, 1),
  longHair: new THREE.CapsuleGeometry(0.1, 0.18, 4, 12).scale(1, 1, 0.55),
  bun: new THREE.SphereGeometry(0.05, 12, 10),
  tail: new THREE.CapsuleGeometry(0.035, 0.2, 4, 8),
  pelvis: new THREE.SphereGeometry(0.16, 20, 12).scale(1, 0.62, 0.72),
};

/** A torso shaped like a person's: waist narrower than chest and shoulders. */
function torsoGeometry(build) {
  const w = build;
  const pts = [
    [0.0, 0.0],
    [0.145 * w, 0.0],
    [0.15 * w, 0.06],
    [0.132 * w, 0.2], // waist
    [0.15 * w, 0.34],
    [0.168 * w, 0.44], // chest
    [0.17 * w, 0.5],
    [0.12 * w, 0.56], // shoulders roll in
    [0.06, 0.585],
    [0.0, 0.59],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 20).scale(1, 1, 0.66);
}
const torsos = new Map();
const torsoFor = (build) => {
  const k = build.toFixed(2);
  if (!torsos.has(k)) torsos.set(k, torsoGeometry(build));
  return torsos.get(k);
};

const skirts = new Map();
const skirtFor = (len) => {
  const k = len.toFixed(2);
  if (!skirts.has(k)) skirts.set(k, new THREE.CylinderGeometry(0.15, 0.24, len, 20, 1, true).translate(0, -len / 2, 0).scale(1, 1, 0.8));
  return skirts.get(k);
};

function limb(parent, x, y, upperGeo, lowerGeo, upperMat, lowerMat, lowerAt) {
  const root = new THREE.Group();
  root.position.set(x, y, 0);
  root.add(new THREE.Mesh(upperGeo, upperMat));
  const joint = new THREE.Group();
  joint.position.y = lowerAt;
  joint.add(new THREE.Mesh(lowerGeo, lowerMat));
  root.add(joint);
  parent.add(root);
  return { root, joint };
}

/**
 * Build one person, feet at the origin, facing +Z.
 *
 * @param {object} o
 * @param {string} [o.top]    shirt / jacket colour
 * @param {string} [o.bottom] trousers or skirt colour
 * @param {string} [o.skin]
 * @param {string} [o.hair]
 * @param {'short'|'long'|'ponytail'|'bun'|'bald'} [o.hairStyle]
 * @param {boolean} [o.skirt]   a skirt or dress instead of trousers
 * @param {boolean} [o.shortSleeves]
 * @param {string} [o.shoes]
 * @param {number} [o.height]  metres (child ≈ 1.15, adult 1.6–1.85)
 * @param {number} [o.build]   0.9 slim … 1.15 broad
 */
export function makeHuman({
  top = '#4f6d8f',
  bottom = '#2d3142',
  skin = SKIN_TONES[0],
  hair = HAIR_COLOURS[0],
  hairStyle = 'short',
  skirt = false,
  shortSleeves = false,
  shoes = '#2b2522',
  height = 1.72,
  build = 1,
} = {}) {
  const person = new THREE.Group();
  const body = new THREE.Group(); // bobs with each step
  person.add(body);

  const skinMat = mat(skin, 0.55);
  const topMat = mat(top, 0.85, 0.4);
  const bottomMat = mat(bottom, 0.85, 0.3);
  const shoeMat = mat(shoes, 0.45);
  const hairMat = mat(hair, 0.6);

  // Pelvis & torso
  const hipY = 0.94;
  const pelvis = new THREE.Mesh(geo.pelvis, bottomMat);
  pelvis.position.y = hipY;
  pelvis.scale.x = build;
  body.add(pelvis);
  const torso = new THREE.Mesh(torsoFor(build), topMat);
  torso.position.y = hipY - 0.04;
  body.add(torso);

  // Neck & head
  const neck = new THREE.Mesh(geo.neck, skinMat);
  neck.position.y = 1.53;
  body.add(neck);
  const head = new THREE.Group();
  head.position.y = 1.65;
  body.add(head);
  head.add(new THREE.Mesh(geo.head, skinMat));
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(geo.ear, skinMat);
    ear.position.set(s * 0.093, 0.0, -0.005);
    head.add(ear);
    const eye = new THREE.Mesh(geo.eye, mat('#2a211c', 0.3));
    eye.position.set(s * 0.036, 0.018, 0.094);
    eye.scale.set(1, 0.7, 0.5);
    head.add(eye);
    const brow = new THREE.Mesh(geo.brow, hairMat);
    brow.position.set(s * 0.037, 0.043, 0.097);
    brow.rotation.z = s * -0.12;
    head.add(brow);
  });
  const nose = new THREE.Mesh(geo.nose, skinMat);
  nose.position.set(0, -0.005, 0.108);
  head.add(nose);
  const lips = new THREE.Mesh(geo.brow, mat(new THREE.Color(skin).offsetHSL(0, 0.1, -0.15).getStyle(), 0.5));
  lips.position.set(0, -0.045, 0.098);
  lips.scale.set(1.1, 2.2, 1);
  head.add(lips);

  if (hairStyle !== 'bald') {
    const cap = new THREE.Mesh(geo.hairCap, hairMat);
    cap.position.set(0, 0.012, -0.006);
    cap.rotation.x = -0.32;
    head.add(cap);
  }
  if (hairStyle === 'long') {
    const fall = new THREE.Mesh(geo.longHair, hairMat);
    fall.position.set(0, -0.08, -0.06);
    head.add(fall);
  } else if (hairStyle === 'ponytail') {
    const tail = new THREE.Mesh(geo.tail, hairMat);
    tail.position.set(0, -0.05, -0.13);
    tail.rotation.x = 0.35;
    head.add(tail);
  } else if (hairStyle === 'bun') {
    const bun = new THREE.Mesh(geo.bun, hairMat);
    bun.position.set(0, 0.07, -0.1);
    head.add(bun);
  }

  // Legs: trousers to the ankle, or bare shins under a skirt
  const legLower = skirt ? skinMat : bottomMat;
  const legs = [-1, 1].map((s) => limb(body, s * 0.085 * build, hipY, geo.thigh, geo.shin, skirt ? skinMat : bottomMat, legLower, -0.43));
  legs.forEach(({ joint }) => {
    const shoe = new THREE.Mesh(geo.shoe, shoeMat);
    shoe.position.y = -0.44;
    joint.add(shoe);
  });
  if (skirt) {
    const hem = new THREE.Mesh(skirtFor(0.5), bottomMat);
    hem.position.y = hipY + 0.04;
    hem.scale.x = build;
    body.add(hem);
  }

  // Arms: sleeves to the elbow or the wrist
  const shoulderY = 1.45;
  const arms = [-1, 1].map((s) => {
    const arm = limb(body, s * 0.2 * build, shoulderY, geo.upperArm, geo.forearm, topMat, shortSleeves ? skinMat : topMat, -0.3);
    arm.root.rotation.z = s * 0.06;
    const hand = new THREE.Mesh(geo.hand, skinMat);
    hand.position.y = -0.31;
    arm.joint.add(hand);
    arm.joint.rotation.x = -0.12; // relaxed elbows
    return arm;
  });

  person.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  person.scale.setScalar(height / 1.76);

  person.userData = {
    body,
    head,
    // Kept for older callers that only swing the hips and shoulders
    legs: legs.map((l) => l.root),
    arms: arms.map((a) => a.root),
    knees: legs.map((l) => l.joint),
    elbows: arms.map((a) => a.joint),
  };
  return person;
}

/**
 * Pose a person mid-stride. `phase` is radians along the gait cycle,
 * `amount` 0 (standing) … 1 (brisk walk).
 */
export function walk(person, phase, amount = 1) {
  const { legs, arms, knees, elbows, body } = person.userData;
  if (!knees) return;
  for (let i = 0; i < 2; i++) {
    const p = phase + i * Math.PI;
    const s = Math.sin(p);
    legs[i].rotation.x = -s * 0.42 * amount;
    // The knee only folds while that leg swings forward
    knees[i].rotation.x = Math.max(0, Math.cos(p - 0.6)) * 0.75 * amount;
    arms[i].rotation.x = s * 0.32 * amount;
    elbows[i].rotation.x = -0.12 - Math.max(0, s) * 0.3 * amount;
  }
  body.position.y = Math.abs(Math.cos(phase)) * 0.025 * amount - 0.012 * amount;
  body.rotation.y = Math.sin(phase) * 0.05 * amount;
}

/** A gentle standing idle: breathing and a small weight shift. */
export function idle(person, t) {
  const { body, head } = person.userData;
  if (!body) return;
  body.position.y = Math.sin(t * 1.6) * 0.004;
  body.rotation.z = Math.sin(t * 0.35) * 0.012;
  head.rotation.y = Math.sin(t * 0.27) * 0.15;
}
