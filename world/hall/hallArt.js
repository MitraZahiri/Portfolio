/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE SUNLIT HALL (illustration)
 * ==============================================================================
 * A bright hall open to the sea. Every interactive piece carries an id the
 * puzzle modules attach to. viewBox: 0 0 1600 900.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { INK, PAPER, ink, poly, rect, line, archPath, person, plant } from '../draw.js';

export const HALL_VIEWBOX = '0 0 1600 900';
export const HORIZON_Y = 470;
export const ARCH_CENTERS = [480, 800, 1120];
const ARCH_W = 240;
const ARCH_TOP = 200;
const FLOOR_Y = 640;

// Rose window slots (glass puzzle) — shapes are centred on these points
export const ROSE = { cx: 800, cy: 110 };
export const GLASS_SLOTS = {
  triangle: { x: 772, y: 126 },
  circle: { x: 800, y: 78 },
  diamond: { x: 830, y: 128 },
};
export const GLASS_HOMES = {
  triangle: { x: 380, y: 780 },
  circle: { x: 1185, y: 735 },
  diamond: { x: 150, y: 740 },
};
const GLASS_COLORS = { triangle: '#f2553c', circle: '#ffc93c', diamond: '#4f8be6' };

// Frame-within-frame puzzle
export const FRAME_HOME = { x: 165, y: 380 };
export const FRAME_TARGET = { x: 1445, y: 450 };

// Hidden grid marks (on 40-unit grid intersections)
export const GRID_MARKS = [
  { id: 'mark-wall', x: 280, y: 160 },
  { id: 'mark-sky', x: 1280, y: 120 },
  { id: 'mark-floor', x: 1360, y: 720 },
];

export function glassShape(kind, fill, extra = '') {
  if (kind === 'triangle') return poly([[0, -28], [24, 14], [-24, 14]], fill, 3, extra);
  if (kind === 'circle') return `<circle r="20" fill="${fill}" ${ink(3)} ${extra}/>`;
  return poly([[0, -28], [22, 0], [0, 28], [-22, 0]], fill, 3, extra);
}

// --- Sea views (horizon puzzle) ------------------------------------------------

function seaView(cx, kind) {
  const x0 = cx - 170;
  let extra = '';
  if (kind === 'sun') {
    extra += `<circle cx="${cx}" cy="370" r="64" fill="#fff3b0" opacity="0.7"/>
      <circle cx="${cx}" cy="370" r="44" fill="#ffc93c" ${ink(3)}/>`;
  }
  if (kind === 'boat') {
    extra += `<g transform="translate(${cx - 40} ${HORIZON_Y})"><g class="boat">
      <path d="M-34 -4 L34 -4 L22 12 L-22 12 Z" fill="#f2553c" ${ink(2.5)}/>
      <line x1="0" y1="-4" x2="0" y2="-66" stroke="${INK}" stroke-width="3"/>
      <path d="M3 -62 L36 -10 L3 -10 Z" fill="${PAPER}" ${ink(2.5)}/>
      <path d="M-3 -54 L-26 -10 L-3 -10 Z" fill="#ffc93c" ${ink(2.5)}/>
    </g></g>`;
  }
  if (kind === 'island') {
    extra += `<path d="M${cx - 10} ${HORIZON_Y} C${cx + 10} ${HORIZON_Y - 50} ${cx + 70} ${HORIZON_Y - 56} ${cx + 100} ${HORIZON_Y}" fill="#8ccf4d" ${ink(3)}/>
      <path d="M${cx + 46} ${HORIZON_Y - 40} q-4 -26 6 -40 M${cx + 52} ${HORIZON_Y - 80} q-18 -4 -24 8 M${cx + 52} ${HORIZON_Y - 80} q18 -6 24 6" fill="none" ${ink(2.5)}/>`;
  }
  let waves = '';
  [[505, -90], [540, 30], [575, -40], [610, 60], [650, -110]].forEach(([y, dx]) => {
    waves += `<path d="M${cx + dx} ${y} q12 -10 24 0 q12 -10 24 0" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.9"/>`;
  });
  const cloud = (x, y) =>
    `<path d="M${x} ${y} c-4 -14 14 -20 20 -10 c6 -14 30 -10 28 4 c12 0 12 14 0 14 h-44 c-10 0 -12 -8 -4 -8 Z" fill="#ffffff" ${ink(2.5)}/>`;
  return `<rect x="${x0}" y="-280" width="340" height="${HORIZON_Y + 280}" fill="url(#hall-sky)"/>
    ${cloud(cx - 90, 280)}${cloud(cx + 50, 330)}
    ${extra}
    <rect x="${x0}" y="${HORIZON_Y}" width="340" height="560" fill="url(#hall-sea)"/>
    ${line(x0, HORIZON_Y, x0 + 340, HORIZON_Y, INK, 3)}
    ${waves}`;
}

function arch(cx, index) {
  const x = cx - ARCH_W / 2;
  const d = archPath(x, ARCH_TOP, ARCH_W, FLOOR_Y - ARCH_TOP);
  const kind = ['boat', 'sun', 'island'][index];
  const id = ['view-left', 'view-mid', 'view-right'][index];
  let balusters = '';
  for (let bx = x + 14; bx < x + ARCH_W - 8; bx += 26) {
    balusters += rect(bx, 598, 12, 34, PAPER, 6, 2);
  }
  return `<clipPath id="clip-${id}"><path d="${d}"/></clipPath>
    <g class="sea-view" id="${id}" clip-path="url(#clip-${id})" data-index="${index}">
      <g class="view-content">${seaView(cx, kind)}</g>
    </g>
    <path d="${d}" fill="none" stroke="#ffc93c" stroke-width="22"/>
    <path d="${archPath(x - 11, ARCH_TOP - 11, ARCH_W + 22, FLOOR_Y - ARCH_TOP + 11)}" fill="none" ${ink(3)}/>
    <path d="${archPath(x + 11, ARCH_TOP + 11, ARCH_W - 22, FLOOR_Y - ARCH_TOP - 11)}" fill="none" ${ink(3)}/>
    <g class="balustrade">${rect(x + 6, 586, ARCH_W - 12, 12, PAPER, 4, 2.5)}${balusters}${rect(x + 6, 628, ARCH_W - 12, 10, PAPER, 3, 2.5)}</g>
    <path class="curtain curtain-l" d="M${x - 8} ${ARCH_TOP - 4} C${x + 30} ${ARCH_TOP + 100} ${x - 30} ${ARCH_TOP + 230} ${x + 6} ${ARCH_TOP + 330} C${x + 14} ${ARCH_TOP + 390} ${x - 30} ${FLOOR_Y - 20} ${x - 38} ${FLOOR_Y} L${x - 58} ${FLOOR_Y} C${x - 58} ${ARCH_TOP + 300} ${x - 52} ${ARCH_TOP + 100} ${x - 34} ${ARCH_TOP - 4} Z" fill="#ffffff" ${ink(2.5)}/>
    <path class="curtain curtain-r" d="M${x + ARCH_W + 8} ${ARCH_TOP - 4} C${x + ARCH_W - 30} ${ARCH_TOP + 100} ${x + ARCH_W + 30} ${ARCH_TOP + 230} ${x + ARCH_W - 6} ${ARCH_TOP + 330} C${x + ARCH_W - 14} ${ARCH_TOP + 390} ${x + ARCH_W + 30} ${FLOOR_Y - 20} ${x + ARCH_W + 38} ${FLOOR_Y} L${x + ARCH_W + 58} ${FLOOR_Y} C${x + ARCH_W + 58} ${ARCH_TOP + 300} ${x + ARCH_W + 52} ${ARCH_TOP + 100} ${x + ARCH_W + 34} ${ARCH_TOP - 4} Z" fill="#ffffff" ${ink(2.5)}/>`;
}

// --- Room ----------------------------------------------------------------------

function floor() {
  const vp = { x: 800, y: 300 };
  const rows = [FLOOR_Y, 676, 722, 780, 850, 940];
  const project = (xb, y) => vp.x + (xb - vp.x) * ((y - vp.y) / (900 - vp.y));
  let tiles = '';
  for (let r = 0; r < rows.length - 1; r++) {
    for (let c = -12; c < 12; c++) {
      const xa = 800 + c * 150;
      const xb = xa + 150;
      const y0 = rows[r];
      const y1 = rows[r + 1];
      const fill = (r + c) % 2 === 0 ? '#f6a96b' : '#fff1d6';
      tiles += `<polygon points="${project(xa, y0)},${y0} ${project(xb, y0)},${y0} ${project(xb, y1)},${y1} ${project(xa, y1)},${y1}" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;
    }
  }
  // Sunlight spilling from each arch onto the tiles
  const light = ARCH_CENTERS.map(
    (cx) =>
      `<polygon points="${cx - 110},${FLOOR_Y} ${cx + 110},${FLOOR_Y} ${cx + 200 + (cx - 800) * 0.4},900 ${cx - 160 + (cx - 800) * 0.4},900" fill="#fff6b8" opacity="0.45"/>`
  ).join('');
  return `<g class="floor">${tiles}${light}</g>${line(0, FLOOR_Y, 1600, FLOOR_Y, INK, 3)}`;
}

function wall() {
  let wainscot = '';
  [[0, 350], [610, 70], [930, 70], [1250, 350]].forEach(([x, w]) => {
    wainscot += rect(x, 560, w, 80, '#f59ac0', 0, 3);
    for (let px = x + 20; px < x + w - 30; px += 70) wainscot += rect(px, 574, 50, 52, '#f7b3d0', 6, 2);
  });
  return `${rect(-4, -4, 1608, FLOOR_Y + 4, '#fff1d6', 0, 3)}
    ${rect(-4, -4, 1608, 34, '#ffc93c', 0, 3)}
    ${wainscot}
    ${rect(615, 30, 50, 530, '#ffe7a8', 0, 3)}${rect(935, 30, 50, 530, '#ffe7a8', 0, 3)}
    ${rect(605, 30, 70, 22, '#ffc93c', 4, 3)}${rect(925, 30, 70, 22, '#ffc93c', 4, 3)}`;
}

function roseWindow() {
  const { cx, cy } = ROSE;
  let spokes = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    spokes += line(cx, cy, cx + Math.cos(a) * 66, cy + Math.sin(a) * 66, '#e2cfa5', 2);
  }
  const slots = Object.entries(GLASS_SLOTS)
    .map(
      ([kind, p]) =>
        `<g class="glass-slot" id="slot-${kind}" data-kind="${kind}" transform="translate(${p.x} ${p.y})"><g class="slot-shape">${glassShape(kind, '#fff8e8', 'stroke-dasharray="6 5"')}</g></g>`
    )
    .join('');
  return `<g id="rose-window">
    <circle cx="${cx}" cy="${cy}" r="80" fill="#ffc93c" ${ink(3)}/>
    <circle cx="${cx}" cy="${cy}" r="66" fill="#fff8e8" ${ink(3)}/>
    ${spokes}${slots}
  </g>`;
}

function lightBeams() {
  return `<g id="light-beams" opacity="0" aria-hidden="true">
    <polygon points="760,140 786,140 700,900 560,900" fill="#f2553c" opacity="0.28"/>
    <polygon points="788,92 812,92 880,900 740,900" fill="#ffc93c" opacity="0.32"/>
    <polygon points="818,140 844,140 1060,900 920,900" fill="#4f8be6" opacity="0.28"/>
    <ellipse cx="640" cy="860" rx="90" ry="22" fill="#f2553c" opacity="0.35"/>
    <ellipse cx="810" cy="870" rx="90" ry="22" fill="#ffc93c" opacity="0.45"/>
    <ellipse cx="990" cy="860" rx="90" ry="22" fill="#4f8be6" opacity="0.35"/>
  </g>`;
}

/** The staircase, drawn in a 190×440 box; `sketch` renders it as pencil lines. */
function stairs(sketch) {
  const stroke = sketch ? `stroke="#8a8496" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="2 9"` : ink(3);
  const fill = (c) => (sketch ? 'none' : c);
  let steps = '';
  for (let i = 0; i < 9; i++) {
    const x = 96 - i * 9;
    const y = 404 - i * 34;
    steps += `<rect x="${x}" y="${y}" width="86" height="34" rx="3" fill="${fill(i % 2 ? '#ffc93c' : '#f2553c')}" ${stroke}/>`;
  }
  return `<path d="M30 30 h110 v100 h-110 Z" fill="${fill('#7b6cf6')}" ${stroke}/>
    <path d="M44 130 V64 A41 41 0 0 1 126 64 V130 Z" fill="${fill('#bfe9ff')}" ${stroke}/>
    <rect x="16" y="128" width="150" height="16" rx="4" fill="${fill('#ffe7a8')}" ${stroke}/>
    ${steps}
    <path d="M182 438 L120 140" fill="none" ${stroke}/>
    ${sketch ? '' : `<text x="85" y="22" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="17" fill="${INK}">CURIOSITY ↑</text>`}`;
}

function sketchFrame() {
  return `<g id="sketch-frame" class="draggable" role="button" tabindex="0" aria-label="A framed pencil sketch of a staircase" transform="translate(${FRAME_HOME.x} ${FRAME_HOME.y})">
    <path d="M-40 -130 L0 -176 L40 -130" fill="none" ${ink(2)}/>
    <circle cx="0" cy="-176" r="5" fill="${INK}"/>
    ${rect(-95, -130, 190, 260, '#f4b02a', 6, 3)}
    ${rect(-80, -115, 160, 230, '#fffdf5', 2, 2.5)}
    <g transform="translate(-58 -108) scale(0.6 0.5)">${stairs(true)}</g>
  </g>`;
}

function chalkTarget() {
  const { x, y } = FRAME_TARGET;
  return `<g id="chalk-target" class="drop-target" aria-label="A faint outline on the wall" transform="translate(${x} ${y})">
    <rect x="-95" y="-130" width="190" height="260" rx="6" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="10 8" opacity="0.4"/>
    <text y="12" text-anchor="middle" font-family="Caveat, cursive" font-size="44" fill="${INK}" opacity="0.35">?</text>
  </g>`;
}

function realStairs() {
  return `<g id="real-stairs" opacity="0" aria-hidden="true" transform="translate(1352 200)">${stairs(false)}</g>`;
}

function desk() {
  let ticks = '';
  for (let i = 0; i <= 14; i++) ticks += line(10 + i * 11, 0, 10 + i * 11, i % 5 === 0 ? 12 : 7, INK, 1.8);
  return `<g class="desk">
    ${rect(570, 794, 22, 100, '#1a8fa0', 4, 3)}${rect(1008, 794, 22, 100, '#1a8fa0', 4, 3)}
    ${poly([[590, 705], [1010, 705], [1050, 770], [550, 770]], '#2ec4b6')}
    ${rect(550, 770, 500, 26, '#1a8fa0', 3, 3)}
    <g class="sketchbook-prop">
      ${poly([[640, 696], [760, 690], [770, 742], [628, 748]], PAPER)}
      ${poly([[760, 690], [870, 698], [884, 746], [770, 742]], PAPER)}
      <path d="M650 712 q20 -14 40 0 t40 0 M660 728 q30 10 70 -4 M786 708 q30 -10 60 4 M792 724 l40 6" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g transform="translate(930 700)">${rect(-18, -36, 36, 40, '#f59ac0', 6, 3)}
      ${line(-8, -36, -14, -70, '#f2553c', 6)}${line(2, -36, 6, -76, '#4f8be6', 6)}${line(10, -36, 18, -64, '#8ccf4d', 6)}</g>
    <g transform="translate(994 716)">${rect(-16, -26, 32, 30, PAPER, 6, 3)}<path d="M16 -18 q14 0 12 12 q-2 8 -12 6" fill="none" ${ink(3)}/>
      <path d="M-6 -34 q-6 -8 0 -14 M6 -34 q-6 -8 0 -14" fill="none" stroke="${INK}" stroke-width="2" opacity="0.6"/></g>
    <g id="ruler" class="hall-prop" role="button" tabindex="0" aria-label="A designer’s ruler on the desk" aria-pressed="false" transform="translate(660 752) rotate(-4)">
      <rect x="0" y="-10" width="176" height="26" rx="3" fill="#ffc93c" ${ink(3)}/>
      <rect x="150" y="-34" width="26" height="74" rx="3" fill="#ffc93c" ${ink(3)}/>
      <g transform="translate(0 -10)">${ticks}</g>
    </g>
  </g>`;
}

function gridOverlay() {
  let lines = '';
  for (let x = 0; x <= 1600; x += 40) lines += `<line x1="${x}" y1="0" x2="${x}" y2="900" stroke-width="${x % 160 === 0 ? 2 : 1}"/>`;
  for (let y = 0; y <= 900; y += 40) lines += `<line x1="0" y1="${y}" x2="1600" y2="${y}" stroke-width="${y % 160 === 0 ? 2 : 1}"/>`;
  const marks = GRID_MARKS.map(
    (m) => `<g class="grid-mark" id="${m.id}" role="button" aria-label="A hidden mark on the grid" transform="translate(${m.x} ${m.y})">
      <circle r="22" fill="#ffffff" stroke="#2f5ea8" stroke-width="3"/>
      <path d="M0 0 m4 0 a4 4 0 1 1 -8 -2 a8 8 0 1 1 14 6 a14 14 0 1 1 -22 -12" fill="none" stroke="#f2553c" stroke-width="3" stroke-linecap="round"/>
    </g>`
  ).join('');
  return `<g id="grid-overlay" aria-hidden="true">
    <g class="grid-lines" stroke="#2f5ea8" opacity="0.38">${lines}</g>
    <g class="grid-marks">${marks}</g>
  </g>`;
}

function shards() {
  return Object.entries(GLASS_HOMES)
    .map(
      ([kind, p]) =>
        `<g class="glass-shard draggable" id="shard-${kind}" data-kind="${kind}" role="button" tabindex="0" aria-label="A ${kind}-shaped piece of coloured glass" transform="translate(${p.x} ${p.y})">
        ${glassShape(kind, GLASS_COLORS[kind])}
        <path d="M-6 -8 l6 -6" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
      </g>`
    )
    .join('');
}

function littleMitra() {
  return `<g id="mitra" class="hall-prop" role="button" tabindex="0" aria-label="Little Mitra — ask for a hint">
    <ellipse cx="470" cy="866" rx="46" ry="10" fill="${INK}" opacity="0.15"/>
    ${person(470, 862, { shirt: '#f4b02a', hair: INK, pants: '#2f5ea8', s: 2.6 })}
    <path d="M492 752 q26 10 18 40" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <g transform="translate(470 712)"><g class="mitra-spark">
      ${rect(-16, -30, 32, 32, PAPER, 16, 2.5)}
      <text y="-6" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="22" fill="#f2553c">!</text>
    </g></g>
  </g>`;
}

export function renderHall() {
  return `<svg class="hall-svg" viewBox="${HALL_VIEWBOX}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Sunlit Hall: a bright room with three open arches onto the sea">
    <defs>
      <linearGradient id="hall-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8fd3ff"/><stop offset="0.7" stop-color="#d9f2ff"/><stop offset="1" stop-color="#fff3c4"/>
      </linearGradient>
      <linearGradient id="hall-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2ec4b6"/><stop offset="1" stop-color="#1a7f9a"/>
      </linearGradient>
    </defs>
    ${wall()}
    ${ARCH_CENTERS.map((cx, i) => arch(cx, i)).join('')}
    ${roseWindow()}
    ${chalkTarget()}
    ${realStairs()}
    ${floor()}
    ${lightBeams()}
    ${plant(250, 652, 1.5, '#f2553c')}
    ${plant(1290, 662, 1.2, '#7b6cf6')}
    ${desk()}
    ${littleMitra()}
    ${sketchFrame()}
    ${shards()}
    ${gridOverlay()}
  </svg>`;
}
