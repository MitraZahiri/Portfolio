import { CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';
import { PAINT } from './room.js';

const GREY = '#8a8a8c';

/** A plain grey person with no face. Each colour poured in gives some back. */
export function createVisitor() {
  const group = new Group();
  const made = [];
  const cloth = (color = GREY) => {
    const m = new MeshStandardMaterial({ color, roughness: 0.85 });
    made.push(m);
    return m;
  };
  const skin = cloth('#a3a3a5');
  const coat = cloth();
  const trousers = cloth('#6f6f72');
  const scarf = cloth('#9a9a9c');
  const shoes = cloth('#3b3b3d');
  const goals = new Map();

  const add = (geometry, material, x, y, z, parent = group) => {
    made.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const limb = (x, y, length, r, material, parent) => {
    const joint = new Group();
    joint.position.set(x, y, 0);
    parent.add(joint);
    add(new CapsuleGeometry(r, length, 6, 14), material, 0, -length / 2, 0, joint);
    return joint;
  };

  const body = new Group();
  group.add(body);
  add(new CylinderGeometry(0.17, 0.27, 0.72, 24), coat, 0, 1.06, 0, body).scale.z = 0.72;
  add(new SphereGeometry(0.185, 24, 16), coat, 0, 1.4, 0, body).scale.set(1.12, 0.6, 0.78);
  add(new TorusGeometry(0.105, 0.05, 12, 28), scarf, 0, 1.5, 0, body).rotation.x = Math.PI / 2;
  const tail = add(new CapsuleGeometry(0.045, 0.34, 4, 10), scarf, 0.08, 1.31, -0.16, body);
  tail.scale.z = 0.5;
  add(new SphereGeometry(0.135, 28, 22), skin, 0, 1.68, 0, body).scale.set(0.92, 1.12, 1);
  const arms = [limb(-0.235, 1.38, 0.5, 0.058, coat, body), limb(0.235, 1.38, 0.5, 0.058, coat, body)];
  arms.forEach((arm) => add(new SphereGeometry(0.055, 14, 12), skin, 0, -0.58, 0, arm));
  const legs = [limb(-0.1, 0.78, 0.6, 0.078, trousers, group), limb(0.1, 0.78, 0.6, 0.078, trousers, group)];
  legs.forEach((leg) => { add(new SphereGeometry(0.085, 16, 12), shoes, 0, -0.7, 0.05, leg).scale.set(0.95, 0.75, 1.6); });

  let phase = 0;
  let swing = 0;

  return {
    group,
    /** The poured colour becomes something the visitor wears. */
    wear(name) {
      goals.set({ red: scarf, blue: trousers, yellow: coat }[name], new MeshStandardMaterial({ color: PAINT[name] }).color);
    },
    update(dt, speed, reaching) {
      const ease = 1 - Math.exp(-dt * 9);
      phase += speed * dt * 3.3;
      swing += (Math.min(speed / 2.6, 1) - swing) * ease;
      const s = Math.sin(phase) * swing;
      legs[0].rotation.x = s * 0.62;
      legs[1].rotation.x = -s * 0.62;
      arms[0].rotation.x = -s * 0.5;
      const reach = reaching ? -1.35 : s * 0.5;
      arms[1].rotation.x += (reach - arms[1].rotation.x) * ease;
      arms[0].rotation.z = -0.09;
      arms[1].rotation.z = 0.09;
      body.position.y = Math.abs(Math.cos(phase)) * 0.035 * swing;
      body.rotation.x = 0.07 * swing;
      tail.rotation.x = -0.15 - swing * 0.4;
      for (const [material, color] of goals) material.color.lerp(color, 1 - Math.exp(-dt * 1.8));
    },
    dispose() { made.forEach((x) => x.dispose()); },
  };
}
