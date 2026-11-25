/**
 * ==============================================================================
 * MITRA ZAHIRI — DIGITAL MUSEUM · THE HIDDEN CANVAS (Puzzle Reveal Artwork)
 * ==============================================================================
 * Renders the artwork the visitor rebuilds from the fragments, and slices it
 * into jigsaw-shaped pieces.
 *
 * ✦ To change what the visitor discovers, edit REVEAL_CONFIG:
 *   - set `imageUrl` to an image in /public (e.g. './reveal/portrait.jpg',
 *     3:2 ratio recommended) to use a photo/illustration instead, or
 *   - change the signature / lines drawn on the generated canvas.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

export const REVEAL_CONFIG = Object.freeze({
  imageUrl: null,
  signature: 'Mitra Zahiri',
  monogram: 'MZ',
  eyebrow: 'THE CURATOR’S HIDDEN CANVAS',
  line: 'Designer · Engineer · Builder of this museum',
  footer: 'You found me — every piece was a part of me.',
});

export const PUZZLE_GRID = Object.freeze({ cols: 3, rows: 2 });

const CELL = 400;
const WIDTH = CELL * PUZZLE_GRID.cols; // 1200
const HEIGHT = CELL * PUZZLE_GRID.rows; // 800

// Deterministic tab pattern (+1 = knob points right/down, -1 = socket)
const V_TABS = [
  [1, -1],
  [-1, 1],
]; // [row][col] edge between col and col+1
const H_TABS = [[-1, 1, -1]]; // [row][col] edge between row and row+1

/** Edge signs for piece (col,row); 0 = flat border edge. */
export function pieceEdges(col, row) {
  const { cols, rows } = PUZZLE_GRID;
  return {
    top: row === 0 ? 0 : -H_TABS[row - 1][col],
    right: col === cols - 1 ? 0 : V_TABS[row][col],
    bottom: row === rows - 1 ? 0 : H_TABS[row][col],
    left: col === 0 ? 0 : -V_TABS[row][col - 1],
  };
}

function traceEdge(path, ax, ay, bx, by, sign) {
  if (!sign) {
    path.lineTo(bx, by);
    return;
  }
  const dx = bx - ax;
  const dy = by - ay;
  // Outward normal for clockwise traversal in a y-down space
  const nx = dy;
  const ny = -dx;
  const p = (t, k) => [ax + dx * t + nx * k * sign, ay + dy * t + ny * k * sign];
  path.lineTo(...p(0.36, 0));
  path.bezierCurveTo(...p(0.42, 0.02), ...p(0.3, 0.22), ...p(0.5, 0.22));
  path.bezierCurveTo(...p(0.7, 0.22), ...p(0.58, 0.02), ...p(0.64, 0));
  path.lineTo(bx, by);
}

/**
 * Traces a jigsaw outline. Works with CanvasRenderingContext2D, Path2D and
 * THREE.Shape (they share moveTo / lineTo / bezierCurveTo).
 */
export function tracePiecePath(path, x, y, w, h, edges) {
  path.moveTo(x, y);
  traceEdge(path, x, y, x + w, y, edges.top);
  traceEdge(path, x + w, y, x + w, y + h, edges.right);
  traceEdge(path, x + w, y + h, x, y + h, edges.bottom);
  traceEdge(path, x, y + h, x, y, edges.left);
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function drawSignatureArtwork(ctx) {
  const bg = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.45, 60, WIDTH / 2, HEIGHT / 2, WIDTH * 0.7);
  bg.addColorStop(0, '#1c1712');
  bg.addColorStop(0.55, '#0d0b0a');
  bg.addColorStop(1, '#050506');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Fine guilloché rings behind the signature
  ctx.save();
  ctx.translate(WIDTH / 2, HEIGHT * 0.48);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.07)';
  ctx.lineWidth = 1;
  for (let r = 40; r < 520; r += 14) {
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.5, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Double gilded frame
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6;
  ctx.strokeRect(34, 34, WIDTH - 68, HEIGHT - 68);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(52, 52, WIDTH - 104, HEIGHT - 104);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#d4af37';
  ctx.font = '600 22px "Space Grotesk", monospace';
  ctx.fillText(REVEAL_CONFIG.eyebrow.split('').join(' '), WIDTH / 2, 150);

  // Monogram seal
  ctx.save();
  ctx.translate(WIDTH / 2, 235);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '700 34px "Cinzel", Georgia, serif';
  ctx.fillStyle = '#f3e3b0';
  ctx.fillText(REVEAL_CONFIG.monogram, 0, 12);
  ctx.restore();

  // The signature
  const gold = ctx.createLinearGradient(240, 330, 960, 520);
  gold.addColorStop(0, '#a77d22');
  gold.addColorStop(0.45, '#fbe7a1');
  gold.addColorStop(1, '#b8902c');
  ctx.save();
  ctx.shadowColor = 'rgba(251, 191, 36, 0.45)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = gold;
  ctx.font = '400 168px "Pinyon Script", "Great Vibes", cursive';
  ctx.fillText(REVEAL_CONFIG.signature, WIDTH / 2, 470);
  ctx.restore();

  // Flourish underline
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(300, 515);
  ctx.bezierCurveTo(520, 560, 700, 490, 930, 520);
  ctx.stroke();

  ctx.fillStyle = '#e5e1d8';
  ctx.font = '400 30px "Cinzel", Georgia, serif';
  ctx.fillText(REVEAL_CONFIG.line, WIDTH / 2, 600);

  ctx.fillStyle = 'rgba(212, 175, 55, 0.85)';
  ctx.font = 'italic 400 24px "Inter", sans-serif';
  ctx.fillText(REVEAL_CONFIG.footer, WIDTH / 2, 680);
}

/** Resolves to a 1200×800 canvas holding the full hidden artwork. */
export async function renderRevealArtwork() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');

  if (REVEAL_CONFIG.imageUrl) {
    try {
      const img = await loadImage(REVEAL_CONFIG.imageUrl);
      const scale = Math.max(WIDTH / img.width, HEIGHT / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
      return canvas;
    } catch {
      // Fall through to the generated signature artwork
    }
  }

  if (document.fonts && document.fonts.load) {
    try {
      await Promise.all([
        document.fonts.load('168px "Pinyon Script"'),
        document.fonts.load('700 34px "Cinzel"'),
      ]);
    } catch {
      // Fonts unavailable offline — system fallbacks are used
    }
  }
  drawSignatureArtwork(ctx);
  return canvas;
}

/**
 * Cuts one jigsaw-shaped fragment out of the artwork.
 * @returns {HTMLCanvasElement} square canvas (cell + knob padding) of `size` px
 */
export function cutPieceCanvas(artwork, index, size = 180) {
  const { cols } = PUZZLE_GRID;
  const col = index % cols;
  const row = Math.floor(index / cols);
  const pad = CELL * 0.25;
  const span = CELL + pad * 2;
  const k = size / span;

  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d');
  ctx.scale(k, k);

  ctx.beginPath();
  tracePiecePath(ctx, pad, pad, CELL, CELL, pieceEdges(col, row));
  ctx.closePath();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#0d0b0a';
  ctx.fillRect(0, 0, span, span);
  ctx.drawImage(artwork, pad - col * CELL, pad - row * CELL);
  ctx.restore();

  ctx.strokeStyle = 'rgba(251, 231, 161, 0.9)';
  ctx.lineWidth = 6;
  ctx.stroke();
  return out;
}

/** Plain square crop of one cell (used once a piece is seated on the board). */
export function cutCellCanvas(artwork, index, size = 200) {
  const { cols } = PUZZLE_GRID;
  const col = index % cols;
  const row = Math.floor(index / cols);
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  out.getContext('2d').drawImage(artwork, col * CELL, row * CELL, CELL, CELL, 0, 0, size, size);
  return out;
}
