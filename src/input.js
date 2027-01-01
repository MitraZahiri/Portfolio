import { lean } from './stick.js';

const KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'act',
  ShiftLeft: 'run', ShiftRight: 'run',
  KeyC: 'duck', Space: 'duck',
};

const QUICK = 1.5; // a finger has less room than a mouse

/**
 * Keyboard, mouse look, fingers and the on-screen action button, as one small state.
 * onStick({ x, y, dx, dy }) is told where the left thumb came down and how far it is now; null: it is gone.
 */
export function createInput(canvas, button, onStick = () => {}) {
  const held = new Set();
  const abort = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: abort.signal });
  const look = { x: 0, y: 0 };
  let presses = 0; // counted, so quick taps survive a slow frame
  let looker = null; // the pointer that turns the view: { id, x, y, quick }
  let thumb = null; // the one that walks: { id, x, y, dx, dy }
  let busy = false; // the hands are at a puzzle or at the cloth

  const press = (name) => {
    if (name === 'act' && !held.has('act')) presses = Math.min(presses + 1, 3);
    held.add(name);
  };
  const drop = () => { if (thumb) onStick(thumb = null); };
  const clear = () => { held.clear(); presses = 0; looker = null; drop(); };

  on(window, 'keydown', (e) => {
    const name = KEYS[e.code];
    if (!name || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && e.target.closest?.('button, a')) return; // there it presses the button
    e.preventDefault();
    press(name);
  });
  on(window, 'keyup', (e) => held.delete(KEYS[e.code]));
  // Keys released in another window never reach us
  on(window, 'blur', clear);
  on(document, 'visibilitychange', clear);

  on(canvas, 'pointerdown', (e) => {
    const { pointerId: id, clientX: x, clientY: y } = e;
    canvas.setPointerCapture(id);
    const finger = e.pointerType === 'touch';
    if (finger && !thumb && !busy && x < innerWidth * 0.45) onStick(thumb = { id, x, y, dx: 0, dy: 0 });
    else looker ??= { id, x, y, quick: finger ? QUICK : 1 };
  });
  on(canvas, 'pointermove', (e) => {
    const { pointerId: id, clientX: x, clientY: y } = e;
    if (id === thumb?.id) {
      thumb.dx = x - thumb.x;
      thumb.dy = y - thumb.y;
      onStick(thumb);
    } else if (id === looker?.id) {
      look.x += (x - looker.x) * looker.quick;
      look.y += (y - looker.y) * looker.quick;
      Object.assign(looker, { x, y });
    }
  });
  const lift = (e) => {
    if (e.pointerId === thumb?.id) drop();
    if (e.pointerId === looker?.id) looker = null;
  };
  on(canvas, 'pointerup', lift);
  on(canvas, 'pointercancel', lift);

  on(button, 'pointerdown', (e) => { button.setPointerCapture(e.pointerId); press('act'); });
  on(button, 'pointerup', () => held.delete('act'));
  on(button, 'pointercancel', () => held.delete('act'));
  on(button, 'keydown', (e) => {
    if (e.code !== 'Enter' && e.code !== 'Space') return;
    e.preventDefault();
    press('act');
  });
  on(button, 'keyup', (e) => { if (e.code === 'Enter' || e.code === 'Space') held.delete('act'); });

  return {
    axis() {
      if (thumb) return lean(thumb.dx, thumb.dy);
      const x = held.has('right') - held.has('left');
      const z = held.has('up') - held.has('down');
      const length = Math.hypot(x, z) || 1;
      return { x: x / length, z: z / length };
    },
    get running() { return held.has('run'); },
    get ducking() { return held.has('duck'); },
    get acting() { return held.has('act'); },
    get pressed() { return presses > 0; },
    /** Run and duck as switches, for fingers. Returns whether it is on now. */
    flip(name) { if (!held.delete(name)) held.add(name); return held.has(name); },
    get dragging() { return looker !== null; },
    /** While somebody paints or is at a puzzle, no finger walks away. */
    set busy(value) { busy = value; if (busy) drop(); },
    look,
    endFrame() { presses = Math.max(0, presses - 1); look.x = 0; look.y = 0; },
    dispose() { abort.abort(); },
  };
}
