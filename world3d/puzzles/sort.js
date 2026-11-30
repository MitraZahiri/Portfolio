/**
 * ==============================================================================
 * PUZZLE · "Order is a kind of kindness" — sort the blocks (3D)
 * ==============================================================================
 * Five numbered blocks stand on the workshop's right-hand table in the wrong
 * order. Swap two neighbours at a time — a bubble sort by hand — until they
 * climb from 1 to 5 like a staircase; then they light up.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

export function mountSort({ room, interactions, solved, onSolved }) {
  const { blocks, slotZ, tableX } = room;
  // order[slot] = block standing in that slot
  const order = solved ? [...blocks].sort((a, b) => a.value - b.value) : [...blocks];
  let done = solved;
  const isSorted = () => order.every((b, i) => b.value === i + 1);

  function place(animate) {
    order.forEach((b, i) => {
      if (animate && !reducedMotion.matches) {
        gsap.to(b.mesh.position, { z: slotZ[i], duration: 0.45, ease: 'power2.inOut', overwrite: 'auto' });
        gsap.fromTo(b.mesh.position, { x: tableX - 0.05 }, { x: tableX - 0.35, duration: 0.22, yoyo: true, repeat: 1, ease: 'sine.out' });
      } else b.mesh.position.z = slotZ[i];
    });
  }

  function glow(on) {
    order.forEach((b, i) => {
      b.mats.forEach((m) => {
        if (on && !reducedMotion.matches) gsap.to(m, { emissiveIntensity: m.map ? 0.6 : 0.45, duration: 0.4, delay: i * 0.12 });
        else m.emissiveIntensity = on ? (m.map ? 0.6 : 0.45) : 0;
      });
    });
  }

  for (let i = 0; i < slotZ.length - 1; i++) {
    const mid = room.world(new THREE.Vector3(tableX - 1.1, 0, (slotZ[i] + slotZ[i + 1]) / 2));
    interactions.register({
      id: `swap-${i}`,
      objects: [],
      listOnly: true,
      at: mid,
      reach: 2.8,
      label: () => (done ? null : `Swap blocks ${i + 1} and ${i + 2}`),
      detail: () => `${order[i].value} ↔ ${order[i + 1].value}`,
      use: () => {
        [order[i], order[i + 1]] = [order[i + 1], order[i]];
        place(true);
        const now = order.map((b) => b.value).join(', ');
        if (!isSorted()) {
          announce(`Swapped. The blocks now read ${now}.`);
          return;
        }
        done = true;
        announce(`The blocks read ${now} — sorted. They light up like a staircase.`);
        setTimeout(() => glow(true), reducedMotion.matches ? 0 : 500);
        onSolved();
      },
    });
  }

  // The blocks themselves can be pointed at: tell what they say
  interactions.register({
    id: 'blocks-look',
    objects: blocks.map((b) => b.mesh),
    at: room.world(new THREE.Vector3(tableX - 1.1, 0, slotZ[2])),
    reach: 3,
    label: () => (done ? null : 'Read the numbered blocks'),
    use: () => announce(`Five blocks, left to right: ${order.map((b) => b.value).join(', ')}. Swap neighbours until they climb from 1 to 5.`),
  });

  place(false);
  if (solved) glow(true);
  return {};
}
