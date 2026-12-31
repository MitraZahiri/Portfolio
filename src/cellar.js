import { AdditiveBlending, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, Sprite, SpriteMaterial, Vector3 } from 'three';
import { BELOW, BOARDING, CELLAR, ground, OPENED, OUTSIDE } from './layout.js';
import { drawScreen } from './hello.js';
import { createLift } from './lift.js';
import { showPicture } from './pictures.js';
import { BAND, createPlant, VOLTS } from './plant.js';

const { clamp, damp, lerp, smoothstep } = MathUtils;
const DOWN = CELLAR.floor;
const { hall, stair } = CELLAR;
const DARK = new Color('#07090d');
const WARM = new Color('#1d1a17');
/** Where the needles of the valves point: 0 is in the green, and every quarter turn is one step on. */
const STEPS = [0.68, 0.95, 0.1, 0.4];
const GREEN = [0.58, 0.78];
/** Where somebody stands to use a thing, and what it is called. */
const SPOTS = {
  flywheel: { at: CELLAR.flywheel, side: -1, reach: 1.75, label: 'Press E to push the flywheel' },
  ...Object.fromEntries(CELLAR.valves.map((at, i) => [`valve${i}`, { at, side: -1, reach: 1.3, label: `Press E to turn valve ${i + 1}` }])),
  throttle: { at: CELLAR.throttle, side: -1, reach: 1.4, label: 'Hold E to open the throttle. Keep the needle in the green' },
  main: { at: CELLAR.main, side: 1, reach: 1.6, label: 'Press E to pull the main switch when its lamp is green' },
};

/**
 * The basement: a nitrogen plant that gives the factory its electricity. The rules
 * are in plant.js, the shapes and the light come from tools/blender/cellar.py.
 */
export function createCellar(model, surfaces, wave, powder, sound, garden) {
  const group = new Group();
  const plant = createPlant();
  const owned = [];
  const own = (x) => { owned.push(x); return x; };
  const parts = {};
  const frost = { value: -2 };
  const made = new Map();
  group.position.y = DOWN;
  const hoist = new Group(); // the lift can be seen from both storeys
  hoist.position.y = DOWN;
  for (const part of model.scene.children.slice()) {
    parts[part.name] = part;
    (LIFTED.includes(part.name) ? hoist : group).add(part);
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const { name } = mesh.material;
      const g = own(mesh.geometry);
      mesh.material.dispose();
      g.setAttribute('light', g.attributes.color);
      g.deleteAttribute('color');
      const cold = part.name === 'cold';
      const key = name + (part.name === 'art' ? 'art' : cold);
      if (!made.has(key)) made.set(key, surfaces.make(name, 'cellar', part.name === 'art' ? wave.free : wave.mild, undefined, false, cold ? frost : null));
      mesh.material = made.get(key);
    });
  }
  group.visible = hoist.visible = false;

  const add = (geometry, material, [x, y, z], parent = group) => {
    const mesh = new Mesh(own(geometry), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const picture = (size, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    draw(canvas.getContext('2d'), size / 2);
    const t = own(new CanvasTexture(canvas));
    t.colorSpace = 'srgb';
    t.anisotropy = 4;
    return t;
  };

  // --- dials: the paint on them shines a little by itself, as it did on old ones
  const START = 0.75 * Math.PI; // the scale goes three quarters of the way round
  const face = (bands) => picture(256, (pen, r) => {
    pen.fillStyle = '#e9e2cd';
    pen.fillRect(0, 0, r * 2, r * 2);
    pen.lineWidth = r * 0.2;
    for (const [from, to, colour] of bands) {
      pen.strokeStyle = colour;
      pen.beginPath();
      pen.arc(r, r, r * 0.76, START + from * 1.5 * Math.PI, START + to * 1.5 * Math.PI);
      pen.stroke();
    }
    pen.strokeStyle = '#1d1b19';
    for (let i = 0; i <= 20; i++) {
      const a = START + (i / 20) * 1.5 * Math.PI;
      const long = i % 5 ? 0.09 : 0.17;
      pen.lineWidth = i % 5 ? 2.5 : 5;
      pen.beginPath();
      pen.moveTo(r + Math.cos(a) * r * 0.9, r + Math.sin(a) * r * 0.9);
      pen.lineTo(r + Math.cos(a) * r * (0.9 - long), r + Math.sin(a) * r * (0.9 - long));
      pen.stroke();
    }
  });
  const glows = [];
  const basic = (more) => { const m = own(new MeshBasicMaterial(more)); glows.push(m); return m; };
  const hand = own(new MeshBasicMaterial({ color: '#a3150c' }));
  /** looks: -1 along -z, 1 along +z. set(0..1) moves the needle. */
  const dial = ([x, y, z], r, bands, looks = -1) => {
    const holder = new Group();
    holder.position.set(x, y, z + looks * 0.012);
    holder.rotation.y = looks < 0 ? Math.PI : 0;
    group.add(holder);
    add(new CircleGeometry(r, 40), basic({ map: face(bands) }), [0, 0, 0], holder);
    const needle = new Group();
    needle.position.z = 0.012;
    holder.add(needle);
    add(new BoxGeometry(r * 0.92, r * 0.07, 0.006).translate(r * 0.3, 0, 0), hand, [0, 0, 0], needle);
    add(new CylinderGeometry(r * 0.11, r * 0.11, 0.014, 20).rotateX(Math.PI / 2), hand, [0, 0, 0], needle);
    let now = 0;
    return (value, dt) => { now = damp(now, value, 7, dt); needle.rotation.z = -(START + now * 1.5 * Math.PI); };
  };
  const RED = '#c23a24';
  const OK = '#2f9d4a';
  const air = dial(CELLAR.air, 0.24, [[0, 0.7, '#d9b64a'], [0.7, 1, OK]]);
  const flows = CELLAR.dials.map((at) => dial(at, 0.24, [[0, 0.3, RED], [GREEN[0] - 0.03, GREEN[1] + 0.03, OK], [0.86, 1, RED]]));
  const steam = dial(CELLAR.steam, 0.3, [[BAND[0], BAND[1], OK], [0.88, 1, RED]]);
  const volts = CELLAR.volts.map((at) => dial(at, 0.19, [[VOLTS.middle - VOLTS.green, VOLTS.middle + VOLTS.green, OK]], 1));

  // --- what shines
  const halo = picture(64, (pen, r) => {
    const g = pen.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.22, 'rgb(255 255 255 / 0.38)');
    g.addColorStop(1, 'rgb(255 255 255 / 0)');
    pen.fillStyle = g;
    pen.fillRect(0, 0, r * 2, r * 2);
  });
  const shine = (colour, [x, y, z], size, parent = group) => {
    const s = new Sprite(own(new SpriteMaterial({ map: halo, color: colour, blending: AdditiveBlending, depthWrite: false, transparent: true, fog: false })));
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    s.userData.tone = s.material.color.clone();
    parent.add(s);
    return s;
  };
  const level = (s, k) => { s.material.color.copy(s.userData.tone).multiplyScalar(k); s.visible = k > 0.003; };
  const [mx, , mz] = CELLAR.main;
  const bulbs = CELLAR.lamps.map((at) => {
    const far = Math.hypot(at[0] - mx, at[2] - mz);
    const m = own(new MeshBasicMaterial({ color: '#000' }));
    add(new SphereGeometry(0.075, 20, 14), m, [at[0], at[1] + 0.03, at[2]]);
    return { m, far, halo: shine('#ffbe74', [at[0], at[1] - 0.02, at[2]], 1.5), lit: 0, x: at[0], y: at[1], z: at[2] };
  });
  // A pilot light over the main switch: red, then green
  const pilot = own(new MeshBasicMaterial({ color: '#5a0a05' }));
  add(new SphereGeometry(0.045, 18, 12), pilot, [mx, 1.92, mz + 0.03]);
  const pilotGlow = shine('#46ff7a', [mx, 1.92, mz + 0.08], 0.7);
  // A coloured light over every valve that is right
  const goods = CELLAR.valves.map(([x, y, z], i) => ({ glow: shine(LIGHTS[i], [x, y + 0.1, z - 0.22], 1.5), on: 0 }));
  // Liquid nitrogen in the glass
  const [gx, gy, gz] = CELLAR.glass;
  const liquid = own(new MeshBasicMaterial({ color: '#7fc4f2' }));
  const fill = add(new CylinderGeometry(0.062, 0.062, 1.2, 20).translate(0, 0.6, 0), liquid, [gx, gy, gz]);
  const tube = add(new CylinderGeometry(0.075, 0.075, 1.22, 24, 1, true), own(new MeshBasicMaterial({ color: '#bcd8e6', transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide })), [gx, gy + 0.61, gz]);
  tube.renderOrder = 3;
  const chill = shine('#6db9ff', [gx, gy + 0.6, gz - 0.1], 1.9);
  // The computer in the corner
  const paper = document.createElement('canvas');
  [paper.width, paper.height] = [576, 456];
  const inkPen = paper.getContext('2d');
  const screenMap = own(new CanvasTexture(paper));
  screenMap.colorSpace = 'srgb';
  screenMap.anisotropy = 4;
  let drawn = -1; // the moment that is on the screen
  const screen = own(new MeshBasicMaterial({ map: screenMap, color: '#000' }));
  add(new PlaneGeometry(0.48, 0.38), screen, [CELLAR.screen[0], CELLAR.screen[1], CELLAR.screen[2] + 0.004]);
  // The same picture, thrown large on the wall behind it
  const thrown = own(new MeshBasicMaterial({ map: screenMap, color: '#000', transparent: true, blending: AdditiveBlending, depthWrite: false }));
  add(new PlaneGeometry(2.3, 1.82), thrown, [CELLAR.screen[0] - 0.75, 2.35, hall.minZ + 0.04]).renderOrder = 2;
  const screenGlow = shine('#3dff8a', [CELLAR.screen[0], CELLAR.screen[1], CELLAR.screen[2] + 0.12], 1.3);
  // The lights that went home: Pofi carries them down here
  const carried = shine('#bfe2ff', [0, 0, 0], 1.25);
  group.remove(carried);
  const pofiLamp = { x: 0, y: 1.1, z: 0, power: 0 };
  const lift = createLift(parts, { own, add, shine, level }, sound, hoist);
  const lamps = [...bulbs.map((b) => ({ x: b.x, y: b.y, z: b.z, power: 0 })), pofiLamp, lift.lamp];
  const place = { lamps, slope: false };

  // --- the small door in the garden
  const { hatch_l: left, hatch_r: right, doorlamp } = garden.parts;
  const flame = own(new MeshBasicMaterial({ color: '#171512' }));
  doorlamp.traverse((m) => { if (m.isMesh) m.material = flame; });
  const doorGlow = shine('#ffb765', [doorlamp.position.x, doorlamp.position.y - 0.04, doorlamp.position.z], 1.5, garden.group);
  const threshold = new Vector3(stair.x, 1.2, stair.wall - 1.1);

  // --- for the camera: walls, floor, ceiling and the big machines
  const unseen = own(new MeshBasicMaterial({ side: DoubleSide }));
  const solids = [];
  const solid = (x, y, z, w, h, d, lean = 0) => {
    const mesh = new Mesh(own(new BoxGeometry(w, h, d)), unseen);
    mesh.position.set(x, y, z);
    mesh.rotation.x = lean;
    mesh.updateMatrixWorld();
    solids.push(mesh);
  };
  const inX = (hall.minX + hall.maxX) / 2;
  const { z: LZ, side: LS } = CELLAR.lift;
  const inZ = (hall.minZ + hall.maxZ) / 2;
  const [w, d] = [hall.maxX - hall.minX, hall.maxZ - hall.minZ];
  const top = DOWN + CELLAR.high;
  solid(inX, DOWN - 0.5, inZ, w + 2, 1, d + 2);
  solid(inX, top + 0.5, inZ, w + 2, 1, d + 2);
  solid(hall.minX - 0.5, -2, inZ, 1, 6, d + 2);
  for (const [a, b] of [[hall.minZ - 1, LZ - LS], [LZ + LS, hall.maxZ + 1]]) solid(hall.maxX + 0.5, -2, (a + b) / 2, 1, 6, b - a); // the lift is between them
  solid(hall.maxX + 1.5, DOWN - 0.5, LZ, 3, 1, 4);
  solid(inX, -2, hall.maxZ + 0.5, w + 2, 6, 1);
  const [s0, s1] = [stair.x - stair.hw, stair.x + stair.hw];
  const thick = 1.4;
  solid((hall.minX + s0) / 2 - 0.5, -2, hall.minZ - thick / 2, s0 - hall.minX + 1, 6, thick);
  solid((hall.maxX + s1) / 2 + 0.5, -2, hall.minZ - thick / 2, hall.maxX - s1 + 1, 6, thick);
  solid(stair.x, (DOWN + stair.head + top) / 2 + 0.2, hall.minZ - 0.2, stair.hw * 2, top - DOWN - stair.head + 0.4, 0.4);
  for (const x of [s0 - 0.5, s1 + 0.5]) solid(x, -0.5, (stair.wall + stair.foot) / 2, 1, 9, stair.foot - stair.wall);
  const run = stair.foot - stair.top;
  const lean = Math.atan2(-DOWN, run);
  const long = Math.hypot(DOWN, run);
  solid(stair.x, DOWN / 2 - 0.5 / Math.cos(lean), (stair.top + stair.foot) / 2, 2, 1, long, lean);
  solid(stair.x, DOWN / 2 + stair.head + 0.5 / Math.cos(lean), (stair.top + stair.foot) / 2, 2, 1, long, lean);
  solid(stair.x, stair.head + 0.5, stair.top - 0.7, 2, 1, 1.4);
  for (const [x, z, hw, hd, high] of CELLAR.boxes) if (high > 1.4) solid(x, DOWN + high / 2, z, hw * 1.7, high, hd * 1.7);
  solids.push(...garden.solids.filter((m) => OUTSIDE.includes(m.userData.box) && m.userData.box.z < -20.95));

  solids.push(...lift.camera.low);

  let open = false;
  let wide = 0;
  let lit = 0; // seconds since the main switch
  let on = false;
  const turned = CELLAR.valves.map(() => 0); // quarter turns of the wheels, as they are seen
  let pushed = 0;
  let beat = 0;
  let mist = 0;
  let throttle = 0;
  let steamed = 0;
  let clicked = 0;
  let sparks = 0;
  const at = new Vector3();
  const world = (p) => at.set(p[0], p[1] + DOWN, p[2]);
  const fog = (p, count, more) => powder.burst(world(p), '#e6f2fb', count, { size: 0.55, lasts: 2.6, force: 0.35, spread: 0.3, ...more });

  return {
    group, hoist, lift, plant, place, solids, carried,
    get opened() { return open; },
    get on() { return on; },
    /** Seconds since the main switch was pulled. */
    get since() { return on ? lit : 0; },

    /** What can be used from here; fills `spot`, or empties its label. */
    find(me, below, spot, pofiFree) {
      spot.label = '';
      spot.reach = 0;
      if (!below) {
        if (open || Math.hypot(me.x - threshold.x, me.z - threshold.z) > 1.8) return;
        spot.what = 'hatch';
        spot.x = threshold.x;
        spot.z = threshold.z;
        spot.reach = 1.9;
        spot.mark.copy(threshold).setZ(stair.wall - 0.7);
        spot.label = pofiFree ? 'Press E to open the small iron door' : 'Press E to try the door';
        return;
      }
      if (lift.find(me, spot)) return;
      const { stage } = plant;
      let best = Infinity;
      for (const [what, s] of Object.entries(SPOTS)) {
        const works = { still: what === 'flywheel', valves: what.startsWith('valve'), spin: what === 'throttle' }[stage] || (what === 'main' && !on);
        const [x, y, z] = s.at;
        const far = Math.hypot(me.x - x, me.z - z - s.side * 0.5);
        if (!works || far > s.reach || far > best) continue;
        best = far;
        spot.what = what;
        spot.x = x;
        spot.z = z;
        spot.reach = s.reach + 0.6;
        spot.label = s.label;
        spot.mark.set(x, y + DOWN + (what === 'throttle' ? -0.46 : what === 'main' ? -0.35 : what === 'flywheel' ? 0 : -0.42), z + s.side * 0.12);
      }
    },

    /** One press on it. Returns what to say. */
    use(what) {
      if (what === 'hatch') {
        open = true;
        sound.strike('clunk', threshold, 0.9, 0.6);
        return 'A stair, going down under the factory. It is dark.';
      }
      if (what === 'flywheel') {
        const good = plant.push();
        pushed = 1;
        sound.strike('clunk', world(CELLAR.flywheel), 0.25 + good * 0.4, good === 1 ? 0.75 : 0.55);
        if (plant.stage !== 'valves') return good === 1 ? 'A good push. Once more!' : 'It turns. When the white mark is at the top it is easier.';
        return 'The compressor runs by itself! Now the four valves: turn each one until its light comes on.';
      }
      if (what.startsWith('valve')) {
        const i = Number(what.slice(5));
        const moved = plant.turn(i);
        if (!moved) return '';
        turned[i] += 1;
        sound.strike('clunk', world(CELLAR.valves[i]), 0.6);
        if (moved === 'closer') return 'Closer. Once more.';
        // Every light that comes on sings a little higher
        const lit = plant.needles.filter((n) => !n).length;
        [0, 0.09, 0.18].forEach((when, k) => sound.tone(world(CELLAR.valves[i]), { type: 'triangle', freq: SCALE[lit - 1] * [1, 1.25, 1.5][k], lasts: 0.7, volume: 0.16, when }));
        powder.burst(world(CELLAR.valves[i]).add(OUT), LIGHTS[i], 34, { size: 0.2, lasts: 1.5, force: 1.5 });
        return plant.stage === 'fill' ? 'All four lights are on. Frost creeps along the pipes.' : `Light ${lit} of 4 is on.`;
      }
      if (what === 'main') {
        const result = plant.pull();
        clicked = 1;
        sound.strike('thunk', world(CELLAR.main), result ? 1 : 0.35, result === 'on' ? 1 : 1.5);
        if (result === 'early') {
          sparks = 0.5;
          sound.strike('blow', world(CELLAR.main), 0.4, 1.6);
          return 'Sparks! Almost. Wait until the lamp is green, then pull.';
        }
        if (!result) return 'Nothing. The plant is not running yet.';
        on = true;
        return 'The light comes on, lamp after lamp.';
      }
      if (what === 'gate') return 'A lift. It hangs in the dark. Without electricity it goes nowhere.';
      return '';
    },

    /** The boxes nobody can walk through, for whoever is above or below. */
    boxes(below) { return below ? (lift.open && !lift.up ? BOARDING : BELOW) : OPENED; },

    /** The light swells around the thing that needs the visitor. Returns where Pofi can wait beside it. */
    guide(name, t) {
      const g = surfaces.guide.value;
      const s = SPOTS[name];
      if (s) { g.x = s.at[0]; g.y = s.at[2]; }
      g.z += ((s ? 1.5 + Math.sin(t * 2.6) * 0.9 : 0) - g.z) * 0.06;
      return s ? { x: s.at[0] + 0.55, z: s.at[2] + s.side * 1.5, heading: s.side < 0 ? 0 : Math.PI } : null;
    },

    /** How the air is down here, from the eye's place on the stair to the bottom. */
    air(camera, fogOf, renderer, exposure) {
      const deep = smoothstep(-camera.position.y, -0.6, 2.2);
      const k = smoothstep(lit, 0, 3);
      at.set(1, 1, 1);
      surfaces.day.value.lerp(at, deep);
      fogOf.color.lerp(tone.lerpColors(DARK, WARM, k), deep);
      fogOf.near = lerp(fogOf.near, lerp(3, 12, k), deep);
      fogOf.far = lerp(fogOf.far, lerp(26, 46, k), deep);
      renderer.toneMappingExposure = lerp(exposure, lerp(1.9, 1.5, k), deep);
      return deep;
    },

    /** holding: E is held at the throttle. flicker: the lamp over the door calls. Returns what is new. */
    update(dt, t, { me, below, holding, flicker, pofi, calm }) {
      wide = damp(wide, open ? 1 : 0, 2.6, dt);
      left.rotation.y = 2.0 * wide;
      right.rotation.y = -2.0 * wide;
      // Two short flashes and a pause, never quick ones
      const call = on ? 1 : flicker ? (calm ? 0.7 : 0.25 + 0.75 * smoothstep(Math.sin(t * 2.4) + 0.5 * Math.sin(t * 6.1), 0.1, 0.9)) : 0;
      flame.color.setRGB(0.05 + call * 5, 0.045 + call * 2.9, 0.04 + call * 1.2);
      level(doorGlow, call * 1.1);

      sparks = Math.max(0, sparks - dt);
      const near = below || (me.z > (open ? -30 : -25) && Math.abs(me.x - stair.x) < (open ? 14 : 5) && me.z < stair.foot);
      group.visible = hoist.visible = near;
      const stood = plant.stage;
      const news = plant.update(dt, holding);
      if (!near) { for (const n of ['hum', 'whirr', 'hiss']) sound.drone(n, at, 0, 60); return news; }

      // The compressor
      const before = Math.floor(plant.angle * 2);
      parts.flywheel.rotation.z = -plant.angle * Math.PI * 2;
      const stroke = Math.sin(plant.angle * Math.PI * 2);
      for (const [rod, s] of [[parts.rod_a, -1], [parts.rod_b, 1]]) {
        rod.userData.home ??= rod.position.clone();
        const up = 0.07 * s * stroke;
        rod.position.copy(rod.userData.home).add(at.set(Math.sin(s * 0.5) * up, Math.cos(s * 0.5) * up, 0));
      }
      if (before !== beat && plant.speed > 0.08) {
        beat = before;
        sound.strike('chug', world(CELLAR.flywheel), below ? 0.16 + plant.speed * 0.34 : 0.12, 0.7 + plant.speed * 0.4);
      }
      pushed = Math.max(0, pushed - dt * 3);
      air(plant.stage === 'still' ? plant.speed * 0.72 : 0.84 + Math.sin(t * 9) * 0.008, dt);

      // The valves, and where the gas gets out while they are wrong
      CELLAR.valves.forEach((_, i) => { const v = parts[`valve${i}`]; v.rotation.z = damp(v.rotation.z, turned[i] * Math.PI / 2, 9, dt); });
      const flowing = plant.stage !== 'still';
      flows.forEach((set, i) => set(flowing ? STEPS[plant.needles[i]] + Math.sin(t * 13 + i * 2) * 0.008 : 0, dt));
      goods.forEach((r, i) => { r.on = damp(r.on, flowing && !plant.needles[i] ? 1 : 0, 5, dt); level(r.glow, r.on * (0.75 + Math.sin(t * 2.2 + i * 1.6) * 0.12)); });
      steamed += dt;
      const leaks = plant.stage === 'valves' ? plant.needles.flatMap((n, i) => (n ? [i] : [])) : [];
      if (steamed > 0.09) {
        steamed = 0;
        for (const i of leaks) { const [x, y, z] = CELLAR.valves[i]; fog([x + 0.24, y + 0.12, z + 0.3], 1, { size: 0.32, lasts: 1, force: 0.2, spread: 0.05, push: { x: 0.2, y: 1.5, z: -0.5 } }); }
        // Cold air is heavy: it runs down the tower and along the floor
        mist = clamp(mist + (plant.level > 0.05 ? 0.02 : 0), 0, 1);
        if (Math.random() < mist * 0.8) { const a = Math.random() * 6.28; fog([-0.4 + Math.cos(a) * 1.05, 0.2, 0.4 + Math.sin(a) * 1.05], 1, { size: 1.1, lasts: 4.2, force: 0.25, push: { x: Math.cos(a) * 0.9, y: 0, z: Math.sin(a) * 0.9 } }); }
      }

      // The cold
      frost.value = plant.level > 0 ? lerp(-1.4, 5.6, Math.min(1, plant.level * 1.05)) : -3;
      fill.visible = plant.level > 0.005;
      fill.scale.y = Math.max(0.001, plant.level);
      level(chill, plant.level * (0.42 + Math.sin(t * 1.7) * 0.05));

      // The turbine
      throttle = damp(throttle, plant.steam, 8, dt);
      parts.throttle.rotation.z = -throttle * 3.4;
      steam(plant.steam + (plant.steam > 0.05 ? Math.sin(t * 17) * 0.006 : 0), dt);
      parts.rotor.rotation.x += dt * plant.spin * 26;
      if (news === 'blow') {
        const [x, y, z] = CELLAR.steam;
        fog([x - 0.6, y + 0.3, z + 0.7], 46, { size: 0.9, lasts: 2.4, force: 1.1, spread: 0.2, push: { x: 0, y: 2.2, z: -0.8 } });
        sound.strike('blow', world(CELLAR.steam), 0.9);
      }
      if (news === 'ready') sound.strike('clunk', world(CELLAR.main), 0.9, 1.3);

      // The main switch, and everything it wakes
      clicked = Math.max(0, clicked - dt * 2.4);
      parts.main.rotation.x = damp(parts.main.rotation.x, on ? Math.PI * 0.94 : clicked * 0.5, 7, dt);
      volts.forEach((set, i) => set(on ? VOLTS.middle : plant.volts[i], dt));
      if (sparks > 0 && !calm) powder.burst(world([mx + (Math.random() - 0.5) * 0.5, 1.5, mz + 0.25]), '#fff0c0', 4, { size: 0.07, lasts: 0.5, force: 2.4, spread: 0.1 });
      const ready = plant.stage === 'ready';
      // Green only for the moment in which the switch can be pulled
      const good = plant.together || on;
      pilot.color.setRGB(good ? 0.1 : ready ? 2.2 : 0.5, good ? 2.4 : ready ? 0.5 : 0.03, good ? 0.5 : 0.02);
      level(pilotGlow, good ? 0.9 : 0);
      if (on) lit += dt;
      const reach = on ? (calm ? 40 : lit * 5.2) : 0;
      surfaces.cellar.uLit.value = reach;
      bulbs.forEach((b, i) => {
        const now = reach > b.far + 0.4;
        if (now && !b.lit) sound.strike('clunk', at.set(b.x, b.y + DOWN, b.z), 0.55, 1.7);
        b.lit = damp(b.lit, now ? 1 : 0, 6, dt);
        b.m.color.setRGB(b.lit * 7, b.lit * 4.6, b.lit * 2.3);
        level(b.halo, b.lit * 0.75);
        lamps[i].power = b.lit;
      });
      const all = smoothstep(lit, 0.4, 3);
      for (const m of glows) m.color.setScalar(lerp(0.42, 0.95, all));
      hand.color.setRGB(0.42 + all * 0.3, 0.02, 0.012);
      const awake = smoothstep(lit, 3, 3.6);
      screen.color.setScalar(awake * 1.3);
      thrown.color.setScalar(awake * 0.8);
      // Drawn again only when somebody can see it, and no more often than an old computer would
      const tick = calm ? 0 : Math.floor(t * 12);
      if (awake > 0.01 && below && tick !== drawn) {
        drawn = tick;
        drawScreen(inkPen, paper.width, paper.height, tick / 12, calm, showPicture);
        screenMap.needsUpdate = true;
      }
      level(screenGlow, awake * 0.35);

      // Pofi brings the light along, until there is enough of it
      const lamp = surfaces.cellar.uLamp.value;
      const deep = smoothstep(-pofi.y, 0.1, 1.6) * (1 - all);
      const breath = 1 + Math.sin(t * 2.1) * 0.07;
      lamp.set(pofi.x, pofi.y + 0.75, pofi.z, deep * 2.6 * breath);
      carried.position.set(pofi.x, pofi.y + 0.33, pofi.z);
      level(carried, deep * 0.8 * breath);
      Object.assign(pofiLamp, { x: pofi.x, z: pofi.z, power: deep * 0.8 });
      place.slope = me.z < stair.foot + 0.3;

      // What it sounds like
      const quiet = below ? 1 : 0.35;
      sound.drone('hiss', world(leaks.length ? CELLAR.valves[leaks[0]] : CELLAR.glass), quiet * (leaks.length ? 0.05 + leaks.length * 0.025 : plant.stage === 'fill' ? 0.09 : holding ? 0.08 : 0), leaks.length ? 3200 : 1500);
      sound.drone('whirr', world(CELLAR.throttle), quiet * plant.spin * 0.07, 60 + plant.spin * 250);
      sound.drone('hum', world(CELLAR.main), quiet * (on ? 0.11 : plant.spin * 0.04), 50);
      if (stood !== plant.stage && plant.stage === 'spin') sound.strike('clunk', world(CELLAR.throttle), 0.8);
      return news;
    },

    /** Under the feet of whoever is at `p`. */
    ground: (p, below) => ground(p, below),
    dispose() { carried.removeFromParent(); owned.forEach((x) => x.dispose()); },
  };
}
const tone = new Color();
const OUT = new Vector3(0, 0, -0.3);
const LIGHTS = ['#ff4a30', '#ffc21b', '#3fe06a', '#4aa0ff'];
const SCALE = [262, 330, 392, 523];
const LIFTED = ['shaft', 'cabin', 'crank', 'gate_low', 'gate_high'];
