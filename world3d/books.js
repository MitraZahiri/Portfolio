/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · ROOM BLOCKS
 * ==============================================================================
 * Every part of Mitra's mind is a block of cut-away rooms, drawn the way the
 * illustration draws them: pink plaster walls whose cut faces — the top edge,
 * every window reveal, the doorway — are a thick orange-red, no roof, so you
 * look down into storeys of orange-and-black chequered floors with furniture
 * and small yellow figures at the windows. A painted board over the door
 * names the room. Open rooms have a real doorway; the others have a door you
 * can knock on.
 *
 * (The module keeps its old name: these blocks stand where the book-shaped
 * buildings used to, and the rooms inside them still hang off `group`.)
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { signTexture } from './textures.js';
import { facingYaw, BOOK_DOOR } from './layout.js';
import { checker, PALETTE, furnish } from './headHouses.js';

const T = 0.4; // wall thickness
const STOREY = 4.2;

const shared = {
  pink: new THREE.MeshStandardMaterial({ color: PALETTE.pink, roughness: 0.9 }),
  pinkIn: new THREE.MeshStandardMaterial({ color: PALETTE.pinkLight, roughness: 0.9 }),
  cut: new THREE.MeshStandardMaterial({ color: PALETTE.cut, roughness: 0.8 }),
  door: new THREE.MeshStandardMaterial({ color: PALETTE.mustard, roughness: 0.7 }),
  frame: new THREE.MeshStandardMaterial({ color: PALETTE.yellow, roughness: 0.7 }),
  knob: new THREE.MeshStandardMaterial({ color: '#2a2230', roughness: 0.4 }),
};

/**
 * A wall drawn in the plane x ∈ [−w/2, w/2], y ∈ [0, h], with rectangular
 * holes, extruded `T` thick toward −z. Its faces are pink; every cut face
 * (the top, the ends, each window reveal) is orange.
 */
function wall(w, h, holes = [], inside = false) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.lineTo(-w / 2, h);
  shape.lineTo(-w / 2, 0);
  holes.forEach(({ x, y, hw, hh }) => {
    const p = new THREE.Path();
    p.moveTo(x - hw, y - hh);
    p.lineTo(x - hw, y + hh);
    p.lineTo(x + hw, y + hh);
    p.lineTo(x + hw, y - hh);
    p.lineTo(x - hw, y - hh);
    shape.holes.push(p);
  });
  const geo = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false });
  geo.translate(0, 0, -T);
  // Extrude groups: 0 = the flat faces, 1 = the cut sides
  const mesh = new THREE.Mesh(geo, [inside ? shared.pinkIn : shared.pink, shared.cut]);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Window holes along a wall, storey by storey, keeping clear of a doorway. */
function windowsFor(w, h, { door = null, from = 0 } = {}) {
  const holes = [];
  const n = Math.max(1, Math.floor((w - 1.5) / 3.2));
  const step = w / n;
  for (let y = from + STOREY * 0.55; y < h - 1.2; y += STOREY) {
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + step * (i + 0.5);
      if (door && y < STOREY && Math.abs(x) < door + 1.2) continue;
      holes.push({ x, y, hw: Math.min(0.75, step * 0.3), hh: 0.95 });
    }
  }
  return holes;
}

/** A chequered floor slab with orange cut edges. */
function slab(w, d, y, thick = 0.3) {
  const tex = checker.clone();
  tex.repeat.set(w / 8, d / 8);
  const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, thick, d), [shared.cut, shared.cut, top, shared.cut, shared.cut, shared.cut]);
  m.position.y = y - thick / 2;
  m.receiveShadow = m.castShadow = true;
  return m;
}

/**
 * Builds one block. Local frame: the front faces +Z at z = 0, the block runs
 * back to z = −D, x ∈ [−W/2, W/2].
 */
function buildBlock(b, info, index) {
  const { W, D, H } = b;
  const group = new THREE.Group();
  group.name = `book:${b.id}`;
  group.position.set(b.anchor.x, 0, b.anchor.z);
  group.rotation.y = facingYaw(b.front);
  const add = (o) => {
    group.add(o);
    return o;
  };
  const dw = BOOK_DOOR.halfWidth;

  // Front wall: a real doorway when the room is open, windows on every storey
  const frontHoles = windowsFor(W, H, { door: dw });
  if (info.hollow) frontHoles.push({ x: 0, y: BOOK_DOOR.height / 2, hw: dw, hh: BOOK_DOOR.height / 2 });
  add(wall(W, H, frontHoles));
  // Back and sides
  const back = add(wall(W, H, windowsFor(W, H)));
  back.position.z = -D + T;
  [-1, 1].forEach((side) => {
    const sideWall = add(wall(D - T * 2, H, windowsFor(D - T * 2, H)));
    sideWall.rotation.y = side * (Math.PI / 2);
    sideWall.position.set(side * (W / 2), 0, -D / 2);
  });

  // Storeys of chequered floor, furnished, seen from above and through windows.
  // Open rooms have their own interior, so they only get floors above it.
  const inner = { w: W - T * 2, d: D - T * 2 };
  const firstFloor = info.hollow ? 2 : 0;
  const kinds = ['couch', 'plant', 'tv', 'bed', 'figure'];
  for (let k = firstFloor, y = firstFloor * STOREY; y < H - 1; k++, y = k * STOREY) {
    const s = add(slab(inner.w, inner.d, y + 0.02));
    s.position.z = -D / 2;
    // Two pieces of furniture per storey, and someone at a front window now and then
    [0, 1].forEach((j) => {
      const f = furnish(kinds[(index + k + j * 2) % kinds.length]);
      f.position.set((j ? 1 : -1) * inner.w * 0.22, y + 0.02, -D / 2 + (j ? -1 : 1) * inner.d * 0.15);
      f.rotation.y = j * Math.PI;
      add(f);
    });
    if ((index + k) % 2 === 0 && y > 0) {
      const who = furnish('figure');
      who.position.set(-W / 2 + 2.2, y + 0.02, -T - 0.4);
      who.rotation.y = Math.PI;
      add(who);
    }
  }

  // The door
  if (info.hollow) {
    const leaf = add(new THREE.Mesh(new THREE.BoxGeometry(dw * 2 - 0.05, BOOK_DOOR.height - 0.05, 0.08), shared.door));
    leaf.position.set(-dw - 0.02, BOOK_DOOR.height / 2, -T - dw);
    leaf.rotation.y = Math.PI / 2;
  } else {
    const doorFrame = add(new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.3, 0.22), shared.frame));
    doorFrame.position.set(0, 1.65, 0.05);
    const door = add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.95, 0.1), shared.door));
    door.position.set(0, 1.48, 0.17);
    const knob = add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), shared.knob));
    knob.position.set(0.6, 1.4, 0.26);
  }
  const step = add(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.7), shared.cut));
  step.position.set(0, 0.08, 0.35);
  step.receiveShadow = true;

  // A painted board over the door names the room
  const signW = Math.min(W * 0.7, 8);
  const sign = add(
    new THREE.Mesh(
      new THREE.BoxGeometry(signW, signW / 4, 0.12),
      new THREE.MeshStandardMaterial({ map: signTexture(info.name, info.part, { bg: '#f6efc4', accent: PALETTE.cut, ink: '#2a2230' }), roughness: 0.7 })
    )
  );
  sign.position.set(0, BOOK_DOOR.height + 0.4 + signW / 8, 0.12);

  // "Soon" plaque on doors that are still closed
  if (info.plaque) {
    const plaque = add(
      new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.45, 0.04),
        new THREE.MeshStandardMaterial({ map: signTexture(info.plaque, '', { bg: PALETTE.yellow, h: 256, w: 680 }), roughness: 0.7 })
      )
    );
    plaque.position.set(0, 2.1, 0.24);
    plaque.rotation.z = -0.06;
  }
  return group;
}

/**
 * @param {THREE.Scene} scene
 * @param {object[]} books from layout.BOOKS
 * @param {{id:string,name:string,part:string,open:boolean}[]} mind from data/mind.js
 */
export function buildBooks(scene, books, mind) {
  const byId = Object.fromEntries(mind.map((m) => [m.id, m]));
  return books.map((b, i) => {
    const m = byId[b.id];
    const info = {
      name: m ? m.name : b.name,
      part: m ? m.part : b.part,
      plaque: m && !m.open ? 'soon' : b.mind ? '' : 'closed',
      hollow: Boolean(b.hollow && m && m.open),
    };
    const group = buildBlock(b, info, i);
    scene.add(group);
    // World position just outside the door, for interactions
    const door = new THREE.Vector3(0, 1.5, 0.4).applyEuler(group.rotation).add(group.position);
    return { id: b.id, group, door, name: info.name, part: info.part, isMind: Boolean(m), open: Boolean(m && m.open), hollow: info.hollow, layout: b, W: b.W, D: b.D, H: b.H };
  });
}
