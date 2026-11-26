/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE SUNLIT HALL (3D)
 * ==============================================================================
 * The open building of the city: a yellow book on the seafront you can walk
 * into. Inside, three arches face the real sea (painted shutters close them
 * until the horizon is aligned), a rose window waits for its glass, a pencil
 * sketch hangs opposite its own outline, and a designer's ruler lies on the
 * desk. Puzzle logic lives in hallPuzzles.js; this file only builds the room
 * and returns references to its interactive parts.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { bookCloth, pageEdges, plaster, terracottaTiles, wood, signTexture } from './textures.js';
import { HALL } from './layout.js';

const INK = '#1f1a2e';

// --- Painted textures ------------------------------------------------------------

function canvasTex(w, h, draw, { transparent = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!transparent) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
  }
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A painted sea: sky above, water below, horizon at exactly half height. */
export function seaPainting() {
  const t = canvasTex(512, 1024, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h / 2);
    sky.addColorStop(0, '#7cc6f2');
    sky.addColorStop(1, '#fff1c9');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h / 2);
    const sea = ctx.createLinearGradient(0, h / 2, 0, h);
    sea.addColorStop(0, '#2ec4b6');
    sea.addColorStop(1, '#16708a');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h / 2, w, h / 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const x = (i * 97) % w;
      const y = h / 2 + 40 + ((i * 53) % (h / 2 - 80));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 20, y - 14, x + 40, y);
      ctx.quadraticCurveTo(x + 60, y - 14, x + 80, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    [[120, 220], [360, 320], [220, 120]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, 54, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 30, y - 12, 34, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    // A frame of painted wood, so it reads as a shutter, not a window
    ctx.strokeStyle = '#c98b14';
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, w, h);
  });
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function stairsDrawing(ctx, w, h, pencil) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = pencil ? '#6e6a78' : INK;
  ctx.lineWidth = pencil ? 6 : 8;
  if (pencil) ctx.setLineDash([3, 12]);
  // door at the top
  ctx.strokeRect(w * 0.18, h * 0.06, w * 0.3, h * 0.2);
  ctx.beginPath();
  ctx.arc(w * 0.33, h * 0.12, w * 0.1, Math.PI, 0);
  ctx.stroke();
  // landing + steps climbing from bottom right to the door
  ctx.strokeRect(w * 0.1, h * 0.26, w * 0.45, h * 0.04);
  for (let i = 0; i < 9; i++) {
    ctx.strokeRect(w * (0.62 - i * 0.045), h * (0.88 - i * 0.065), w * 0.3, h * 0.065);
  }
}

function sketchTexture() {
  return canvasTex(512, 680, (ctx, w, h) => {
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(0, 0, w, h);
    stairsDrawing(ctx, w, h, true);
    ctx.setLineDash([]);
    ctx.fillStyle = '#6e6a78';
    ctx.font = '700 40px Caveat, cursive';
    ctx.fillText('where does this go?', 40, h - 34);
  });
}

function chalkOutline() {
  return canvasTex(
    512,
    680,
    (ctx, w, h) => {
      ctx.strokeStyle = 'rgba(31,26,46,0.5)';
      ctx.lineWidth = 10;
      ctx.setLineDash([26, 20]);
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(31,26,46,0.35)';
      ctx.font = '700 150px Caveat, cursive';
      ctx.textAlign = 'center';
      ctx.fillText('?', w / 2, h / 2 + 50);
    },
    { transparent: true }
  );
}

export const GLASS_KINDS = ['triangle', 'circle', 'diamond'];
export const GLASS_COLORS = { triangle: '#f2553c', circle: '#ffc93c', diamond: '#4f8be6' };
// Slot centres in the rose window's local disc (−1…1)
export const ROSE_SLOTS = { triangle: [-0.42, -0.28], circle: [0, 0.42], diamond: [0.42, -0.28] };

function roseWindowTexture() {
  return canvasTex(1024, 1024, (ctx, w) => {
    const c = w / 2;
    ctx.fillStyle = '#ffc93c';
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e8';
    ctx.beginPath();
    ctx.arc(c, c, c * 0.84, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2cfa5';
    ctx.lineWidth = 8;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c + Math.cos(a) * c * 0.84, c + Math.sin(a) * c * 0.84);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 12;
    ctx.setLineDash([24, 18]);
    const r = c * 0.2;
    const at = (k) => [c + ROSE_SLOTS[k][0] * c, c - ROSE_SLOTS[k][1] * c];
    let [x, y] = at('triangle');
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y + r * 0.7);
    ctx.lineTo(x - r, y + r * 0.7);
    ctx.closePath();
    ctx.stroke();
    [x, y] = at('circle');
    ctx.beginPath();
    ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    ctx.stroke();
    [x, y] = at('diamond');
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.75, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.75, y);
    ctx.closePath();
    ctx.stroke();
  });
}

function spiralMark() {
  return canvasTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#2f5ea8';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(128, 128, 110, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#f2553c';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.1) {
        const r = 6 + a * 5.6;
        const x = 128 + Math.cos(a) * r;
        const y = 128 + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    },
    { transparent: true }
  );
}

function sunEmblem() {
  return canvasTex(
    512,
    512,
    (ctx) => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160);
        ctx.lineTo(256 + Math.cos(a) * 236, 256 + Math.sin(a) * 236);
        ctx.stroke();
      }
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath();
      ctx.arc(256, 256, 140, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(206, 226, 12, 0, Math.PI * 2);
      ctx.arc(306, 226, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(256, 268, 60, 0.2, Math.PI - 0.2);
      ctx.stroke();
    },
    { transparent: true }
  );
}

// --- Geometry helpers ------------------------------------------------------------

function archShape(cx, halfW, height, yBase = 0) {
  const s = new THREE.Path();
  const spring = yBase + height - halfW;
  s.moveTo(cx - halfW, yBase);
  s.lineTo(cx + halfW, yBase);
  s.lineTo(cx + halfW, spring);
  s.absarc(cx, spring, halfW, 0, Math.PI, false);
  s.lineTo(cx - halfW, yBase);
  return s;
}

function wallWithHoles(width, height, holes, depth, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -0.4);
  shape.lineTo(width / 2, -0.4);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.lineTo(-width / 2, -0.4);
  holes.forEach((h) => shape.holes.push(h));
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 });
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A simple, friendly low-poly person. Feet at the origin, facing +Z. */
export function makePerson({ shirt = '#f4b02a', pants = '#2f5ea8', hair = '#2a2030', skin = '#f2c29b', ponytail = false, scale = 1 } = {}) {
  const g = new THREE.Group();
  const m = (color, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough });
  const legGeo = new THREE.CapsuleGeometry(0.09, 0.62, 4, 8);
  const legs = [-0.11, 0.11].map((x) => {
    const leg = new THREE.Mesh(legGeo, m(pants));
    leg.position.set(x, 0.42, 0);
    g.add(leg);
    return leg;
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.42, 4, 12), m(shirt));
  body.position.y = 1.08;
  body.scale.set(1, 1, 0.75);
  g.add(body);
  const armGeo = new THREE.CapsuleGeometry(0.06, 0.5, 4, 8);
  const arms = [-0.3, 0.3].map((x) => {
    const arm = new THREE.Mesh(armGeo, m(shirt));
    arm.position.set(x, 1.08, 0);
    arm.rotation.z = x > 0 ? 0.12 : -0.12;
    g.add(arm);
    return arm;
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), m(skin, 0.6));
  head.position.y = 1.58;
  g.add(head);
  // A friendly face: two eyes and a smile, looking along +Z
  const eyeMat = m('#1f1a2e', 0.4);
  [-0.06, 0.06].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeMat);
    eye.position.set(x, 1.6, 0.155);
    g.add(eye);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 6, 16, Math.PI), eyeMat);
  smile.position.set(0, 1.535, 0.158);
  smile.rotation.z = Math.PI;
  g.add(smile);
  const blush = m('#f59ac0', 0.7);
  [-0.1, 0.1].forEach((x) => {
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), blush);
    cheek.position.set(x, 1.55, 0.155);
    cheek.rotation.y = x * 2;
    g.add(cheek);
  });
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), m(hair, 0.5));
  hairCap.position.set(0, 1.6, -0.01);
  hairCap.rotation.x = -0.25;
  g.add(hairCap);
  if (ponytail) {
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 4, 8), m(hair, 0.5));
    tail.position.set(0, 1.5, -0.2);
    tail.rotation.x = 0.4;
    g.add(tail);
  }
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  g.scale.setScalar(scale);
  g.userData = { legs, arms };
  return g;
}

function plantInPot(potColor) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.28, 0.7, 20),
    new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.7 })
  );
  pot.position.y = 0.35;
  g.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f9a4e, roughness: 0.6, side: THREE.DoubleSide });
  const leafGeo = new THREE.SphereGeometry(0.32, 12, 8);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.3, 1.0 + (i % 3) * 0.25, Math.sin(a) * 0.3);
    leaf.scale.set(0.5, 1.2, 0.18);
    leaf.rotation.set(Math.sin(a) * 0.6, a, Math.cos(a) * 0.6);
    g.add(leaf);
  }
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

// --- The hall ------------------------------------------------------------------------

export function buildHall(scene) {
  const { minX, maxX, minZ, maxZ, height, wall, door, arches, archHalfWidth, archHeight } = HALL;
  const W = maxX - minX;
  const D = maxZ - minZ;
  const coverH = height + 0.4;
  const group = new THREE.Group();
  group.name = 'sunlit-hall';
  scene.add(group);

  const yellow = new THREE.MeshStandardMaterial({ map: bookCloth('#ffc93c'), roughness: 0.85 });
  const spineYellow = new THREE.MeshStandardMaterial({ map: bookCloth('#e0a521'), roughness: 0.85 });
  const cream = new THREE.MeshStandardMaterial({ map: plaster('#f6e2c2', 9), roughness: 0.92 });
  const pagesTop = pageEdges();
  pagesTop.repeat.set(1, D * 1.5);
  const pagesMat = new THREE.MeshStandardMaterial({ map: pagesTop, roughness: 0.95 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xfaf5ea, roughness: 0.6 });
  const add = (mesh, parent = group) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Front cover: yellow outside, cream inside, arched door
  const doorHole = () => [archShape(0, door.halfWidth, door.height)];
  const frontOuter = add(wallWithHoles(W + 0.3, coverH, doorHole(), wall / 2, yellow));
  frontOuter.position.set(0, 0, maxZ - wall / 2);
  const frontInner = add(wallWithHoles(W, height, doorHole(), wall / 2, cream));
  frontInner.position.set(0, 0, maxZ - wall);

  // Back cover: three arches open onto the sea
  const archHoles = () => arches.map((x) => archShape(x, archHalfWidth, archHeight));
  const backOuter = add(wallWithHoles(W + 0.3, coverH, archHoles(), wall / 2, yellow));
  backOuter.position.set(0, 0, minZ);
  const backInner = add(wallWithHoles(W, height, archHoles(), wall / 2, cream));
  backInner.position.set(0, 0, minZ + wall / 2);

  // Side walls: spine (left, rounded with title) and page fore-edge (right)
  const sideGeo = new THREE.BoxGeometry(wall, height, D - wall * 2);
  const pagesSide = pageEdges();
  pagesSide.center.set(0.5, 0.5);
  pagesSide.rotation = Math.PI / 2;
  pagesSide.repeat.set(1, D * 1.5);
  const pagesSideMat = new THREE.MeshStandardMaterial({ map: pagesSide, roughness: 0.95 });
  const left = add(new THREE.Mesh(sideGeo, [cream, spineYellow, cream, cream, cream, cream]));
  left.position.set(minX + wall / 2, height / 2, (minZ + maxZ) / 2);
  const right = add(new THREE.Mesh(sideGeo, [pagesSideMat, cream, cream, cream, cream, cream]));
  right.position.set(maxX - wall / 2, height / 2, (minZ + maxZ) / 2);
  const spine = add(new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, coverH, 32, 1, false, Math.PI, Math.PI), spineYellow));
  spine.scale.set(0.12, 1, 1);
  spine.position.set(minX - 0.05, coverH / 2, (minZ + maxZ) / 2);

  // Roof = page block (pages on top, a white ceiling with beams below)
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.95 });
  const roof = add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.4, D), [cream, cream, pagesMat, ceilingMat, cream, cream]));
  roof.position.set(0, height - 0.2, (minZ + maxZ) / 2);
  const beamMat = new THREE.MeshStandardMaterial({ map: wood('#b07a4a'), roughness: 0.7 });
  for (let z = minZ + 2; z < maxZ - 1; z += 2.6) {
    const beam = add(new THREE.Mesh(new THREE.BoxGeometry(W - wall * 2, 0.35, 0.3), beamMat));
    beam.position.set(0, height - 0.55, z);
  }

  // Terracotta wainscot band around the inside walls
  const wainscot = new THREE.MeshStandardMaterial({ color: 0xd9825b, roughness: 0.8 });
  const band = (w, d, x, z) => {
    const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), wainscot));
    b.position.set(x, 0.55, z);
  };
  band(0.06, D - wall * 2, minX + wall + 0.03, (minZ + maxZ) / 2);
  band(0.06, D - wall * 2, maxX - wall - 0.03, (minZ + maxZ) / 2);
  band((W - wall * 2) / 2 - door.halfWidth, 0.06, (minX + wall - door.halfWidth) / 2, maxZ - wall - 0.03);
  band((W - wall * 2) / 2 - door.halfWidth, 0.06, (maxX - wall + door.halfWidth) / 2, maxZ - wall - 0.03);

  // Floor
  const floorTex = terracottaTiles();
  floorTex.repeat.set(W / 3.2, D / 3.2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - wall * 2, D - wall * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.75 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.02, (minZ + maxZ) / 2);
  floor.receiveShadow = true;
  group.add(floor);

  // Facade details: sign, sun emblem, steps, open door leaves, ribbon
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(8, 2, 0.14),
    new THREE.MeshStandardMaterial({ map: signTexture('The Sunlit Hall', 'my love for design'), roughness: 0.7 })
  );
  sign.position.set(0, 6.0, maxZ + 0.1);
  group.add(sign);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(1.0, 40), new THREE.MeshStandardMaterial({ map: sunEmblem(), transparent: true, roughness: 0.6 }));
  sun.position.set(0, 8.0, maxZ + 0.04);
  group.add(sun);
  const doorTrim = add(new THREE.Mesh(new THREE.TorusGeometry(door.halfWidth + 0.12, 0.14, 10, 32, Math.PI), trim));
  doorTrim.position.set(0, door.height - door.halfWidth, maxZ + 0.04);
  [-1, 1].forEach((side) => {
    const post = add(new THREE.Mesh(new THREE.BoxGeometry(0.28, door.height - door.halfWidth, 0.3), trim));
    post.position.set(side * (door.halfWidth + 0.12), (door.height - door.halfWidth) / 2, maxZ + 0.04);
    // Door leaves swung wide open into the hall — come in.
    // Each leaf is hinged on its outer edge and rotated inward (−Z).
    const leafGeo = new THREE.BoxGeometry(door.halfWidth - 0.05, door.height - 0.6, 0.1);
    leafGeo.translate((-side * (door.halfWidth - 0.05)) / 2, 0, 0);
    const leaf = add(new THREE.Mesh(leafGeo, new THREE.MeshStandardMaterial({ color: 0xf2553c, roughness: 0.6 })));
    leaf.position.set(side * door.halfWidth, (door.height - 0.6) / 2, maxZ - wall - 0.05);
    leaf.rotation.y = -side * 1.25;
  });
  const steps = add(new THREE.Mesh(new THREE.BoxGeometry(5, 0.16, 1.4), trim));
  steps.position.set(0, 0.08, maxZ + 0.7);
  const ribbon = add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.4, 0.04), new THREE.MeshStandardMaterial({ color: 0x2ec4b6, roughness: 0.6 })));
  ribbon.position.set(5.6, height - 1.3, maxZ + 0.03);

  // Balustrades in the arches, looking out to sea
  const balMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ea, roughness: 0.5 });
  arches.forEach((x) => {
    add(new THREE.Mesh(new THREE.BoxGeometry(archHalfWidth * 2, 0.12, 0.4), balMat)).position.set(x, 1.05, minZ + 0.25);
    for (let bx = x - archHalfWidth + 0.2; bx < x + archHalfWidth; bx += 0.32) {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.0, 10), balMat)).position.set(bx, 0.5, minZ + 0.25);
    }
  });

  // Painted shutters filling each arch (the horizon puzzle)
  const shutters = arches.map((x, i) => {
    const shape = new THREE.Shape(archShape(0, archHalfWidth - 0.02, archHeight - 0.02).getPoints(40));
    const geo = new THREE.ShapeGeometry(shape, 24);
    // Map UVs so the painting spans the arch's bounding box
    const pos = geo.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let k = 0; k < pos.count; k++) {
      uv[k * 2] = (pos.getX(k) + archHalfWidth) / (archHalfWidth * 2);
      uv[k * 2 + 1] = pos.getY(k) / archHeight;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const tex = seaPainting();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide }));
    mesh.position.set(x, 0.02, minZ + wall / 2 + 0.05);
    mesh.castShadow = true;
    mesh.name = `shutter-${i}`;
    group.add(mesh);
    return { mesh, tex, x };
  });

  // Rose window above the middle arch
  const rose = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), new THREE.MeshStandardMaterial({ map: roseWindowTexture(), roughness: 0.6 }));
  rose.position.set(0, 7.35, minZ + wall + 0.03);
  group.add(rose);

  // Glass pieces lying around the room
  const glassGeos = {
    triangle: new THREE.CylinderGeometry(0.24, 0.24, 0.08, 3),
    circle: new THREE.CylinderGeometry(0.2, 0.2, 0.08, 28),
    diamond: new THREE.CylinderGeometry(0.24, 0.24, 0.08, 4),
  };
  const glassHomes = {
    triangle: new THREE.Vector3(-6.2, 0.07, -62.2),
    circle: new THREE.Vector3(6.2, 0.07, -72.6),
    diamond: new THREE.Vector3(-7.4, 0.07, -71.2),
  };
  const glass = Object.fromEntries(
    Object.entries(glassGeos).map(([kind, geo]) => {
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshPhysicalMaterial({
          color: GLASS_COLORS[kind],
          roughness: 0.15,
          metalness: 0,
          transmission: 0,
          emissive: GLASS_COLORS[kind],
          emissiveIntensity: 0.35,
          clearcoat: 1,
        })
      );
      mesh.position.copy(glassHomes[kind]);
      mesh.castShadow = true;
      mesh.name = `glass-${kind}`;
      group.add(mesh);
      return [kind, { mesh, home: glassHomes[kind].clone() }];
    })
  );

  // Desk with sketchbook, pencil cup and the designer's ruler
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x2ec4b6, roughness: 0.5 });
  const desk = new THREE.Group();
  desk.position.set(0, 0, -66);
  group.add(desk);
  add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.4), deskMat), desk).position.y = 0.92;
  [[-1.45, -0.55], [1.45, -0.55], [-1.45, 0.55], [1.45, 0.55]].forEach(([x, z]) => {
    add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), deskMat), desk).position.set(x, 0.45, z);
  });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.9 });
  add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.7), pageMat), desk).position.set(-0.5, 1.0, 0.05);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.7), pageMat), desk).position.set(0.02, 1.0, 0.05);
  const cup = add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0xf59ac0 })), desk);
  cup.position.set(1.1, 1.08, -0.3);
  ['#f2553c', '#4f8be6', '#8ccf4d'].forEach((c, i) => {
    const pencil = add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), new THREE.MeshStandardMaterial({ color: c })), desk);
    pencil.position.set(1.08 + i * 0.03, 1.22, -0.3 + (i - 1) * 0.03);
    pencil.rotation.z = (i - 1) * 0.2;
  });
  const ruler = new THREE.Group();
  const rulerMat = new THREE.MeshStandardMaterial({ color: 0xffc93c, roughness: 0.5 });
  add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.12), rulerMat), ruler);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.42), rulerMat), ruler).position.set(0.5, 0.01, 0);
  ruler.position.set(0.55, 1.0, 0.3);
  ruler.rotation.y = 0.2;
  ruler.name = 'ruler';
  desk.add(ruler);

  // The pencil sketch (left wall) and its outline (right wall)
  const frame = new THREE.Group();
  frame.name = 'sketch-frame';
  add(new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.5, 0.1), new THREE.MeshStandardMaterial({ color: 0xf4b02a, roughness: 0.5 })), frame);
  const sketch = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.15), new THREE.MeshStandardMaterial({ map: sketchTexture(), roughness: 0.9 }));
  sketch.position.z = 0.056;
  frame.add(sketch);
  const frameHome = { position: new THREE.Vector3(minX + wall + 0.07, 2.8, -66), rotationY: Math.PI / 2 };
  frame.position.copy(frameHome.position);
  frame.rotation.y = frameHome.rotationY;
  group.add(frame);

  const outline = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 2.5),
    new THREE.MeshStandardMaterial({ map: chalkOutline(), transparent: true, roughness: 1, depthWrite: false })
  );
  outline.position.set(maxX - wall - 0.02, 2.8, -66);
  outline.rotation.y = -Math.PI / 2;
  outline.name = 'chalk-outline';
  group.add(outline);

  // The real staircase the sketch becomes (hidden until then)
  const stairs = new THREE.Group();
  stairs.name = 'real-stairs';
  stairs.visible = false;
  const stepMats = [new THREE.MeshStandardMaterial({ color: 0xf2553c, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: 0xffc93c, roughness: 0.6 })];
  for (let i = 0; i < 12; i++) {
    const step = add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32 * (i + 1), 0.55), stepMats[i % 2]), stairs);
    step.position.set(maxX - wall - 0.8, (0.32 * (i + 1)) / 2, -61.2 - i * 0.55);
  }
  const landing = add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 1.6), stepMats[1]), stairs);
  landing.position.set(maxX - wall - 0.8, 3.84 - 0.1, -68.6);
  const upDoor = add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 1.3), new THREE.MeshStandardMaterial({ color: 0x7b6cf6, roughness: 0.6 })), stairs);
  upDoor.position.set(maxX - wall - 0.04, 3.84 + 1.2, -68.6);
  const upSign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: signTexture('Curiosity Tower ↑', '', { h: 200, w: 800 }) }));
  upSign.position.set(maxX - wall - 0.1, 3.84 + 2.7, -68.6);
  upSign.rotation.y = -Math.PI / 2;
  stairs.add(upSign);
  group.add(stairs);

  // Designer's grid (hidden until the ruler is picked up) and its three marks
  const grid = new THREE.Group();
  grid.name = 'designer-grid';
  grid.visible = false;
  const gridMat = new THREE.LineBasicMaterial({ color: 0x2f5ea8, transparent: true, opacity: 0.55 });
  const pts = [];
  const step = 1;
  for (let x = minX + wall; x <= maxX - wall + 0.01; x += step) pts.push(x, 0.04, minZ + wall, x, 0.04, maxZ - wall);
  for (let z = minZ + wall; z <= maxZ - wall + 0.01; z += step) pts.push(minX + wall, 0.04, z, maxX - wall, 0.04, z);
  for (let y = 0; y <= height; y += step) {
    pts.push(minX + wall + 0.03, y, minZ + wall, minX + wall + 0.03, y, maxZ - wall);
    pts.push(maxX - wall - 0.03, y, minZ + wall, maxX - wall - 0.03, y, maxZ - wall);
  }
  for (let z = minZ + wall; z <= maxZ - wall + 0.01; z += step) {
    pts.push(minX + wall + 0.03, 0, z, minX + wall + 0.03, height, z);
    pts.push(maxX - wall - 0.03, 0, z, maxX - wall - 0.03, height, z);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  grid.add(new THREE.LineSegments(gridGeo, gridMat));
  const markTex = spiralMark();
  const markSpots = [
    { id: 'mark-wall', pos: [minX + wall + 0.05, 6, -61], rotY: Math.PI / 2, rotX: 0 },
    { id: 'mark-ceiling', pos: [3, height - 0.75, -71], rotY: 0, rotX: Math.PI / 2 },
    { id: 'mark-floor', pos: [5, 0.06, -63], rotY: 0, rotX: -Math.PI / 2 },
  ];
  const marks = markSpots.map((s) => {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), new THREE.MeshBasicMaterial({ map: markTex, transparent: true, side: THREE.DoubleSide }));
    mesh.position.set(...s.pos);
    mesh.rotation.set(s.rotX, s.rotY, 0);
    mesh.name = s.id;
    grid.add(mesh);
    return mesh;
  });
  group.add(grid);

  // Plants and soft interior light
  [[-7.6, -59.6, '#f2553c'], [7.6, -59.6, '#7b6cf6'], [-7.6, -74.6, '#2ec4b6']].forEach(([x, z, c]) => {
    const p = plantInPot(c);
    p.position.set(x, 0, z);
    group.add(p);
  });
  [-62, -70].forEach((z) => {
    const lamp = new THREE.PointLight(0xffe2b0, 22, 16, 1.6);
    lamp.position.set(0, 6.8, z);
    group.add(lamp);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.4, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xffc93c, side: THREE.DoubleSide, emissive: 0xffc93c, emissiveIntensity: 0.4 }));
    shade.position.set(0, 7.2, z);
    group.add(shade);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.2), new THREE.MeshStandardMaterial({ color: 0x1f1a2e }));
    cord.position.set(0, 7.95, z);
    group.add(cord);
  });

  // Little Mitra, waiting near the door
  const mitra = makePerson({ shirt: '#f4b02a', ponytail: true });
  mitra.position.set(-3, 0.02, -61.6);
  mitra.rotation.y = 0.5;
  mitra.name = 'little-mitra';
  group.add(mitra);

  return {
    group,
    shutters,
    rose,
    glass,
    ruler,
    frame,
    frameHome,
    outline,
    stairs,
    grid,
    marks,
    mitra,
    desk,
    /** Extra collision rectangles for furniture inside the hall. */
    colliders: [
      { minX: -1.7, maxX: 1.7, minZ: -66.8, maxZ: -65.2 },
      { minX: -3.3, maxX: -2.7, minZ: -61.9, maxZ: -61.3 },
    ],
    stairsCollider: { minX: maxX - wall - 1.6, maxX: maxX - wall, minZ: -69.4, maxZ: -60.9, disabled: true },
  };
}
