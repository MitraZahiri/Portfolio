/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · HAND-DRAWN SVG PRIMITIVES
 * ==============================================================================
 * Small string builders for the sticker/ink illustration style: thick ink
 * outlines, flat crayon fills, little people, trees and book-shaped buildings.
 * All output is static markup built from trusted, local values.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

export const INK = '#1f1a2e';
export const PAPER = '#fff4dc';
export const PAGE_LINE = '#e2cfa5';

/** Ink stroke attributes (thickness in viewBox units). */
export const ink = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export const pts = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

export function poly(list, fill, w = 3, extra = '') {
  return `<polygon points="${pts(list)}" fill="${fill}" ${ink(w)} ${extra}/>`;
}

export function rect(x, y, w, h, fill, r = 0, sw = 3, extra = '') {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${ink(sw)} ${extra}/>`;
}

export function line(x1, y1, x2, y2, color = INK, w = 3) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
}

/** Arched window / door outline path (round top), bottom-left at (x, y + h). */
export function archPath(x, y, w, h) {
  const r = w / 2;
  return `M${x} ${y + h} V${y + r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h} Z`;
}

/** Grid of small windows with mullions. */
export function windows(x0, y0, cols, rows, ww, wh, gapX, gapY, glass, frame = PAPER) {
  let out = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = x0 + c * (ww + gapX);
      const y = y0 + r * (wh + gapY);
      out += rect(x, y, ww, wh, frame, 3, 2.5);
      out += rect(x + 4, y + 4, ww - 8, wh - 8, glass, 2, 2);
      out += line(x + ww / 2, y + 4, x + ww / 2, y + wh - 4, INK, 1.8);
    }
  }
  return out;
}

/** A little person standing with feet at (x, y). */
export function person(x, y, { shirt = '#f2553c', hair = INK, skin = '#f6c9a4', pants = '#2f5ea8', s = 1, flip = false } = {}) {
  const t = `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;
  return `<g transform="${t}" class="person">
    <line x1="-4" y1="0" x2="-4" y2="-14" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <line x1="4" y1="0" x2="4" y2="-14" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <line x1="-4" y1="-2" x2="-4" y2="-13" stroke="${pants}" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="4" y1="-2" x2="4" y2="-13" stroke="${pants}" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="-9" y="-32" width="18" height="20" rx="7" fill="${shirt}" ${ink(2.5)}/>
    <circle cx="0" cy="-40" r="9" fill="${skin}" ${ink(2.5)}/>
    <path d="M-9 -40 C-10 -52 10 -53 9 -41 C5 -46 -3 -47 -9 -40 Z" fill="${hair}" ${ink(2)}/>
  </g>`;
}

/** A round crayon tree. */
export function tree(x, y, s = 1, leaf = '#8ccf4d') {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-5" y="-28" width="10" height="28" rx="3" fill="#a0673c" ${ink(2.5)}/>
    <path d="M-28 -34 C-40 -56 -20 -78 -4 -70 C2 -88 30 -82 30 -62 C46 -54 38 -30 22 -30 C12 -20 -16 -20 -28 -34 Z" fill="${leaf}" ${ink(3)}/>
    <path d="M-10 -52 q6 -6 12 0 M8 -44 q6 -6 12 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
  </g>`;
}

/** Potted plant with big leaves. */
export function plant(x, y, s = 1, pot = '#f2553c') {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-30 -70 C-48 -110 -10 -126 -4 -84 Z" fill="#4fae5b" ${ink(2.5)}/>
    <path d="M30 -74 C50 -116 8 -130 4 -86 Z" fill="#8ccf4d" ${ink(2.5)}/>
    <path d="M0 -60 C-14 -120 26 -140 12 -66 Z" fill="#4fae5b" ${ink(2.5)}/>
    <path d="M-26 -52 L26 -52 L20 0 L-20 0 Z" fill="${pot}" ${ink(3)}/>
    <rect x="-30" y="-60" width="60" height="12" rx="4" fill="${pot}" ${ink(3)}/>
  </g>`;
}

/**
 * A standing book seen in oblique projection: coloured cover in front, page
 * fore-edge on the right, page block on top. Returns markup for the shell
 * only; callers add windows, doors and signs on the cover.
 */
export function bookShell({ x, y, w, h, d = 70, color, shade }) {
  const ox = d * 0.75;
  const oy = -d * 0.55;
  let out = '';

  // Page block on top
  out += poly([[x, y], [x + ox, y + oy], [x + w + ox, y + oy], [x + w, y]], PAPER);
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    out += line(x + ox * t + 6, y + oy * t, x + w + ox * t - 4, y + oy * t, PAGE_LINE, 1.6);
  }

  // Fore-edge on the right
  out += poly([[x + w, y], [x + w + ox, y + oy], [x + w + ox, y + h + oy], [x + w, y + h]], PAPER);
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    out += line(x + w + ox * t, y + oy * t + 4, x + w + ox * t, y + h + oy * t - 4, PAGE_LINE, 1.6);
  }
  // Back cover edge
  out += poly([[x + w + ox - 5, y + oy + 3], [x + w + ox, y + oy], [x + w + ox, y + h + oy], [x + w + ox - 5, y + h + oy + 3]], shade, 2);

  // Front cover with a darker spine band on the left
  out += rect(x - 4, y - 2, w + 6, h + 4, color, 6);
  out += `<rect x="${x - 4}" y="${y - 2}" width="16" height="${h + 4}" rx="6" fill="${shade}" ${ink(3)}/>`;
  out += line(x + 12, y + 2, x + 12, y + h - 2, INK, 2);
  return out;
}
