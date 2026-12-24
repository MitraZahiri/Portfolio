/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE PORTRAIT
 * ==============================================================================
 * Mitra, drawn in ink and flat colour. No image file: every line was measured
 * on her own portrait photo and is redrawn here on a canvas. All coordinates
 * are in that 700 × 700 frame (chin at y 357, eyes at y 196, centre at x 325).
 *
 *  - paintFace()     brows, eyes, nose, lips: also the skin of the giant heads
 *  - paintHairline() the hair around the face, for the giant heads
 *  - drawPortrait()  the whole bust, revealed slice by slice as you climb
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

export const INK = '#2a2230';
export const SKIN = '#efcab7';
export const HAIR = '#5b3022';
const HAIR_DARK = '#371d1a';
const HAIR_LIGHT = '#9a5534';
const LIP = '#d8393a';

export function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** A smooth line through points (Catmull-Rom drawn as Béziers). */
function curve(ctx, pts, start = true) {
  if (start) ctx.moveTo(pts[0][0], pts[0][1]);
  else ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    ctx.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
      p2[0], p2[1]
    );
  }
}
function line(ctx, pts, width, colour = INK) {
  ctx.beginPath();
  curve(ctx, pts);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke();
}
/** A closed shape from several smooth edges. */
function shape(ctx, edges, fill) {
  ctx.beginPath();
  edges.forEach((e, i) => curve(ctx, e, i === 0));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}
function glow(ctx, x, y, rx, ry, rgb, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

const EYES = [
  {
    upper: [[303, 199], [296, 192.5], [283, 188.5], [271, 190.5], [261, 197]],
    lower: [[261, 197], [270, 203], [283, 205], [296, 202.5], [303, 199]],
    liner: [[303, 199], [296, 191], [283, 186.6], [270, 188.4], [259, 194], [246, 197.5]],
    under: [[246, 197.5], [255, 200.5], [262, 199.5], [271, 192], [283, 189.8], [296, 193.6], [303, 199]],
    crease: [[260, 190.5], [270, 184.5], [282, 183], [295, 187], [304, 194]],
    iris: [283.5, 196.6],
    brow: [[[304, 162], [291, 158.6], [276, 158], [262, 157.2], [252, 161.5], [243, 175]], [[243, 175], [252, 167.4], [264, 164.6], [280, 168.4], [293, 167.6], [304, 164.6]]],
  },
  {
    upper: [[351, 200], [360, 193.5], [376, 188.5], [388, 190.5], [398, 197.5]],
    lower: [[398, 197.5], [389, 203.4], [376, 205.2], [361, 203], [351, 200]],
    liner: [[351, 200], [360, 192], [376, 186.4], [389, 188.6], [401, 195], [415, 196.8]],
    under: [[415, 196.8], [405, 200.6], [397, 199.6], [388, 192], [376, 189.8], [361, 194.8], [351, 200]],
    crease: [[350, 193.5], [359, 185.5], [372, 181.4], [387, 183.4], [402, 191.5]],
    iris: [376.5, 196.4],
    brow: [[[343, 162.4], [356, 160], [372, 157], [390, 153], [402, 153.6], [412, 161.5], [417, 173]], [[417, 173], [408, 165], [398, 160.5], [385, 161.8], [368, 164.6], [355, 167], [344, 165]]],
  },
];

const LIPS = {
  top: [[283, 284.6], [297, 277], [308, 272.2], [316, 272], [322, 273.6], [331, 271.6], [342, 275.6], [354, 281.6], [365, 286.4]],
  middle: [[365, 286.4], [349, 288.4], [336, 286.4], [322, 289], [309, 286.6], [297, 287.8], [283, 284.6]],
  bottom: [[283, 284.6], [293, 296], [307, 303.2], [324, 305], [341, 301.4], [354, 295.4], [365, 286.4]],
};

/** Everything between the hairline and the chin. `closed` lowers the lids. */
export function paintFace(ctx, { closed = false, seed = 11 } = {}) {
  const rand = seeded(seed);
  // Warmth and shade, laid down flat like a marker under the ink
  glow(ctx, 262, 236, 40, 34, '226, 112, 104', 0.42);
  glow(ctx, 398, 236, 40, 34, '226, 112, 104', 0.42);
  glow(ctx, 321, 238, 22, 18, '226, 112, 104', 0.22);
  glow(ctx, 323, 258, 26, 14, '150, 78, 72', 0.25);
  glow(ctx, 324, 316, 34, 12, '150, 78, 72', 0.28);
  EYES.forEach((e) => glow(ctx, e.iris[0], 184, 34, 20, '160, 86, 78', 0.36));
  glow(ctx, 304, 206, 12, 34, '160, 86, 78', 0.24);
  glow(ctx, 343, 206, 10, 34, '160, 86, 78', 0.18);
  glow(ctx, 321, 214, 8, 42, '255, 244, 232', 0.55);
  glow(ctx, 324, 128, 60, 26, '255, 244, 232', 0.3);


  EYES.forEach((e) => {
    // Brow: a flat shape with single hairs pulled over it
    ctx.globalAlpha = 0.82;
    shape(ctx, e.brow, '#5a382e');
    ctx.globalAlpha = 1;
    const [top, low] = e.brow;
    for (let i = 0; i < 40; i++) {
      const t = rand() * (top.length - 1.01);
      const k = Math.floor(t);
      const f = t - k;
      const at = (row) => [row[k][0] + (row[k + 1][0] - row[k][0]) * f, row[k][1] + (row[k + 1][1] - row[k][1]) * f];
      const a = at(top);
      const lowT = ((top.length - 1 - t) / (top.length - 1)) * (low.length - 1.01);
      const lk = Math.floor(lowT);
      const lf = lowT - lk;
      const b = [low[lk][0] + (low[lk + 1][0] - low[lk][0]) * lf, low[lk][1] + (low[lk + 1][1] - low[lk][1]) * lf];
      const dir = Math.sign(e.iris[0] - 325);
      line(ctx, [[b[0], b[1]], [(a[0] + b[0]) / 2 + dir * 2, (a[1] + b[1]) / 2], [a[0] + dir * 5, a[1] - 0.4]], 0.55, '#3a211d');
    }

    line(ctx, e.crease, 1.1, '#6d3d38');
    if (closed) {
      // Dreaming: the lid comes down to the lower lash line
      const drop = e.lower.map(([x, y]) => [x, y + 0.5]);
      shape(ctx, [e.upper, e.lower], '#e4b3a0');
      line(ctx, drop, 2.6);
      drop.slice(1, -1).forEach(([x, y]) => line(ctx, [[x, y], [x + (x - e.iris[0]) * 0.18, y + 5]], 1));
      const outer = drop[0][0] === e.lower[0][0] && Math.abs(drop[0][0] - 325) > 60 ? drop[0] : drop[drop.length - 1];
      line(ctx, [outer, [outer[0] + Math.sign(outer[0] - 325) * 14, outer[1] - 2]], 2.2);
      return;
    }
    ctx.save();
    shape(ctx, [e.upper, e.lower], '#fbf3ec');
    ctx.clip();
    const [ix, iy] = e.iris;
    ctx.beginPath();
    ctx.arc(ix, iy, 8.9, 0, Math.PI * 2);
    ctx.fillStyle = '#4b2a20';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    for (let k = 0; k < 30; k++) {
      const a = (k / 30) * Math.PI * 2;
      line(ctx, [[ix + Math.cos(a) * 4, iy + Math.sin(a) * 4], [ix + Math.cos(a) * 7.8, iy + Math.sin(a) * 7.8]], 0.5, k % 2 ? '#8a5334' : '#2b1712');
    }
    ctx.beginPath();
    ctx.arc(ix, iy, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#120c12';
    ctx.fill();
    ctx.fillStyle = 'rgba(42, 34, 48, 0.3)';
    ctx.fillRect(ix - 30, iy - 12, 60, 6); // the lid's own shadow on the eye
    ctx.beginPath();
    ctx.arc(ix - 2.8, iy - 3, 1.9, 0, Math.PI * 2);
    ctx.arc(ix + 3, iy + 3, 0.9, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    // The winged liner: the most Mitra line of all
    shape(ctx, [e.liner, e.under], INK);
    line(ctx, e.liner, 0.9);
    line(ctx, e.lower, 0.9, '#6d3d38');
  });

  // Nose: two wings, two nostrils, no outline
  line(ctx, [[298, 229], [293.6, 237], [294, 245], [299, 249.5]], 1.2, '#6d3d38');
  line(ctx, [[344, 230], [348.6, 238], [348, 246], [343, 250]], 1.2, '#6d3d38');
  shape(ctx, [[[301.5, 247], [306, 247.4], [309.5, 251.4], [305, 250.6], [301.5, 247]]], INK);
  shape(ctx, [[[323.5, 251.6], [328, 247.6], [334, 247], [340, 250.2], [332, 250.8], [323.5, 251.6]]], INK);
  line(ctx, [[309.5, 251.4], [316, 255], [323.5, 251.8]], 1, '#6d3d38');
  line(ctx, [[319, 258], [319.4, 264]], 0.7, '#a86a62');
  line(ctx, [[325, 258], [325.4, 264]], 0.7, '#a86a62');

  // Lips
  shape(ctx, [LIPS.top, LIPS.middle], '#b92a30');
  shape(ctx, [LIPS.middle, LIPS.bottom], LIP);
  glow(ctx, 326, 296, 18, 4.5, '255, 200, 190', 0.55);
  line(ctx, LIPS.top, 0.9, '#7c1a24');
  line(ctx, LIPS.bottom, 0.9, '#7c1a24');
  line(ctx, LIPS.middle, 1.6);
  for (let i = 0; i < 16; i++) {
    const x = 298 + i * 3.6;
    line(ctx, [[x, 291], [x + (x - 324) * 0.04, 296 + rand() * 3]], 0.45, 'rgba(110, 16, 30, 0.7)');
  }
  // The corners of a small smile
  line(ctx, [[278, 279], [275.4, 283], [276.4, 288]], 1, '#8a4f49');
  line(ctx, [[370, 281], [373, 285], [372.4, 290]], 1, '#8a4f49');
}

const HAIRLINE = [[232, 250], [234, 205], [241, 172], [250, 145], [266, 118], [290, 98], [328, 86], [364, 97], [390, 118], [406, 145], [416, 172], [427, 205], [434, 250]];

/** Where the hairline is at x, in the portrait's frame. */
export function hairlineY(x) {
  for (let i = 0; i < HAIRLINE.length - 1; i++) {
    const [ax, ay] = HAIRLINE[i];
    const [bx, by] = HAIRLINE[i + 1];
    if (x >= ax && x <= bx) return ay + ((by - ay) * (x - ax)) / (bx - ax);
  }
  return 700;
}

/** Hair painted onto the front of a giant head, from the centre parting down. */
export function paintHairline(ctx, { seed = 5 } = {}) {
  const rand = seeded(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(150, -20, 350, 420);
  curve(ctx, [[222, 330], [228, 290], ...HAIRLINE, [432, 290], [436, 330]]);
  ctx.lineTo(436, 420);
  ctx.lineTo(222, 420);
  ctx.closePath();
  ctx.clip('evenodd');
  ctx.fillStyle = HAIR;
  ctx.fillRect(150, -20, 350, 370);
  const colours = [HAIR_DARK, HAIR_DARK, HAIR_LIGHT, INK, '#7a4229'];
  for (let i = 0; i < 260; i++) {
    const side = i % 2 ? 1 : -1;
    const t = rand();
    const y0 = 86 - t * 90;
    const spread = 70 + rand() * 60;
    line(
      ctx,
      [[328 + side * 1.5, y0], [328 + side * spread * 0.55, y0 + 14 + rand() * 12], [328 + side * (spread + 6), 130 + rand() * 40], [328 + side * (spread + 16), 260 + rand() * 60]],
      0.5 + rand() * 1.4,
      colours[Math.floor(rand() * colours.length)]
    );
  }
  ctx.restore();
  // Fine hairs along the edge, and the parting
  for (let i = 0; i < 40; i++) {
    const x = 246 + rand() * 166;
    const y = hairlineY(x);
    const dir = Math.sign(x - 328);
    line(ctx, [[x, y - 3], [x + dir * 4, y + 2], [x + dir * 9, y + 10 + rand() * 6]], 0.5, HAIR_DARK);
  }
  line(ctx, [[328, 88], [329, 40], [327, 0]], 1.6, '#e2ac95');
}

/** The strokes of one side of her long hair, falling past the shoulder. */
function longHair(ctx, side, rand) {
  const X = (x) => (side < 0 ? x : 700 - x + (2 * 328 - 700));
  const edge = side < 0
    ? [[328, 44], [282, 50], [240, 86], [208, 150], [186, 230], [176, 310], [160, 380], [140, 450], [122, 520], [108, 590], [136, 652], [196, 668], [250, 650], [296, 600], [306, 540], [292, 470], [278, 400], [266, 344], [240, 292], [233, 230], [240, 175], [262, 122], [328, 88]]
    : [[328, 44], [378, 46], [428, 78], [470, 140], [500, 212], [516, 290], [524, 360], [548, 430], [584, 500], [606, 570], [600, 640], [548, 682], [486, 668], [446, 610], [430, 540], [418, 470], [404, 400], [408, 344], [432, 292], [434, 230], [416, 172], [392, 120], [328, 88]];
  ctx.save();
  shape(ctx, [edge], HAIR);
  ctx.clip();
  const colours = [HAIR_DARK, HAIR_DARK, HAIR_LIGHT, HAIR_LIGHT, INK, '#7a4229'];
  for (let i = 0; i < 230; i++) {
    const t = rand();
    const wave = Math.sin(t * 9 + side) * 16 + 12;
    const lo = side < 0 ? 100 + t * 200 : 700 - (100 + t * 200) + 10;
    const mid = side < 0 ? 176 + t * 84 : 522 - t * 112;
    const pts = [[328, 46 + t * 42], [X(276 - (1 - t) * 26), 70 + t * 40], [mid, 210], [mid - side * -8 + wave * 0.4, 330], [(mid + lo) / 2 + side * wave, 440], [lo - side * wave, 550], [lo + side * wave * 1.4, 640], [lo - side * 22, 700]];
    line(ctx, pts, 0.8 + rand() * 2, colours[Math.floor(rand() * colours.length)]);
  }
  ctx.restore();
  ctx.beginPath();
  curve(ctx, edge);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The bust, whole. Drawn once and then shown in slices. */
function drawBust(ctx) {
  const rand = seeded(23);
  ctx.fillStyle = '#a9e6d6';
  ctx.fillRect(0, 0, 700, 700);
  // Neck and shoulders
  shape(ctx, [[[272, 320], [276, 400], [268, 450], [200, 474], [110, 496], [66, 560], [50, 710]], [[694, 710], [672, 556], [624, 494], [520, 466], [420, 446], [398, 400], [404, 320]]], SKIN);
  glow(ctx, 336, 372, 74, 40, '150, 78, 72', 0.45);
  line(ctx, [[272, 330], [276, 400], [268, 450], [200, 474], [110, 496], [66, 560], [50, 710]], 3);
  line(ctx, [[404, 330], [398, 400], [420, 446], [520, 466], [624, 494], [672, 556], [694, 710]], 3);
  line(ctx, [[300, 520], [330, 516], [350, 524]], 1.4, '#8a4f49');
  // Black top
  shape(ctx, [[[128, 500], [138, 600], [134, 656], [240, 664], [360, 662], [480, 652], [590, 650], [584, 590], [576, 500]], [[590, 500], [600, 710], [130, 710], [116, 500]]], INK);
  // The chain and its blue pendant
  line(ctx, [[404, 462], [366, 486], [330, 496], [308, 500]], 2.4, '#7d6a4d');
  ctx.beginPath();
  ctx.ellipse(302, 520, 20, 18, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#5fa3b8';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Face
  const oval = [[328, 80], [276, 100], [244, 150], [234, 205], [235, 252], [246, 298], [270, 332], [298, 351], [328, 357], [360, 351], [394, 334], [422, 300], [433, 254], [430, 200], [414, 150], [384, 104], [328, 80]];
  shape(ctx, [oval], SKIN);
  line(ctx, oval, 2.4);
  paintFace(ctx);
  longHair(ctx, -1, rand);
  longHair(ctx, 1, rand);
  line(ctx, [[328, 88], [329, 64], [327, 46]], 2, '#e2ac95');
}

let bust = null;
function bustCanvas() {
  if (!bust) {
    bust = document.createElement('canvas');
    bust.width = bust.height = 1050;
    const ctx = bust.getContext('2d');
    ctx.scale(1.5, 1.5);
    drawBust(ctx);
  }
  return bust;
}

/**
 * Paints the portrait into a canvas: the lowest `shown` of `total` slices in
 * full, the rest still blank paper with a dashed outline.
 */
export function drawPortrait(canvas, shown, total) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const cropH = 700;
  const cropW = (cropH * w) / h;
  const sx = 334 - cropW / 2;
  const scale = 1.5;
  ctx.fillStyle = '#fdf1ea';
  ctx.fillRect(0, 0, w, h);
  const top = h * (1 - shown / total);
  if (shown > 0) {
    const from = 700 * (1 - shown / total);
    ctx.drawImage(bustCanvas(), sx * scale, from * scale, cropW * scale, (700 - from) * scale, 0, top, w, h - top);
  }
  ctx.strokeStyle = INK;
  if (shown < total) {
    const k = h / cropH;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, top);
    ctx.clip();
    ctx.setTransform(k, 0, 0, k, -sx * k, 0);
    ctx.globalAlpha = 0.45;
    ctx.setLineDash([9, 11]);
    ctx.lineWidth = 4;
    ctx.beginPath();
    curve(ctx, [[50, 710], [66, 560], [108, 500], [122, 520], [160, 380], [186, 230], [240, 86], [328, 44], [428, 78], [500, 212], [524, 360], [584, 500], [640, 510], [672, 556], [694, 710]]);
    ctx.stroke();
    ctx.restore();
    ctx.lineWidth = Math.max(1, h / 240);
    ctx.setLineDash([]);
  }
  // The cut edges between slices
  for (let i = 1; i <= Math.min(shown, total - 1); i++) {
    const y = h * (1 - i / total);
    ctx.fillStyle = i === shown ? '#e8613f' : 'rgba(42, 34, 48, 0.18)';
    ctx.fillRect(0, y - (i === shown ? h / 90 : h / 400), w, i === shown ? h / 45 : h / 200);
  }
}
