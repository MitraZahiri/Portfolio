/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · ROOMS (game controller)
 * ==============================================================================
 * Every open room in the city works the same way: little Mitra greets you
 * when you walk in and gives hints, you carry one thing at a time, each puzzle
 * hides a thought, and finding them all reveals the room's manifesto.
 *
 * One controller serves every room; the dialogue bubble and the Hint button
 * always talk about the room you're standing in.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { showThought } from '../world/thoughts.js';
import { announce, reducedMotion } from '../world/ui.js';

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
 * @param {{ engine: object, player: object, interactions: object, progress: object }} ctx
 */
export function createRooms({ engine, player, interactions, progress }) {
  const dialogue = document.getElementById('dialogue');
  const dialogueText = document.getElementById('dialogue-text');
  const faceBtn = dialogue.querySelector('.dialogue-face');
  const hintBtn = document.getElementById('hint-btn');
  const hands = createHands(engine, interactions);
  const rooms = [];
  let active = null;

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
  hintBtn.addEventListener('click', () => active && say(active.nextHint()));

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

  /**
   * Opens a room.
   * @param {{
   *   id: string, name: string, model: object, guide: THREE.Object3D,
   *   contains: (p: THREE.Vector3) => boolean,
   *   order: string[], thoughts: Record<string, {title: string, text: string, note: string, hint: string}>,
   *   lines: { welcome: string, progress: (found: number, total: number) => string, done: string },
   *   manifesto: { title: string, paragraphs: string[], signoff: string, next?: string },
   *   puzzles: Record<string, Function>,
   * }} room
   */
  function add(room) {
    const r = {
      ...room,
      welcomed: false,
      updaters: [],
      nextHint() {
        const open = room.order.find((id) => !progress.isSolved(room.id, id));
        return open ? room.thoughts[open].hint : room.lines.done;
      },
    };
    rooms.push(r);
    const guideAt = new THREE.Vector3();

    // Everything in this room is only offered while you are inside it
    const roomInteractions = {
      ...interactions,
      register: (it) => interactions.register({ ...it, zone: it.zone || room.contains }),
    };

    roomInteractions.register({
      id: `${room.id}:mitra`,
      objects: [room.guide],
      at: () => room.guide.getWorldPosition(guideAt),
      reach: 4.5,
      label: () => 'Talk to little Mitra',
      detail: () => 'ask for a hint',
      use: () => say(r.nextHint()),
    });

    let revealTimer = null;
    async function revealThought(id) {
      const index = room.order.indexOf(id) + 1;
      const t = room.thoughts[id];
      announce(`You found a thought: ${t.title}.`);
      await showThought({ eyebrow: `THOUGHT ${index} OF ${room.order.length}`, title: t.title, text: t.text, note: t.note });
      if (progress.isComplete(room.id)) {
        say(room.lines.done);
        const m = room.manifesto;
        await showThought({
          eyebrow: `${room.name.toUpperCase()} · COMPLETE`,
          title: m.title,
          paragraphs: m.paragraphs,
          note: `— ${m.signoff}.${m.next ? ` ${m.next}` : ''}`,
        });
      } else {
        say(room.lines.progress(progress.solvedCount(room.id), progress.total(room.id)));
      }
    }
    progress.subscribe((event) => {
      if (event.type === 'solve' && event.building === room.id) {
        clearTimeout(revealTimer);
        revealTimer = setTimeout(() => revealThought(event.puzzle), reducedMotion.matches ? 0 : 1400);
      }
    });

    Object.entries(room.puzzles).forEach(([id, mount]) => {
      const api = mount({
        engine,
        player,
        hall: room.model,
        room: room.model,
        interactions: roomInteractions,
        hands,
        say,
        progress,
        solved: progress.isSolved(room.id, id),
        onSolved: () => progress.solve(room.id, id),
      });
      if (api && api.update) r.updaters.push(api.update);
    });
    return r;
  }

  // --- Per frame: entering/leaving, Mitra turning to greet you -------------------------
  const toPlayer = new THREE.Vector3();
  const guidePos = new THREE.Vector3();
  function update(dt, t) {
    const p = player.position;
    const now = rooms.find((r) => r.contains(p)) || null;
    if (now !== active) {
      active = now;
      dialogue.hidden = !active;
      if (active && !active.welcomed) {
        active.welcomed = true;
        say(progress.isComplete(active.id) ? active.lines.done : active.lines.welcome);
      }
    }
    rooms.forEach((r) => {
      // Little Mitra turns toward you when you are close, and breathes
      const g = r.guide;
      g.getWorldPosition(guidePos);
      toPlayer.subVectors(p, guidePos);
      if (r === active && toPlayer.lengthSq() < 64) {
        const parentYaw = g.parent ? new THREE.Euler().setFromQuaternion(g.parent.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y : 0;
        const target = Math.atan2(toPlayer.x, toPlayer.z) - parentYaw;
        let delta = target - g.rotation.y;
        delta = Math.atan2(Math.sin(delta), Math.cos(delta));
        g.rotation.y += delta * Math.min(1, dt * 3);
      }
      if (!reducedMotion.matches) g.scale.y = 1 + Math.sin(t * 2) * 0.008;
      r.updaters.forEach((fn) => fn(dt, t));
    });
  }

  return { update, say, hands, add };
}
