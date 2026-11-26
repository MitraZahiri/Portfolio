/**
 * ==============================================================================
 * PUZZLE · "Every sketch wants to be real" — frame within a frame (3D)
 * ==============================================================================
 * Take the pencil sketch of a staircase off the left wall, carry it across
 * the hall and hang it on its dashed outline. The drawing fades and a real,
 * colourful staircase rises up the wall toward Curiosity Tower.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

export function mountFrame({ hall, interactions, hands, solved, onSolved }) {
  const { frame, frameHome, outline, stairs, stairsCollider } = hall;
  let done = solved;

  const holdPose = {
    position: new THREE.Vector3(0.42, -0.5, -1.3),
    scale: 0.26,
    rotation: new THREE.Euler(-0.15, 0, 0),
  };

  function becomeReal(animate) {
    stairsCollider.disabled = false;
    stairs.visible = true;
    if (!animate || reducedMotion.matches) {
      frame.visible = false;
      outline.visible = false;
      return;
    }
    stairs.scale.set(1, 0.001, 1);
    gsap.to(stairs.scale, { y: 1, duration: 1.6, delay: 0.6, ease: 'back.out(1.4)' });
    gsap.to(outline.material, { opacity: 0, duration: 0.8, delay: 0.4, onComplete: () => (outline.visible = false) });
    frame.traverse((o) => {
      if (o.material) {
        o.material.transparent = true;
        gsap.to(o.material, { opacity: 0, duration: 1, delay: 0.5 });
      }
    });
    setTimeout(() => {
      frame.visible = false;
    }, 1600);
  }

  interactions.register({
    id: 'sketch-frame',
    objects: [frame],
    at: () => (frame.parent === hall.group ? new THREE.Vector3(frame.position.x + 0.8, 0, frame.position.z) : frameHome.position),
    reach: 3.4,
    label: () => (done || (hands.item && hands.item.kind === 'frame') ? null : 'Take the pencil sketch off the wall'),
    detail: () => 'a staircase leading… somewhere?',
    use: () =>
      hands.take({
        kind: 'frame',
        name: 'the framed sketch',
        object: frame,
        hold: holdPose,
        home: () => {
          hall.group.attach(frame);
          frame.position.copy(frameHome.position);
          frame.rotation.set(0, frameHome.rotationY, 0);
          frame.scale.setScalar(1);
        },
      }),
  });

  interactions.register({
    id: 'chalk-outline',
    objects: [outline],
    at: new THREE.Vector3(outline.position.x - 0.9, 0, outline.position.z),
    reach: 3.6,
    label: () => {
      if (done) return null;
      if (hands.item && hands.item.kind === 'frame') return 'Hang the sketch on its outline';
      return null;
    },
    use: () => {
      hands.release();
      done = true;
      hall.group.attach(frame);
      const to = outline.position.clone().add(new THREE.Vector3(-0.07, 0, 0));
      const finish = () => {
        frame.position.copy(to);
        frame.rotation.set(0, -Math.PI / 2, 0);
        frame.scale.setScalar(1);
      };
      if (reducedMotion.matches) finish();
      else {
        gsap.to(frame.position, { x: to.x, y: to.y, z: to.z, duration: 0.6, ease: 'power2.inOut', onComplete: finish });
        gsap.to(frame.rotation, { x: 0, y: -Math.PI / 2, z: 0, duration: 0.6 });
        gsap.to(frame.scale, { x: 1, y: 1, z: 1, duration: 0.6 });
      }
      announce('The sketch fits its outline perfectly… and steps out of the frame. A staircase climbs the wall.');
      becomeReal(true);
      onSolved();
    },
  });

  // Even without the sketch in hand, the outline says what it wants
  interactions.register({
    id: 'chalk-outline-look',
    objects: [],
    listOnly: true,
    at: new THREE.Vector3(outline.position.x - 0.9, 0, outline.position.z),
    reach: 3.6,
    label: () => (done || (hands.item && hands.item.kind === 'frame') ? null : 'Look at the dashed outline'),
    use: () => announce('A dashed outline the size of a picture frame, with a question mark inside. Something belongs here.'),
  });

  if (solved) {
    frame.position.copy(outline.position);
    becomeReal(false);
  }
  return {};
}
