/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE CLIMB (HUD)
 * ==============================================================================
 * The card in the corner: Mitra's portrait, uncovered one slice per floor, and
 * the words of the landing you are standing on. On the stairs only the
 * portrait stays.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { drawPortrait } from './portrait.js';
import { announce, reducedMotion } from './ui.js';

/**
 * @param {object[]} floors  FLOORS from data/mind.js
 * @param {object} text      TOWER_TEXT from data/mind.js
 */
export function createClimb(floors, text) {
  const card = document.getElementById('part-card');
  const canvas = document.getElementById('portrait');
  const count = document.getElementById('part-count');
  const name = document.getElementById('part-name');
  const body = document.getElementById('part-text');
  const total = floors.length;
  let highest = 0;
  let frame = null;

  function paint(shown) {
    drawPortrait(canvas, shown, total);
    canvas.setAttribute('aria-label', text.portrait(highest, total));
  }

  /** The new slices rise into place instead of popping in. */
  function uncover(from, to) {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      paint(to);
      return;
    }
    const began = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - began) / 900);
      paint(from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  return {
    get highest() {
      return highest;
    },
    /** Show or hide the whole card (it makes way for Mitra's speech bubble in a room). */
    setVisible(v) {
      card.hidden = !v;
    },
    /** @param {number | null} floor  0 at the foot, 1… on a landing, null on the stairs */
    arrive(floor) {
      card.classList.toggle('is-small', !floor);
      if (!floor) return;
      const part = floors[floor - 1];
      count.textContent = text.floorOf(floor, total);
      name.textContent = part.name;
      body.textContent = part.text;
      const isNew = floor > highest;
      if (isNew) {
        const from = highest;
        highest = floor;
        uncover(from, floor);
      }
      announce(`${text.floorOf(floor, total)}. ${part.name}: ${part.part}. ${part.text}`);
    },
    start() {
      paint(0);
    },
    dispose: () => cancelAnimationFrame(frame),
  };
}
