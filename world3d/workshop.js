/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE NIGHT WORKSHOP (interior)
 * ==============================================================================
 * Step through the green book's door and it is always a little past midnight:
 * a starry ceiling, a big screen full of code with a failing test bar, a
 * circuit board with three levers, a shelf of numbered blocks waiting to be
 * sorted, a jar by the door — and a glowing bug that won't sit still.
 *
 * Built in the book's own local frame (cover at z = 0, room toward −Z,
 * spine on −X) so it moves with the building.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { wood } from './textures.js';
import { makePerson } from './hall.js';
import { BOOK_DOOR, insideBook } from './layout.js';

// Room interior (book-local): x across the cover, z into the book
export const ROOM = { minX: -5.68, maxX: 5.68, minZ: -8.62, maxZ: -0.37, height: 10.55 };

export const SORT_START = [3, 1, 5, 2, 4];
const BLOCK_COLORS = ['#f2553c', '#ffc93c', '#8ccf4d', '#2ec4b6', '#9b8cf7'];

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { texture: t, ctx, canvas: c, redraw: (fn) => (fn(ctx, w, h), (t.needsUpdate = true)) };
}

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Night sky for the ceiling: stars, a crescent moon, a curly-brace constellation. */
function drawSky(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0d1230');
  g.addColorStop(1, '#1d1850');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const rand = seeded(11);
  for (let i = 0; i < 420; i++) {
    const r = rand() < 0.08 ? 2.4 : 1 + rand();
    ctx.fillStyle = `rgba(255,${235 + rand() * 20},${200 + rand() * 55},${0.5 + rand() * 0.5})`;
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(w * 0.78, h * 0.3, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#121640';
  ctx.beginPath();
  ctx.arc(w * 0.78 + 20, h * 0.3 - 12, 42, 0, Math.PI * 2);
  ctx.fill();
  // { } traced in stars
  ctx.strokeStyle = 'rgba(160,200,255,0.45)';
  ctx.lineWidth = 2;
  ctx.font = '700 150px "Fira Code", Consolas, monospace';
  ctx.strokeText('{ }', w * 0.2, h * 0.62);
}

/** Blueprint wallpaper: deep blue with a faint grid. */
function drawWall(ctx, w, h) {
  ctx.fillStyle = '#1e2548';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(140,170,255,0.12)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

const CODE = [
  [['#7b8cff', '// night-workshop/ship.js']],
  [['#ff7ab6', 'import '], ['#e8ecff', '{ idea } '], ['#ff7ab6', 'from '], ['#ffc93c', "'./sketchbook'"], ['#e8ecff', ';']],
  [],
  [['#ff7ab6', 'export function '], ['#5ee0d0', 'build'], ['#e8ecff', '(idea) {']],
  [['#e8ecff', '  '], ['#ff7ab6', 'const '], ['#e8ecff', 'steps = idea.'], ['#5ee0d0', 'split'], ['#e8ecff', '('], ['#ffc93c', "'small'"], ['#e8ecff', ');']],
  [['#e8ecff', '  '], ['#ff7ab6', 'for '], ['#e8ecff', '('], ['#ff7ab6', 'const '], ['#e8ecff', 'step '], ['#ff7ab6', 'of '], ['#e8ecff', 'steps) '], ['#5ee0d0', 'test'], ['#e8ecff', '(step);']],
  [['#e8ecff', '  '], ['#ff7ab6', 'return '], ['#5ee0d0', 'ship'], ['#e8ecff', '(steps);']],
  [['#e8ecff', '}']],
];

/**
 * @param {{ group: THREE.Group, layout: object }} book  the hollow book from buildBooks
 * @param {{ failing: (left:number)=>string, passing: string, neon: string }} words
 */
export function buildWorkshop(book, words) {
  const root = new THREE.Group();
  root.name = 'night-workshop:interior';
  book.group.add(root);
  const { minX, maxX, minZ, maxZ, height } = ROOM;
  const W = maxX - minX;
  const D = maxZ - minZ;
  const cz = (minZ + maxZ) / 2;

  const add = (mesh, parent = root, cast = true) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });

  // --- Shell: blueprint walls, wooden floor, starry ceiling ----------------------------
  const wallTex = canvasTexture(256, 256, drawWall).texture;
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(4, 4);
  const wallMat = std({ map: wallTex, roughness: 0.92, envMapIntensity: 0.35 });

  const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  const back = add(plane(W, height, wallMat), root, false);
  back.position.set(0, height / 2, minZ);
  const left = add(plane(D, height, wallMat), root, false);
  left.rotation.y = Math.PI / 2;
  left.position.set(minX, height / 2, cz);
  const right = add(plane(D, height, wallMat), root, false);
  right.rotation.y = -Math.PI / 2;
  right.position.set(maxX, height / 2, cz);
  // Front wall (inside of the cover) with the doorway left open
  const fs = new THREE.Shape();
  const dw = BOOK_DOOR.halfWidth;
  fs.moveTo(-W / 2, 0);
  fs.lineTo(-dw - 0.2, 0);
  fs.lineTo(-dw - 0.2, BOOK_DOOR.height + 0.2);
  fs.lineTo(dw + 0.2, BOOK_DOOR.height + 0.2);
  fs.lineTo(dw + 0.2, 0);
  fs.lineTo(W / 2, 0);
  fs.lineTo(W / 2, height);
  fs.lineTo(-W / 2, height);
  fs.lineTo(-W / 2, 0);
  const frontGeo = new THREE.ShapeGeometry(fs);
  // ShapeGeometry UVs are metres; match the other walls' tiling
  const uv = frontGeo.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / W, uv.getY(k) / height);
  const front = add(new THREE.Mesh(frontGeo, wallMat), root, false);
  front.rotation.y = Math.PI;
  front.position.z = maxZ;

  const floorTex = wood('#5a3e2a');
  floorTex.repeat.set(4, 3);
  const floor = add(plane(W, D, std({ map: floorTex, roughness: 0.7 })), root, false);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.012, cz);

  const sky = canvasTexture(1024, 768, drawSky).texture;
  const ceiling = add(plane(W, D, new THREE.MeshBasicMaterial({ map: sky })), root, false);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, height - 0.05, cz);

  // Fairy lights scalloped around the walls
  const bulbPts = [];
  const scallop = (from, to, y) => {
    const n = Math.round(from.distanceTo(to) / 0.4);
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const p = from.clone().lerp(to, t);
      p.y = y - Math.sin(((t * from.distanceTo(to)) / 2.2) * Math.PI) ** 2 * 0.4;
      bulbPts.push(p);
    }
  };
  const inset = 0.08;
  scallop(new THREE.Vector3(minX + inset, 0, minZ + inset), new THREE.Vector3(maxX - inset, 0, minZ + inset), 5.6);
  scallop(new THREE.Vector3(minX + inset, 0, maxZ - inset), new THREE.Vector3(minX + inset, 0, minZ + inset), 5.6);
  scallop(new THREE.Vector3(maxX - inset, 0, minZ + inset), new THREE.Vector3(maxX - inset, 0, maxZ - inset), 5.6);
  const bulbMat = std({ color: 0xfff1c8, emissive: 0xffc46b, emissiveIntensity: 2.4 });
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), bulbMat, bulbPts.length);
  const m4 = new THREE.Matrix4();
  bulbPts.forEach((p, k) => bulbs.setMatrixAt(k, m4.makeTranslation(p.x, p.y, p.z)));
  root.add(bulbs);

  // --- Back wall: the big screen, a neon sign, the desk -------------------------------
  const screenY = 3.1;
  const frameMat = std({ color: 0x15172a, roughness: 0.4, metalness: 0.3 });
  const monitor = add(new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.75, 0.18), frameMat));
  monitor.position.set(0, screenY, minZ + 0.09);
  const screen = canvasTexture(1024, 600, () => {});
  const screenMesh = add(plane(4.2, 2.46, new THREE.MeshBasicMaterial({ map: screen.texture })), root, false);
  screenMesh.position.set(0, screenY, minZ + 0.19);

  function drawScreen(left) {
    screen.redraw((ctx, w, h) => {
      ctx.fillStyle = '#0f1226';
      ctx.fillRect(0, 0, w, h);
      ctx.font = '30px "Fira Code", Consolas, "Courier New", monospace';
      ctx.textBaseline = 'top';
      CODE.forEach((line, i) => {
        let x = 40;
        ctx.fillStyle = '#4b5280';
        ctx.fillText(String(i + 1).padStart(2, ' '), 0 + 4, 34 + i * 46);
        line.forEach(([color, text]) => {
          ctx.fillStyle = color;
          ctx.fillText(text, x + 30, 34 + i * 46);
          x += ctx.measureText(text).width;
        });
      });
      const ok = left === 0;
      ctx.fillStyle = ok ? '#1f9d55' : '#c8321f';
      ctx.fillRect(0, h - 110, w, 110);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 46px Fredoka, "Trebuchet MS", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${ok ? '✓' : '✗'}  ${ok ? words.passing : words.failing(left)}`, 40, h - 55);
    });
  }

  const neon = canvasTexture(1024, 200, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = '700 120px "Fira Code", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ff7ab6';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffd1e8';
    ctx.fillText(words.neon, w / 2, h / 2);
  });
  const neonMesh = add(plane(4.6, 0.9, new THREE.MeshBasicMaterial({ map: neon.texture, transparent: true, depthWrite: false })), root, false);
  neonMesh.position.set(0, screenY + 2.1, minZ + 0.05);

  const deskMat = std({ map: wood('#8a5a34'), roughness: 0.6 });
  const desk = add(new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 1.25), deskMat));
  desk.position.set(0, 0.95, minZ + 0.75);
  [-2.55, 2.55].forEach((x) => {
    const leg = add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 1.1), deskMat));
    leg.position.set(x, 0.46, minZ + 0.75);
  });
  const keyboard = add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.36), std({ color: 0x2b2f4a })));
  keyboard.position.set(-0.2, 1.01, minZ + 1.05);
  const mug = add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.18, 16), std({ color: 0xf2553c })));
  mug.position.set(1.5, 1.08, minZ + 0.95);
  const lampStem = add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6), frameMat));
  lampStem.position.set(-2.1, 1.28, minZ + 0.6);
  const lampHead = add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), std({ color: 0xfff1c8, emissive: 0xffc46b, emissiveIntensity: 2 })), root, false);
  lampHead.position.set(-2.1, 1.62, minZ + 0.72);
  const chair = add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.6), std({ color: 0x7262d9 })));
  chair.position.set(-0.2, 0.55, minZ + 1.9);
  // A low backrest, so it never hides the desk from someone walking up to it
  const chairBack = add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.07), std({ color: 0x7262d9 })));
  chairBack.position.set(-0.2, 0.82, minZ + 2.2);
  chairBack.rotation.x = 0.12;
  const chairLeg = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5), frameMat));
  chairLeg.position.set(-0.2, 0.27, minZ + 1.9);

  // Little Mitra in a night-shift hoodie
  const mitra = makePerson({ shirt: '#7262d9', pants: '#2b2f4a', ponytail: true });
  mitra.position.set(3.7, 0, minZ + 1.4);
  root.add(mitra);

  // --- Left wall: the circuit board, its lamp and three levers --------------------------
  const boardZ = -4.4;
  const board = canvasTexture(960, 600, () => {});
  const boardMesh = add(plane(4.8, 3.0, std({ map: board.texture, emissiveMap: board.texture, emissive: 0xffffff, emissiveIntensity: 0.25 })), root, false);
  boardMesh.rotation.y = Math.PI / 2;
  boardMesh.position.set(minX + 0.03, 3.1, boardZ);

  const LEVER_Z = [-2.75, -4.25, -5.75]; // A, B, C (left to right as you face the board)
  const levers = LEVER_Z.map((z, i) => {
    const base = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.55), frameMat));
    base.position.set(minX + 0.15, 1.0, z);
    const pivot = new THREE.Group();
    pivot.position.set(minX + 0.32, 1.0, z);
    const handle = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6), std({ color: 0xc9cbd6, metalness: 0.6, roughness: 0.3 })), pivot);
    handle.position.y = 0.3;
    const knob = add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10), std({ color: 0xf2553c, roughness: 0.4 })), pivot);
    knob.position.y = 0.62;
    root.add(pivot);
    const label = canvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#fff8e8';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1f1a2e';
      ctx.font = '700 96px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ABC'[i], w / 2, h / 2 + 6);
    });
    const tag = add(plane(0.3, 0.3, std({ map: label.texture })), root, false);
    tag.rotation.y = Math.PI / 2;
    tag.position.set(minX + 0.31, 1.0, z);
    return { pivot, knob, name: 'ABC'[i] };
  });

  const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), std({ color: 0x9a9caa, emissive: 0xffd36b, emissiveIntensity: 0, roughness: 0.2 })), root, false);
  bulb.position.set(minX + 0.45, 3.1, -7.25);
  const bracket = add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.06), frameMat));
  bracket.position.set(minX + 0.2, 3.1, -7.25);

  /** Redraws the board so every wire shows whether current flows through it. */
  function drawBoard(a, b, c) {
    const and1 = a && b;
    const notC = !c;
    const out = and1 && notC;
    board.redraw((ctx, w, h) => {
      ctx.fillStyle = '#163a2c';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(140,255,200,0.08)';
      for (let x = 0; x < w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      const wire = (on, pts) => {
        ctx.strokeStyle = on ? '#ffd36b' : '#53607a';
        ctx.lineWidth = on ? 12 : 9;
        ctx.shadowColor = on ? '#ffd36b' : 'transparent';
        ctx.shadowBlur = on ? 18 : 0;
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
        ctx.stroke();
        ctx.shadowBlur = 0;
      };
      // Inputs drop from the levers below the board
      const xA = 150;
      const xB = 450;
      const xC = 750;
      wire(a, [xA, h, xA, 380, 300, 380, 300, 300]);
      wire(b, [xB, h, xB, 380, 340, 380, 340, 300]);
      wire(c, [xC, h, xC, 300]);
      wire(and1, [320, 190, 320, 140, 520, 140]);
      wire(notC, [xC, 210, xC, 140, 600, 140]);
      wire(out, [560, 100, 560, 60, w, 60]);
      const gate = (x, y, text, on) => {
        ctx.fillStyle = on ? '#2e7d5a' : '#22304a';
        ctx.strokeStyle = '#e8ecff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(x - 75, y - 45, 150, 90, 22);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 44px "Fira Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y + 2);
      };
      gate(320, 245, 'AND', and1);
      gate(xC, 255, 'NOT', notC);
      gate(560, 120, 'AND', out);
      ctx.font = '700 56px Fredoka, sans-serif';
      ctx.fillStyle = '#fff8e8';
      ctx.textAlign = 'center';
      [['A', xA, a], ['B', xB, b], ['C', xC, c]].forEach(([n, x, on]) => {
        ctx.fillStyle = on ? '#ffd36b' : '#fff8e8';
        ctx.fillText(`${n}${on ? ' = 1' : ' = 0'}`, x, h - 60);
      });
      ctx.fillStyle = out ? '#ffd36b' : '#9aa3c0';
      ctx.font = '700 40px Fredoka, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(out ? 'lamp ON →' : 'lamp off →', w - 24, 110);
    });
  }

  // --- Right wall: the numbered blocks waiting to be sorted -------------------------------
  const tableX = maxX - 0.5;
  const table = add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 4.6), deskMat));
  table.position.set(tableX, 0.425, -4.1);
  const SLOT_Z = [0, 1, 2, 3, 4].map((i) => -6.0 + i * 0.95);
  const blockGeo = new THREE.BoxGeometry(0.62, 1, 0.72);
  const blocks = SORT_START.map((v) => {
    const tex = canvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = BLOCK_COLORS[v - 1];
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1f1a2e';
      ctx.font = '700 84px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(v), w / 2, h / 2 + 4);
    }).texture;
    const plain = std({ color: BLOCK_COLORS[v - 1], emissive: BLOCK_COLORS[v - 1], emissiveIntensity: 0 });
    const face = std({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0 });
    const mesh = add(new THREE.Mesh(blockGeo, [plain, face, plain, plain, plain, plain]));
    const h = 0.25 + v * 0.22;
    mesh.scale.y = h;
    mesh.position.set(tableX - 0.05, 0.85 + h / 2, 0);
    return { mesh, value: v, mats: [plain, face] };
  });
  const sortSign = canvasTexture(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff8e8';
    ctx.font = '700 70px Caveat, cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1 → 5, smallest first', w / 2, h / 2);
  });
  const sortSignMesh = add(plane(2.6, 0.65, new THREE.MeshBasicMaterial({ map: sortSign.texture, transparent: true })), root, false);
  sortSignMesh.rotation.y = -Math.PI / 2;
  sortSignMesh.position.set(maxX - 0.03, 2.9, -4.1);

  // --- The jar by the door and the glowing bug ---------------------------------------------
  const shelf = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.0), deskMat));
  shelf.position.set(minX + 0.25, 1.25, -1.5);
  const jar = new THREE.Group();
  jar.name = 'jar';
  const glass = add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.36, 24, 1, true),
      std({ color: 0xcff3ff, transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })
    ),
    jar,
    false
  );
  glass.position.y = 0.18;
  const jarBottom = add(new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), std({ color: 0xcff3ff, transparent: true, opacity: 0.35 })), jar, false);
  jarBottom.rotation.x = -Math.PI / 2;
  const cork = add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.08, 20), std({ color: 0xb07a4a })), jar);
  cork.position.y = 0.4;
  const jarHome = { position: new THREE.Vector3(minX + 0.25, 1.28, -1.5) };
  jar.position.copy(jarHome.position);
  root.add(jar);

  const bug = new THREE.Group();
  bug.name = 'bug';
  const glow = std({ color: 0x9dff6b, emissive: 0x7cff4a, emissiveIntensity: 1.6, roughness: 0.4 });
  const dark = std({ color: 0x1f1a2e });
  const body = add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), glow), bug, false);
  body.scale.set(1, 0.6, 1.4);
  const head = add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), dark), bug, false);
  head.position.set(0, 0.01, 0.15);
  const legGeo = new THREE.BoxGeometry(0.16, 0.012, 0.012);
  [-0.06, 0, 0.06].forEach((z) =>
    [-1, 1].forEach((side) => {
      const leg = add(new THREE.Mesh(legGeo, dark), bug, false);
      leg.position.set(side * 0.1, -0.01, z);
      leg.rotation.z = side * -0.4;
    })
  );
  [-1, 1].forEach((side) => {
    const antenna = add(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.14), dark), bug, false);
    antenna.position.set(side * 0.03, 0.03, 0.24);
    antenna.rotation.y = side * 0.4;
  });
  bug.scale.setScalar(1.5);
  root.add(bug);

  // Where the bug hides: on the screen, on the circuit board, then by the mug
  const BUG_SPOTS = [
    { where: 'on the big screen', pos: new THREE.Vector3(1.3, 3.5, minZ + 0.24), normal: new THREE.Vector3(0, 0, 1), stand: new THREE.Vector3(1.3, 0, minZ + 2.3) },
    { where: 'on the circuit board', pos: new THREE.Vector3(minX + 0.1, 3.9, -3.3), normal: new THREE.Vector3(1, 0, 0), stand: new THREE.Vector3(minX + 1.4, 0, -3.3) },
    { where: 'on the desk, next to the mug', pos: new THREE.Vector3(1.15, 1.02, minZ + 0.9), normal: new THREE.Vector3(0, 1, 0), stand: new THREE.Vector3(1.15, 0, minZ + 2.2) },
  ];
  const jarOnDesk = new THREE.Vector3(-1.4, 1.0, minZ + 0.8);

  // --- Collision (book-local rectangles → world) ---------------------------------------------
  root.updateMatrixWorld(true);
  const corner = new THREE.Vector3();
  const toWorld = (x0, x1, z0, z1) => {
    const a = root.localToWorld(corner.set(x0, 0, z0)).clone();
    const b = root.localToWorld(corner.set(x1, 0, z1)).clone();
    return { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) };
  };
  const colliders = [
    toWorld(-2.8, 2.8, minZ, minZ + 1.4), // desk
    toWorld(minX, minX + 0.55, -6.15, -2.35), // levers
    toWorld(maxX - 1.0, maxX, -6.45, -1.75), // block table
    toWorld(minX, minX + 0.55, -2.05, -0.95), // jar shelf
    toWorld(3.45, 3.95, minZ + 1.15, minZ + 1.65), // little Mitra
  ];

  const world = (v) => root.localToWorld(v.clone());

  return {
    root,
    mitra,
    colliders,
    contains: (p) => insideBook(book.layout, p),
    world,
    screen: { draw: drawScreen },
    board: { draw: drawBoard },
    levers,
    bulb,
    blocks,
    slotZ: SLOT_Z,
    tableX,
    jar,
    jarHome,
    jarOnDesk,
    bug,
    bugSpots: BUG_SPOTS,
  };
}
