/**
 * ==============================================================================
 * PUZZLE · "Every sketch wants to be real" — frame within a frame
 * ==============================================================================
 * A pencil sketch of a staircase hangs on the left wall; a faint outline of
 * the same size waits on the far wall. Carry the frame onto its outline and
 * the sketch steps out into the room as a real, colourful staircase.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import gsap from 'gsap';
import { createPickPlace } from '../interact.js';
import { announce, reducedMotion } from '../../ui.js';
import { FRAME_HOME, FRAME_TARGET } from '../hallArt.js';

export function mountFrame({ svg, solved, onSolved }) {
  const frame = svg.querySelector('#sketch-frame');
  const outline = svg.querySelector('#chalk-target');
  const stairs = svg.querySelector('#real-stairs');

  function becomeReal(instant) {
    stairs.removeAttribute('aria-hidden');
    stairs.setAttribute('role', 'img');
    stairs.setAttribute('aria-label', 'A real staircase now climbs the far wall toward Curiosity Tower');
    frame.setAttribute('aria-hidden', 'true');
    outline.setAttribute('aria-hidden', 'true');
    if (instant || reducedMotion.matches) {
      stairs.setAttribute('opacity', '1');
      frame.setAttribute('opacity', '0');
      outline.setAttribute('opacity', '0');
      frame.style.display = 'none';
      return;
    }
    const fade = { frame: 1, stairs: 0 };
    gsap.to(fade, {
      frame: 0,
      stairs: 1,
      duration: 1.1,
      delay: 0.35,
      ease: 'power2.inOut',
      onUpdate: () => {
        frame.setAttribute('opacity', fade.frame.toFixed(3));
        outline.setAttribute('opacity', fade.frame.toFixed(3));
        stairs.setAttribute('opacity', fade.stairs.toFixed(3));
      },
      onComplete: () => {
        frame.style.display = 'none';
      },
    });
  }

  const engine = createPickPlace({
    svg,
    items: [{ id: 'sketch', el: frame, home: FRAME_HOME, name: 'the framed sketch' }],
    targets: [
      {
        id: 'outline',
        el: outline,
        x: FRAME_TARGET.x,
        y: FRAME_TARGET.y,
        name: 'the faint outline on the far wall',
        accepts: () => true,
      },
    ],
    tolerance: 110,
    onPlace: () => {
      announce('The sketch fits its outline perfectly… and steps out of the frame.');
      becomeReal(false);
      onSolved();
    },
    onMiss: () => announce('Not there. Somewhere in this room, the sketch’s outline is waiting.'),
  });

  if (solved) {
    engine.placeInstantly('sketch', 'outline');
    becomeReal(true);
  }

  return () => {
    gsap.killTweensOf(frame);
    engine.destroy();
  };
}
