/**
 * ==============================================================================
 * PUZZLE · "Pretty isn't enough — it has to be readable" — ink contrast (3D)
 * ==============================================================================
 * The yellow poster on the Paper House's press was printed in an ink you can
 * barely read. Carry an ink tin from the table by the door to the press and
 * print it again; the proof tag measures the real WCAG contrast ratio, and
 * only 4.5 : 1 or more is approved.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';
import { POSTER_PAPER, START_INK } from '../paperHouse.js';

const READABLE = 4.5;

/** WCAG 2 relative luminance of a #rrggbb colour. */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((k) => {
    const c = parseInt(hex.slice(k, k + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two colours, 1 … 21. */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function mountInk({ room, interactions, hands, solved, onSolved }) {
  const { tins, tableStand, press } = room.ink;
  let done = solved;
  const holding = () => hands.item && hands.item.kind === 'ink' ? hands.item : null;

  function printWith(color) {
    const ratio = contrast(color, POSTER_PAPER);
    press.draw(color, ratio, ratio >= READABLE);
    return ratio;
  }

  const putHome = (tin) => {
    gsap.killTweensOf(tin.object.position);
    room.root.attach(tin.object);
    tin.object.position.copy(tin.home);
    tin.object.rotation.set(0, 0, 0);
    tin.object.scale.setScalar(1);
  };

  tins.forEach((tin) => {
    interactions.register({
      id: `ink-${tin.id}`,
      objects: [tin.object],
      at: () => room.world(tableStand),
      reach: 2.8,
      label: () => (done || (holding() && holding().ink === tin) ? null : `Take the ${tin.name} ink`),
      detail: () => 'a tin of screen-printing ink',
      use: () =>
        hands.take({
          kind: 'ink',
          ink: tin,
          name: `the ${tin.name} ink`,
          object: tin.object,
          hold: { position: new THREE.Vector3(0.4, -0.4, -0.85), scale: 1.2, rotation: new THREE.Euler(0.3, 0.4, 0) },
          home: () => putHome(tin),
        }),
    });
  });

  interactions.register({
    id: 'ink-press',
    objects: press.objects,
    at: () => room.world(press.stand),
    reach: 3.2,
    label: () => {
      if (done) return null;
      const item = holding();
      return item ? `Print the poster with ${item.name}` : 'Look at the yellow poster';
    },
    detail: () => (holding() ? 'pull the squeegee across the screen' : 'the words are hard to read'),
    use: () => {
      const item = holding();
      if (!item) {
        const ratio = contrast(START_INK, POSTER_PAPER);
        announce(`A yellow poster that says “OPEN STUDIO”, printed in pale lemon ink. You can barely read it: contrast ${ratio.toFixed(1)} to 1. Readable text needs ${READABLE} to 1. The inks are on the table by the door.`);
        return;
      }
      hands.release();
      putHome(item.ink);
      const ratio = printWith(item.ink.color);
      if (!reducedMotion.matches) gsap.fromTo(press.mesh.scale, { x: 0.96, y: 0.96 }, { x: 1, y: 1, duration: 0.35, ease: 'back.out(2)' });
      if (ratio < READABLE) {
        announce(`You print it in ${item.ink.name}. Pretty — but the contrast is only ${ratio.toFixed(1)} to 1. From across the street the words would vanish. Try another ink.`);
        return;
      }
      done = true;
      announce(`You print it in ${item.ink.name}. Contrast ${ratio.toFixed(1)} to 1 — “OPEN STUDIO” reads from across the street. Approved.`);
      onSolved();
    },
  });

  printWith(solved ? tins.find((t) => contrast(t.color, POSTER_PAPER) >= READABLE).color : START_INK);
  return {};
}
