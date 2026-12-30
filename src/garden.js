import { BoxGeometry, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial } from 'three';
import { CAGES, DOORS, OUTSIDE } from './layout.js';

/** The back garden: a maze of hedges, and five covered cages in it. Modelled and lit in tools/blender/garden.py. */
export function createGarden(model, surfaces, wave) {
  const group = new Group();
  const owned = [];
  const made = new Map();
  const parts = {};
  for (const part of model.scene.children.slice()) {
    parts[part.name] = part;
    group.add(part);
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const { name } = mesh.material;
      const g = mesh.geometry;
      mesh.material.dispose();
      g.setAttribute('light', g.attributes.color);
      g.deleteAttribute('color');
      owned.push(g);
      if (!made.has(name)) {
        const m = surfaces.make(name, 'points', wave);
        if (name.startsWith('grass') || name.startsWith('canvas')) m.side = DoubleSide;
        if (name.startsWith('lens')) { m.color.set('#20262b'); m.userData.glow.value = 1; }
        made.set(name, m);
      }
      mesh.material = made.get(name);
      if (name === 'art') mesh.renderOrder = -1;
    });
  }
  group.visible = false;

  // What the camera must not go through, out here
  const unseen = new MeshBasicMaterial();
  const solid = (b) => {
    const mesh = new Mesh(new BoxGeometry(b.hw * 2, b.height, b.hd * 2), unseen);
    mesh.position.set(b.x, (b.gap ?? 0) + b.height / 2, b.z);
    mesh.updateMatrixWorld();
    owned.push(mesh.geometry);
    mesh.userData.box = b;
    return mesh;
  };
  const solids = OUTSIDE.filter((b) => b.height).map(solid);

  const cages = CAGES.map((place, i) => ({
    ...place, cloth: parts[`cloth${i}`], door: parts[`door${i}`], bare: 0, wide: 0, lifted: false, opened: false,
  }));
  const home = Math.floor(Math.random() * cages.length); // only the ears can tell
  let shake = 0;

  return {
    group, solids, cages, parts, solid,
    home: cages[home],
    /** The cloth over Pofi moves with every bark. */
    stir() { shake = 1; },

    /** The locked door in front of the visitor, if there is one. */
    knock(me, spot) {
      const door = DOORS.find((d) => Math.hypot(me.x - d.x, me.z - d.z) < spot.reach);
      spot.label = door ? 'Press E to try the door' : '';
      if (!door) return;
      spot.x = door.x;
      spot.z = door.z;
      spot.mark.set(door.x + Math.sin(door.face) * 0.2, 1.5, door.z + Math.cos(door.face) * 0.2);
    },

    /** Which cage can be used from here; fills `spot`, or empties its label. */
    find(me, spot) {
      spot.label = '';
      for (const [i, c] of cages.entries()) {
        const mine = i === home;
        if (Math.hypot(me.x - c.x, me.z - c.z) > spot.reach || (c.lifted && (mine ? c.opened : !c.toy))) continue;
        spot.x = c.x;
        spot.z = c.z;
        spot.mark.set(c.x, 1.25, c.z + 0.2);
        spot.label = c.lifted ? (mine ? 'Press E to open the cage' : `Press E to put the ${c.toy} into your bag`) : 'Press E to lift the cloth';
        spot.cage = c;
      }
    },

    update(dt, t) {
      shake = Math.max(0, shake - dt * 3);
      for (const [i, c] of cages.entries()) {
        c.bare = MathUtils.damp(c.bare, c.lifted ? 1 : 0, 5, dt);
        c.wide = MathUtils.damp(c.wide, c.opened ? 1 : 0, 5, dt);
        // Pulled off to the side, it ends as a heap on the ground
        const k = c.bare;
        c.cloth.position.set(c.x + k * 0.98, Math.sin(k * Math.PI) * 0.55, c.z - k * 0.15);
        c.cloth.scale.set(1 - k * 0.38, 1 - k * 0.86, 1 - k * 0.2);
        c.cloth.rotation.set(0, k * 0.7, Math.sin(k * Math.PI) * -0.5);
        if (i === home && !c.lifted) c.cloth.rotation.z = Math.sin(t * 42) * 0.022 * shake;
        c.door.rotation.y = 1.9 * -c.wide;
      }
    },
    dispose() { unseen.dispose(); owned.forEach((x) => x.dispose()); },
  };
}
