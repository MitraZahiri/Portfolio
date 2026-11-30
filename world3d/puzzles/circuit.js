/**
 * ==============================================================================
 * PUZZLE · "Small parts, clear rules" — the logic board (3D)
 * ==============================================================================
 * A circuit on the workshop wall: A AND B, AND NOT C, lights the lamp. Three
 * levers under it set A, B and C; every wire on the board glows when current
 * runs through it, so you can read the logic by looking.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

const START = [true, false, true]; // A on, B off, C on — the lamp is dark

export function mountCircuit({ room, interactions, solved, onSolved }) {
  const { levers, bulb, board } = room;
  const state = solved ? [true, true, false] : [...START];
  let done = solved;
  const lit = () => state[0] && state[1] && !state[2];

  function show(animate) {
    levers.forEach((lever, i) => {
      const angle = state[i] ? -0.7 : 0.7; // up and toward you = on
      if (animate && !reducedMotion.matches) gsap.to(lever.pivot.rotation, { z: angle, duration: 0.25, ease: 'back.out(2)' });
      else lever.pivot.rotation.z = angle;
      lever.knob.material.color.set(state[i] ? '#8ccf4d' : '#f2553c');
    });
    board.draw(...state);
    bulb.material.emissiveIntensity = lit() ? 3 : 0;
    bulb.material.color.set(lit() ? '#fff3c4' : '#9a9caa');
  }

  levers.forEach((lever, i) => {
    interactions.register({
      id: `lever-${lever.name}`,
      objects: [lever.pivot],
      at: () => lever.pivot.getWorldPosition(new THREE.Vector3()),
      reach: 2.6,
      label: () => (done ? null : `Flip lever ${lever.name} ${state[i] ? 'off' : 'on'}`),
      detail: () => `${lever.name} is ${state[i] ? 'on (1)' : 'off (0)'}`,
      use: () => {
        state[i] = !state[i];
        show(true);
        if (!lit()) {
          announce(`Lever ${lever.name} is ${state[i] ? 'on' : 'off'}. A ${state[0] ? 'on' : 'off'}, B ${state[1] ? 'on' : 'off'}, C ${state[2] ? 'on' : 'off'}. The lamp stays dark.`);
          return;
        }
        done = true;
        announce('Current runs through every wire: A and B, and not C. The lamp lights up.');
        if (!reducedMotion.matches) gsap.fromTo(bulb.scale, { x: 1.4, y: 1.4, z: 1.4 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(3)' });
        onSolved();
      },
    });
  });

  show(false);
  return {};
}
