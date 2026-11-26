/**
 * ==============================================================================
 * PUZZLE · "Structure sets me free" — the designer's grid (3D)
 * ==============================================================================
 * The ruler on the desk is a pair of designer's eyes: use it and a blue layout
 * grid appears over the floor and walls, with three marks that only exist on
 * it — one high on a wall, one on the ceiling, one on the floor. Find them all.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

const WHERE = { 'mark-wall': 'high on the left wall', 'mark-ceiling': 'on the ceiling', 'mark-floor': 'on the floor' };

export function mountGrid({ hall, interactions, solved, onSolved }) {
  const { grid, marks, ruler } = hall;
  const found = new Set(solved ? marks.map((m) => m.name) : []);
  let on = false;

  const paintFound = (mark, animate) => {
    mark.material.color.set('#ffc93c');
    if (animate && !reducedMotion.matches) gsap.fromTo(mark.scale, { x: 1.6, y: 1.6, z: 1.6 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2)' });
  };
  marks.forEach((m) => found.has(m.name) && paintFound(m, false));

  function setGrid(next) {
    on = next;
    grid.visible = on;
    ruler.position.y = on ? 1.06 : 1.0;
  }

  interactions.register({
    id: 'ruler',
    objects: [ruler],
    at: () => ruler.getWorldPosition(new THREE.Vector3()),
    reach: 3.2,
    label: () => (on ? 'Put the designer’s ruler down' : 'Look through the designer’s ruler'),
    detail: () => (found.size === marks.length ? 'every mark is found' : on ? 'the grid is showing' : 'see the room like a designer'),
    use: () => {
      setGrid(!on);
      if (!on) announce('The grid fades away.');
      else if (found.size < marks.length) announce(`A blue layout grid appears over the whole room. ${marks.length - found.size} marks sit on it — look up, down and around.`);
      else announce('The grid appears — every mark on it is found.');
    },
  });

  marks.forEach((mark) => {
    const p = mark.getWorldPosition(new THREE.Vector3());
    interactions.register({
      id: mark.name,
      objects: [mark],
      at: new THREE.Vector3(mark.name === 'mark-wall' ? p.x + 1 : p.x, 0, p.z),
      reach: mark.name === 'mark-floor' ? 3 : 5,
      label: () => (on && !found.has(mark.name) ? `Touch the mark ${WHERE[mark.name]}` : null),
      use: () => {
        found.add(mark.name);
        paintFound(mark, true);
        if (found.size < marks.length) {
          announce(`A mark on the grid, ${WHERE[mark.name]}. ${marks.length - found.size} left.`);
          return;
        }
        announce('Every mark is found. The structure was there all along.');
        onSolved();
      },
    });
  });

  setGrid(false);
  return {};
}
