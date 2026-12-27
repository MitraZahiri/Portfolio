import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/** Same numbers every visit, so the room always has the same stains. */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function canvas(size, fill) {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const c = el.getContext('2d');
  c.fillStyle = fill;
  c.fillRect(0, 0, size, size);
  return c;
}

/** Stains that cross an edge come back on the other side, so tiles never show. */
function stains(c, rand, size, count, colour, maxAlpha, maxR) {
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = (0.15 + rand()) * maxR;
    const alpha = rand() * maxAlpha;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const cx = x + ox;
        const cy = y + oy;
        if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) continue;
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgb(${colour} / ${alpha})`);
        g.addColorStop(1, `rgb(${colour} / 0)`);
        c.fillStyle = g;
        c.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    }
  }
}

function speckle(c, rand, size, count, colour, alpha) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = `rgb(${colour} / ${rand() * alpha})`;
    const s = rand() * 2.2;
    c.fillRect(rand() * size, rand() * size, s, s);
  }
}

function finish(c, repeatX, repeatY, colour) {
  const t = new CanvasTexture(c.canvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 8;
  if (colour) t.colorSpace = SRGBColorSpace;
  return t;
}

/** Returns { map, bumpMap } for an old surface. */
export function oldSurface(kind, repeatX = 1, repeatY = 1) {
  const size = 1024;
  const rand = seeded({ brick: 7, concrete: 21, paint: 33, wood: 48 }[kind]);
  let c;
  let b;

  if (kind === 'brick') {
    c = canvas(size, '#8d8478');
    b = canvas(size, '#4a4a4a');
    const h = size / 16;
    const w = size / 8;
    for (let row = 0; row < 16; row++) {
      for (let col = -1; col < 8; col++) {
        const x = col * w + (row % 2 ? w / 2 : 0);
        const light = 30 + rand() * 13;
        // Bricks that cross the edge must match on both sides
        c.fillStyle = `hsl(${9 + rand() * 9} ${38 + rand() * 14}% ${light}%)`;
        b.fillStyle = `hsl(0 0% ${62 + rand() * 25}%)`;
        for (const wrap of col < 0 ? [0, size] : [0]) {
          c.fillRect(x + wrap + 3, row * h + 3, w - 6, h - 6);
          b.fillRect(x + wrap + 3, row * h + 3, w - 6, h - 6);
        }
      }
    }
    stains(c, rand, size, 60, '25 20 18', 0.4, 170);
    stains(c, rand, size, 26, '215 205 190', 0.3, 110);
    speckle(b, rand, size, 14000, '0 0 0', 0.45);
  } else if (kind === 'wood') {
    c = canvas(size, '#8a6238');
    b = canvas(size, '#999');
    for (let i = 0; i < 420; i++) {
      const y = rand() * size;
      c.fillStyle = `rgb(52 30 12 / ${rand() * 0.28})`;
      c.fillRect(0, y, size, 1 + rand() * 3);
      b.fillStyle = `rgb(0 0 0 / ${rand() * 0.3})`;
      b.fillRect(0, y, size, 1 + rand() * 2);
    }
    for (let i = 1; i < 5; i++) {
      c.fillStyle = b.fillStyle = '#170d06';
      c.fillRect(0, (i * size) / 5 - 4, size, 8);
      b.fillRect(0, (i * size) / 5 - 4, size, 8);
    }
    stains(c, rand, size, 30, '20 12 6', 0.45, 120);
  } else {
    const paint = kind === 'paint';
    // Paint is left white here so that each thing can choose its own colour
    c = canvas(size, paint ? '#f4f2ee' : '#6f675b');
    b = canvas(size, '#a0a0a0');
    stains(c, rand, size, 90, paint ? '110 62 30' : '48 40 34', paint ? 0.5 : 0.42, paint ? 70 : 190);
    stains(c, rand, size, 30, '20 18 17', 0.35, 140);
    speckle(c, rand, size, 9000, '30 24 20', 0.4);
    speckle(b, rand, size, 16000, '0 0 0', 0.35);
    if (paint) {
      for (let i = 0; i < 46; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const g = c.createLinearGradient(0, y, 0, y + 190);
        g.addColorStop(0, `rgb(96 48 20 / ${rand() * 0.55})`);
        g.addColorStop(1, 'rgb(96 48 20 / 0)');
        c.fillStyle = g;
        c.fillRect(x, y, 2 + rand() * 7, 190);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        let x = (0.2 + rand() * 0.4) * size;
        let y = (0.1 + rand() * 0.4) * size;
        c.strokeStyle = 'rgb(28 23 20 / 0.55)';
        b.strokeStyle = '#111';
        c.lineWidth = 1.6;
        b.lineWidth = 3;
        c.beginPath();
        b.beginPath();
        c.moveTo(x, y);
        b.moveTo(x, y);
        for (let k = 0; k < 22; k++) {
          x += (rand() - 0.4) * 34;
          y += (rand() - 0.25) * 38;
          c.lineTo(x, y);
          b.lineTo(x, y);
        }
        c.stroke();
        b.stroke();
      }
    }
  }
  return { map: finish(c, repeatX, repeatY, true), bumpMap: finish(b, repeatX, repeatY, false) };
}
