/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · GIANT FACES
 * ==============================================================================
 * The city is built into heads, as in the illustration it comes from: calm,
 * pale faces the size of buildings, with rooms cut into them. A face here is
 * a sculpted sphere — nose, brow, eye sockets, cheekbones, lips, a narrowing
 * jaw — with real eyes (lids, iris, lashes), brows and, if it wants, an open
 * mouth with teeth and a tongue. The skin is stippled like pen and ink.
 *
 * A face is built at unit size (head height ≈ 2) facing +Z; scale it up.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';

const g2 = (x, y, sx, sy) => Math.exp(-((x * x) / (sx * sx) + (y * y) / (sy * sy)));

/** Pale skin with pen stipple: dense dots in the shading, sparse in the light. */
function stippleTexture(base) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1024, 512);
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9000; i++) {
    const x = rand() * 1024;
    const y = rand() * 512;
    // More dots toward the sides and the underside of the head
    const u = x / 1024;
    const side = Math.abs(Math.cos(u * Math.PI * 2 + Math.PI / 2));
    const under = y / 512;
    if (rand() > side * 0.6 + under * 0.35) continue;
    ctx.fillStyle = `rgba(90, 50, 60, ${0.1 + rand() * 0.18})`;
    ctx.fillRect(x, y, 1.2, 1.2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const stippleCache = new Map();
const stippleFor = (skin) => {
  if (!stippleCache.has(skin)) stippleCache.set(skin, stippleTexture(skin));
  return stippleCache.get(skin);
};

/** The head itself: a sphere pushed and pulled into a face. */
function headGeometry() {
  const geo = new THREE.SphereGeometry(1, 128, 96);
  const pos = geo.attributes.position;
  const colors = [];
  const v = new THREE.Vector3();
  const lip = new THREE.Color('#c9545a');
  const blush = new THREE.Color('#e9a3a0');
  const white = new THREE.Color('#ffffff');
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const { x, y, z } = v;
    const front = THREE.MathUtils.smoothstep(z, 0.2, 0.75); // 0 at the sides, 1 at the face
    let d = 0;
    d += g2(x, y + 0.08, 0.11, 0.3) * 0.2 * front; // nose bridge and ridge
    d += g2(x, y + 0.3, 0.14, 0.1) * 0.16 * front; // nose tip
    d += (g2(x - 0.15, y + 0.33, 0.07, 0.05) + g2(x + 0.15, y + 0.33, 0.07, 0.05)) * 0.06 * front; // nostril wings
    d -= (g2(x - 0.33, y - 0.16, 0.16, 0.11) + g2(x + 0.33, y - 0.16, 0.16, 0.11)) * 0.1 * front; // eye sockets
    d += g2(x * 0.6, y - 0.34, 0.5, 0.06) * 0.05 * front; // brow ridge
    d += (g2(x - 0.48, y + 0.12, 0.16, 0.14) + g2(x + 0.48, y + 0.12, 0.16, 0.14)) * 0.05 * front; // cheekbones
    d += g2(x, y + 0.55, 0.24, 0.06) * 0.07 * front; // lips
    d -= g2(x, y + 0.57, 0.22, 0.012) * 0.035 * front; // the line between them
    d += g2(x, y + 0.85, 0.22, 0.12) * 0.06 * front; // chin
    v.addScaledVector(v.clone().normalize(), d);
    // A face is narrower than it is tall, and the jaw tapers to the chin
    const jaw = 1 - 0.28 * Math.max(0, -y) * Math.max(0, -y);
    v.x *= 0.78 * jaw;
    v.z *= 0.9 * (1 - 0.15 * Math.max(0, -y) * front);
    v.y *= 1.08;
    pos.setXYZ(i, v.x, v.y, v.z);

    // Vertex colour: lips red, cheeks a touch warm
    const c = white.clone();
    const lipMask = THREE.MathUtils.smoothstep(g2(x, y + 0.55, 0.2, 0.05) * front, 0.35, 0.6);
    c.lerp(lip, lipMask);
    c.lerp(blush, (g2(x - 0.42, y + 0.2, 0.16, 0.12) + g2(x + 0.42, y + 0.2, 0.16, 0.12)) * 0.35 * front);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}
let sharedHead = null;

const eyeWhite = new THREE.MeshStandardMaterial({ color: '#f6f1ea', roughness: 0.25 });
const pupilMat = new THREE.MeshStandardMaterial({ color: '#141018', roughness: 0.2 });
const lashMat = new THREE.MeshStandardMaterial({ color: '#2a2230', roughness: 0.8 });
const teethMat = new THREE.MeshStandardMaterial({ color: '#f2ead8', roughness: 0.5 });
const mouthMat = new THREE.MeshStandardMaterial({ color: '#4a1820', roughness: 0.9 });
const tongueMat = new THREE.MeshStandardMaterial({ color: '#d0566a', roughness: 0.6 });

/**
 * @param {object} o
 * @param {string} [o.skin]   base skin colour
 * @param {string} [o.iris]
 * @param {number} [o.lids]   0 wide open … 1 closed
 * @param {boolean} [o.mouthOpen]
 * @param {string} [o.brows]
 */
export function makeFace({ skin = '#efd6cf', iris = '#5fa7b8', lids = 0.35, mouthOpen = false, brows = '#5a4038' } = {}) {
  if (!sharedHead) sharedHead = headGeometry();
  const face = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ map: stippleFor(skin), vertexColors: true, roughness: 0.75 });
  const head = new THREE.Mesh(sharedHead, skinMat);
  head.castShadow = head.receiveShadow = true;
  face.add(head);

  // Find the face's surface with a ray, so features sit exactly on it
  const ray = new THREE.Raycaster();
  const surface = (x, y) => {
    ray.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObject(head)[0];
    return hit ? hit.point : new THREE.Vector3(x, y, 0.8);
  };

  // --- Eyes -------------------------------------------------------------------
  const irisMat = new THREE.MeshStandardMaterial({ color: iris, roughness: 0.3 });
  const lidMat = new THREE.MeshStandardMaterial({ map: stippleFor(skin), color: '#f3dcd4', roughness: 0.75 });
  [-1, 1].forEach((side) => {
    const at = surface(side * 0.26, 0.17);
    const eye = new THREE.Group();
    eye.position.copy(at).add(new THREE.Vector3(0, 0, -0.035));
    face.add(eye);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 24), eyeWhite);
    ball.scale.set(1.35, 0.85, 0.7);
    eye.add(ball);
    const irisDisc = new THREE.Mesh(new THREE.CircleGeometry(0.052, 32), irisMat);
    irisDisc.position.set(side * -0.01, 0.0, 0.079);
    eye.add(irisDisc);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), pupilMat);
    pupil.position.set(side * -0.01, 0.0, 0.0805);
    eye.add(pupil);
    // Upper lid: a shell over the top of the eye, lowered by `lids`
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.118, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), lidMat);
    lid.scale.set(1.38, 0.92, 0.78);
    lid.rotation.x = -0.35 + lids * 0.75;
    eye.add(lid);
    // Lid crease and lashes: a few pen strokes
    const crease = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.004, 4, 24, Math.PI * 0.8), lashMat);
    crease.scale.set(1.25, 0.8, 1);
    crease.position.set(0, 0.035, 0.04);
    crease.rotation.z = Math.PI * 0.1;
    eye.add(crease);
    for (let k = 0; k < 7; k++) {
      const lash = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.004, 0.04, 4), lashMat);
      const a = Math.PI * (0.2 + (k / 6) * 0.6);
      lash.position.set(Math.cos(a) * 0.13, 0.055 - lids * 0.04 + Math.sin(a) * 0.012, 0.06);
      lash.rotation.z = a - Math.PI / 2;
      lash.rotation.x = -0.5;
      eye.add(lash);
    }
    // Brow
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.2, 4, 8), new THREE.MeshStandardMaterial({ color: brows, roughness: 0.9 }));
    const b = surface(side * 0.27, 0.34);
    brow.position.copy(b).add(new THREE.Vector3(0, 0, 0.005));
    brow.rotation.z = Math.PI / 2 + side * 0.18;
    face.add(brow);
  });

  // Nostrils
  [-1, 1].forEach((side) => {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), mouthMat);
    n.scale.set(1.2, 0.6, 0.6);
    n.position.copy(surface(side * 0.065, -0.37)).add(new THREE.Vector3(0, 0.01, -0.012));
    face.add(n);
  });

  // --- Mouth ------------------------------------------------------------------------
  if (mouthOpen) {
    const m = surface(0, -0.6);
    const mouth = new THREE.Group();
    mouth.position.copy(m).add(new THREE.Vector3(0, 0, -0.01));
    face.add(mouth);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.15, 32), mouthMat);
    hole.scale.set(1.25, 0.55, 1);
    hole.position.z = 0.012;
    mouth.add(hole);
    for (let k = 0; k < 6; k++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.02), teethMat);
      tooth.position.set(-0.1 + k * 0.04, 0.052, 0.02);
      mouth.add(tooth);
    }
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), tongueMat);
    tongue.scale.set(1.2, 0.35, 0.8);
    tongue.position.set(0, -0.04, 0.0);
    mouth.add(tongue);
  }

  face.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  face.userData.head = head;
  return face;
}

/**
 * Where a face's skin is at (x, y) in face units, and which way it faces there.
 * Used to set rooms into the head.
 */
export function surfaceOf(face, x, y, fromAbove = false) {
  const head = face.userData.head;
  const ray = new THREE.Raycaster();
  if (fromAbove) ray.set(new THREE.Vector3(x, 3, y), new THREE.Vector3(0, -1, 0));
  else ray.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1));
  const hit = ray.intersectObject(head)[0];
  if (!hit) return { point: new THREE.Vector3(x, y, 0.8), normal: new THREE.Vector3(0, 0, 1) };
  return { point: hit.point, normal: hit.face.normal.clone() };
}
