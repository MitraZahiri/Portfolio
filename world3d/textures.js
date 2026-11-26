/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · PROCEDURAL MATERIAL LIBRARY
 * ==============================================================================
 * Every surface is painted on a canvas at load time — cobblestones, plaster,
 * terracotta tiles, page edges, cloth book covers, wood, water normals — so
 * the town ships with zero image files.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';

function canvas(size = 512, h = size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = h;
  return [c, c.getContext('2d')];
}

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function toTexture(c, repeatX = 1, repeatY = 1, color = true) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Fine speckle noise over a base colour (plaster, stucco, cloth). */
function speckle(ctx, w, h, rand, alpha = 0.06, count = 9000) {
  for (let i = 0; i < count; i++) {
    const v = rand() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * rand()})`;
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
  }
}

export function cobblestone() {
  const [c, ctx] = canvas(512);
  const rand = seeded(11);
  ctx.fillStyle = '#8e8273';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 10;
  for (let r = 0; r < rows; r++) {
    const y = r * (512 / rows);
    let x = (r % 2) * -26;
    while (x < 512) {
      const w = 40 + rand() * 26;
      const tone = 150 + rand() * 50;
      ctx.fillStyle = `rgb(${tone + 12},${tone + 4},${tone - 10})`;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, w - 6, 512 / rows - 6, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 8, y + 6, w - 20, 4);
      x += w;
    }
  }
  speckle(ctx, 512, 512, rand, 0.08);
  return toTexture(c, 8, 40);
}

export function plaster(base = '#fff1d6', seed = 3) {
  const [c, ctx] = canvas(256);
  const rand = seeded(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(120, 90, 50, ${0.02 * rand()})`;
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 10 + rand() * 40, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, 256, 256, rand, 0.05, 4000);
  return toTexture(c, 4, 4);
}

/** Book-cloth cover: base colour with a woven grain. */
export function bookCloth(base) {
  const [c, ctx] = canvas(256);
  const rand = seeded(base.length * 31);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) {
    ctx.fillStyle = `rgba(0,0,0,${0.03 + 0.03 * rand()})`;
    ctx.fillRect(0, i, 256, 1);
    ctx.fillStyle = `rgba(255,255,255,${0.02 * rand()})`;
    ctx.fillRect(i, 0, 1, 256);
  }
  speckle(ctx, 256, 256, rand, 0.04, 3000);
  return toTexture(c, 3, 3);
}

/** Page edges: cream with fine parallel lines (used for page blocks). */
export function pageEdges() {
  const [c, ctx] = canvas(64, 512);
  const rand = seeded(7);
  ctx.fillStyle = '#f7ecd2';
  ctx.fillRect(0, 0, 64, 512);
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = `rgba(150,120,80,${0.12 + rand() * 0.18})`;
    ctx.fillRect(0, y, 64, 1);
  }
  return toTexture(c, 1, 1);
}

export function terracottaTiles() {
  const [c, ctx] = canvas(512);
  const rand = seeded(19);
  const n = 4;
  const s = 512 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const warm = (i + j) % 2 === 0;
      const tone = rand() * 16;
      ctx.fillStyle = warm ? `rgb(${226 - tone},${138 - tone},${86 - tone})` : `rgb(${250 - tone},${238 - tone},${214 - tone})`;
      ctx.fillRect(i * s, j * s, s, s);
    }
  }
  ctx.strokeStyle = 'rgba(90,60,40,0.55)';
  ctx.lineWidth = 4;
  for (let k = 0; k <= n; k++) {
    ctx.beginPath();
    ctx.moveTo(k * s, 0);
    ctx.lineTo(k * s, 512);
    ctx.moveTo(0, k * s);
    ctx.lineTo(512, k * s);
    ctx.stroke();
  }
  speckle(ctx, 512, 512, rand, 0.06);
  return toTexture(c, 5, 5);
}

export function wood(base = '#a0673c') {
  const [c, ctx] = canvas(256);
  const rand = seeded(5);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    ctx.strokeStyle = `rgba(60,30,10,${0.05 + rand() * 0.12})`;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    const y = rand() * 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(80, y + rand() * 10 - 5, 170, y + rand() * 10 - 5, 256, y);
    ctx.stroke();
  }
  return toTexture(c, 1, 1);
}

export function grass() {
  const [c, ctx] = canvas(256);
  const rand = seeded(23);
  ctx.fillStyle = '#6fae45';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const g = 120 + rand() * 80;
    ctx.fillStyle = `rgba(${g * 0.45},${g},${g * 0.3},0.5)`;
    ctx.fillRect(rand() * 256, rand() * 256, 1, 2 + rand() * 3);
  }
  return toTexture(c, 60, 60);
}

export function sand() {
  const [c, ctx] = canvas(256);
  const rand = seeded(29);
  ctx.fillStyle = '#e8d3a5';
  ctx.fillRect(0, 0, 256, 256);
  speckle(ctx, 256, 256, rand, 0.12, 8000);
  return toTexture(c, 40, 10);
}

/** Tangent-space normal map of soft overlapping ripples, for the sea. */
export function waterNormals() {
  const size = 256;
  const [c, ctx] = canvas(size);
  const img = ctx.createImageData(size, size);
  const h = new Float32Array(size * size);
  const rand = seeded(41);
  const waves = Array.from({ length: 9 }, () => ({
    kx: Math.round(1 + rand() * 6),
    ky: Math.round(1 + rand() * 6),
    p: rand() * Math.PI * 2,
    a: 0.4 + rand(),
  }));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      waves.forEach((w) => {
        v += w.a * Math.sin(((x * w.kx + y * w.ky) / size) * Math.PI * 2 + w.p);
      });
      h[y * size + x] = v;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)];
      const dy = h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x];
      const nx = -dx * 0.6;
      const ny = -dy * 0.6;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return toTexture(c, 60, 40, false);
}

/** A painted sign board (title + optional subtitle). */
export function signTexture(title, subtitle = '', { bg = '#fff8e8', ink = '#1f1a2e', accent = '#f2553c', w = 1024, h = 256 } = {}) {
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Shrink long titles so they always fit inside the frame
  let size = subtitle ? h * 0.32 : h * 0.42;
  ctx.font = `700 ${size}px Fredoka, "Trebuchet MS", sans-serif`;
  while (ctx.measureText(title).width > w * 0.86 && size > 20) {
    size -= 4;
    ctx.font = `700 ${size}px Fredoka, "Trebuchet MS", sans-serif`;
  }
  ctx.fillText(title, w / 2, subtitle ? h * 0.42 : h / 2 + size * 0.06);
  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = `700 ${h * 0.24}px Caveat, cursive`;
    ctx.fillText(subtitle, w / 2, h * 0.76);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
