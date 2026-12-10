/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE NOISE STUDIO (interior)
 * ==============================================================================
 * Step through the blue book's door into a bright graphics studio: a floor of
 * grey-and-white "transparency" checks, a giant mouse cursor hanging from the
 * ceiling, a postcard artboard with its Layers panel, a cold and blown-out
 * photo with two knobs under it, and a scratched print waiting for the clone
 * stamp on the table by the door.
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

// Photoshop-ish interface greys
const UI_DARK = '#262629';
const UI_PANEL = '#38383d';
const UI_TEXT = '#e8e8ee';
const UI_ACCENT = '#31a8ff';

/** Grey-and-white checks: how Photoshop draws "nothing here". */
function drawChecks(ctx, w, h, size = 32, a = '#ffffff', b = '#d9d9de') {
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = b;
  for (let y = 0; y < h; y += size) for (let x = (y / size) % 2 ? size : 0; x < w; x += size * 2) ctx.fillRect(x, y, size, size);
}

// --- The postcard's four layers, each drawn on its own ------------------------------
const HORIZON = 0.62;
const LAYER_ART = {
  sky(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5b6fd6');
    g.addColorStop(0.45, '#ff9a76');
    g.addColorStop(0.62, '#ffd08a');
    g.addColorStop(1, '#ffd08a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  },
  sun(ctx, w, h) {
    ctx.save();
    ctx.shadowColor = '#fff3c4';
    ctx.shadowBlur = h * 0.12;
    ctx.fillStyle = '#fff0b3';
    ctx.beginPath();
    ctx.arc(w * 0.62, h * (HORIZON + 0.02), h * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  sea(ctx, w, h) {
    const y0 = h * HORIZON;
    const g = ctx.createLinearGradient(0, y0, 0, h);
    g.addColorStop(0, '#3b6fc4');
    g.addColorStop(1, '#1d3f7a');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, w, h - y0);
    ctx.strokeStyle = 'rgba(255,240,200,0.7)';
    ctx.lineWidth = Math.max(2, h * 0.008);
    ctx.lineCap = 'round';
    [[0.5, 0.1], [0.56, 0.16], [0.53, 0.24]].forEach(([x, dy], k) => {
      ctx.beginPath();
      ctx.moveTo(w * (x + 0.06), y0 + h * dy * 0.6);
      ctx.lineTo(w * (x + 0.2 - k * 0.03), y0 + h * dy * 0.6);
      ctx.stroke();
    });
  },
  title(ctx, w, h, text = '') {
    ctx.save();
    ctx.font = `700 ${Math.round(h * 0.2)}px Caveat, cursive`;
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(40,20,60,0.45)';
    ctx.shadowBlur = h * 0.02;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, w * 0.08, h * 0.22);
    ctx.restore();
  },
};

/** A sunny harbour photo: what the knobs should bring back. */
function drawHarbour(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  sky.addColorStop(0, '#7cc6f2');
  sky.addColorStop(1, '#e8f6ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.2, h * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2ec4b6';
  ctx.fillRect(0, h * 0.55, w, h * 0.45);
  ctx.fillStyle = '#f4e3c3';
  ctx.fillRect(0, h * 0.78, w, h * 0.22);
  // A white house with a terracotta roof and a blue door
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(w * 0.12, h * 0.36, w * 0.24, h * 0.42);
  ctx.fillStyle = '#e8553e';
  ctx.beginPath();
  ctx.moveTo(w * 0.09, h * 0.37);
  ctx.lineTo(w * 0.24, h * 0.22);
  ctx.lineTo(w * 0.39, h * 0.37);
  ctx.fill();
  ctx.fillStyle = '#2f63b5';
  ctx.fillRect(w * 0.21, h * 0.58, w * 0.06, h * 0.2);
  ctx.fillRect(w * 0.15, h * 0.45, w * 0.045, h * 0.07);
  ctx.fillRect(w * 0.29, h * 0.45, w * 0.045, h * 0.07);
  // A red boat
  ctx.fillStyle = '#c8321f';
  ctx.beginPath();
  ctx.moveTo(w * 0.52, h * 0.64);
  ctx.lineTo(w * 0.74, h * 0.64);
  ctx.lineTo(w * 0.7, h * 0.71);
  ctx.lineTo(w * 0.56, h * 0.71);
  ctx.fill();
  ctx.fillStyle = '#fff8e8';
  ctx.beginPath();
  ctx.moveTo(w * 0.63, h * 0.63);
  ctx.lineTo(w * 0.63, h * 0.42);
  ctx.lineTo(w * 0.72, h * 0.62);
  ctx.fill();
}

/** A pencil-and-wash landscape for the print on the left wall. */
function drawLandscape(ctx, w, h) {
  ctx.fillStyle = '#fbf6ea';
  ctx.fillRect(0, 0, w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, '#a9d4ef');
  sky.addColorStop(1, '#eaf5fb');
  ctx.fillStyle = sky;
  ctx.fillRect(w * 0.05, h * 0.07, w * 0.9, h * 0.86);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  [[0.25, 0.22, 0.07], [0.31, 0.2, 0.09], [0.37, 0.23, 0.06]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(w * x, h * y, h * r, 0, Math.PI * 2);
    ctx.fill();
  });
  const hill = (color, y, amp, phase) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(w * 0.05, h * 0.93);
    for (let x = 0; x <= 1; x += 0.02) ctx.lineTo(w * (0.05 + x * 0.9), h * (y - Math.sin(x * 5 + phase) * amp));
    ctx.lineTo(w * 0.95, h * 0.93);
    ctx.fill();
  };
  hill('#8fbf6a', 0.6, 0.06, 1);
  hill('#5a9a35', 0.72, 0.05, 3);
  hill('#3f7a2a', 0.84, 0.03, 5);
  ctx.strokeStyle = '#2a2030';
  ctx.lineWidth = 3;
  ctx.strokeRect(w * 0.05, h * 0.07, w * 0.9, h * 0.86);
}

/** The scratch across the print's sky (upper right). */
function drawScratch(ctx, w, h) {
  const pts = [[0.56, 0.12], [0.62, 0.2], [0.66, 0.18], [0.73, 0.3], [0.78, 0.28], [0.86, 0.42]];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  [['rgba(60,50,70,0.55)', 9], ['#ffffff', 4]].forEach(([c, lw]) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.beginPath();
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(w * x, h * y) : ctx.moveTo(w * x, h * y)));
    ctx.stroke();
  });
}

/**
 * @param {{ group: THREE.Group, layout: object }} book  the hollow book from buildBooks
 * @param {{ neon: string, file: string, editing: (left:number)=>string, saved: string, title: string, layers: Record<string,string> }} words
 */
export function buildStudio(book, words) {
  const root = new THREE.Group();
  root.name = 'noise-studio:interior';
  book.group.add(root);
  // Room interior (book-local): inside the covers and page walls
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

  // --- Shell: soft white walls, a floor of transparency checks, a skylight ceiling ----
  const wallMat = std({ color: 0xf4f2ee, roughness: 0.95, emissive: 0xfffaf0, emissiveIntensity: 0.12 });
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
  const front = add(new THREE.Mesh(new THREE.ShapeGeometry(fs), wallMat), root, false);
  front.rotation.y = Math.PI;
  front.position.z = maxZ;

  const checks = canvasTexture(128, 128, (ctx, w, h) => drawChecks(ctx, w, h, 64, '#f3f3f5', '#cfcfd6')).texture;
  checks.wrapS = checks.wrapT = THREE.RepeatWrapping;
  checks.repeat.set(W / 1.2, D / 1.2);
  const floor = add(plane(W, D, std({ map: checks, roughness: 0.92, envMapIntensity: 0.4 })), root, false);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.012, cz);

  const ceiling = add(plane(W, D, std({ color: 0xffffff, roughness: 1 })), root, false);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, height - 0.05, cz);
  const skylightMat = new THREE.MeshBasicMaterial({ color: 0xfffbf0 });
  [-2.6, 2.6].forEach((x) => {
    const panel = add(plane(3.6, D - 2.4, skylightMat), root, false);
    panel.rotation.x = Math.PI / 2;
    panel.position.set(x, height - 0.07, cz);
  });

  // --- Back wall: the postcard artboard, its rulers and title bar, the Layers panel ----
  const art = { x: -1.3, y: 3.0, w: 5.6, h: 3.5 };
  const frameMat = std({ color: UI_DARK, roughness: 0.5 });
  const artFrame = add(new THREE.Mesh(new THREE.BoxGeometry(art.w + 0.5, art.h + 1.0, 0.1), frameMat));
  artFrame.position.set(art.x, art.y + 0.2, minZ + 0.05);
  const postcard = canvasTexture(1024, 640, () => {});
  const artMesh = add(plane(art.w, art.h, basic(postcard.texture)), root, false);
  artMesh.position.set(art.x, art.y, minZ + 0.11);

  const titleBar = canvasTexture(1024, 72, () => {});
  const titleMesh = add(plane(art.w + 0.4, (art.w + 0.4) * (72 / 1024), basic(titleBar.texture)), root, false);
  titleMesh.position.set(art.x, art.y + art.h / 2 + 0.4, minZ + 0.11);
  const ruler = canvasTexture(1024, 32, (ctx, w, h) => {
    ctx.fillStyle = '#dcdce2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#55555c';
    ctx.fillStyle = '#55555c';
    ctx.font = '14px "Fira Code", Consolas, monospace';
    for (let k = 0, x = 0; x < w; x += 16, k++) {
      const tall = k % 8 === 0;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, h);
      ctx.lineTo(x + 0.5, tall ? 0 : k % 4 === 0 ? h * 0.5 : h * 0.72);
      ctx.stroke();
      if (tall) ctx.fillText(String(k * 10), x + 3, 13);
    }
  });
  const rulerTop = add(plane(art.w, 0.16, basic(ruler.texture)), root, false);
  rulerTop.position.set(art.x, art.y + art.h / 2 + 0.08, minZ + 0.11);
  const rulerLeft = add(plane(art.h, 0.16, basic(ruler.texture)), root, false);
  rulerLeft.rotation.z = -Math.PI / 2;
  rulerLeft.position.set(art.x - art.w / 2 - 0.08, art.y, minZ + 0.11);

  /** Composites the postcard, bottom layer first, over transparency checks. */
  function drawPostcard(orderTopFirst) {
    postcard.redraw((ctx, w, h) => {
      drawChecks(ctx, w, h, 32);
      [...orderTopFirst].reverse().forEach((id) => LAYER_ART[id](ctx, w, h, words.title));
    });
  }

  function drawTitleBar(left) {
    titleBar.redraw((ctx, w, h) => {
      ctx.fillStyle = UI_DARK;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = UI_PANEL;
      ctx.beginPath();
      ctx.roundRect(8, 10, 560, h - 10, [12, 12, 0, 0]);
      ctx.fill();
      ctx.fillStyle = UI_TEXT;
      ctx.font = '500 30px "Fira Code", Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${words.file}${left ? ' *' : ''}`, 28, h / 2 + 4);
      const ok = left === 0;
      ctx.fillStyle = ok ? '#4cd07d' : '#ffb84d';
      ctx.font = '700 32px Fredoka, "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(ok ? words.saved : words.editing(left), w - 24, h / 2 + 4);
    });
  }

  // The Layers panel: a dark panel with one row per layer
  const panelX = 3.65;
  const panelY = 2.6;
  const panel = add(new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.4, 0.08), std({ color: UI_PANEL, roughness: 0.6 })));
  panel.position.set(panelX, panelY, minZ + 0.04);
  const header = canvasTexture(512, 96, (ctx, w, h) => {
    ctx.fillStyle = UI_DARK;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = UI_TEXT;
    ctx.font = '700 52px Fredoka, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('Layers', 28, h / 2 + 4);
    ctx.fillStyle = UI_ACCENT;
    ctx.fillRect(28, h - 10, 150, 6);
  });
  const headerMesh = add(plane(2.5, 0.47, basic(header.texture)), root, false);
  headerMesh.position.set(panelX, panelY + 1.35, minZ + 0.09);

  const ROW_Y = [3.45, 2.8, 2.15, 1.5]; // top row first
  const layerRows = Object.keys(LAYER_ART).map((id) => {
    const tex = canvasTexture(512, 112, (ctx, w, h) => {
      ctx.fillStyle = '#45454b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#2a2a2e';
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, w, h);
      // Eye icon
      ctx.strokeStyle = UI_TEXT;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(46, h / 2, 26, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = UI_TEXT;
      ctx.beginPath();
      ctx.arc(46, h / 2, 8, 0, Math.PI * 2);
      ctx.fill();
      // Thumbnail of just this layer
      ctx.save();
      ctx.translate(94, 14);
      ctx.beginPath();
      ctx.rect(0, 0, 134, 84);
      ctx.clip();
      drawChecks(ctx, 134, 84, 10);
      LAYER_ART[id](ctx, 134, 84, words.title);
      ctx.restore();
      ctx.strokeStyle = '#1e1e22';
      ctx.strokeRect(94, 14, 134, 84);
      ctx.fillStyle = UI_TEXT;
      ctx.font = '600 46px Fredoka, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(words.layers[id], 254, h / 2 + 3);
    }).texture;
    const mesh = add(plane(2.5, 0.55, basic(tex)), root, false);
    mesh.position.set(panelX, ROW_Y[0], minZ + 0.1);
    mesh.name = `layer:${id}`;
    return { id, name: words.layers[id], mesh };
  });

  const neon = canvasTexture(1024, 200, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = '700 120px "Fira Code", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = UI_ACCENT;
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#d6efff';
    ctx.fillText(words.neon, w / 2, h / 2);
  });
  const neonMesh = add(plane(4.2, 0.82, basic(neon.texture, { transparent: true, depthWrite: false })), root, false);
  neonMesh.position.set(art.x, art.y + art.h / 2 + 1.5, minZ + 0.05);

  // Little Mitra, between the artboard and the panel
  const mitra = makePerson({ shirt: '#31a8ff', pants: '#2a2030', ponytail: true });
  mitra.position.set(1.95, 0, minZ + 1.9);
  root.add(mitra);

  // --- Right wall: the cold, blown-out photo, the reference polaroid, two knobs ---------
  const photoZ = -5.0;
  const harbour = document.createElement('canvas');
  harbour.width = 768;
  harbour.height = 512;
  drawHarbour(harbour.getContext('2d'), 768, 512);
  const photo = canvasTexture(768, 512, () => {});
  const photoFrame = add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 3.8), std({ map: wood('#3a2a20'), roughness: 0.6 })));
  photoFrame.position.set(maxX - 0.04, 3.1, photoZ);
  const photoMesh = add(plane(3.6, 2.4, basic(photo.texture)), root, false);
  photoMesh.rotation.y = -Math.PI / 2;
  photoMesh.position.set(maxX - 0.09, 3.1, photoZ);

  /** Temperature and exposure go from −2 to 2; 0 and 0 is the honest photo. */
  function drawPhoto(temp, exposure) {
    photo.redraw((ctx, w, h) => {
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(harbour, 0, 0, w, h);
      if (temp) {
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle = temp < 0 ? `rgba(40,110,255,${0.4 * -temp})` : `rgba(255,130,20,${0.4 * temp})`;
        ctx.fillRect(0, 0, w, h);
      }
      if (exposure > 0) {
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(255,255,255,${0.3 * exposure})`;
        ctx.fillRect(0, 0, w, h);
      } else if (exposure < 0) {
        const v = Math.round(255 * (1 + 0.25 * exposure));
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  }

  const polaroid = canvasTexture(256, 300, (ctx, w, h) => {
    ctx.fillStyle = '#fffdf6';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(harbour, 16, 16, w - 32, (w - 32) * (512 / 768));
    ctx.fillStyle = '#2a2030';
    ctx.font = '700 40px Caveat, cursive';
    ctx.textAlign = 'center';
    ctx.fillText('the real light', w / 2, h - 46);
  });
  const polaroidMesh = add(plane(0.85, 1.0, std({ map: polaroid.texture, roughness: 0.7 })), root, false);
  polaroidMesh.rotation.set(0, -Math.PI / 2, 0.08);
  polaroidMesh.position.set(maxX - 0.03, 3.2, -2.45);
  const pin = add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std({ color: 0xf2553c })), root, false);
  pin.position.set(maxX - 0.06, 3.62, -2.45);

  const consoleMat = std({ color: 0x2f2f35, roughness: 0.5 });
  const knobDesk = add(new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 2.6), consoleMat));
  knobDesk.position.set(maxX - 0.375, 0.5, photoZ);
  const knobMat = std({ color: 0xe8e8ee, metalness: 0.4, roughness: 0.35 });
  const knobs = [
    { id: 'temperature', z: photoZ + 0.6 },
    { id: 'exposure', z: photoZ - 0.6 },
  ].map(({ id, z }) => {
    const knob = new THREE.Group();
    knob.name = `knob:${id}`;
    knob.position.set(maxX - 0.4, 1.0, z);
    const cap = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 28), knobMat), knob);
    cap.position.y = 0.07;
    const notch = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.18), std({ color: UI_ACCENT })), knob, false);
    notch.position.set(0, 0.155, 0.08);
    root.add(knob);
    // A painted dial under the knob: cold → warm, dark → bright
    const dial = canvasTexture(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const cols = id === 'temperature' ? ['#3a78ff', '#ff9a3c'] : ['#202028', '#ffffff'];
      for (let k = 0; k < 5; k++) {
        const a = Math.PI * (0.75 + k * 0.375);
        ctx.fillStyle = k === 2 ? '#4cd07d' : k < 2 ? cols[0] : cols[1];
        ctx.beginPath();
        ctx.arc(w / 2 + Math.cos(a) * 104, h / 2 + Math.sin(a) * 104, k === 2 ? 14 : 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }).texture;
    const dialMesh = add(plane(0.62, 0.62, basic(dial, { transparent: true })), root, false);
    dialMesh.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    dialMesh.position.set(maxX - 0.4, 1.005, z);
    const tag = canvasTexture(256, 64, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = UI_TEXT;
      ctx.font = '700 40px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(id === 'temperature' ? 'TEMP' : 'EXPOSURE', w / 2, h / 2);
    }).texture;
    const tagMesh = add(plane(0.5, 0.125, basic(tag, { transparent: true })), root, false);
    tagMesh.rotation.y = -Math.PI / 2;
    tagMesh.position.set(maxX - 0.76, 0.8, z);
    return { id, knob };
  });

  // --- Left wall: the scratched print and the colour swatches above it -----------------
  const printZ = -5.4;
  const PRINT_Y = 2.35;
  const landscape = document.createElement('canvas');
  landscape.width = 768;
  landscape.height = 512;
  drawLandscape(landscape.getContext('2d'), 768, 512);
  const print = canvasTexture(768, 512, () => {});
  const printMesh = add(plane(3.4, 2.27, std({ map: print.texture, roughness: 0.85 })), root, false);
  printMesh.rotation.y = Math.PI / 2;
  printMesh.position.set(minX + 0.03, PRINT_Y, printZ);
  function drawPrint(clean) {
    print.redraw((ctx, w, h) => {
      ctx.drawImage(landscape, 0, 0, w, h);
      if (!clean) drawScratch(ctx, w, h);
    });
  }
  // Where on the print the stamp samples (clean sky, upper left) and stamps (the scratch)
  const printPoint = (u, v) => new THREE.Vector3(minX + 0.05, PRINT_Y + (0.5 - v) * 2.27, printZ + (u - 0.5) * 3.4);
  const sampleAt = printPoint(0.18, 0.3);
  const sampleMark = new THREE.Mesh(
    new THREE.RingGeometry(0.1, 0.14, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })
  );
  sampleMark.rotation.y = Math.PI / 2;
  sampleMark.position.copy(sampleAt);
  sampleMark.visible = false;
  root.add(sampleMark);

  const swatches = canvasTexture(1024, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ['#f2553c', '#f4b02a', '#ffd34d', '#8ccf4d', '#2ec4b6', '#31a8ff', '#7262d9', '#f28fb5'].forEach((c, k) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.roundRect(8 + k * 127, 12, 108, 104, 14);
      ctx.fill();
    });
  });
  const swatchMesh = add(plane(4.4, 0.55, basic(swatches.texture, { transparent: true })), root, false);
  swatchMesh.rotation.y = Math.PI / 2;
  swatchMesh.position.set(minX + 0.03, 4.1, printZ);

  // The little table by the door with the clone stamp on it
  const tableMat = std({ map: wood('#b98552'), roughness: 0.6 });
  const tableAt = new THREE.Vector3(-3.7, 0, -1.6);
  const tableTop = add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.8), tableMat));
  tableTop.position.set(tableAt.x, 0.9, tableAt.z);
  [[-0.48, -0.33], [0.48, -0.33], [-0.48, 0.33], [0.48, 0.33]].forEach(([dx, dz]) => {
    const leg = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 0.06), tableMat));
    leg.position.set(tableAt.x + dx, 0.44, tableAt.z + dz);
  });
  const stamp = new THREE.Group();
  stamp.name = 'clone-stamp';
  const stampBase = add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.22), std({ color: 0x2f2f35 })), stamp);
  stampBase.position.y = 0.06;
  const stampRubber = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.18), std({ color: 0xc8321f })), stamp, false);
  stampRubber.position.y = 0.015;
  const stampHandle = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.24, 14), std({ map: wood('#8a5a34') })), stamp);
  stampHandle.position.y = 0.22;
  const stampKnob = add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10), std({ color: UI_ACCENT, roughness: 0.4 })), stamp);
  stampKnob.position.y = 0.36;
  const stampHome = new THREE.Vector3(tableAt.x, 0.93, tableAt.z);
  stamp.position.copy(stampHome);
  root.add(stamp);

  // --- A giant mouse cursor hanging from the ceiling ------------------------------------
  const arrow = new THREE.Shape();
  [[0, 0], [0, -1.0], [0.24, -0.77], [0.42, -1.16], [0.56, -1.1], [0.38, -0.72], [0.7, -0.72]].forEach(([x, y], k) =>
    k ? arrow.lineTo(x, y) : arrow.moveTo(x, y)
  );
  arrow.closePath();
  const cursor = new THREE.Group();
  const arrowGeo = new THREE.ExtrudeGeometry(arrow, { depth: 0.08, bevelEnabled: false });
  arrowGeo.translate(-0.3, 0.55, -0.04);
  add(new THREE.Mesh(arrowGeo, std({ color: 0xffffff, roughness: 0.5 })), cursor);
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(arrowGeo), new THREE.LineBasicMaterial({ color: 0x1f1a2e }));
  cursor.add(outline);
  cursor.scale.setScalar(1.6);
  cursor.position.set(-0.4, 7.4, cz + 0.6);
  root.add(cursor);
  const string = add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, height - 8.3), std({ color: 0x1f1a2e })), root, false);
  string.position.set(-0.4, (height + 8.3) / 2, cz + 0.6);

  // --- Collision (book-local rectangles → world) -----------------------------------------
  root.updateMatrixWorld(true);
  const corner = new THREE.Vector3();
  const toWorld = (x0, x1, z0, z1) => {
    const a = root.localToWorld(corner.set(x0, 0, z0)).clone();
    const b = root.localToWorld(corner.set(x1, 0, z1)).clone();
    return { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) };
  };
  const colliders = [
    toWorld(maxX - 0.8, maxX, photoZ - 1.35, photoZ + 1.35), // knob console
    toWorld(tableAt.x - 0.6, tableAt.x + 0.6, tableAt.z - 0.45, tableAt.z + 0.45), // stamp table
    toWorld(1.7, 2.2, minZ + 1.65, minZ + 2.15), // little Mitra
  ];

  const world = (v) => root.localToWorld(v.clone());

  return {
    root,
    mitra,
    colliders,
    contains: (p) => insideBook(book.layout, p),
    world,
    titleBar: { draw: drawTitleBar },
    layers: { rows: layerRows, rowY: ROW_Y, draw: drawPostcard, stand: new THREE.Vector3(panelX - 0.3, 0, minZ + 3.4), artStand: new THREE.Vector3(art.x, 0, minZ + 3) },
    tone: { draw: drawPhoto, knobs, stand: new THREE.Vector3(maxX - 1.9, 0, photoZ) },
    stamp: { object: stamp, home: stampHome, tableStand: new THREE.Vector3(tableAt.x + 1.2, 0, tableAt.z - 0.4) },
    print: { mesh: printMesh, draw: drawPrint, sampleMark, stand: new THREE.Vector3(minX + 2.6, 0, printZ) },
    /** The cursor sways a little on its string. */
    update(dt, t, still) {
      if (still) return;
      cursor.rotation.y = Math.sin(t * 0.35) * 0.5;
      cursor.rotation.z = Math.sin(t * 0.9) * 0.04;
    },
  };
}
