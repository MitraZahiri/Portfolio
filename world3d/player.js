/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · WALKING (THIRD PERSON)
 * ==============================================================================
 * You see yourself walking through the city, the camera just over your
 * shoulder (press V for your own eyes instead):
 *   - Scroll (wheel / trackpad) walks forward or back where you are looking.
 *   - W/S or ↑/↓ walk, A/D strafe, ←/→ turn, Shift jogs.
 *   - Walking eases in and out, the head bobs with each footfall and (sound on)
 *     every step is a soft footstep; reduced motion keeps the camera steady.
 *   - Drag anywhere to look around (no pointer lock, the cursor stays free).
 *   - Touch: swipe sideways to turn, up/down to walk; hold the on-screen arrows.
 * On the tower's stairs a guide keeps scroll, swipe, the walk pad and W/S on the
 * steps, and `climbTo` walks the whole way by itself.
 * Collision is circle-vs-rectangle against building footprints and walls;
 * the camera slides in along the same walls so it never ends up inside one.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { reducedMotion } from '../world/ui.js';
import { makeHuman, walk, idle } from './people.js';

const EYE = 1.68;
const RADIUS = 0.38;
const WALK = 5.2;
const JOG = 9;
// A real walk speeds up and slows down instead of starting and stopping dead
const ACCEL = 7;
const DECEL = 9;
// One full stride (left + right foot) in metres; the head bobs once per foot
const STRIDE = 2.6;
const BOB = 0.05;
const SWAY = 0.035;
const TURN = 1.9;
const DRAG_LOOK = 0.0032;
// Third-person camera: behind and a little above the shoulder
const FOLLOW = 3.4;
const FOLLOW_MIN = 0.7;
const SHOULDER = 0.45;
const HEAD = 1.55;
const CAM_PAD = 0.25;
const STEP_UP = 0.6; // the tallest step you climb without noticing
const GRAVITY = 22;
const GUIDE_PITCH = -0.06;
const GUIDE_MAX = 9.5; // the fastest scrolling carries you up the stairs, metres per second
const STRIDE_MAX = 0.3; // longer moves are split up, so a slow frame never skips a stair

/**
 * @param {ReturnType<import('./engine.js').createEngine>} engine
 * Colliders may carry minY/maxY: a wall only stops you when it stands across
 * your body, so you step onto a stair once its top is within STEP_UP and walk
 * under a loft. Surfaces are flat rectangles at a height y that hold you up.
 * @param {{ start: {x:number,z:number,yaw:number}, colliders: {minX:number,maxX:number,minZ:number,maxZ:number,minY?:number,maxY?:number}[], surfaces?: {minX:number,maxX:number,minZ:number,maxZ:number,y:number}[], bounds: {minX:number,maxX:number,minZ:number,maxZ:number}, onStep?: () => void }} options
 */
export function createPlayer(engine, { start: spawn, colliders, surfaces = [], bounds, onStep }) {
  const { camera, canvas } = engine;
  const position = new THREE.Vector3(spawn.x, spawn.y || 0, spawn.z);
  let yaw = spawn.yaw;
  let pitch = -0.02;
  let enabled = true;
  let scrollQueue = 0; // metres still to walk from wheel input
  let bobPhase = 0;
  let bobAmount = 0; // 0 standing still → 1 at full walking pace
  const velocity = new THREE.Vector3();
  const keys = new Set();
  const hold = { forward: false, back: false };
  const cleanups = [];
  let drag = null;
  let lastDragDistance = 0;
  let thirdPerson = true;
  let follow = FOLLOW;
  let followDist = FOLLOW;
  let guide = null; // the tower's staircase, while you are on it
  let climb = null; // walking by itself: { goal, done }
  let lookedAt = -Infinity; // when the visitor last turned their head themselves
  let clockT = 0;
  let fall = 0; // downward speed while dropping off a ledge
  let camY = position.y; // the camera's height, eased so stairs feel smooth

  // You, as seen from behind: long brown hair and a dress in the staircase's yellow
  const avatar = makeHuman({ top: '#e9e04a', bottom: '#e9e04a', skirt: true, shortSleeves: true, hair: '#5b3022', hairStyle: 'long', skin: '#f1c7a5', height: 1.7 });
  avatar.name = 'visitor';
  // The avatar never blocks pointing at things
  avatar.traverse((o) => {
    o.raycast = () => {};
  });
  engine.scene.add(avatar);
  // The avatar faces +Z; turn it to walk away from the camera at the start
  let avatarYaw = yaw + Math.PI;
  avatar.rotation.y = avatarYaw;
  let walkPhase = 0;
  let idleT = 0;

  const typing = (e) => e.target && e.target.closest && e.target.closest('input, textarea, select');
  const dialogOpen = () => Boolean(document.querySelector('dialog[open]'));

  // --- Wheel = walking -----------------------------------------------------------
  const onWheel = (e) => {
    if (!enabled || dialogOpen()) return;
    e.preventDefault();
    stopClimb();
    let d = e.deltaY;
    if (e.deltaMode === 1) d *= 32;
    else if (e.deltaMode === 2) d *= 600;
    scrollQueue = THREE.MathUtils.clamp(scrollQueue - d * 0.016, -10, 10);
  };
  canvas.addEventListener('wheel', onWheel, { passive: false });
  cleanups.push(() => canvas.removeEventListener('wheel', onWheel));

  // --- Keyboard ---------------------------------------------------------------------
  const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
  const onKeyDown = (e) => {
    if (!enabled || typing(e) || dialogOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyV' && !e.repeat) {
      thirdPerson = !thirdPerson;
      return;
    }
    if (!MOVE_KEYS.includes(e.code)) return;
    // Arrow keys on a focused HUD button should still walk, not scroll the page
    if (e.code.startsWith('Arrow')) e.preventDefault();
    stopClimb();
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
    if (!drag.touch || Math.abs(dx) > Math.abs(dy)) lookedAt = clockT;
    if (drag.touch && Math.abs(dy) > 3) stopClimb();
    if (drag.moved > 6) canvas.classList.add('is-looking');
    if (drag.touch) {
      yaw -= dx * DRAG_LOOK * 1.3;
      scrollQueue = THREE.MathUtils.clamp(scrollQueue + dy * 0.05, -10, 10);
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
  /** Does this wall stand across a body whose feet are at height y? */
  const across = (r, y) => !(r.maxY !== undefined && y + STEP_UP >= r.maxY) && !(r.minY !== undefined && y + 1.7 <= r.minY);

  /** The floor under (x, z) for feet at height y: the highest surface you can reach. */
  function floorAt(x, z, y) {
    let h = 0;
    for (const s of surfaces) {
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ && s.y <= y + STEP_UP && s.y > h) h = s.y;
    }
    return h;
  }

  function resolve(p) {
    for (let pass = 0; pass < 2; pass++) {
      colliders.forEach((r) => {
        if (r.disabled || !across(r, p.y)) return;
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

  /** How far the camera can back away from (x, z) along (dx, dz) before a wall. */
  function clearDistance(x, z, dx, dz, max, y = 0) {
    let best = max;
    colliders.forEach((r) => {
      if (r.disabled || r.noCamera || (r.maxY !== undefined && r.maxY < y) || (r.minY !== undefined && r.minY > y + 2)) return;
      // Ray vs. rectangle grown by a little padding (slab method)
      const minX = r.minX - CAM_PAD;
      const maxX = r.maxX + CAM_PAD;
      const minZ = r.minZ - CAM_PAD;
      const maxZ = r.maxZ + CAM_PAD;
      let t0 = 0;
      let t1 = best;
      for (const [o, d, lo, hi] of [[x, dx, minX, maxX], [z, dz, minZ, maxZ]]) {
        if (Math.abs(d) < 1e-6) {
          if (o < lo || o > hi) return;
        } else {
          let a = (lo - o) / d;
          let b = (hi - o) / d;
          if (a > b) [a, b] = [b, a];
          t0 = Math.max(t0, a);
          t1 = Math.min(t1, b);
          if (t0 > t1) return;
        }
      }
      if (t0 > 0 && t0 < best) best = t0;
    });
    return Math.max(FOLLOW_MIN, best);
  }

  // --- Per-frame movement ---------------------------------------------------------------
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const step = new THREE.Vector3();
  const onPath = new THREE.Vector3();

  function stopClimb() {
    if (!climb) return;
    const { done } = climb;
    climb = null;
    done(false);
  }

  function update(dt) {
    clockT += dt;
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
    // On the stairs, forward and back mean up and down, wherever you are looking
    const along = (keys.has('KeyW') || keys.has('ArrowUp') || hold.forward ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') || hold.back ? 1 : 0);
    const guided = Boolean(guide && enabled && !dialogOpen() && !climb && along && (hold.forward || hold.back || guide.onStairs(position)));
    if (guided) step.set(0, 0, 0);
    if (step.lengthSq() > 0) step.normalize().multiplyScalar(speed);

    // Ease towards the wanted velocity: a gentle push off, a few steps to stop
    const easing = step.lengthSq() > 0 ? ACCEL : DECEL;
    if (reducedMotion.matches) velocity.copy(step);
    else velocity.lerp(step, 1 - Math.exp(-easing * dt));
    if (velocity.lengthSq() < 1e-4 && step.lengthSq() === 0) velocity.set(0, 0, 0);
    step.copy(velocity).multiplyScalar(dt);

    // Wheel input glides out over a few frames, like taking steps
    const top = guide ? GUIDE_MAX * dt : Infinity;
    const glide = THREE.MathUtils.clamp(scrollQueue * Math.min(1, dt * 4), -top, top);
    scrollQueue -= glide;
    if (Math.abs(scrollQueue) < 0.002) scrollQueue = 0;
    let wantYaw = null;
    if (guide && enabled && !dialogOpen()) {
      let travel = glide + (guided ? along * speed * dt : 0);
      if (climb) {
        const left = climb.goal - guide.distanceAt(position);
        if (Math.abs(left) < 0.25) {
          const { done } = climb;
          climb = null;
          done(true);
        } else travel = Math.sign(left) * Math.min(Math.abs(left), WALK * 1.15 * dt);
      }
      if (travel) {
        wantYaw = guide.follow(position, travel, onPath);
        if (guided || climb) step.copy(onPath);
        else step.add(onPath);
      }
    } else step.addScaledVector(forward, glide);
    if (wantYaw !== null && clockT - lookedAt > 1.5) {
      const off = Math.atan2(Math.sin(wantYaw - yaw), Math.cos(wantYaw - yaw));
      yaw += off * (reducedMotion.matches ? 1 : Math.min(1, dt * 2.6));
      pitch += (GUIDE_PITCH - pitch) * Math.min(1, dt * 1.2);
    }

    const beforeX = position.x;
    const beforeZ = position.z;
    const parts = Math.max(1, Math.ceil(step.length() / STRIDE_MAX));
    step.divideScalar(parts);
    const slice = dt / parts;
    for (let i = 0; i < parts; i++) {
      position.add(step);
      resolve(position);
      // Up the stairs at once, down a ledge with a little drop
      const floor = floorAt(position.x, position.z, position.y);
      if (floor >= position.y) {
        position.y = floor;
        fall = 0;
      } else {
        fall += GRAVITY * slice;
        position.y = Math.max(floor, position.y - fall * slice);
      }
    }
    // Nobody falls off the tower: put them back on the nearest step
    if (guide && guide.rescue(position)) fall = 0;
    camY += (position.y - camY) * (reducedMotion.matches ? 1 : Math.min(1, dt * 12));
    const travelled = Math.hypot(position.x - beforeX, position.z - beforeZ);
    const moving = travelled > 1e-4;

    // Head bob and sway follow the feet: down on every footfall, side to side per stride
    const pace = dt > 0 ? THREE.MathUtils.clamp(travelled / dt / WALK, 0, 1.3) : 0;
    bobAmount += (pace - bobAmount) * Math.min(1, dt * 6);
    const lastFoot = Math.floor(bobPhase / Math.PI);
    bobPhase += (travelled / STRIDE) * Math.PI * 2;
    if (moving && Math.floor(bobPhase / Math.PI) !== lastFoot && onStep) onStep(Math.min(1, pace));

    let bob = 0;
    let sway = 0;
    if (!reducedMotion.matches) {
      bob = -Math.cos(bobPhase * 2) * BOB * bobAmount;
      sway = Math.sin(bobPhase) * SWAY * bobAmount;
    }
    // --- You, walking ---
    avatar.position.set(position.x, position.y, position.z);
    // Face where you mean to go, not where a wall pushed you
    const meant = wantYaw === null ? velocity.clone().addScaledVector(forward, dt > 0 ? glide / dt : 0) : onPath.clone().multiplyScalar(dt > 0 ? 1 / dt : 0);
    if (moving && meant.lengthSq() > 0.05) avatarYaw = Math.atan2(meant.x, meant.z);
    const turn = Math.atan2(Math.sin(avatarYaw - avatar.rotation.y), Math.cos(avatarYaw - avatar.rotation.y));
    avatar.rotation.y += turn * Math.min(1, dt * 10);
    walkPhase += (travelled / 1.4) * Math.PI * 2;
    idleT += dt;
    walk(avatar, walkPhase, reducedMotion.matches ? 0 : Math.min(1, bobAmount));
    if (bobAmount < 0.05) idle(avatar, idleT);
    avatar.visible = thirdPerson;

    if (thirdPerson) {
      // Orbit behind the head, over the right shoulder; slide in when a wall is behind
      const back = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const sx = position.x + right.x * SHOULDER;
      const sz = position.z + right.z * SHOULDER;
      const flat = Math.hypot(back.x, back.z) || 1;
      const want = clearDistance(sx, sz, back.x / flat, back.z / flat, follow * flat, camY) / flat;
      // Pull in fast, ease back out slowly so the view never pumps
      followDist += (want - followDist) * Math.min(1, dt * (want < followDist ? 18 : 3));
      camera.position.set(sx + back.x * followDist, camY + Math.max(0.4, HEAD + 0.25 + back.y * followDist), sz + back.z * followDist);
      camera.rotation.set(pitch, yaw, 0);
    } else {
      camera.position.set(position.x + right.x * sway, camY + EYE + bob, position.z + right.z * sway);
      camera.rotation.set(pitch, yaw, reducedMotion.matches ? 0 : -sway * 0.08);
    }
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
    /** Third person (see yourself) or first person (your own eyes). */
    get thirdPerson() {
      return thirdPerson;
    },
    setThirdPerson(v) {
      thirdPerson = Boolean(v);
    },
    avatar,
    /** Follow a staircase (see tower.js), with the camera this far behind; null walks freely. */
    setGuide(g, distance = FOLLOW) {
      stopClimb();
      guide = g;
      follow = distance;
      followDist = distance;
    },
    /** Walk along the guide to `goal` metres; resolves true on arrival, false if interrupted. */
    climbTo(goal) {
      stopClimb();
      lookedAt = -Infinity;
      scrollQueue = 0;
      return new Promise((done) => {
        climb = { goal, done };
      });
    },
    get climbing() {
      return Boolean(climb);
    },
    teleport(x, z, newYaw, y = 0) {
      stopClimb();
      position.set(x, y, z);
      camY = y;
      fall = 0;
      if (typeof newYaw === 'number') {
        yaw = newYaw;
        avatarYaw = newYaw + Math.PI;
        avatar.rotation.y = avatarYaw;
      }
      followDist = follow;
      scrollQueue = 0;
      velocity.set(0, 0, 0);
    },
    dispose: () => cleanups.forEach((fn) => fn()),
  };
}
