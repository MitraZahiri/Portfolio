/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE PAPER HOUSE (interior)
 * ==============================================================================
 * Step through the purple book's door into a little print shop: a green
 * cutting-mat floor, cream paper walls, paper planes hanging from the ceiling.
 * On the back wall a headline poster whose letters stutter, on the right wall
 * a pen-tool wave with too many anchor points, on the left wall a yellow
 * poster on a screen-print press, and three ink tins on a table by the door.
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
import { canvasTexture } from './workshop.js';
import { BOOK_DOOR, insideBook } from './layout.js';

const INK = '#1f1a2e';
const PAPER = '#fbf3e0';
const ACCENT = '#9b8cf7';
const HEADLINE_FONT = '700 300px Fredoka, "Trebuchet MS", sans-serif';

/** The pen-tool wave: the anchors that hold its shape, and the nervous extras. */
export const WAVE_POINTS = [
  { u: 0.07, v: 0.66, key: true },
  { u: 0.19, v: 0.62, key: false },
  { u: 0.35, v: 0.28, key: true },
  { u: 0.47, v: 0.36, key: false },
  { u: 0.55, v: 0.42, key: false },
  { u: 0.64, v: 0.72, key: true },
  { u: 0.79, v: 0.62, key: false },
  { u: 0.93, v: 0.34, key: true },
];

/** The ink tins by the door; only navy reads on yellow paper. */
export const INKS = [
  { id: 'pink', color: '#f28fb5' },
  { id: 'sky', color: '#31a8ff' },
  { id: 'navy', color: '#1f2a5c' },
];
export const POSTER_PAPER = '#ffd34d';
export const START_INK = '#fff1a8';

/** A smooth curve through points (Catmull-Rom drawn as cubic Béziers). */
function smoothPath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    ctx.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y
    );
  }
}

/** Cream paper with a faint dot grid. */
function drawWall(ctx, w, h) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(155,140,247,0.22)';
  for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
}

/** A green self-healing cutting mat. */
function drawMat(ctx, w, h) {
  ctx.fillStyle = '#2f7d5b';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(230,255,240,0.35)';
  ctx.lineWidth = 1;
  for (let k = 0; k <= w; k += 16) {
    ctx.beginPath();
    ctx.moveTo(k + 0.5, 0);
    ctx.lineTo(k + 0.5, h);
    ctx.moveTo(0, k + 0.5);
    ctx.lineTo(w, k + 0.5);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,220,120,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.stroke();
}

/** A paper plane: two triangles folded along the middle. */
function paperPlaneGeometry() {
  const g = new THREE.BufferGeometry();
  const v = [0, 0, -0.5, -0.32, 0.04, 0.3, 0, -0.06, 0.3, 0, 0, -0.5, 0, -0.06, 0.3, 0.32, 0.04, 0.3];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * @param {{ group: THREE.Group, layout: object, W: number, D: number, H: number }} book  the hollow book from buildBooks
 * @param {typeof import('../world/data/mind.js').PAPER_SCREEN} words
 */
export function buildPaperHouse(book, words) {
  const root = new THREE.Group();
  root.name = 'paper-house:interior';
  book.group.add(root);
  const minX = -book.W / 2 + 0.32;
  const maxX = book.W / 2 - 0.32;
  const minZ = -book.D + 0.38;
  const maxZ = -0.37;
  const height = book.H - 0.45;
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
  const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  const basic = (tex, o = {}) => new THREE.MeshBasicMaterial({ map: tex, ...o });

  // --- Shell: paper walls, cutting-mat floor, a skylight ceiling ---------------------------
  const wallTex = canvasTexture(256, 256, drawWall).texture;
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(W / 2.5, height / 2.5);
  const wallMat = std({ map: wallTex, roughness: 0.95, emissive: 0xfff6e0, emissiveIntensity: 0.1 });
  const back = add(plane(W, height, wallMat), root, false);
  back.position.set(0, height / 2, minZ);
  const sideTex = wallTex.clone();
  sideTex.repeat.set(D / 2.5, height / 2.5);
  const sideMat = std({ map: sideTex, roughness: 0.95, emissive: 0xfff6e0, emissiveIntensity: 0.1 });
  const left = add(plane(D, height, sideMat), root, false);
  left.rotation.y = Math.PI / 2;
  left.position.set(minX, height / 2, cz);
  const right = add(plane(D, height, sideMat), root, false);
  right.rotation.y = -Math.PI / 2;
  right.position.set(maxX, height / 2, cz);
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
  const front = add(new THREE.Mesh(new THREE.ShapeGeometry(fs), std({ color: 0xf6ecd6, roughness: 0.95 })), root, false);
  front.rotation.y = Math.PI;
  front.position.z = maxZ;

  const mat = canvasTexture(256, 256, drawMat).texture;
  mat.wrapS = mat.wrapT = THREE.RepeatWrapping;
  mat.repeat.set(W / 3, D / 3);
  const floor = add(plane(W, D, std({ map: mat, roughness: 0.9, envMapIntensity: 0.3 })), root, false);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.012, cz);

  const ceiling = add(plane(W, D, std({ color: 0xfffaf0, roughness: 1 })), root, false);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, height - 0.05, cz);
  const skylight = add(plane(W - 3, D - 2.4, new THREE.MeshBasicMaterial({ color: 0xfffbf0 })), root, false);
  skylight.rotation.x = Math.PI / 2;
  skylight.position.set(0, height - 0.07, cz);

  // --- Back wall: the headline poster, its title bar and the spacing pins -------------------
  const poster = { x: -2.0, y: 3.7, w: 5.4, h: 5.4 * (720 / 1120) };
  const frameMat = std({ color: INK, roughness: 0.55 });
  const posterFrame = add(new THREE.Mesh(new THREE.BoxGeometry(poster.w + 0.3, poster.h + 0.3, 0.08), frameMat));
  posterFrame.position.set(poster.x, poster.y, minZ + 0.04);
  const headline = canvasTexture(1120, 720, () => {});
  const headlineMesh = add(plane(poster.w, poster.h, basic(headline.texture)), root, false);
  headlineMesh.position.set(poster.x, poster.y, minZ + 0.09);

  /** Lays out the headline with the given gaps (in ems); returns each gap's centre (0…1). */
  function drawHeadline(gaps) {
    const letters = [...words.headline];
    const centres = [];
    headline.redraw((ctx, w, h) => {
      ctx.fillStyle = '#1f6f63';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,248,232,0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, w - 56, h - 56);
      ctx.font = HEADLINE_FONT;
      ctx.textBaseline = 'alphabetic';
      const em = 300;
      const widths = letters.map((ch) => ctx.measureText(ch).width);
      const total = widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, g) => a + g * em, 0);
      let x = (w - total) / 2;
      const base = h * 0.6;
      letters.forEach((ch, i) => {
        ctx.fillStyle = '#fff8e8';
        ctx.fillText(ch, x, base);
        x += widths[i];
        if (i < gaps.length) {
          const gap = gaps[i] * em;
          // A little pink measuring bar in every gap, like a kerning guide
          ctx.fillStyle = gap < 0 ? '#ff6b6b' : '#f28fb5';
          ctx.fillRect(Math.min(x, x + gap), base + 26, Math.max(6, Math.abs(gap)), 12);
          centres.push((x + gap / 2) / w);
          x += gap;
        }
      });
      ctx.fillStyle = '#ffd34d';
      ctx.font = '600 52px Fredoka, "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(words.subline, w / 2, h * 0.82);
    });
    return centres;
  }

  const titleBar = canvasTexture(1024, 72, () => {});
  const titleMesh = add(plane(poster.w + 0.3, (poster.w + 0.3) * (72 / 1024), basic(titleBar.texture)), root, false);
  titleMesh.position.set(poster.x, poster.y + poster.h / 2 + 0.42, minZ + 0.09);
  function drawTitleBar(left) {
    titleBar.redraw((ctx, w, h) => {
      ctx.fillStyle = '#2a2633';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff8e8';
      ctx.font = '500 30px "Fira Code", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${words.file}${left ? ' *' : ''}`, 24, h / 2 + 2);
      const ok = left === 0;
      ctx.fillStyle = ok ? '#4cd07d' : '#ffb84d';
      ctx.font = '700 32px Fredoka, "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(ok ? words.saved : words.editing(left), w - 24, h / 2 + 2);
    });
  }

  // Spacing pins on a rail under the poster, one per gap; they slide to follow the gaps
  const rail = add(new THREE.Mesh(new THREE.BoxGeometry(poster.w, 0.06, 0.06), std({ color: 0xb9b2a4, metalness: 0.5, roughness: 0.4 })));
  rail.position.set(poster.x, poster.y - poster.h / 2 - 0.42, minZ + 0.06);
  const pinGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.16, 20);
  const pinMat = std({ color: 0xf28fb5, roughness: 0.4 });
  const pins = Array.from({ length: [...words.headline].length - 1 }, (_, i) => {
    const pin = add(new THREE.Mesh(pinGeo, pinMat));
    pin.rotation.x = Math.PI / 2;
    pin.position.set(poster.x, rail.position.y, minZ + 0.16);
    pin.name = `kern-pin:${i}`;
    return pin;
  });
  const placePins = (centres) => centres.forEach((u, i) => (pins[i].position.x = poster.x + (u - 0.5) * poster.w));

  // A pinboard of thumbnail sketches and the neon "Aa" above little Mitra
  const board = canvasTexture(768, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c79a63';
    ctx.fillRect(0, 0, w, h);
    const sketches = [
      [40, 40, 200, 140, '#fff8e8'],
      [270, 30, 160, 210, '#ffd34d'],
      [460, 50, 250, 150, '#fff8e8'],
      [60, 220, 170, 230, '#f28fb5'],
      [260, 270, 220, 180, '#fff8e8'],
      [510, 230, 200, 220, '#9b8cf7'],
    ];
    sketches.forEach(([x, y, sw, sh, c], k) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, sw, sh);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 18, y + sh * 0.35);
      ctx.lineTo(x + sw - 18, y + sh * 0.35);
      ctx.moveTo(x + 18, y + sh * 0.55);
      ctx.lineTo(x + sw * (0.4 + 0.1 * k), y + sh * 0.55);
      ctx.stroke();
      ctx.fillStyle = '#e8553e';
      ctx.beginPath();
      ctx.arc(x + sw / 2, y + 10, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  const boardMesh = add(plane(3.3, 2.2, std({ map: board.texture, roughness: 0.9 })), root, false);
  boardMesh.position.set(3.7, 3.6, minZ + 0.03);
  const neon = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = '700 200px Caveat, cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = ACCENT;
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#efe9ff';
    ctx.fillText(words.neon, w / 2, h / 2);
  });
  const neonMesh = add(plane(2.2, 1.1, basic(neon.texture, { transparent: true, depthWrite: false })), root, false);
  neonMesh.position.set(3.7, 6.0, minZ + 0.05);

  const mitra = makePerson({ shirt: '#9b8cf7', pants: '#2a2030', ponytail: true });
  mitra.position.set(2.9, 0, minZ + 1.8);
  root.add(mitra);

  // --- Right wall: the pen-tool wave with its anchor points ---------------------------------
  const wave = { z: -3.8, y: 3.3, w: 5.0, h: 3.3 };
  const waveFrame = add(new THREE.Mesh(new THREE.BoxGeometry(0.08, wave.h + 0.3, wave.w + 0.3), frameMat));
  waveFrame.position.set(maxX - 0.04, wave.y, wave.z);
  const waveCanvas = canvasTexture(1000, 660, () => {});
  const waveMesh = add(plane(wave.w, wave.h, basic(waveCanvas.texture)), root, false);
  waveMesh.rotation.y = -Math.PI / 2;
  waveMesh.position.set(maxX - 0.09, wave.y, wave.z);
  const anchorGeo = new THREE.BoxGeometry(0.2, 0.2, 0.06);
  const anchors = WAVE_POINTS.map((p, i) => {
    const mesh = add(new THREE.Mesh(anchorGeo, std({ color: 0xffffff, emissive: 0x31a8ff, emissiveIntensity: 0.25, roughness: 0.5 })), waveMesh);
    mesh.position.set((p.u - 0.5) * wave.w, (0.5 - p.v) * wave.h, 0.04);
    mesh.name = `anchor:${i + 1}`;
    return { index: i, key: p.key, mesh };
  });

  /** Draws the wave through every anchor still there, over the faint guide sketch. */
  function drawWave(kept) {
    waveCanvas.redraw((ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(49,168,255,0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
        ctx.stroke();
      }
      const toPx = (p) => ({ x: p.u * w, y: p.v * h });
      // The guide sketch: a soft pencil line through the anchors that matter
      ctx.setLineDash([14, 12]);
      ctx.strokeStyle = 'rgba(42,32,48,0.28)';
      ctx.lineWidth = 6;
      smoothPath(ctx, WAVE_POINTS.filter((p) => p.key).map(toPx));
      ctx.stroke();
      ctx.setLineDash([]);
      // The path itself, through every anchor still there
      ctx.strokeStyle = '#2f63b5';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      smoothPath(ctx, WAVE_POINTS.filter((_, i) => kept.has(i)).map(toPx));
      ctx.stroke();
      ctx.fillStyle = '#2a2030';
      ctx.font = '600 30px "Fira Code", Consolas, monospace';
      ctx.fillText(`${kept.size} anchor points`, 24, h - 26);
    });
  }

  // --- Left wall: the yellow poster on the screen-print press -------------------------------
  const print = { z: -4.0, y: 3.55, w: 2.4, h: 2.4 * (720 / 520) };
  const printFrame = add(new THREE.Mesh(new THREE.BoxGeometry(0.08, print.h + 0.24, print.w + 0.24), frameMat));
  printFrame.position.set(minX + 0.04, print.y, print.z);
  const printCanvas = canvasTexture(520, 720, () => {});
  const printMesh = add(plane(print.w, print.h, std({ map: printCanvas.texture, roughness: 0.85 })), root, false);
  printMesh.rotation.y = Math.PI / 2;
  printMesh.position.set(minX + 0.09, print.y, print.z);
  const tag = canvasTexture(512, 96, () => {});
  const tagMesh = add(plane(1.8, 0.34, basic(tag.texture, { transparent: true })), root, false);
  tagMesh.rotation.y = Math.PI / 2;
  tagMesh.position.set(minX + 0.06, 1.45, print.z);

  /** Prints the poster in `ink`, with a proof tag saying how readable it is. */
  function drawPrint(ink, ratio, readable) {
    printCanvas.redraw((ctx, w, h) => {
      ctx.fillStyle = POSTER_PAPER;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.22, w * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 92px Fredoka, "Trebuchet MS", sans-serif';
      ctx.textBaseline = 'alphabetic';
      words.print.split(' ').forEach((word, k) => ctx.fillText(word, 36, h * 0.56 + k * 100));
      ctx.font = '600 34px Fredoka, "Trebuchet MS", sans-serif';
      ctx.fillText(words.printSub, 36, h * 0.9);
    });
    tag.redraw((ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = readable ? '#e6f8ec' : '#fff0e6';
      ctx.beginPath();
      ctx.roundRect(4, 4, w - 8, h - 8, 18);
      ctx.fill();
      ctx.fillStyle = readable ? '#1d7a43' : '#b5361f';
      ctx.font = '700 40px Fredoka, "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`contrast ${ratio.toFixed(1)} : 1 ${readable ? '✓' : '✗'}`, w / 2, h / 2 + 2);
    });
  }

  const pressMat = std({ color: 0x3a3442, roughness: 0.5 });
  const press = add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 2.6), pressMat));
  press.position.set(minX + 0.45, 0.475, print.z);
  const screen = add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 2.0), std({ color: 0xd9d4ff, roughness: 0.6, transparent: true, opacity: 0.85 })));
  screen.position.set(minX + 0.5, 0.98, print.z);
  const squeegee = add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.08), std({ map: wood('#b98552') })));
  squeegee.position.set(minX + 0.5, 1.06, print.z + 0.7);

  // --- The ink table by the door -------------------------------------------------------------
  const tableMat = std({ map: wood('#b98552'), roughness: 0.6 });
  const tableAt = new THREE.Vector3(-4.4, 0, -1.4);
  const tableTop = add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.7), tableMat));
  tableTop.position.set(tableAt.x, 0.9, tableAt.z);
  [[-0.62, -0.28], [0.62, -0.28], [-0.62, 0.28], [0.62, 0.28]].forEach(([dx, dz]) => {
    const leg = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 0.06), tableMat));
    leg.position.set(tableAt.x + dx, 0.44, tableAt.z + dz);
  });
  const tinGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.24, 20);
  const lidGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20);
  const tinBody = std({ color: 0xd8d8de, metalness: 0.7, roughness: 0.3 });
  const tins = INKS.map((ink, k) => {
    const tin = new THREE.Group();
    tin.name = `ink:${ink.id}`;
    add(new THREE.Mesh(tinGeo, tinBody), tin).position.y = 0.12;
    const lid = add(new THREE.Mesh(lidGeo, std({ color: ink.color, roughness: 0.45 })), tin);
    lid.position.y = 0.26;
    const band = add(new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.09, 20), std({ color: ink.color, roughness: 0.5 })), tin, false);
    band.position.y = 0.12;
    const home = new THREE.Vector3(tableAt.x - 0.42 + k * 0.42, 0.93, tableAt.z);
    tin.position.copy(home);
    root.add(tin);
    return { ...ink, name: words.inks[ink.id], object: tin, home };
  });

  // --- Paper planes drifting under the skylight -----------------------------------------------
  const planeGeo = paperPlaneGeometry();
  const planeMat = std({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
  const planes = [
    [-3.5, 7.2, -3.2, 0.4],
    [1.2, 8.0, -4.6, 2.2],
    [4.6, 6.8, -2.4, 4.1],
  ].map(([x, y, z, phase]) => {
    const p = add(new THREE.Mesh(planeGeo, planeMat), root, false);
    p.scale.setScalar(1.3);
    p.position.set(x, y, z);
    p.userData = { y, phase };
    const thread = add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, height - y), std({ color: INK })), root, false);
    thread.position.set(x, (height + y) / 2, z);
    return p;
  });

  // --- Collision (book-local rectangles → world) ---------------------------------------------
  root.updateMatrixWorld(true);
  const corner = new THREE.Vector3();
  const toWorld = (x0, x1, z0, z1) => {
    const a = root.localToWorld(corner.set(x0, 0, z0)).clone();
    const b = root.localToWorld(corner.set(x1, 0, z1)).clone();
    return { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) };
  };
  const colliders = [
    toWorld(minX, minX + 0.95, print.z - 1.35, print.z + 1.35), // print press
    toWorld(tableAt.x - 0.75, tableAt.x + 0.75, tableAt.z - 0.4, tableAt.z + 0.4), // ink table
    toWorld(2.65, 3.15, minZ + 1.55, minZ + 2.05), // little Mitra
  ];

  const world = (v) => root.localToWorld(v.clone());

  return {
    root,
    mitra,
    colliders,
    contains: (p) => insideBook(book.layout, p),
    world,
    titleBar: { draw: drawTitleBar },
    kern: {
      pins,
      draw: (gaps) => placePins(drawHeadline(gaps)),
      letters: [...words.headline],
      stand: new THREE.Vector3(poster.x, 0, minZ + 3.2),
    },
    anchors: { points: anchors, draw: drawWave, stand: new THREE.Vector3(maxX - 2.6, 0, wave.z) },
    ink: {
      tins,
      tableStand: new THREE.Vector3(tableAt.x + 1.0, 0, tableAt.z - 0.8),
      press: { mesh: printMesh, objects: [printMesh, press, screen], draw: drawPrint, stand: new THREE.Vector3(minX + 2.3, 0, print.z) },
    },
    /** The paper planes bob gently on their threads. */
    update(dt, t, still) {
      if (still) return;
      planes.forEach((p) => {
        const { y, phase } = p.userData;
        p.position.y = y + Math.sin(t * 0.8 + phase) * 0.12;
        p.rotation.y = phase + Math.sin(t * 0.3 + phase) * 0.6;
        p.rotation.z = Math.sin(t * 0.9 + phase) * 0.08;
      });
    },
  };
}
