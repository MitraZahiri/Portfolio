/**
 * ==============================================================================
 * PUZZLE · "I think in layers" — the Layers panel (3D)
 * ==============================================================================
 * The postcard on the studio's back wall is all sky: the sky layer sits on top
 * of everything. Move layers up in the panel beside it — words in front, sky
 * at the back, and the sun sinking behind the sea — until the sunset appears.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

const START = ['sky', 'title', 'sun', 'sea']; // top first: the sky hides everything
const GOAL = ['title', 'sea', 'sun', 'sky'];

export function mountLayers({ room, interactions, solved, onSolved }) {
  const { rows, rowY, draw, stand, artStand } = room.layers;
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const order = solved ? [...GOAL] : [...START];
  let done = solved;
  const name = (id) => byId[id].name;
  const isGoal = () => order.every((id, i) => id === GOAL[i]);

  function show(animate) {
    order.forEach((id, i) => {
      const { mesh } = byId[id];
      if (animate && !reducedMotion.matches) gsap.to(mesh.position, { y: rowY[i], duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
      else mesh.position.y = rowY[i];
    });
    draw(order);
  }

  /** What a visitor actually sees: every layer down to (and including) the opaque sky. */
  function describe() {
    const visible = order.slice(0, order.indexOf('sky') + 1).map(name);
    const stack = order.map(name).join(', ');
    if (visible.length === 1) return `Layers from top to bottom: ${stack}. The ${name('sky')} layer covers everything — you only see sky.`;
    return `Layers from top to bottom: ${stack}. You can see: ${visible.join(', ')}.`;
  }

  rows.forEach((row) => {
    interactions.register({
      id: `layer-${row.id}`,
      objects: [row.mesh],
      at: () => room.world(stand),
      reach: 3.4,
      label: () => (done || order.indexOf(row.id) === 0 ? null : `Move the ${row.name} layer up`),
      detail: () => `layer ${order.indexOf(row.id) + 1} of ${order.length}, from the top`,
      use: () => {
        const i = order.indexOf(row.id);
        [order[i - 1], order[i]] = [order[i], order[i - 1]];
        show(true);
        if (!isGoal()) {
          const sunOnSea = order.indexOf('sun') < order.indexOf('sea') && order[0] === 'title' && order[3] === 'sky';
          announce(sunOnSea ? `${describe()} Almost — but the sun sits on the water like a sticker. A sunset sinks behind the sea.` : describe());
          return;
        }
        done = true;
        announce(`${describe()} The words float on top, the sun sinks behind the sea — the sunset appears.`);
        onSolved();
      },
    });
  });

  interactions.register({
    id: 'postcard-look',
    objects: [],
    listOnly: true,
    at: () => room.world(artStand),
    reach: 3.6,
    label: () => 'Look at the postcard',
    detail: () => (done ? 'a sunset, finished' : 'something is covering it'),
    use: () => announce(done ? 'A sunset over the sea, the sun half sunk behind the water, the words written across the sky.' : describe()),
  });

  show(false);
  return {};
}
