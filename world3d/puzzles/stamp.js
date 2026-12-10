/**
 * ==============================================================================
 * PUZZLE · "The best edit is invisible" — the clone stamp (3D)
 * ==============================================================================
 * A print on the studio's left wall has a scratch across its sky. Take the
 * clone stamp from the table by the door, press it on clean sky to sample it
 * (Photoshop's Alt-click), then stamp over the scratch until it's gone.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { announce, reducedMotion } from '../../world/ui.js';

export function mountStamp({ room, interactions, hands, solved, onSolved }) {
  const { object: stamp, home, tableStand } = room.stamp;
  const print = room.print;
  let done = solved;
  let sampled = false;
  const holding = () => hands.item && hands.item.kind === 'stamp';

  const putHome = () => {
    gsap.killTweensOf(stamp.position);
    room.root.attach(stamp);
    stamp.position.copy(home);
    stamp.rotation.set(0, 0, 0);
    stamp.scale.setScalar(1);
  };

  interactions.register({
    id: 'clone-stamp',
    objects: [stamp],
    at: () => room.world(tableStand),
    reach: 2.8,
    label: () => (done || holding() ? null : 'Take the clone stamp'),
    detail: () => 'a rubber stamp with a blue knob',
    use: () => {
      sampled = false;
      print.sampleMark.visible = false;
      hands.take({
        kind: 'stamp',
        name: 'the clone stamp',
        object: stamp,
        hold: { position: new THREE.Vector3(0.42, -0.42, -0.9), scale: 0.8, rotation: new THREE.Euler(1.1, 0, 0.25) },
        home: () => {
          putHome();
          sampled = false;
          print.sampleMark.visible = false;
        },
      });
    },
  });

  /** A quick push toward the print; purely visual, the state has already changed. */
  function press() {
    if (reducedMotion.matches) return;
    const z = stamp.position.z;
    gsap.fromTo(stamp.position, { z }, { z: z - 0.25, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.in' });
  }

  interactions.register({
    id: 'print',
    objects: [print.mesh],
    at: () => room.world(print.stand),
    reach: 3.2,
    label: () => {
      if (done) return null;
      if (!holding()) return 'Look closely at the print';
      return sampled ? 'Stamp over the scratch' : 'Press the stamp on the clean sky (sample it)';
    },
    detail: () => (sampled ? 'the stamp is loaded with clean sky' : 'a scratch runs across the sky'),
    use: () => {
      if (!holding()) {
        announce('A pencil-and-watercolour landscape: green hills under a pale sky. A white scratch cuts across the sky on the right. You’d need the right tool to fix it without a trace.');
        return;
      }
      if (!sampled) {
        press();
        sampled = true;
        print.sampleMark.visible = true;
        announce('You press the stamp on a patch of clean sky — like an Alt-click, it’s now loaded with it. Now stamp over the scratch.');
        return;
      }
      done = true;
      print.sampleMark.visible = false;
      print.draw(true);
      hands.release();
      putHome();
      announce('You stamp the clean sky over the scratch. It’s gone — you can’t even tell where it was.');
      onSolved();
    },
  });

  print.draw(solved);
  return {};
}
