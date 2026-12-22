/**
 * ==============================================================================
 * PUZZLE · "Fewer points, better curves" — the pen tool (3D)
 * ==============================================================================
 * The wave on the Paper House's right wall wobbles: it was traced with too
 * many anchor points. Delete the ones that sit off the faint guide sketch;
 * the ones on it hold the shape and refuse to go. With only those left, the
 * wave is smooth.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

export function mountAnchors({ room, interactions, solved, onSolved }) {
  const { points, draw, stand } = room.anchors;
  const kept = new Set(points.filter((p) => !solved || p.key).map((p) => p.index));
  let done = solved;
  const extrasLeft = () => points.filter((p) => !p.key && kept.has(p.index)).length;

  function show() {
    points.forEach((p) => (p.mesh.visible = kept.has(p.index)));
    draw(kept);
  }

  points.forEach((p) => {
    const n = p.index + 1;
    interactions.register({
      id: `anchor-${n}`,
      objects: [p.mesh],
      at: () => room.world(stand),
      reach: 3.6,
      label: () => (done || !kept.has(p.index) ? null : `Delete anchor point ${n}`),
      detail: () => (p.key ? 'sits right on the guide sketch' : 'sits off the guide sketch'),
      use: () => {
        if (p.key) {
          if (!reducedMotion.matches) gsap.fromTo(p.mesh.rotation, { z: 0.35 }, { z: 0, duration: 0.45, ease: 'elastic.out(1.2, 0.4)' });
          announce(`Anchor point ${n} holds the shape of the wave — without it the curve would collapse. Keep it.`);
          return;
        }
        kept.delete(p.index);
        show();
        const left = extrasLeft();
        if (left) {
          announce(`Anchor point ${n} deleted. The wave is a little calmer — ${kept.size} points left.`);
          return;
        }
        done = true;
        announce(`Anchor point ${n} deleted. Only ${kept.size} points left, and the wave is smooth — it lies right on the guide sketch.`);
        onSolved();
      },
    });
  });

  interactions.register({
    id: 'anchors-look',
    objects: [],
    listOnly: true,
    at: () => room.world(stand),
    reach: 3.8,
    label: () => 'Look at the wave drawing',
    detail: () => (done ? 'smooth' : 'it wobbles'),
    use: () =>
      announce(
        done
          ? 'A smooth blue wave with just four anchor points, lying on the pencil guide underneath.'
          : `A blue wave drawn with the pen tool over a faint pencil guide. It wobbles: ${kept.size} anchor points, ${extrasLeft()} of them off the guide.`
      ),
  });

  show();
  return {};
}
