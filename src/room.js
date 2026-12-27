import {
  BoxGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, Group, HemisphereLight, LatheGeometry, Mesh,
  MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry, SpotLight, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { mergeByMaterial } from './merge.js';
import { oldSurface } from './textures.js';

export const BOUNDS = { minX: -10, maxX: 10, minZ: -9, maxZ: 9 };
export const PAINT = { red: '#d2281f', blue: '#1f55cf', yellow: '#f6b912' };
export const MACHINE = new Vector3(0, 1.7, -1.5);
const HEIGHT = 7;
const FREE_AT = 6.7; // how far the crate must roll before the yellow is loose

/** The grey room. Built in full colour; the wave hides it. */
export function createRoom(wave) {
  const group = new Group();
  const solids = []; // what the camera must not look through
  const boxes = []; // what nobody can walk through
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  const surface = (kind, rx, ry) => {
    const s = oldSurface(kind, rx, ry);
    textures.add(s.map).add(s.bumpMap);
    return s;
  };
  const material = (options, hidden = true) => {
    const m = new MeshStandardMaterial(options);
    materials.add(m);
    return hidden ? wave.patch(m) : m;
  };
  const add = (geometry, mat, x, y, z, { parent = group, shadow = true, rx = 0, ry = 0, rz = 0 } = {}) => {
    geometries.add(geometry);
    const mesh = new Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const block = (x, z, hw, hd) => { const b = { x, z, hw, hd }; boxes.push(b); return b; };

  // One worn paint texture, many colours
  const worn = surface('paint', 1, 1);
  const painted = (color, metalness = 0.35, roughness = 0.62) =>
    material({ color, ...worn, bumpScale: 1.2, metalness, roughness });
  const iron = painted('#5d5348', 0.8, 0.55);
  const rust = painted('#8a4a24', 0.55, 0.8);
  const brass = painted('#c98f35', 0.9, 0.34);
  const redPaint = painted('#b8322a');
  const bluePaint = painted('#24539a');
  const yellowPaint = painted('#dca01c');
  const greenPaint = painted('#3d7a5c');
  const wood = material({ ...surface('wood', 1, 1), bumpScale: 2, roughness: 0.86 });
  const pigment = Object.fromEntries(
    Object.entries(PAINT).map(([name, c]) => [
      name, material({ color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.35 }, false),
    ]),
  );

  // --- the shell: no doors, no windows ---
  const w = BOUNDS.maxX - BOUNDS.minX;
  const d = BOUNDS.maxZ - BOUNDS.minZ;
  const floor = material({ ...surface('concrete', 3, 3), bumpScale: 2.5, roughness: 0.78 });
  const ceiling = material({ color: '#6f675d', ...surface('concrete', 2, 2), roughness: 1 });
  const brickLong = material({ ...surface('brick', 4, 1.6), bumpScale: 4, roughness: 0.92 });
  add(new PlaneGeometry(w, d), floor, 0, 0, 0, { rx: -Math.PI / 2, shadow: false });
  add(new PlaneGeometry(w, d), ceiling, 0, HEIGHT, 0, { rx: Math.PI / 2, shadow: false });
  const walls = [
    [w, 0, BOUNDS.minZ, 0], [w, 0, BOUNDS.maxZ, Math.PI],
    [d, BOUNDS.minX, 0, Math.PI / 2], [d, BOUNDS.maxX, 0, -Math.PI / 2],
  ];
  const tiles = painted('#2f7f86', 0.05, 0.5);
  for (const [length, x, z, ry] of walls) {
    const wall = new Group();
    wall.position.set(x, 0, z);
    wall.rotation.y = ry;
    group.add(wall);
    add(new PlaneGeometry(length, HEIGHT), brickLong, 0, HEIGHT / 2, 0, { parent: wall, shadow: false });
    add(new BoxGeometry(length, 1.5, 0.06), tiles, 0, 0.75, 0.03, { parent: wall, shadow: false });
    add(new BoxGeometry(length, 0.09, 0.12), yellowPaint, 0, 1.53, 0.06, { parent: wall, shadow: false });
    for (let i = -1; i <= 1; i++) {
      add(new BoxGeometry(0.45, HEIGHT, 0.4), iron, i * (length / 2 - 0.4), HEIGHT / 2, 0.2, { parent: wall });
    }
  }
  for (let z = -6; z <= 6; z += 4) add(new BoxGeometry(w, 0.42, 0.24), iron, 0, HEIGHT - 0.25, z, { shadow: false });

  const pipe = (points, r, mat) =>
    add(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'catmullrom', 0.08), 60, r, 12), mat, 0, 0, 0);
  pipe([[-9.6, 5.6, 8.5], [-9.6, 5.6, 0], [-9.6, 5.6, -8.5], [-4, 5.6, -8.6], [9, 5.6, -8.6]], 0.16, redPaint);
  pipe([[-9.6, 5.1, 8.5], [-9.6, 5.1, -8.5], [9, 5.1, -8.6]], 0.1, bluePaint);
  pipe([[9.6, 0, -1], [9.6, 5.4, -1], [9.6, 5.4, 8]], 0.13, yellowPaint);
  pipe([[0, 4.9, -1.5], [0, 6.2, -1.5], [0, 6.2, -5], [0, 6.2, -9]], 0.3, brass);

  // --- the machine ---
  const machine = new Group();
  machine.position.set(MACHINE.x, 0, MACHINE.z);
  group.add(machine);
  const inMachine = { parent: machine };
  add(new CylinderGeometry(1.75, 1.85, 0.4, 40), iron, 0, 0.2, 0, inMachine);
  const profile = [[0, 0], [1.3, 0], [1.38, 0.2], [1.38, 2.4], [1.22, 2.9], [0.8, 3.35], [0.42, 3.6], [0.36, 4.5], [0, 4.5]];
  solids.push(add(new LatheGeometry(profile.map((p) => new Vector2(...p)), 48), redPaint, 0, 0.4, 0, inMachine));
  for (const y of [0.75, 1.9, 2.75]) add(new TorusGeometry(1.4, 0.06, 10, 60), brass, 0, y, 0, { ...inMachine, rx: Math.PI / 2 });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    add(new SphereGeometry(0.045, 10, 8), brass, Math.cos(a) * 1.4, 0.62, Math.sin(a) * 1.4, inMachine);
  }
  const gear = (r, x, y, z, mat) => {
    const g = new Group();
    g.position.set(x, y, z);
    machine.add(g);
    add(new CylinderGeometry(r, r, 0.14, 36), mat, 0, 0, 0, { parent: g, rx: Math.PI / 2 });
    add(new CylinderGeometry(r * 0.28, r * 0.28, 0.24, 20), iron, 0, 0, 0, { parent: g, rx: Math.PI / 2 });
    const teeth = Math.round(r * 22);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      add(new BoxGeometry(0.1, 0.13, 0.13), mat, Math.cos(a) * (r + 0.04), Math.sin(a) * (r + 0.04), 0, { parent: g, rz: a });
    }
    return g;
  };
  const gears = [gear(0.62, -1.0, 2.35, 1.3, bluePaint), gear(0.3, -0.03, 2.42, 1.5, yellowPaint), gear(0.5, 0.85, 2.35, 1.3, greenPaint)];

  // Three glass tubes on the front fill with whatever is poured in
  const glass = material({ color: '#dfe8e8', transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.1, depthWrite: false }, false);
  const fills = {};
  ['red', 'blue', 'yellow'].forEach((name, i) => {
    const x = (i - 1) * 0.56;
    const z = 1.62 - Math.abs(i - 1) * 0.12;
    add(new CylinderGeometry(0.18, 0.18, 1, 24), glass, x, 1.3, z, { ...inMachine, shadow: false });
    add(new CylinderGeometry(0.21, 0.21, 0.09, 24), brass, x, 0.8, z, inMachine);
    add(new CylinderGeometry(0.21, 0.21, 0.09, 24), brass, x, 1.8, z, inMachine);
    const geometry = new CylinderGeometry(0.145, 0.145, 0.94, 20);
    geometry.translate(0, 0.47, 0);
    fills[name] = add(geometry, pigment[name], x, 0.84, z, { ...inMachine, shadow: false });
    fills[name].scale.y = 0.001;
    fills[name].visible = false;
    fills[name].userData.goal = 0;
  });
  block(MACHINE.x, MACHINE.z, 1.75, 1.75);

  const lever = new Group();
  lever.position.set(2.35, 0, 0.35);
  group.add(lever);
  add(new BoxGeometry(0.5, 0.75, 0.5), iron, 0, 0.375, 0, { parent: lever });
  const arm = new Group();
  arm.position.y = 0.75;
  lever.add(arm);
  add(new CylinderGeometry(0.045, 0.055, 0.95, 14), brass, 0, 0.47, 0, { parent: arm });
  const knob = add(new SphereGeometry(0.12, 24, 18), painted('#dca01c'), 0, 0.98, 0, { parent: arm });
  arm.rotation.x = -0.55;
  let leverGoal = -0.55;
  block(2.35, 0.35, 0.25, 0.25);

  // --- red: a jar shut by a valve on the left wall ---
  const valve = new Group();
  valve.position.set(-9.35, 1.45, -3);
  valve.rotation.y = Math.PI / 2;
  group.add(valve);
  add(new TorusGeometry(0.36, 0.045, 12, 40), brass, 0, 0, 0, { parent: valve });
  for (let i = 0; i < 3; i++) add(new CylinderGeometry(0.03, 0.03, 0.7, 10), brass, 0, 0, 0, { parent: valve, rz: (i * Math.PI) / 3 });
  add(new CylinderGeometry(0.07, 0.07, 0.5, 14), iron, -9.55, 1.45, -3, { rz: Math.PI / 2 });
  pipe([[-9.6, 0, -3], [-9.6, 2.1, -3]], 0.12, iron);
  add(new CylinderGeometry(0.34, 0.34, 1.1, 28), glass, -9.5, 2.75, -3, { shadow: false });
  add(new CylinderGeometry(0.38, 0.38, 0.1, 28), brass, -9.5, 2.18, -3);
  add(new CylinderGeometry(0.38, 0.38, 0.1, 28), brass, -9.5, 3.32, -3);
  const jarGeometry = new CylinderGeometry(0.28, 0.28, 0.98, 24);
  jarGeometry.translate(0, 0.49, 0);
  const jar = add(jarGeometry, pigment.red, -9.5, 2.25, -3, { shadow: false });

  // --- blue: a bucket hanging out of reach, and its chain ---
  const bucket = new Group();
  bucket.position.set(7.6, 4.3, -5.6);
  group.add(bucket);
  add(new CylinderGeometry(0.42, 0.32, 0.6, 28, 1, true), painted('#8d9296', 0.8, 0.4), 0, 0, 0, { parent: bucket }).material.side = 2;
  add(new CircleGeometry(0.4, 28), pigment.blue, 0, 0.2, 0, { parent: bucket, rx: -Math.PI / 2, shadow: false });
  add(new CylinderGeometry(0.33, 0.31, 0.03, 28), iron, 0, -0.29, 0, { parent: bucket });
  for (const x of [-0.14, 0.2]) {
    const drip = new SphereGeometry(0.07, 14, 12);
    drip.scale(1, 2.6, 0.6);
    add(drip, pigment.blue, x, 0.12, 0.4, { parent: bucket, shadow: false });
  }
  add(new TorusGeometry(0.42, 0.018, 8, 28, Math.PI), iron, 0, 0.28, 0, { parent: bucket });
  const rope = add(new CylinderGeometry(0.02, 0.02, 1, 8), iron, 7.6, 5, -5.6);
  const chain = new Group();
  chain.position.set(6.4, 0, -5.6);
  group.add(chain);
  for (let y = 1.3; y < HEIGHT; y += 0.13) {
    add(new TorusGeometry(0.05, 0.015, 6, 12), iron, 0, y, 0, { parent: chain, shadow: false, ry: Math.round(y / 0.13) % 2 ? Math.PI / 2 : 0 });
  }
  add(new TorusGeometry(0.13, 0.03, 10, 24), yellowPaint, 0, 1.16, 0, { parent: chain });
  add(new CylinderGeometry(0.2, 0.2, 0.12, 24), rust, 7, 6.6, -5.6, { rx: Math.PI / 2 });
  let bucketY = 4.3;
  let bucketTilt = 0;

  // --- yellow: squashed under a crate on rails ---
  const crate = { x: 4.6, z: 5, hw: 0.8, hd: 0.8, min: 4.6, max: 8.4 };
  boxes.push(crate);
  const crateBody = new Group();
  group.add(crateBody);
  solids.push(add(new BoxGeometry(1.6, 1.4, 1.6), wood, 0, 0.86, 0, { parent: crateBody }));
  for (const sx of [-0.74, 0.74]) for (const sz of [-0.74, 0.74]) add(new BoxGeometry(0.18, 1.48, 0.18), iron, sx, 0.86, sz, { parent: crateBody });
  const wheels = [];
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.55, 0.55]) wheels.push(add(new CylinderGeometry(0.14, 0.14, 0.1, 18), rust, sx, 0.16, sz, { parent: crateBody, rx: Math.PI / 2 }));
  for (const z of [4.45, 5.55]) add(new BoxGeometry(5.6, 0.05, 0.08), rust, 6.6, 0.025, z);
  add(new BoxGeometry(0.16, 0.35, 1.5), iron, 9.35, 0.17, 5);
  const splat = add(new CircleGeometry(1, 40), pigment.yellow, 4.6, 0.012, 5, { rx: -Math.PI / 2, shadow: false });
  {
    const p = splat.geometry.attributes.position;
    for (let i = 1; i < p.count; i++) {
      const a = Math.atan2(p.getY(i), p.getX(i));
      const r = 1.15 + Math.sin(a * 5) * 0.14 + Math.sin(a * 9 + 1) * 0.1;
      p.setXY(i, Math.cos(a) * r, Math.sin(a) * r);
    }
  }

  // --- things left behind ---
  const barrel = (x, z, mat) => {
    solids.push(add(new CylinderGeometry(0.42, 0.42, 1.15, 28), mat, x, 0.58, z));
    for (const y of [0.05, 0.4, 0.78, 1.12]) add(new TorusGeometry(0.425, 0.025, 8, 32), rust, x, y, z, { rx: Math.PI / 2 });
    block(x, z, 0.42, 0.42);
  };
  barrel(-8.6, 4.2, bluePaint);
  barrel(-8.7, 5.3, yellowPaint);
  barrel(-7.7, 5, redPaint);
  add(new BoxGeometry(3.4, 0.12, 1), wood, -5, 1, -8.1);
  for (const x of [-6.5, -3.5]) add(new BoxGeometry(0.14, 1, 0.8), greenPaint, x, 0.5, -8.1);
  block(-5, -8.1, 1.7, 0.5);
  add(new BoxGeometry(0.5, 0.34, 0.34), redPaint, -5.9, 1.23, -8.15);
  add(new CylinderGeometry(0.1, 0.08, 0.24, 18), yellowPaint, -4.5, 1.18, -8);
  add(new CylinderGeometry(0.1, 0.08, 0.24, 18), bluePaint, -4.2, 1.18, -8.2);

  // --- light ---
  const lamp = (x, y, z, r) => {
    add(new CylinderGeometry(r * 0.25, r, r * 0.6, 28, 1, true), greenPaint, x, y, z, { shadow: false }).material.side = 2;
    add(new SphereGeometry(r * 0.32, 16, 12), bulb, x, y - r * 0.12, z, { shadow: false });
    add(new CylinderGeometry(0.012, 0.012, HEIGHT - y, 6), iron, x, (HEIGHT + y) / 2, z, { shadow: false });
  };
  const bulb = material({ color: '#fff', emissive: '#ffd9a0', emissiveIntensity: 5 });
  lamp(0, 5.6, 3.2, 0.55);
  lamp(-7, 5, -3, 0.4);
  lamp(7, 5, 3.5, 0.4);
  lamp(4.8, 5, -5.6, 0.4);
  group.add(new HemisphereLight('#cfdcf0', '#5b4a3c', 0.42));
  const spot = new SpotLight('#ffe2b8', 170, 24, 1.15, 0.7, 1.7);
  spot.position.set(0.6, 6.4, 3.4);
  spot.target.position.set(0, 0, -0.6);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.03;
  group.add(spot, spot.target);
  const lights = { machine: spot };
  for (const [name, x, z] of [['red', -7, -3], ['yellow', 7, 3.5], ['blue', 4.8, -5.6]]) {
    lights[name] = new PointLight('#ffd6a0', 26, 13, 1.7);
    lights[name].position.set(x, 4.6, z);
    group.add(lights[name]);
  }
  for (const light of Object.values(lights)) light.userData.normal = light.intensity;

  // Hundreds of small parts become a few big ones. What moves is merged on its own.
  const moving = [...gears, arm, valve, bucket, chain, crateBody];
  const alone = new Set([knob, jar, rope, splat, ...wheels, ...Object.values(fills)]);
  for (const part of moving) mergeByMaterial(part, alone, geometries);
  mergeByMaterial(group, alone, geometries, new Set(moving));

  const knobGlow = new Color('#f6b912');
  let running = 0;

  return {
    group,
    solids,
    boxes,
    crate,
    pigment,

    /** Where each thing is used from, and how. */
    spots: {
      red: { x: -9.1, z: -3, mark: new Vector3(-9.1, 2, -3), reach: 1.7, hold: 1.8, label: 'Hold E to turn the valve' },
      blue: { x: 6.4, z: -5.6, mark: new Vector3(6.4, 1.6, -5.6), reach: 1.5, taps: 3, label: 'Press E to pull the chain' },
      lever: { x: 2.35, z: 0.35, mark: new Vector3(2.35, 1.85, -0.15), reach: 1.4, taps: 1, label: 'Press E to pull the lever' },
    },
    /** Where a freed colour floats. */
    exits: {
      red: new Vector3(-7.9, 1, -3),
      blue: new Vector3(6.6, 1, -4.2),
      yellow: new Vector3(4.6, 1, 5),
    },

    turnValve(amount) {
      valve.rotation.z = -amount * Math.PI * 3;
      jar.scale.y = Math.max(0.001, 1 - amount);
      jar.visible = amount < 1;
    },
    pullChain(times) {
      bucketY = 4.3 - times * 0.95;
      if (times >= 3) bucketTilt = 2.1;
      chain.position.y = -0.35;
    },
    get yellowIsLoose() { return crate.x >= FREE_AT; },
    clearSplat() { splat.visible = false; },
    fill(name) { fills[name].visible = true; fills[name].userData.goal = 1; },
    pullLever(works) { arm.rotation.x = works ? 0.75 : -0.2; leverGoal = -0.55; if (works) running = 1; },

    /** An old lamp stirs above the thing that needs the visitor. */
    guide(name, t) {
      for (const [key, light] of Object.entries(lights)) {
        // Slow and soft: under two swells a second, never a flash
        light.intensity = light.userData.normal * (key === name ? 1.9 + Math.sin(t * 3) * 0.9 : 1);
      }
    },

    update(dt, t, ready) {
      const ease = 1 - Math.exp(-dt * 5);
      wheels.forEach((m) => { m.rotation.y = -(crate.x - crate.min) / 0.14; });
      crateBody.position.set(crate.x, 0, crate.z);
      bucket.position.y += (bucketY - bucket.position.y) * ease;
      bucket.rotation.x += (bucketTilt - bucket.rotation.x) * ease;
      chain.position.y += (0 - chain.position.y) * ease;
      const top = 6.6;
      rope.scale.y = top - bucket.position.y - 0.65;
      rope.position.y = (top + bucket.position.y + 0.65) / 2;
      for (const f of Object.values(fills)) f.scale.y += (f.userData.goal - f.scale.y) * ease;
      arm.rotation.x += (leverGoal - arm.rotation.x) * (1 - Math.exp(-dt * 2.2));
      knob.material.emissive.copy(knobGlow);
      knob.material.emissiveIntensity = ready ? 0.7 + Math.sin(t * 4) * 0.5 : 0;
      gears.forEach((g, i) => { g.rotation.z += dt * running * (i % 2 ? -1.6 : 1); });
    },

    dispose() {
      for (const set of [geometries, materials, textures]) set.forEach((x) => x.dispose());
      spot.shadow.map?.dispose();
    },
  };
}
