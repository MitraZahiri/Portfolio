/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · CITY ILLUSTRATION
 * ==============================================================================
 * The city map: a sticker-cut cluster of book-buildings on the blueprint
 * table. Each building is one part of Mitra's mind (see data/mind.js).
 * viewBox: 0 0 1200 860.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import {
  INK,
  PAPER,
  ink,
  poly,
  rect,
  line,
  archPath,
  windows,
  person,
  tree,
  plant,
  bookShell,
} from '../draw.js';

export const CITY_VIEWBOX = '0 0 1200 860';

const label = (x, y, text, size = 22, fill = INK, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Fredoka, sans-serif" font-weight="700" font-size="${size}" fill="${fill}">${text}</text>`;

function lockTag(x, y) {
  return `<g class="lock-tag" transform="translate(${x} ${y}) rotate(-8)">
    ${rect(-36, -16, 72, 32, PAPER, 8, 2.5)}
    <rect x="-27" y="-6" width="14" height="12" rx="2" fill="${INK}"/>
    <path d="M-24 -6 v-4 a4 4 0 0 1 8 0 v4" fill="none" stroke="${INK}" stroke-width="2.5"/>
    ${label(10, 6, 'soon', 16, INK)}
  </g>`;
}

function sunEmblem(cx, cy, r) {
  let rays = '';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rays += line(cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5), cx + Math.cos(a) * (r + 15), cy + Math.sin(a) * (r + 15), INK, 3);
  }
  return `${rays}<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ff8a3d" ${ink(3)}/>
    <path d="M${cx - r * 0.45} ${cy + 2} q${r * 0.45} ${r * 0.5} ${r * 0.9} 0" fill="none" ${ink(2.5)}/>
    <circle cx="${cx - r * 0.3}" cy="${cy - r * 0.2}" r="2.5" fill="${INK}"/>
    <circle cx="${cx + r * 0.3}" cy="${cy - r * 0.2}" r="2.5" fill="${INK}"/>`;
}

function gear(cx, cy, r) {
  let teeth = '';
  for (let i = 0; i < 8; i++) {
    const deg = i * 45;
    teeth += `<rect x="${cx - 6}" y="${cy - r - 10}" width="12" height="16" rx="2" fill="#ffc93c" ${ink(2.5)} transform="rotate(${deg} ${cx} ${cy})"/>`;
  }
  return `${teeth}<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffc93c" ${ink(3)}/><circle cx="${cx}" cy="${cy}" r="${r * 0.38}" fill="#c23a26" ${ink(2.5)}/>`;
}

// --- Buildings -----------------------------------------------------------------

function curiosityTower() {
  const b = { x: 170, y: 120, w: 160, h: 380, d: 60, color: '#8ccf4d', shade: '#5fa63a' };
  return `${bookShell(b)}
    ${windows(196, 160, 2, 5, 44, 40, 20, 22, '#bfe9ff')}
    ${rect(196, 456, 108, 32, PAPER, 8, 2.5)}${label(250, 480, 'WHY?', 22)}
    ${line(300, 100, 300, 40, INK, 3)}
    <path d="M300 42 L340 52 L300 64 Z" fill="#f2553c" ${ink(2.5)}/>
    ${person(262, 104, { shirt: '#7b6cf6', s: 0.9 })}
    ${rect(244, 64, 26, 18, PAPER, 2, 2)}`;
}

function memoryArchive() {
  const b = { x: 700, y: 210, w: 210, h: 260, d: 80, color: '#f59ac0', shade: '#d9719b' };
  let spines = '';
  const colors = ['#ffc93c', '#2ec4b6', '#f2553c', '#7b6cf6', '#8ccf4d', PAPER];
  for (let r = 0; r < 2; r++) {
    let x = 728;
    let k = r * 3;
    while (x < 880) {
      const w = 10 + ((k * 7) % 9);
      spines += rect(x, 372 + r * 46, w, 38 - ((k * 5) % 10), colors[k % colors.length], 2, 2);
      x += w + 3;
      k++;
    }
    spines += rect(722, 410 + r * 46, 168, 6, '#a0673c', 2, 2);
  }
  return `${bookShell(b)}
    ${label(805, 250, 'ARCHIVE', 24)}
    <circle cx="805" cy="305" r="40" fill="${PAPER}" ${ink(3)}/>
    <circle cx="805" cy="305" r="31" fill="#bfe9ff" ${ink(2.5)}/>
    ${line(805, 274, 805, 336, INK, 2)}${line(774, 305, 836, 305, INK, 2)}
    ${spines}`;
}

function noiseStudio() {
  const b = { x: 420, y: 230, w: 230, h: 270, d: 70, color: '#4f8be6', shade: '#2f63b5' };
  return `${bookShell(b)}
    <text x="440" y="300" font-family="Fredoka, sans-serif" font-weight="700" font-size="50" fill="#ffc93c" stroke="${INK}" stroke-width="3" paint-order="stroke" transform="rotate(-4 535 290)">IDEAS?!</text>
    ${windows(448, 330, 3, 2, 46, 40, 16, 20, '#bfe9ff')}
    ${rect(462, 440, 50, 60, '#2f63b5', 4, 3)}
    <circle cx="502" cy="472" r="3" fill="${INK}"/>
    ${line(600, 290, 612, 500, INK, 3)}${line(630, 290, 642, 500, INK, 3)}
    ${[320, 360, 400, 440, 480].map((y) => line(601 + (y - 290) * 0.057, y, 631 + (y - 290) * 0.057, y, INK, 2.5)).join('')}
    ${person(624, 378, { shirt: '#f59ac0', s: 0.85 })}
    <path d="M560 316 q10 -16 24 -4" fill="none" stroke="#f2553c" stroke-width="4" stroke-linecap="round"/>`;
}

function nightWorkshop() {
  const b = { x: 70, y: 430, w: 190, h: 250, d: 60, color: '#f2553c', shade: '#c23a26' };
  return `${bookShell(b)}
    ${gear(165, 492, 28)}
    ${windows(96, 548, 3, 1, 42, 38, 14, 0, '#ffd27a')}
    ${rect(110, 610, 48, 70, '#c23a26', 4, 3)}
    ${rect(180, 618, 60, 34, PAPER, 6, 2.5)}${label(210, 641, 'MAKE', 18)}`;
}

function quietGarden() {
  const b = { x: 820, y: 500, w: 240, h: 170, d: 70, color: '#4fae5b', shade: '#2f7d3b' };
  let arches = '';
  for (let i = 0; i < 3; i++) {
    arches += `<path d="${archPath(848 + i * 72, 558, 50, 84)}" fill="#f59ac0" ${ink(3)}/>`;
  }
  return `${bookShell(b)}
    ${label(940, 538, 'quiet', 26, PAPER)}
    ${arches}
    ${tree(872, 484, 0.62)}
    ${tree(990, 470, 0.72, '#8ccf4d')}
    ${plant(1050, 462, 0.4, '#f59ac0')}`;
}

function sunlitHall() {
  const b = { x: 380, y: 470, w: 330, h: 270, d: 80, color: '#ffc93c', shade: '#e0a521' };
  return `${bookShell(b)}
    ${rect(410, 486, 276, 42, PAPER, 10, 3)}
    ${label(548, 516, 'THE SUNLIT HALL', 25)}
    ${sunEmblem(548, 558, 20)}
    <path class="hall-door-glow" d="${archPath(500, 588, 96, 152)}" fill="#fff1b0" ${ink(3)}/>
    <path d="${archPath(510, 600, 76, 140)}" fill="#bfe9ff" ${ink(2.5)}/>
    <path d="M510 690 Q548 676 586 690 V740 H510 Z" fill="#2ec4b6" ${ink(2.5)}/>
    <g class="hall-door-leaves">
      <path d="M510 740 V638 A38 38 0 0 1 548 600 V740 Z" fill="#f2553c" ${ink(2.5)}/>
      <path d="M548 740 V600 A38 38 0 0 1 586 638 V740 Z" fill="#f2553c" ${ink(2.5)}/>
      ${rect(520, 640, 18, 70, '#ffd27a', 9, 2)}${rect(558, 640, 18, 70, '#ffd27a', 9, 2)}
    </g>
    ${windows(404, 596, 2, 2, 38, 48, 12, 18, '#2ec4b6')}
    ${windows(614, 596, 2, 2, 38, 48, 12, 18, '#2ec4b6')}
    <g transform="translate(600 668) rotate(8)">${rect(0, 0, 50, 24, PAPER, 6, 2)}${label(25, 18, 'OPEN', 14, '#f2553c')}</g>`;
}

// --- Scenery -------------------------------------------------------------------

function sky() {
  let rays = '';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    rays += line(1080 + Math.cos(a) * 60, 110 + Math.sin(a) * 60, 1080 + Math.cos(a) * 80, 110 + Math.sin(a) * 80, INK, 3);
  }
  const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 C-6 -22 20 -30 30 -18 C38 -36 70 -32 72 -12 C92 -14 96 10 78 14 L4 14 C-12 14 -12 2 0 0 Z" fill="${PAPER}" ${ink(3)}/>`;
  return `<g class="city-sky">
    <g class="city-sun">${rays}<circle cx="1080" cy="110" r="50" fill="#ffc93c" ${ink(3)}/></g>
    <g class="cloud cloud-a">${cloud(120, 90, 1)}</g>
    <g class="cloud cloud-b">${cloud(820, 70, 0.8)}</g>
    <path d="M560 70 q10 -10 20 0 q10 -10 20 0 M620 100 q8 -8 16 0 q8 -8 16 0" fill="none" ${ink(2.5)}/>
  </g>`;
}

function ground() {
  // White sticker backing + ruled paper sheet the city stands on
  let rules = '';
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    rules += line(40 + 25 * t, 700 + 120 * t, 1150 + 30 * t, 640 + 120 * t, '#e2cfa5', 2);
  }
  return `<path d="M28 706 L58 420 L150 396 L152 74 L350 34 L392 184 L560 178 L690 152 L990 142 L1004 384 L1128 414 L1192 640 L1196 788 L56 846 Z" fill="#ffffff" stroke="#ffffff" stroke-width="28" stroke-linejoin="round"/>
    ${poly([[40, 700], [1150, 640], [1182, 762], [64, 822]], PAPER)}
    ${rules}
    <path d="M520 740 L590 740 L640 830 L470 830 Z" fill="#ffe7a8" ${ink(2.5)}/>`;
}

const BUILDING_ART = {
  'memory-archive': memoryArchive,
  'curiosity-tower': curiosityTower,
  'noise-studio': noiseStudio,
  'quiet-garden': quietGarden,
  'night-workshop': nightWorkshop,
  'sunlit-hall': sunlitHall,
};

/** Back-to-front painting order. */
export const PAINT_ORDER = ['memory-archive', 'curiosity-tower', 'noise-studio', 'quiet-garden', 'night-workshop', 'sunlit-hall'];

/** Where each building's "soon" tag sits (on its top page block). */
const LOCK_SPOTS = {
  'curiosity-tower': [212, 106],
  'memory-archive': [752, 196],
  'noise-studio': [478, 214],
  'night-workshop': [116, 418],
  'quiet-garden': [928, 488],
};

/** Gold star sticker for a building whose thoughts are all found. */
function starBadge(x, y) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 30 : 13;
    pts.push(`${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`);
  }
  return `<g class="star-badge"><polygon points="${pts.join(' ')}" fill="#ffc93c" ${ink(3)}/></g>`;
}

const STAR_SPOTS = { 'sunlit-hall': [700, 470] };

/**
 * @param {{ id: string, name: string, part: string, open: boolean }[]} buildings
 * @param {(id: string) => string} stateLabel extra accessible state, e.g. "2 of 4 thoughts found"
 * @param {(id: string) => boolean} [isComplete]
 */
export function renderCity(buildings, stateLabel, isComplete = () => false) {
  const byId = Object.fromEntries(buildings.map((b) => [b.id, b]));
  const groups = PAINT_ORDER.map((id) => {
    const b = byId[id];
    const status = b.open ? `Open. ${stateLabel(id)}` : 'Locked — coming soon.';
    const lock = !b.open && LOCK_SPOTS[id] ? lockTag(...LOCK_SPOTS[id]) : '';
    const star = b.open && isComplete(id) && STAR_SPOTS[id] ? starBadge(...STAR_SPOTS[id]) : '';
    return `<g class="building ${b.open ? 'is-open' : 'is-locked'}" data-id="${id}" role="button" tabindex="0"
        aria-label="${b.name}, ${b.part}. ${status}">
      <g class="building-body">${BUILDING_ART[id]()}${lock}${star}</g>
    </g>`;
  }).join('');

  return `<svg class="city-svg" viewBox="${CITY_VIEWBOX}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="The city map">
    ${sky()}
    ${ground()}
    ${groups}
    <g class="city-visitor">
      ${person(560, 800, { shirt: '#f4b02a', hair: INK, pants: '#2f5ea8', s: 1.1 })}
      <g transform="translate(578 724)">
        <path d="M0 0 h86 a10 10 0 0 1 10 10 v22 a10 10 0 0 1 -10 10 h-62 l-14 12 l2 -12 h-12 a10 10 0 0 1 -10 -10 v-22 a10 10 0 0 1 10 -10 Z" fill="${PAPER}" ${ink(2.5)}/>
        <text x="43" y="27" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="22" fill="${INK}">come in!</text>
      </g>
    </g>
  </svg>`;
}
