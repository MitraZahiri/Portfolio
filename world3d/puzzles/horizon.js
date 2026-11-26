/**
 * ==============================================================================
 * PUZZLE · "I see lines everywhere" — the horizon (3D)
 * ==============================================================================
 * The three arches are closed by painted shutters. The middle painting is
 * right; the side ones are out of line. Each use slides a painting one notch
 * (it wraps around); when all three horizons meet, the shutters lift into the
 * wall and the real sea and sunlight pour into the hall.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';
import { HALL } from '../layout.js';

const NOTCHES = 8;
const START = [3, 0, 6]; // left, middle (reference), right

export function mountHorizon({ hall, interactions, solved, onSolved }) {
  const notch = solved ? [0, 0, 0] : [...START];
  let done = solved;

  const apply = (i, animate) => {
    const tex = hall.shutters[i].tex;
    const target = notch[i] / NOTCHES;
    // Take the short way round so the paint never jumps backwards
    if (animate && !reducedMotion.matches) {
      let from = tex.offset.y;
      if (target < from - 0.5) from -= 1;
      gsap.fromTo(tex.offset, { y: from }, { y: target === 0 && from > 0.5 ? 1 : target, duration: 0.35, ease: 'power2.out' });
    } else {
      tex.offset.y = target;
    }
  };
  [0, 1, 2].forEach((i) => apply(i, false));

  function lift(animate) {
    hall.shutters.forEach((s, i) => {
      if (!animate || reducedMotion.matches) {
        s.mesh.visible = false;
        return;
      }
      gsap.to(s.mesh.position, {
        y: HALL.archHeight + 0.4,
        duration: 2.2,
        delay: 0.5 + i * 0.25,
        ease: 'power2.inOut',
        onComplete: () => {
          s.mesh.visible = false;
        },
      });
    });
  }

  const sideName = (i) => (i === 0 ? 'left' : 'right');

  [0, 2].forEach((i) => {
    const s = hall.shutters[i];
    interactions.register({
      id: `shutter-${i}`,
      objects: [s.mesh],
      at: s.mesh.position.clone().setY(0).setZ(HALL.minZ + 1.2),
      reach: 7,
      label: () => (done ? null : `Slide the ${sideName(i)} painted shutter`),
      detail: () => (notch[i] === 0 ? 'its horizon lines up' : 'its horizon is out of line'),
      use: () => {
        if (done) return;
        notch[i] = (notch[i] + 1) % NOTCHES;
        apply(i, true);
        if (notch[0] === 0 && notch[2] === 0) {
          done = true;
          announce('All three horizons meet in one line. The shutters lift…');
          lift(true);
          onSolved();
        } else {
          announce(notch[i] === 0 ? `The ${sideName(i)} horizon lines up with the middle one.` : `The ${sideName(i)} horizon is still out of line.`);
        }
      },
    });
  });

  if (solved) lift(false);
  return {};
}
