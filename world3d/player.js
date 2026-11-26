/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · FIRST-PERSON WALKING
 * ==============================================================================
 * You are inside the city, at eye height:
 *   - Scroll (wheel / trackpad) walks forward or back where you are looking.
 *   - W/S or ↑/↓ walk, A/D strafe, ←/→ turn, Shift jogs.
 *   - Drag anywhere to look around (no pointer lock, the cursor stays free).
 *   - Touch: swipe sideways to turn, up/down to walk; hold the on-screen arrows.
 * Collision is circle-vs-rectangle against building footprints and walls.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { reducedMotion } from '../world/ui.js';

const EYE = 1.68;
const RADIUS = 0.38;
const WALK = 3.6;
const JOG = 6.4;
const TURN = 1.9;
const DRAG_LOOK = 0.0032;

/**
 * @param {ReturnType<import('./engine.js').createEngine>} engine
 * @param {{ start: {x:number,z:number,yaw:number}, colliders: {minX:number,maxX:number,minZ:number,maxZ:number}[], bounds: {minX:number,maxX:number,minZ:number,maxZ:number} }} options
 */
export function createPlayer(engine, { start, colliders, bounds }) {
  const { camera, canvas } = engine;
  const position = new THREE.Vector3(start.x, 0, start.z);
  let yaw = start.yaw;
  let pitch = -0.02;
  let enabled = true;
  let scrollQueue = 0; // metres still to walk from wheel input
  let bobPhase = 0;
  const keys = new Set();
  const hold = { forward: false, back: false };
  const cleanups = [];
  let drag = null;
  let lastDragDistance = 0;

  const typing = (e) => e.target && e.target.closest && e.target.closest('input, textarea, select');
  const dialogOpen = () => Boolean(document.querySelector('dialog[open]'));

  // --- Wheel = walking -----------------------------------------------------------
  const onWheel = (e) => {
    if (!enabled || dialogOpen()) return;
    e.preventDefault();
    let d = e.deltaY;
    if (e.deltaMode === 1) d *= 32;
    else if (e.deltaMode === 2) d *= 600;
    scrollQueue = THREE.MathUtils.clamp(scrollQueue - d * 0.011, -7, 7);
  };
  canvas.addEventListener('wheel', onWheel, { passive: false });
  cleanups.push(() => canvas.removeEventListener('wheel', onWheel));

  // --- Keyboard ---------------------------------------------------------------------
  const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
  const onKeyDown = (e) => {
    if (!enabled || typing(e) || dialogOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!MOVE_KEYS.includes(e.code)) return;
    // Arrow keys on a focused HUD button should still walk, not scroll the page
    if (e.code.startsWith('Arrow')) e.preventDefault();
    keys.add(e.code);
  };
  const onKeyUp = (e) => keys.delete(e.code);
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  cleanups.push(() => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
  });

  // --- Drag to look (mouse/pen) and swipe to walk/turn (touch) ---------------------
  const onPointerDown = (e) => {
    if (!enabled || e.button > 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', moved: 0 };
    lastDragDistance = 0;
  };
  const onPointerMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 6) canvas.classList.add('is-looking');
    if (drag.touch) {
      yaw -= dx * DRAG_LOOK * 1.3;
      scrollQueue = THREE.MathUtils.clamp(scrollQueue + dy * 0.035, -7, 7);
    } else {
      yaw -= dx * DRAG_LOOK;
      pitch = THREE.MathUtils.clamp(pitch - dy * DRAG_LOOK, -1.15, 1.15);
    }
  };
  const onPointerUp = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    lastDragDistance = drag.moved;
    drag = null;
    canvas.classList.remove('is-looking');
  };
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  cleanups.push(() => {
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
  });

  // --- Collision ------------------------------------------------------------------
  function resolve(p) {
    for (let pass = 0; pass < 2; pass++) {
      colliders.forEach((r) => {
        if (r.disabled) return;
        const cx = THREE.MathUtils.clamp(p.x, r.minX, r.maxX);
        const cz = THREE.MathUtils.clamp(p.z, r.minZ, r.maxZ);
        const dx = p.x - cx;
        const dz = p.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < RADIUS * RADIUS) {
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2);
            p.x = cx + (dx / d) * RADIUS;
            p.z = cz + (dz / d) * RADIUS;
          } else {
            // Centre inside the rectangle: push out along the shallowest axis
            const pushes = [
              [r.minX - RADIUS - p.x, 0],
              [r.maxX + RADIUS - p.x, 0],
              [0, r.minZ - RADIUS - p.z],
              [0, r.maxZ + RADIUS - p.z],
            ].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
            p.x += pushes[0][0];
            p.z += pushes[0][1];
          }
        }
      });
    }
    p.x = THREE.MathUtils.clamp(p.x, bounds.minX, bounds.maxX);
    p.z = THREE.MathUtils.clamp(p.z, bounds.minZ, bounds.maxZ);
  }

  // --- Per-frame movement ---------------------------------------------------------------
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const step = new THREE.Vector3();

  function update(dt) {
    if (enabled && !dialogOpen()) {
      if (keys.has('ArrowLeft')) yaw += TURN * dt;
      if (keys.has('ArrowRight')) yaw -= TURN * dt;
    }
    forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    right.set(-forward.z, 0, forward.x);

    const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? JOG : WALK;
    step.set(0, 0, 0);
    if (enabled && !dialogOpen()) {
      if (keys.has('KeyW') || keys.has('ArrowUp') || hold.forward) step.add(forward);
      if (keys.has('KeyS') || keys.has('ArrowDown') || hold.back) step.sub(forward);
      if (keys.has('KeyD')) step.add(right);
      if (keys.has('KeyA')) step.sub(right);
    }
    if (step.lengthSq() > 0) step.normalize().multiplyScalar(speed * dt);

    // Wheel input glides out over a few frames, like taking steps
    const glide = scrollQueue * Math.min(1, dt * 5);
    scrollQueue -= glide;
    if (Math.abs(scrollQueue) < 0.002) scrollQueue = 0;
    step.addScaledVector(forward, glide);

    const moving = step.lengthSq() > 1e-6;
    position.add(step);
    resolve(position);

    if (moving && !reducedMotion.matches) bobPhase += step.length() * 2.4;
    const bob = reducedMotion.matches ? 0 : Math.sin(bobPhase) * 0.045;
    camera.position.set(position.x, EYE + bob, position.z);
    camera.rotation.set(pitch, yaw, 0);
    return moving;
  }

  return {
    position,
    get yaw() {
      return yaw;
    },
    update,
    /** True if the last pointer gesture was a look-drag rather than a click. */
    wasDrag: () => lastDragDistance > 6,
    setEnabled(v) {
      enabled = v;
      if (!v) keys.clear();
    },
    setHold(dir, v) {
      hold[dir] = v;
    },
    /** Turn smoothly to face a world point (used by the intro and actions). */
    faceTowards(x, z) {
      yaw = Math.atan2(-(x - position.x), -(z - position.z));
    },
    teleport(x, z, newYaw) {
      position.set(x, 0, z);
      if (typeof newYaw === 'number') yaw = newYaw;
      scrollQueue = 0;
    },
    dispose: () => cleanups.forEach((fn) => fn()),
  };
}
