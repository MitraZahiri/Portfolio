import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, Vector3 } from 'three';
import { EMPTY, WIDE } from './cloth.js';

const [W, H] = [1200, 900];
const LONG = EMPTY[1] - EMPTY[0];
export const COLOURS = { red: '#d8261c', orange: '#f07a1c', yellow: '#f2c21a', green: '#2f9d45', blue: '#2468c8', indigo: '#4a36b8', violet: '#a63fc4', black: '#262322', white: '#fbf6ea' };
export const SIZES = { small: 0.014, middle: 0.035, large: 0.08 }; // parts of the width

/** One stroke, on a sheet of w by h. from: the point where it goes on. */
export function drawStroke(pen, { colour, size, points }, w, h, from = 0) {
  pen.lineCap = pen.lineJoin = 'round';
  pen.strokeStyle = colour;
  for (const [wide, strong] of [[1.12, 0.35], [0.94, 1]]) {
    pen.globalAlpha = strong;
    pen.lineWidth = size * w * wide;
    pen.beginPath();
    pen.moveTo(points[from][0] * w, points[from][1] * h);
    for (let i = from; i < points.length; i++) pen.lineTo(points[i][0] * w + 0.01, points[i][1] * h);
    pen.stroke();
  }
  pen.globalAlpha = 1;
}

/** The empty piece of the cloth: whatever is drawn on it with the mouse, a pen or the keys. y, z: the place of the cloth. */
export function createEasel(world, line, { x, y, z }) {
  const paper = document.createElement('canvas');
  [paper.width, paper.height] = [W, H];
  const pen = paper.getContext('2d');
  const map = new CanvasTexture(paper);
  map.colorSpace = 'srgb';
  map.anisotropy = 8;
  const sheet = new Mesh(new PlaneGeometry(LONG, WIDE).rotateX(-Math.PI / 2).rotateY(Math.PI), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  sheet.position.set(x, y + 0.004, z);
  sheet.renderOrder = 1;
  const ring = new Mesh(new RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#1b1b1c', transparent: true, opacity: 0.8, depthTest: false }));
  ring.visible = false;
  ring.renderOrder = 6;
  const abort = new AbortController();
  const near = new Vector3();
  const held = new Set();
  const brush = { colour: 'red', size: 'middle' };
  const at = { x: 0.5, y: 0.5 };
  let camera = null;
  let drawing = false;

  function paint(stroke, from = 0) {
    drawStroke(pen, stroke, W, H, from);
    map.needsUpdate = true;
  }
  function again() {
    pen.clearRect(0, 0, W, H);
    line.strokes.forEach((s) => paint(s));
    map.needsUpdate = true;
  }
  const down = () => { const s = line.begin(COLOURS[brush.colour], SIZES[brush.size], at.x, at.y); if (s) { drawing = true; paint(s); } };
  const go = () => { if (drawing && line.draw(at.x, at.y)) { const s = line.strokes.at(-1); paint(s, s.points.length - 2); } };

  /** From the mouse to a place on the cloth. */
  function aim(e) {
    const box = world.getBoundingClientRect();
    near.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2, 0.5).unproject(camera).sub(camera.position);
    if (near.y > -1e-3) return;
    near.multiplyScalar((y - camera.position.y) / near.y).add(camera.position);
    at.x = (x + LONG / 2 - near.x) / LONG;
    at.y = (z + WIDE / 2 - near.z) / WIDE;
  }
  const on = (type, fn) => world.addEventListener(type, fn, { signal: abort.signal });
  on('pointerdown', (e) => { if (!camera || e.button) return; aim(e); if (at.x > -0.05 && at.x < 1.05 && at.y > -0.05 && at.y < 1.05) down(); });
  on('pointermove', (e) => { if (!camera) return; for (const p of e.getCoalescedEvents?.() ?? [e]) { aim(p); go(); } });
  for (const type of ['pointerup', 'pointercancel']) on(type, () => { drawing = false; });
  on('keydown', (e) => {
    if (!camera) return;
    if (e.code.startsWith('Arrow')) held.add(e.code);
    if (e.code === 'Space' && !e.repeat) down();
  });
  on('keyup', (e) => { held.delete(e.code); if (e.code === 'Space') drawing = false; });
  on('blur', () => { held.clear(); drawing = false; });

  return {
    sheet, ring, brush, paper,
    undo() { if (line.undo()) again(); },
    clean: again,
    /** The camera that looks at the cloth while somebody paints; null when they are done. */
    set eye(value) { camera = value; drawing = false; held.clear(); at.x = at.y = 0.5; },
    update(dt) {
      ring.visible = Boolean(camera) && at.x > 0 && at.x < 1 && at.y > 0 && at.y < 1;
      if (!camera) return;
      if (held.size) {
        const step = dt * 0.32;
        at.x = Math.min(1, Math.max(0, at.x + (held.has('ArrowRight') - held.has('ArrowLeft')) * step));
        at.y = Math.min(1, Math.max(0, at.y + (held.has('ArrowDown') - held.has('ArrowUp')) * step * LONG / WIDE));
        go();
      }
      ring.position.set(x + LONG / 2 - at.x * LONG, y + 0.012, z + WIDE / 2 - at.y * WIDE);
      ring.scale.setScalar((SIZES[brush.size] * LONG) / 2);
    },
    dispose() { abort.abort(); map.dispose(); for (const m of [sheet, ring]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
