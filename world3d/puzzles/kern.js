/**
 * ==============================================================================
 * PUZZLE · "Space is part of the letter" — kerning the headline (3D)
 * ==============================================================================
 * The headline poster on the Paper House's back wall stutters: some letters
 * huddle, some drift apart. A pink pin under every gap steps its spacing
 * tight → even → loose; make every gap even and the word reads in one breath.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

const SPACING = [
  { word: 'too tight', em: -0.05 },
  { word: 'even', em: 0.06 },
  { word: 'too loose', em: 0.26 },
];
const EVEN = 1;
const START = [2, 0, 1, 2]; // loose, tight, even, loose

export function mountKern({ room, interactions, solved, onSolved }) {
  const { pins, draw, letters, stand } = room.kern;
  const steps = solved ? pins.map(() => EVEN) : pins.map((_, i) => START[i % START.length]);
  let done = solved;
  const pair = (i) => `${letters[i]} and ${letters[i + 1]}`;
  const show = () => draw(steps.map((s) => SPACING[s].em));
  const describe = () => steps.map((s, i) => `${pair(i)}: ${SPACING[s].word}`).join('; ');

  pins.forEach((pin, i) => {
    interactions.register({
      id: `kern-${i}`,
      objects: [pin],
      at: () => room.world(stand),
      reach: 3.6,
      label: () => (done ? null : `Adjust the space between ${pair(i)}`),
      detail: () => SPACING[steps[i]].word,
      use: () => {
        steps[i] = (steps[i] + 1) % SPACING.length;
        show();
        if (!reducedMotion.matches) gsap.fromTo(pin.scale, { x: 1.25, z: 1.25 }, { x: 1, z: 1, duration: 0.3, ease: 'back.out(2)' });
        if (steps.some((s) => s !== EVEN)) {
          announce(`The gap between ${pair(i)} is now ${SPACING[steps[i]].word}. ${describe()}.`);
          return;
        }
        done = true;
        announce(`Every gap is even. ${letters.join('')} reads in one breath now.`);
        onSolved();
      },
    });
  });

  interactions.register({
    id: 'kern-look',
    objects: [],
    listOnly: true,
    at: () => room.world(stand),
    reach: 3.8,
    label: () => 'Look at the headline poster',
    detail: () => (done ? 'it reads in one breath' : 'the letters stutter'),
    use: () => announce(done ? `${letters.join('')}, cream on teal, every letter evenly spaced.` : `The word ${letters.join('')} in big cream letters. ${describe()}.`),
  });

  show();
  return {};
}
