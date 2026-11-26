/**
 * ==============================================================================
 * PUZZLE · "Colour is a temperature" — fill the rose window
 * ==============================================================================
 * Three pieces of coloured glass lie on the floor. Drop each into the slot of
 * the same shape in the rose window; when all three are in, coloured light
 * pours across the room.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { createPickPlace } from '../interact.js';
import { announce, replayClass } from '../../ui.js';
import { GLASS_SLOTS, GLASS_HOMES } from '../hallArt.js';

const KINDS = Object.keys(GLASS_SLOTS);

export function mountGlass({ svg, solved, onSolved }) {
  const beams = svg.querySelector('#light-beams');
  let placed = 0;

  const items = KINDS.map((kind) => ({
    id: kind,
    el: svg.querySelector(`#shard-${kind}`),
    home: GLASS_HOMES[kind],
    name: `the ${kind} of glass`,
  }));
  const targets = KINDS.map((kind) => ({
    id: kind,
    el: svg.querySelector(`#slot-${kind}`),
    x: GLASS_SLOTS[kind].x,
    y: GLASS_SLOTS[kind].y,
    name: `the ${kind}-shaped gap in the round window`,
    accepts: (itemId) => itemId === kind,
  }));

  function lightUp() {
    beams.classList.add('is-lit');
  }

  const engine = createPickPlace({
    svg,
    items,
    targets,
    tolerance: 60,
    onPlace: (itemId) => {
      placed++;
      if (placed < KINDS.length) {
        announce(`The ${itemId} clicks into the window. ${KINDS.length - placed} to go.`);
        return;
      }
      lightUp();
      announce('All the glass is in. Coloured light falls across the floor.');
      onSolved();
    },
    onMiss: (itemId, targetId) => {
      if (!targetId) return;
      const slot = targets.find((t) => t.id === targetId);
      replayClass(slot.el, 'is-wrong');
      announce(`The ${itemId} doesn’t fit the ${targetId} shape.`);
    },
  });

  if (solved) {
    KINDS.forEach((kind) => engine.placeInstantly(kind, kind));
    placed = KINDS.length;
    lightUp();
  }

  return () => engine.destroy();
}
