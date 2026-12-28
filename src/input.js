const KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'act',
  ShiftLeft: 'run', ShiftRight: 'run',
  KeyC: 'duck', Space: 'duck',
};

/** Keyboard, mouse look and the on-screen action button, as one small state. */
export function createInput(canvas, button) {
  const held = new Set();
  const abort = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: abort.signal });
  const look = { x: 0, y: 0 };
  let presses = 0; // counted, so quick taps survive a slow frame
  let dragging = false;

  const press = (name) => {
    if (name === 'act' && !held.has('act')) presses = Math.min(presses + 1, 3);
    held.add(name);
  };
  const clear = () => { held.clear(); presses = 0; dragging = false; };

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

  on(canvas, 'pointerdown', (e) => { dragging = true; canvas.setPointerCapture(e.pointerId); });
  on(canvas, 'pointermove', (e) => {
    if (!dragging) return;
    look.x += e.movementX;
    look.y += e.movementY;
  });
  on(canvas, 'pointerup', () => { dragging = false; });
  on(canvas, 'pointercancel', () => { dragging = false; });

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
      const x = held.has('right') - held.has('left');
      const z = held.has('up') - held.has('down');
      const length = Math.hypot(x, z) || 1;
      return { x: x / length, z: z / length };
    },
    get running() { return held.has('run'); },
    get ducking() { return held.has('duck'); },
    get acting() { return held.has('act'); },
    get pressed() { return presses > 0; },
    get dragging() { return dragging; },
    look,
    endFrame() { presses = Math.max(0, presses - 1); look.x = 0; look.y = 0; },
    dispose() { abort.abort(); },
  };
}
