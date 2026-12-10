/**
 * ==============================================================================
 * PUZZLE · "Fix the light first" — temperature and exposure (3D)
 * ==============================================================================
 * A harbour photo on the studio's right wall came out cold and blown out.
 * Two knobs under it step temperature and exposure; turn them until the photo
 * matches the little polaroid pinned beside it.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

const STEPS = {
  temperature: ['very cold', 'cold', 'neutral', 'warm', 'very warm'],
  exposure: ['very dark', 'dark', 'balanced', 'bright', 'blown out'],
};
const START = { temperature: -2, exposure: 2 };

export function mountTone({ room, interactions, solved, onSolved }) {
  const { draw, knobs, stand } = room.tone;
  const value = solved ? { temperature: 0, exposure: 0 } : { ...START };
  let done = solved;
  const word = (id) => STEPS[id][value[id] + 2];
  const angle = (id) => -value[id] * 0.75;

  function show(animate) {
    knobs.forEach(({ id, knob }) => {
      if (animate && !reducedMotion.matches) gsap.to(knob.rotation, { y: angle(id), duration: 0.25, ease: 'back.out(2)' });
      else knob.rotation.y = angle(id);
    });
    draw(value.temperature, value.exposure);
  }

  knobs.forEach(({ id, knob }) => {
    interactions.register({
      id: `knob-${id}`,
      objects: [knob],
      at: () => room.world(stand),
      reach: 3,
      label: () => (done ? null : `Turn the ${id} knob`),
      detail: () => `${id}: ${word(id)}`,
      use: () => {
        // One click to the right; past the end it springs back round to the start
        value[id] = value[id] === 2 ? -2 : value[id] + 1;
        show(true);
        const state = `Temperature ${word('temperature')}, exposure ${word('exposure')}.`;
        if (value.temperature || value.exposure) {
          announce(`${state} The photo still doesn’t match the polaroid.`);
          return;
        }
        done = true;
        announce(`${state} The harbour looks exactly like the polaroid — the real light is back.`);
        onSolved();
      },
    });
  });

  show(false);
  return {};
}
