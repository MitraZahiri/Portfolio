/**
 * ==============================================================================
 * PUZZLE · "Colour is a temperature" — the rose window (3D)
 * ==============================================================================
 * Three pieces of coloured glass lie around the hall. Pick one up (it rides in
 * your hand), carry it to the rose window and fit it into the gap of the same
 * shape. With all three in, red, yellow and blue light pours onto the floor.
 * The coloured spotlights exist from the start at zero intensity, so lighting
 * them never forces a shader recompile.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';
import { GLASS_KINDS, GLASS_COLORS, ROSE_SLOTS } from '../hall.js';
import { HALL } from '../layout.js';

const COLOR_NAMES = { triangle: 'red', circle: 'yellow', diamond: 'blue' };
const ROSE_RADIUS = 1.15;

export function mountGlass({ hall, interactions, hands, solved, onSolved }) {
  const placed = new Set(solved ? GLASS_KINDS : []);
  const rose = hall.rose;
  const holdPose = {
    position: new THREE.Vector3(0.3, -0.24, -0.62),
    scale: 0.5,
    rotation: new THREE.Euler(1.25, 0, 0.3),
  };

  // Coloured light that the finished window throws across the hall
  const beams = GLASS_KINDS.map((kind, i) => {
    const light = new THREE.SpotLight(GLASS_COLORS[kind], 0, 18, 0.32, 0.6, 1.2);
    light.position.copy(rose.position).add(new THREE.Vector3((i - 1) * 0.5, 0, 0.2));
    light.target.position.set((i - 1) * 2.6, 0, -66 + (i === 1 ? 2.5 : 0));
    hall.group.add(light, light.target);
    const length = light.position.distanceTo(light.target.position);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, length, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: GLASS_COLORS[kind],
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    cone.position.copy(light.position).lerp(light.target.position, 0.5);
    cone.lookAt(light.target.position);
    cone.rotateX(-Math.PI / 2);
    hall.group.add(cone);
    return { light, cone };
  });

  function lightUp(animate) {
    beams.forEach(({ light, cone }, i) => {
      if (!animate || reducedMotion.matches) {
        light.intensity = 40;
        cone.material.opacity = 0.12;
        return;
      }
      gsap.to(light, { intensity: 40, duration: 1.6, delay: i * 0.3, ease: 'power2.out' });
      gsap.to(cone.material, { opacity: 0.12, duration: 1.6, delay: i * 0.3, ease: 'power2.out' });
    });
  }

  /** Where a slot sits in world space (the rose faces +Z into the hall). */
  function slotPosition(kind) {
    const [sx, sy] = ROSE_SLOTS[kind];
    return new THREE.Vector3(rose.position.x + sx * ROSE_RADIUS * 0.84, rose.position.y + sy * ROSE_RADIUS * 0.84, rose.position.z + 0.05);
  }

  function seat(kind, animate) {
    const piece = hall.glass[kind].mesh;
    hall.group.attach(piece);
    const to = slotPosition(kind);
    const finish = () => {
      piece.position.copy(to);
      piece.rotation.set(Math.PI / 2, 0, kind === 'triangle' ? Math.PI / 2 : kind === 'diamond' ? 0 : 0);
      piece.scale.setScalar(1);
    };
    if (!animate || reducedMotion.matches) {
      finish();
      return;
    }
    gsap.to(piece.position, { x: to.x, y: to.y, z: to.z, duration: 0.7, ease: 'power2.inOut', onComplete: finish });
    gsap.to(piece.rotation, { x: Math.PI / 2, y: 0, z: kind === 'triangle' ? Math.PI / 2 : 0, duration: 0.7 });
    gsap.to(piece.scale, { x: 1, y: 1, z: 1, duration: 0.7 });
  }

  // Pick-ups
  GLASS_KINDS.forEach((kind) => {
    const { mesh, home } = hall.glass[kind];
    const name = `the ${COLOR_NAMES[kind]} glass ${kind}`;
    interactions.register({
      id: `glass-${kind}`,
      objects: [mesh],
      at: () => (mesh.parent === hall.group ? mesh.position : home),
      reach: 3,
      label: () => (placed.has(kind) || (hands.item && hands.item.kind === `glass:${kind}`) ? null : `Pick up ${name}`),
      use: () =>
        hands.take({
          kind: `glass:${kind}`,
          name,
          object: mesh,
          hold: holdPose,
          home: () => {
            hall.group.attach(mesh);
            mesh.position.copy(home);
            mesh.rotation.set(0, 0, 0);
            mesh.scale.setScalar(1);
          },
        }),
    });
  });

  // The rose window's three gaps (invisible hit areas over the painted outlines)
  GLASS_KINDS.forEach((kind) => {
    const hit = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 20),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.position.copy(slotPosition(kind)).add(new THREE.Vector3(0, 0, 0.02));
    hall.group.add(hit);
    interactions.register({
      id: `rose-${kind}`,
      objects: [hit],
      at: new THREE.Vector3(hit.position.x, 0, HALL.minZ + 2),
      reach: 6.5,
      label: () => {
        if (placed.has(kind) || !hands.item || !hands.item.kind.startsWith('glass:')) return null;
        return `Fit ${hands.item.name} into the ${kind}-shaped gap`;
      },
      use: () => {
        const heldKind = hands.item.kind.slice('glass:'.length);
        if (heldKind !== kind) {
          announce(`It doesn’t fit — the ${heldKind} needs the ${heldKind}-shaped gap.`);
          return;
        }
        hands.release();
        placed.add(kind);
        seat(kind, true);
        if (placed.size < GLASS_KINDS.length) {
          announce(`The ${COLOR_NAMES[kind]} glass clicks into the rose window. ${GLASS_KINDS.length - placed.size} to go.`);
          return;
        }
        announce('All the glass is in. Coloured light pours across the floor.');
        lightUp(true);
        onSolved();
      },
    });
  });

  if (solved) {
    GLASS_KINDS.forEach((kind) => seat(kind, false));
    lightUp(false);
  }
  return {};
}
