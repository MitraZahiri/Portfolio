/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE SUNLIT HALL (game controller)
 * ==============================================================================
 * Knows when you walk in, lets little Mitra talk and give hints, carries the
 * one thing you're holding, mounts each puzzle and reveals the thought it
 * hides (then the "Why I design" manifesto when all four are found).
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { HALL_PUZZLES, HALL_THOUGHTS, HALL_LINES, HALL_MANIFESTO } from '../world/data/mind.js';
import { showThought } from '../world/thoughts.js';
import { announce, reducedMotion } from '../world/ui.js';
import { HALL } from './layout.js';

export const BUILDING_ID = 'sunlit-hall';

/** Something carried in front of the camera; returns to its home when put down. */
function createHands(engine, interactions) {
  const { camera, scene } = engine;
  if (!camera.parent) scene.add(camera);
  let held = null;

  return {
    get item() {
      return held;
    },
    /**
     * @param {{ kind: string, name: string, object: THREE.Object3D, hold: {position: THREE.Vector3, scale: number, rotation?: THREE.Euler}, home: () => void }} item
     */
    take(item) {
      if (held) held.home();
      held = item;
      camera.add(item.object);
      item.object.position.copy(item.hold.position);
      item.object.scale.setScalar(item.hold.scale);
      item.object.rotation.copy(item.hold.rotation || new THREE.Euler(0.4, 0, 0));
      interactions.setHeld(item.name);
      announce(`You pick up ${item.name}.`);
    },
    /** Hand the held item over (placed somewhere); the caller re-parents it. */
    release() {
      const item = held;
      held = null;
      interactions.setHeld(null);
      return item;
    },
    putBack() {
      if (!held) return;
      const name = held.name;
      held.home();
      held = null;
      interactions.setHeld(null);
      announce(`You put ${name} back.`);
    },
  };
}

/**
 * @param {{ engine: object, player: object, interactions: object, hall: object, progress: object, puzzles: Record<string, Function> }} ctx
 */
export function createHallGame({ engine, player, interactions, hall, progress, puzzles }) {
  const dialogue = document.getElementById('dialogue');
  const dialogueText = document.getElementById('dialogue-text');
  const faceBtn = dialogue.querySelector('.dialogue-face');
  const hintBtn = document.getElementById('hint-btn');
  const hands = createHands(engine, interactions);
  let inside = false;
  let welcomed = false;

  function say(text, speak = true) {
    dialogueText.textContent = text;
    if (dialogue.classList.contains('is-collapsed')) toggleDialogue();
    if (speak) announce(`Mitra says: ${text}`);
  }

  function toggleDialogue() {
    const open = faceBtn.getAttribute('aria-expanded') !== 'true';
    faceBtn.setAttribute('aria-expanded', String(open));
    dialogue.classList.toggle('is-collapsed', !open);
  }
  faceBtn.addEventListener('click', toggleDialogue);

  function nextHint() {
    const open = HALL_PUZZLES.find((id) => !progress.isSolved(BUILDING_ID, id));
    return open ? HALL_THOUGHTS[open].hint : HALL_LINES.done;
  }
  hintBtn.addEventListener('click', () => say(nextHint()));

  interactions.register({
    id: 'little-mitra',
    objects: [hall.mitra],
    at: hall.mitra.position,
    reach: 4.5,
    label: () => 'Talk to little Mitra',
    detail: () => 'ask for a hint',
    use: () => say(nextHint()),
  });

  // Put down whatever you are carrying (always available while holding)
  interactions.register({
    id: 'put-back',
    objects: [],
    listOnly: true,
    at: () => player.position,
    reach: 1,
    label: () => (hands.item ? `Put ${hands.item.name} back` : null),
    use: () => hands.putBack(),
  });

  // --- Thoughts ---------------------------------------------------------------------
  let revealTimer = null;
  async function revealThought(id) {
    const index = HALL_PUZZLES.indexOf(id) + 1;
    const t = HALL_THOUGHTS[id];
    announce(`You found a thought: ${t.title}.`);
    await showThought({ eyebrow: `THOUGHT ${index} OF ${HALL_PUZZLES.length}`, title: t.title, text: t.text, note: t.note });
    if (progress.isComplete(BUILDING_ID)) {
      say(HALL_LINES.done);
      await showThought({
        eyebrow: 'THE SUNLIT HALL · COMPLETE',
        title: HALL_MANIFESTO.title,
        paragraphs: HALL_MANIFESTO.paragraphs,
        note: `— ${HALL_MANIFESTO.signoff}. ${HALL_MANIFESTO.next}`,
      });
    } else {
      say(HALL_LINES.progress(progress.solvedCount(BUILDING_ID), progress.total(BUILDING_ID)));
    }
  }
  progress.subscribe((event) => {
    if (event.type === 'solve' && event.building === BUILDING_ID) {
      clearTimeout(revealTimer);
      revealTimer = setTimeout(() => revealThought(event.puzzle), reducedMotion.matches ? 0 : 1400);
    }
  });

  // --- Puzzles ------------------------------------------------------------------------------
  const updaters = [];
  Object.entries(puzzles).forEach(([id, mount]) => {
    const api = mount({
      engine,
      player,
      hall,
      interactions,
      hands,
      say,
      solved: progress.isSolved(BUILDING_ID, id),
      onSolved: () => progress.solve(BUILDING_ID, id),
    });
    if (api && api.update) updaters.push(api.update);
  });

  // --- Per frame: entering/leaving, Mitra turning to greet you -------------------------
  const toPlayer = new THREE.Vector3();
  function update(dt, t) {
    const p = player.position;
    const nowInside = p.x > HALL.minX && p.x < HALL.maxX && p.z > HALL.minZ && p.z < HALL.maxZ - 0.2;
    if (nowInside !== inside) {
      inside = nowInside;
      dialogue.hidden = !inside;
      if (inside && !welcomed) {
        welcomed = true;
        say(progress.isComplete(BUILDING_ID) ? HALL_LINES.done : HALL_LINES.welcome);
      }
    }
    // Little Mitra turns toward you when you are close, and breathes
    toPlayer.subVectors(p, hall.mitra.position);
    if (toPlayer.lengthSq() < 64) {
      const target = Math.atan2(toPlayer.x, toPlayer.z);
      hall.mitra.rotation.y = THREE.MathUtils.lerp(hall.mitra.rotation.y, target, Math.min(1, dt * 3));
    }
    if (!reducedMotion.matches) hall.mitra.scale.y = 1 + Math.sin(t * 2) * 0.008;
    updaters.forEach((fn) => fn(dt, t));
  }

  return { update, say, hands };
}
