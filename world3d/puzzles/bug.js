/**
 * ==============================================================================
 * PUZZLE · "A bug is a clue, not a failure" — catch the bug (3D)
 * ==============================================================================
 * A glowing bug crawls over the workshop's big screen. Bare hands are too
 * slow: take the jar from the shelf by the door. Even then the bug never
 * stays where you first see it — follow it from the screen to the circuit
 * board to the desk, and trap it there.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

const UP = new THREE.Vector3(0, 1, 0);

export function mountBug({ room, interactions, hands, solved, onSolved }) {
  const { bug, jar, jarHome, jarOnDesk, bugSpots, root } = room;
  let spot = 0;
  let done = solved;
  let moving = false;
  const restQ = new THREE.Quaternion();

  function setSpot(i, animate) {
    const s = bugSpots[i];
    restQ.setFromUnitVectors(UP, s.normal);
    if (animate && !reducedMotion.matches) {
      moving = true;
      const from = bug.position.clone();
      const arc = { t: 0 };
      gsap.to(arc, {
        t: 1,
        duration: 0.9,
        ease: 'power1.inOut',
        onUpdate: () => {
          bug.position.lerpVectors(from, s.pos, arc.t);
          bug.position.y += Math.sin(arc.t * Math.PI) * 1.2;
          bug.quaternion.slerp(restQ, arc.t);
        },
        onComplete: () => (moving = false),
      });
    } else {
      bug.position.copy(s.pos);
      bug.quaternion.copy(restQ);
    }
  }

  const holdPose = { position: new THREE.Vector3(0.34, -0.42, -0.9), scale: 1, rotation: new THREE.Euler(0.1, 0, 0) };
  const holdingJar = () => hands.item && hands.item.kind === 'jar';

  function jarToDesk() {
    root.attach(jar);
    jar.position.copy(jarOnDesk);
    jar.rotation.set(0, 0, 0);
    jar.scale.setScalar(1);
    jar.add(bug);
    bug.position.set(0, 0.16, 0);
    bug.quaternion.identity();
    bug.scale.setScalar(0.9);
  }

  interactions.register({
    id: 'jar',
    objects: [jar],
    at: () => room.world(new THREE.Vector3(jarHome.position.x + 1, 0, jarHome.position.z)),
    reach: 2.8,
    label: () => (done || holdingJar() ? null : 'Take the empty jar'),
    detail: () => 'good for catching things',
    use: () =>
      hands.take({
        kind: 'jar',
        name: 'the empty jar',
        object: jar,
        hold: holdPose,
        home: () => {
          root.attach(jar);
          jar.position.copy(jarHome.position);
          jar.rotation.set(0, 0, 0);
          jar.scale.setScalar(1);
        },
      }),
  });

  interactions.register({
    id: 'bug',
    objects: [bug],
    at: () => room.world(bugSpots[spot].stand),
    reach: 3.2,
    label: () => {
      if (done || moving) return null;
      return holdingJar() ? 'Catch the bug with the jar' : 'Grab the glowing bug';
    },
    detail: () => `it's ${bugSpots[spot].where}`,
    use: () => {
      if (!holdingJar()) {
        announce('Too quick for bare hands — it slips between your fingers. You need something to trap it in.');
        return;
      }
      if (spot < bugSpots.length - 1) {
        spot += 1;
        setSpot(spot, true);
        announce(`Missed! The bug scuttles off and lands ${bugSpots[spot].where}.`);
        return;
      }
      done = true;
      hands.release();
      jarToDesk();
      announce('Got it! The bug glows quietly in the jar on the desk. Now you know exactly where it was hiding.');
      onSolved();
    },
  });

  if (solved) jarToDesk();
  else setSpot(0, false);

  // Antennae twitch and the bug shuffles in place
  return {
    update: (dt, t) => {
      if (reducedMotion.matches || moving || done) return;
      const s = bugSpots[spot];
      bug.position.copy(s.pos).addScaledVector(s.normal, Math.abs(Math.sin(t * 20)) * 0.01);
      bug.quaternion.copy(restQ);
      bug.rotateY(Math.sin(t * 2.3) * 0.6);
    },
  };
}
