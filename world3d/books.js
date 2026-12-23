/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · BOOK-BUILDINGS
 * ==============================================================================
 * Each building is a giant standing book: a cloth cover facing the street
 * (with real windows, shutters, a door, an awning and a painted sign), a
 * rounded spine with its title, page blocks on top and on the fore-edge, and
 * a ribbon bookmark hanging over the cover.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { bookCloth, pageEdges, wood, signTexture } from './textures.js';
import { facingYaw, BOOK_DOOR } from './layout.js';

const COVER = 0.35;
const FLOOR_H = 3.2;
const GROUND_H = 5.2;

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3(1, 1, 1);
const _p = new THREE.Vector3();

// Shared resources across every book
const shared = {
  glass: new THREE.MeshStandardMaterial({ color: 0x24465f, roughness: 0.06, metalness: 0.65, envMapIntensity: 1.4 }),
  // Someone is home: warm lamplight behind some of the panes
  litGlass: new THREE.MeshStandardMaterial({ color: 0x5a3a1c, emissive: 0xffb45e, emissiveIntensity: 1.1, roughness: 0.2 }),
  frame: new THREE.MeshStandardMaterial({ color: 0xfaf5ea, roughness: 0.6 }),
  doorWood: null,
  windowFrameGeo: new THREE.BoxGeometry(1.5, 2.0, 0.14),
  glassGeo: new THREE.BoxGeometry(1.22, 1.72, 0.05),
  sillGeo: new THREE.BoxGeometry(1.75, 0.12, 0.3),
  shutterGeo: new THREE.BoxGeometry(0.62, 1.9, 0.06),
  bulbGeo: new THREE.SphereGeometry(0.075, 8, 6),
  bulb: new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc46b, emissiveIntensity: 2.2, roughness: 0.4 }),
};

/**
 * Fairy lights swagged across a cover in scallops, like a bookshop street
 * at dusk. Returns bulb positions (local to the book) for one instanced mesh.
 */
function fairyLightPoints(W, ys) {
  const pts = [];
  const scallops = Math.max(2, Math.round(W / 2.6));
  const span = W / scallops;
  ys.forEach((y) => {
    for (let k = 0; k < scallops; k++) {
      const x0 = -W / 2 + k * span;
      const bulbs = Math.max(5, Math.round(span / 0.36));
      for (let j = 0; j < bulbs; j++) {
        const u = j / bulbs;
        pts.push(new THREE.Vector3(x0 + u * span, y - Math.sin(u * Math.PI) * 0.45, 0.32));
      }
    }
  });
  return pts;
}

function verticalPages() {
  const tex = pageEdges();
  tex.center.set(0.5, 0.5);
  tex.rotation = Math.PI / 2;
  return tex;
}

function stripeTexture(a, b) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 8;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? a : b;
    ctx.fillRect(i * 16, 0, 16, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/**
 * Sun-faded cloth: the town's crayon colours, softened toward warm stone the
 * way painted plaster fades by the sea (and in the reference painting).
 */
function weathered(hex) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s * 0.62, THREE.MathUtils.lerp(hsl.l, 0.62, 0.25));
  return '#' + c.lerp(new THREE.Color('#a89c8a'), 0.12).getHexString();
}

function spineTitle(text, color) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 128, 1024);
  ctx.save();
  ctx.translate(64, 512);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#fff8e8';
  ctx.font = '700 72px Fredoka, "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), 0, 0);
  ctx.restore();
  ctx.fillStyle = '#ffc93c';
  ctx.fillRect(0, 60, 128, 14);
  ctx.fillRect(0, 950, 128, 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Vertical shop sign: stacked letters ringed with bulbs, like an old bookshop. */
function bladeTexture(word, bg) {
  const letters = [...word];
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 120 * letters.length + 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#fff8e8';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);
  ctx.fillStyle = '#ffd98a';
  for (let y = 30; y < c.height - 20; y += 26) {
    [6, c.width - 6].forEach((x) => {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.fillStyle = '#fff8e8';
  ctx.font = '700 96px Fredoka, "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  letters.forEach((ch, i) => ctx.fillText(ch, c.width / 2, 40 + 120 * i + 62));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function shade(hex, f) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return c;
}

/**
 * Builds one book. Local frame: cover faces +Z at z = 0, body runs to z = −D,
 * x ∈ [−W/2, W/2], spine on −X.
 */
function buildBook(b, info) {
  const { W, D, H } = b;
  const color = weathered(b.color);
  const spine = weathered(b.spine);
  const group = new THREE.Group();
  group.name = `book:${b.id}`;
  group.position.set(b.anchor.x, 0, b.anchor.z);
  group.rotation.y = facingYaw(b.front);

  const coverMat = new THREE.MeshStandardMaterial({ map: bookCloth(color), roughness: 0.88 });
  const spineMat = new THREE.MeshStandardMaterial({ map: bookCloth(spine), roughness: 0.85 });
  const pagesTop = pageEdges();
  pagesTop.repeat.set(1, D * 1.5);
  const pagesSide = verticalPages();
  pagesSide.repeat.set(1, D * 1.5);
  const topMat = new THREE.MeshStandardMaterial({ map: pagesTop, roughness: 0.95 });
  const sideMat = new THREE.MeshStandardMaterial({ map: pagesSide, roughness: 0.95 });

  const add = (mesh, cast = true) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Covers (slightly taller than the page block, like a real book)
  const coverH = H + 0.4;
  if (info.hollow) {
    // A walk-in book: the front cover has a real doorway cut through it
    const half = (W + 0.3) / 2;
    const dw = BOOK_DOOR.halfWidth;
    const shape = new THREE.Shape();
    shape.moveTo(-half, 0);
    shape.lineTo(-dw, 0);
    shape.lineTo(-dw, BOOK_DOOR.height);
    shape.lineTo(dw, BOOK_DOOR.height);
    shape.lineTo(dw, 0);
    shape.lineTo(half, 0);
    shape.lineTo(half, coverH);
    shape.lineTo(-half, coverH);
    shape.lineTo(-half, 0);
    // Extruded faces use metres as UVs, so scale the cloth to match the box covers
    const cloth = bookCloth(color);
    cloth.repeat.set(1 / (W + 0.3), 1 / coverH);
    const frontMat = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.88 });
    const front = add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: COVER, bevelEnabled: false }), frontMat));
    front.position.z = -COVER;
  } else {
    const front = add(new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, coverH, COVER), coverMat));
    front.position.set(0, coverH / 2, -COVER / 2);
  }
  const back = add(new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, coverH, COVER), coverMat));
  back.position.set(0, coverH / 2, -D + COVER / 2);

  // Page block between the covers (just its outer pages when the book is hollow)
  if (info.hollow) {
    const top = add(new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.4, D - COVER * 2), topMat));
    top.position.set(0.05, H - 0.2, -D / 2);
    [-1, 1].forEach((side) => {
      const wall = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, H, D - COVER * 2), sideMat));
      wall.position.set(side * (W / 2 - 0.15), H / 2, -D / 2);
    });
  } else {
    const pages = add(
      new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, H, D - COVER * 2), [sideMat, sideMat, topMat, topMat, topMat, topMat])
    );
    pages.position.set(0.05, H / 2, -D / 2);
  }

  // Rounded spine on −X with the building's title running up it
  const spineMesh = add(
    new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, coverH, 28, 1, false, Math.PI, Math.PI), spineMat)
  );
  spineMesh.scale.set(0.16, 1, 1);
  spineMesh.position.set(-W / 2 - 0.15, coverH / 2, -D / 2);
  const title = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(D * 0.36, 2.2), Math.min(coverH * 0.8, 16)),
    new THREE.MeshStandardMaterial({ map: spineTitle(info.name, shade(spine, 1).getStyle()), roughness: 0.8 })
  );
  title.position.set(-W / 2 - 0.15 - (D / 2) * 0.16 - 0.03, coverH * 0.5, -D / 2);
  title.rotation.y = -Math.PI / 2;
  group.add(title);

  // Ribbon bookmark hanging over the cover
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf2553c, roughness: 0.6, side: THREE.DoubleSide });
  const ribbon = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.2, 0.03), ribbonMat), false);
  ribbon.position.set(W * 0.3, H - 1.2, 0.03);
  const ribbonTop = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 1.2), ribbonMat), false);
  ribbonTop.position.set(W * 0.3, H + 0.42, -0.55);

  // Windows on the upper floors, with shutters and sills
  const cols = Math.max(1, Math.floor((W - 1.6) / 2.7));
  const rows = Math.max(0, Math.floor((H - GROUND_H - 0.6) / FLOOR_H));
  const n = cols * rows;
  if (n > 0) {
    const frames = new THREE.InstancedMesh(shared.windowFrameGeo, shared.frame, n);
    // A stable pseudo-random pick of which rooms have their lamps on
    const lit = Array.from({ length: n }, (_, k) => (Math.sin((k + 1) * 12.9898 + W * 78.233 + H) * 43758.5453) % 1);
    const isLit = lit.map((v) => Math.abs(v) < 0.38);
    const litCount = isLit.filter(Boolean).length;
    const glass = new THREE.InstancedMesh(shared.glassGeo, shared.glass, Math.max(1, n - litCount));
    glass.count = n - litCount;
    const litGlass = new THREE.InstancedMesh(shared.glassGeo, shared.litGlass, Math.max(1, litCount));
    litGlass.count = litCount;
    let gi = 0;
    let li = 0;
    const sills = new THREE.InstancedMesh(shared.sillGeo, shared.frame, n);
    const shutterMat = new THREE.MeshStandardMaterial({ color: info.shutter, roughness: 0.7 });
    const shutters = new THREE.InstancedMesh(shared.shutterGeo, shutterMat, n * 2);
    const span = (cols - 1) * 2.7;
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = -span / 2 + c * 2.7;
        const y = GROUND_H + 1.1 + r * FLOOR_H;
        _m.compose(_p.set(x, y, 0.07), _q.identity(), _s.set(1, 1, 1));
        frames.setMatrixAt(i, _m);
        _m.compose(_p.set(x, y, 0.12), _q, _s);
        if (isLit[i]) litGlass.setMatrixAt(li++, _m);
        else glass.setMatrixAt(gi++, _m);
        _m.compose(_p.set(x, y - 1.05, 0.18), _q, _s);
        sills.setMatrixAt(i, _m);
        // Shutters open flat against the wall either side
        _m.compose(_p.set(x - 1.08, y, 0.06), _q, _s);
        shutters.setMatrixAt(i * 2, _m);
        _m.compose(_p.set(x + 1.08, y, 0.06), _q, _s);
        shutters.setMatrixAt(i * 2 + 1, _m);
        i++;
      }
    }
    [frames, glass, litGlass, sills, shutters].forEach((mesh) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    });
  }

  // Strings of lights under every floor line and just below the top
  const lightYs = [];
  for (let r = 1; r < rows; r++) lightYs.push(GROUND_H + r * FLOOR_H - 0.15);
  lightYs.push(H - 0.3);
  const bulbPts = fairyLightPoints(W, lightYs);
  const bulbs = new THREE.InstancedMesh(shared.bulbGeo, shared.bulb, bulbPts.length);
  bulbPts.forEach((pt, k) => bulbs.setMatrixAt(k, _m.compose(pt, _q.identity(), _s.set(1, 1, 1))));
  group.add(bulbs);

  // Stone plinth grounding the cover on the pavement
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x8a7f6e, roughness: 0.9 });
  if (info.hollow) {
    // Leave the doorway clear
    const pw = (W + 0.5) / 2 - BOOK_DOOR.halfWidth - 0.2;
    [-1, 1].forEach((side) => {
      const part = add(new THREE.Mesh(new THREE.BoxGeometry(pw, 0.7, 0.16), plinthMat));
      part.position.set(side * (BOOK_DOOR.halfWidth + 0.2 + pw / 2), 0.35, 0.06);
    });
  } else {
    const plinth = add(new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.7, 0.16), plinthMat));
    plinth.position.set(0, 0.35, 0.06);
  }

  // Ground floor: door, step, awning, painted sign
  if (!shared.doorWood) shared.doorWood = new THREE.MeshStandardMaterial({ map: wood('#8a5a34'), roughness: 0.7 });
  if (info.hollow) {
    // Open doorway: a frame around the hole and the door swung inward
    const dw = BOOK_DOOR.halfWidth;
    [-1, 1].forEach((side) => {
      const jamb = add(new THREE.Mesh(new THREE.BoxGeometry(0.2, BOOK_DOOR.height + 0.2, 0.5), shared.frame));
      jamb.position.set(side * (dw + 0.1), (BOOK_DOOR.height + 0.2) / 2, -0.1);
    });
    const lintel = add(new THREE.Mesh(new THREE.BoxGeometry(dw * 2 + 0.4, 0.22, 0.5), shared.frame));
    lintel.position.set(0, BOOK_DOOR.height + 0.11, -0.1);
    const door = add(new THREE.Mesh(new THREE.BoxGeometry(dw * 2 - 0.05, BOOK_DOOR.height - 0.05, 0.08), shared.doorWood));
    door.position.set(-dw - 0.02, BOOK_DOOR.height / 2, -COVER - dw);
    door.rotation.y = Math.PI / 2;
  } else {
    const doorFrame = add(new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.3, 0.22), shared.frame));
    doorFrame.position.set(0, 1.65, 0.05);
    const door = add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.95, 0.1), shared.doorWood));
    door.position.set(0, 1.48, 0.17);
    const knob = add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.3 })), false);
    knob.position.set(0.6, 1.4, 0.26);
  }
  const step = add(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.7), shared.frame));
  step.position.set(0, 0.08, 0.35);

  // Shop windows either side of the door on wide books
  if (W >= 12) {
    [-1, 1].forEach((side) => {
      const sx = side * (W / 4 + 0.6);
      const f = add(new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.5, 0.16), shared.frame));
      f.position.set(sx, 1.85, 0.06);
      const g = add(new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.2, 0.05), shared.glass));
      g.position.set(sx, 1.85, 0.13);
    });
  }

  const awningTex = stripeTexture(color, '#fff8e8');
  awningTex.repeat.set(2, 1);
  const awning = add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.4), new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.9 })));
  awning.position.set(0, 3.55, 0.65);
  awning.rotation.x = 0.32;

  const signW = Math.min(W * 0.8, 9);
  const sign = add(
    new THREE.Mesh(
      new THREE.BoxGeometry(signW, signW / 4, 0.12),
      new THREE.MeshStandardMaterial({ map: signTexture(info.name, info.part), roughness: 0.7 })
    ),
    false
  );
  sign.position.set(0, 4.2 + signW / 8 - 0.4, 0.1);

  // Glowing blade sign sticking out from the cover, readable down the street
  if (info.sign) {
    const len = [...info.sign].length;
    const h = Math.min(0.75 * len + 0.5, H - 4.4);
    const w = h / ((120 * len + 80) / 160);
    const tex = bladeTexture(info.sign, info.signColor);
    const face = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.6 });
    const edge = new THREE.MeshStandardMaterial({ color: 0x1f1a2e, roughness: 0.5 });
    const blade = add(new THREE.Mesh(new THREE.BoxGeometry(0.14, h, w), [face, face, edge, edge, edge, edge]), false);
    blade.position.set(W / 2 - 0.5, 3.9 + h / 2, 0.35 + w / 2);
    const arm = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, w + 0.4), edge), false);
    arm.position.set(W / 2 - 0.5, 3.95 + h, 0.2 + w / 2);
  }

  // "Soon" plaque on doors that are still closed
  if (info.plaque) {
    const plaque = add(
      new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.45, 0.04),
        new THREE.MeshStandardMaterial({ map: signTexture(info.plaque, '', { bg: '#ffc93c', h: 256, w: 680 }), roughness: 0.7 })
      ),
      false
    );
    plaque.position.set(0, 2.1, 0.24);
    plaque.rotation.z = -0.06;
  }

  return group;
}

const SIGN_COLORS = ['#c8321f', '#1f6f63', '#2f3f8f', '#8a2e5e'];
const SHUTTERS = ['#2f8f83', '#2f63b5', '#e8553e', '#5a9a35', '#7262d9'];

/**
 * @param {THREE.Scene} scene
 * @param {object[]} books from layout.BOOKS
 * @param {{id:string,name:string,part:string,open:boolean}[]} mind from data/mind.js
 */
export function buildBooks(scene, books, mind) {
  const byId = Object.fromEntries(mind.map((m) => [m.id, m]));
  return books.map((b, i) => {
    const m = byId[b.id];
    const info = {
      name: m ? m.name : b.name,
      part: m ? m.part : b.part,
      plaque: m && !m.open ? 'soon' : b.mind ? '' : 'closed',
      shutter: SHUTTERS[i % SHUTTERS.length],
      sign: m ? m.sign : b.sign,
      hollow: Boolean(b.hollow && m && m.open),
      signColor: SIGN_COLORS[i % SIGN_COLORS.length],
    };
    const group = buildBook(b, info);
    scene.add(group);
    // World position just outside the door, for interactions
    const door = new THREE.Vector3(0, 1.5, 0.4).applyEuler(group.rotation).add(group.position);
    return { id: b.id, group, door, name: info.name, part: info.part, isMind: Boolean(m), open: Boolean(m && m.open), hollow: info.hollow, layout: b, W: b.W, D: b.D, H: b.H };
  });
}
