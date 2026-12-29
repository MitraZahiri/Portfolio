import {
  AdditiveBlending, CanvasTexture, CircleGeometry, Color, CylinderGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  RepeatWrapping, SphereGeometry, Sprite, SpriteMaterial, Vector3,
} from 'three';
import { LIFT, WORKS } from './layout.js';
import { BASES, createLine, mixed, ORDERS } from './mixing.js';
import TINTS from './tints.json' with { type: 'json' };

const { clamp, damp, lerp, smoothstep } = MathUtils;
const { belt: BELT, spouts: SPOUTS, pulls: PULLS, start: START, signs: SIGNS, shelf: SHELF, hall, high: HIGH } = WORKS;
const HUES = { ...TINTS, mud: '#4a3a2c', plum: '#6d1f4e' };
const RAINBOW = ['red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet'];
const AIR = new Color('#2a2a2c');
/** How far the colour has come back, in metres, after so many right jars. */
const REACH = [-2, 5, 8.6, 12.4, 16.5, 40];
const SPOTS = {
  start: { at: START, reach: 1.8, label: 'Press E to start the belt' },
  ...Object.fromEntries(PULLS.map((at, i) => [`pull${i}`, { at, reach: 1.75, label: `Press E to let ${BASES[i]} fall` }])),
};

/**
 * The works: jars come along a belt, and the visitor lets red, yellow and blue fall into them.
 * The rules are in mixing.js, the shapes and the light come from tools/blender/works.py.
 */
export function createWorks(model, surfaces, wave, powder, sound, solid, boxes) {
  const group = new Group();
  const line = createLine(BELT.to - BELT.from, SPOUTS.map((z) => z - BELT.from));
  const owned = [];
  const own = (x) => { owned.push(x); return x; };
  const parts = {};
  const made = new Map();
  const night = own(new MeshBasicMaterial({ color: '#0d1a33', fog: false }));
  for (const part of model.scene.children.slice()) {
    parts[part.name] = part;
    group.add(part);
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const { name } = mesh.material;
      const g = own(mesh.geometry);
      mesh.material.dispose();
      g.setAttribute('light', g.attributes.color);
      g.deleteAttribute('color');
      if (name.startsWith('night')) { mesh.material = night; return; }
      const free = name.startsWith('powder') || part.name.startsWith('pull') || part.name === 'hue';
      const key = name + free;
      if (!made.has(key)) made.set(key, surfaces.make(name, 'points', free ? wave.free : wave.mild));
      mesh.material = made.get(key);
    });
  }
  group.visible = false;
  const add = (geometry, material, [x, y, z], parent = group) => {
    const mesh = new Mesh(own(geometry), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const picture = (size, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    draw(canvas.getContext('2d'), size);
    const t = own(new CanvasTexture(canvas));
    t.colorSpace = 'srgb';
    return t;
  };

  // --- lamps
  const halo = picture(64, (pen) => {
    const g = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.22, 'rgb(255 255 255 / 0.38)');
    g.addColorStop(1, 'rgb(255 255 255 / 0)');
    pen.fillStyle = g;
    pen.fillRect(0, 0, 64, 64);
  });
  const bulb = own(new MeshBasicMaterial({ color: new Color(7, 4.8, 2.6) }));
  const ball = own(new SphereGeometry(0.09, 18, 12));
  const glow = own(new SpriteMaterial({ map: halo, color: new Color('#ffc98a').multiplyScalar(0.6), blending: AdditiveBlending, depthWrite: false, fog: false }));
  for (const [x, y, z] of WORKS.lamps) {
    const b = new Mesh(ball, bulb);
    b.position.set(x, y + 0.04, z);
    const s = new Sprite(glow);
    s.position.set(x, y, z);
    s.scale.setScalar(1.9);
    group.add(b, s);
  }
  const lamps = WORKS.lamps.map(([x, y, z]) => ({ x, y, z, power: 1 }));

  // --- the belt, with a seam every 45 cm
  const rubber = picture(128, (pen, n) => {
    pen.fillStyle = '#2b2927';
    pen.fillRect(0, 0, n, n);
    for (let i = 0; i < 900; i++) { pen.fillStyle = `rgb(${120 + Math.random() * 60} ${110 + Math.random() * 50} 100 / 0.08)`; pen.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 3, 1); }
    pen.fillStyle = '#6a625a';
    pen.fillRect(0, 0, n, 5);
    pen.fillStyle = '#121110';
    pen.fillRect(0, 5, n, 4);
  });
  rubber.wrapS = rubber.wrapT = RepeatWrapping;
  rubber.anisotropy = 8;
  const long = BELT.to - BELT.from;
  rubber.repeat.set(1, long / 0.45);
  add(new PlaneGeometry(BELT.hw * 2 - 0.02, long).rotateX(-Math.PI / 2), own(new MeshStandardMaterial({ map: rubber, roughness: 0.85, envMap: surfaces.environment, envMapIntensity: 0.4 })), [BELT.x, BELT.y + 0.006, (BELT.from + BELT.to) / 2]);

  // --- jars
  const glass = own(new MeshStandardMaterial({ color: '#dff2f2', transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0, envMap: surfaces.environment, envMapIntensity: 1.6, depthWrite: false }));
  const brass = own(new MeshStandardMaterial({ color: '#c08a3a', roughness: 0.35, metalness: 1, envMap: surfaces.environment }));
  const shapes = {
    wall: own(new CylinderGeometry(0.16, 0.16, 0.4, 28, 1, true)), base: own(new CylinderGeometry(0.16, 0.16, 0.02, 28)),
    rim: own(new CylinderGeometry(0.168, 0.168, 0.022, 28, 1, true)), lid: own(new CylinderGeometry(0.15, 0.15, 0.06, 28)), paint: own(new CylinderGeometry(0.145, 0.145, 1, 28).translate(0, 0.5, 0)),
  };
  const newJar = () => {
    const jar = new Group();
    const paint = own(new MeshStandardMaterial({ roughness: 0.75, envMap: surfaces.environment, envMapIntensity: 0.6 }));
    const piece = (shape, m, y) => { const o = new Mesh(shapes[shape], m); o.position.y = y; jar.add(o); return o; };
    const body = piece('paint', paint, 0.02);
    piece('base', glass, 0.01);
    piece('rim', glass, 0.39);
    piece('wall', glass, 0.2).renderOrder = 3;
    const lid = piece('lid', brass, 0.42);
    group.add(jar);
    let full = 0;
    return {
      jar, lid,
      /** colour: a name in tints.json or null. measures: 0 to 3 */
      show(colour, measures, dt = 9) {
        full = damp(full, measures * 0.115, 7, dt);
        body.visible = full > 0.004;
        body.scale.y = Math.max(full, 0.001);
        if (colour) paint.color.lerp(tone.set(HUES[colour]), dt > 1 ? 1 : 1 - Math.exp(-dt * 7));
      },
      reset() { full = 0; },
    };
  };
  const tone = new Color();
  const here = newJar(); // the one on the belt
  const gone = { ...newJar(), way: null, k: 1 }; // the one that has just left it
  const ready = ORDERS.map((o, i) => {
    const j = newJar();
    j.show(o.name, 3);
    j.jar.position.set(SHELF[0] + i * 0.7, SHELF[1], SHELF[2]);
    j.jar.visible = false;
    return j;
  });

  // --- the signs: what is wanted, and after a wrong jar also what it is made of
  const signs = SIGNS.map(([x, y, z]) => {
    const face = own(new MeshBasicMaterial({ color: '#000', toneMapped: false })); // the true colour, or orange looks like skin
    const board = new Group();
    board.position.set(x - 0.165, y, z);
    board.rotation.y = -Math.PI / 2;
    group.add(board);
    add(new CircleGeometry(0.6, 48), face, [0, 0, 0], board);
    const pips = Array.from({ length: 3 }, (_, i) => {
      const m = own(new MeshBasicMaterial({ toneMapped: false }));
      const ring = add(new CircleGeometry(0.145, 28), own(new MeshBasicMaterial({ color: '#f4efe2', toneMapped: false })), [(i - 1) * 0.34, -0.2, 0.006], board);
      add(new CircleGeometry(0.12, 28), m, [0, 0, 0.004], ring);
      return { ring, m };
    });
    return { face, pips };
  });

  // --- for the camera
  const solids = boxes.filter((b) => b.height).map(solid);
  const block = (x, y, z, hw, height, hd) => solids.push(solid({ x, z, hw, hd, height, gap: y }));
  const [cx, cz, w, d] = [(hall.minX + hall.maxX) / 2, (hall.minZ + hall.maxZ) / 2, (hall.maxX - hall.minX) / 2, (hall.maxZ - hall.minZ) / 2];
  const shaft = [LIFT.z - LIFT.side, LIFT.z + LIFT.side];
  block(cx, HIGH - 0.3, cz, w + 1, 1, d + 1);
  block(cx, 0, hall.minZ - 0.5, w + 1, HIGH, 0.5);
  block(cx, 0, hall.maxZ + 0.5, w + 1, HIGH, 0.5);
  block(hall.maxX + 0.5, 0, cz, 0.5, HIGH, d + 1);
  for (const [a, b] of [[hall.minZ - 1, shaft[0]], [shaft[1], hall.maxZ + 1]]) block(hall.minX - 0.2, 0, (a + b) / 2, 0.2, HIGH, (b - a) / 2);

  const place = { lamps, slope: false };
  const at = new Vector3();
  const pulled = [0, 0, 0];
  let reach = REACH[0];
  let turn = 0; // which colour of the rainbow goes by, once it is all done
  let party = 0;
  let begun = 0;
  const end = (y = 0) => at.set(BELT.x, BELT.y + y, BELT.to);
  const tell = () => (line.order ? `Wanted: ${line.order.name}.${line.misses ? ` That is ${line.order.parts.map((n, i) => (n ? `${n} ${BASES[i]}` : '')).filter(Boolean).join(' and ')}.` : ''}` : '');

  return {
    group, line, place, solids,

    find(me, spot) {
      let best = Infinity;
      for (const [what, s] of Object.entries(SPOTS)) {
        const [x, y, z] = s.at;
        const far = Math.hypot(me.x - x + 0.45, me.z - z);
        if ((what === 'start') === line.on || far > s.reach || far > best) continue;
        best = far;
        Object.assign(spot, { what, x, z, reach: s.reach + 0.6, label: s.label });
        spot.mark.set(x - 0.1, y + (what === 'start' ? 0.1 : 0.62), z);
      }
    },

    use(what) {
      if (what === 'start') {
        line.start();
        sound.strike('thunk', at.set(...START), 0.8, 1.2);
        return `The belt runs. An empty jar comes along. ${tell()}`;
      }
      const i = Number(what.slice(4));
      pulled[i] = 1;
      sound.strike('clunk', at.set(...PULLS[i]), 0.6, 1.25);
      const result = line.drop(i);
      const inside = result === 'in';
      const colour = TINTS[BASES[i]];
      powder.burst(at.set(BELT.x, 1.66, SPOUTS[i]), colour, inside ? 26 : 34, { size: 0.16, lasts: inside ? 0.55 : 0.9, force: inside ? 0.12 : 0.35, spread: 0.05, push: { x: 0, y: -2.6, z: 0 } });
      if (!inside) powder.burst(at.set(BELT.x, BELT.y + 0.1, SPOUTS[i]), colour, 30, { size: 0.4, lasts: 1.6, force: 0.9, spread: 0.12 });
      return inside ? `${BASES[i]} falls into the jar. It is ${mixed(line.parts) === 'mud' ? 'mud' : mixed(line.parts)} now.` : `${BASES[i]} falls beside the jar.`;
    },

    /** The light around the thing that needs the visitor. Returns where Pofi waits. */
    guide(lost, t) {
      const i = line.hint();
      const s = !line.on ? SPOTS.start : lost && i >= 0 ? SPOTS[`pull${i}`] : null;
      const g = surfaces.guide.value;
      if (s) { g.x = s.at[0]; g.y = s.at[2]; }
      g.z += ((s && lost ? 1.2 + Math.sin(t * 2.6) * 0.7 : 0) - g.z) * 0.06;
      return s ? { x: s.at[0] - 0.75, z: s.at[2] + 0.95 } : null;
    },

    /** How the air is up here. k: how much of it there is already, on the way up. */
    air(k, fog, renderer) {
      at.set(1, 1, 1);
      surfaces.day.value.lerp(at, k);
      fog.color.lerp(AIR, k);
      fog.near = lerp(fog.near, 14, k);
      fog.far = lerp(fog.far, 60, k);
      renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, 0.95, k);
    },

    /** here: the visitor is up here. Returns what to say, or null. */
    update(dt, t, { inside, calm }) {
      if (!inside) { sound.drone('belt', at.set(BELT.x, 1, 0), 0, 50); return null; }
      const before = line.at;
      const parts3 = line.parts;
      const news = line.update(dt);
      let words = null;
      if (line.on) begun = damp(begun, 1, 1.5, dt);
      if (line.on) rubber.offset.y = (rubber.offset.y + ((line.at >= before ? line.at - before : dt * 0.8) / 0.45)) % 1;
      if (news) {
        // Off the belt: onto the shelf, or into the bin
        const good = news === 'good' || news === 'done';
        gone.k = 0;
        gone.good = good;
        gone.reset();
        gone.show(mixed(parts3), parts3.reduce((a, b) => a + b));
        gone.lid.visible = good;
        gone.to = good ? [SHELF[0] + (line.made - 1) * 0.7, SHELF[1], SHELF[2]] : [BELT.x + 1.3, 0.75, BELT.to + 0.35];
        gone.slot = line.made - 1;
        sound.strike(good ? 'bell' : 'clunk', end(), good ? 0.9 : 0.6, good ? 1 : 0.7);
        if (good) {
          powder.burst(end(0.5), HUES[ORDERS[line.made - 1].name], 60, { size: 0.5, lasts: 2.4, force: 1.6, push: { x: 0, y: 1.2, z: 0 } });
          words = news === 'done' ? 'Five jars stand on the shelf, and the whole hall has its colour back. The line runs by itself now, in every colour there is.' : `The right colour. It goes onto the shelf, and a part of the hall has its colour back. ${tell()}`;
        } else words = `${news === 'empty' ? 'The jar was empty.' : 'Not the right colour.'} Another one comes. ${tell()}`;
        if (news === 'done') party = 5;
      }
      if (line.at < before && line.done) turn += 1;
      here.jar.visible = line.on;
      here.jar.position.set(BELT.x, BELT.y + 0.01 + (line.on && !calm ? Math.sin(t * 23) * 0.0015 : 0), BELT.from + line.at);
      if (line.at < before) here.reset();
      if (line.done) here.show(RAINBOW[turn % 7], 3 * smoothstep(line.at, SPOUTS[0] - BELT.from - 0.2, SPOUTS[2] - BELT.from), dt);
      else here.show(mixed(line.parts), line.parts.reduce((a, b) => a + b), dt);
      here.lid.visible = false;

      gone.k = Math.min(1, gone.k + dt / 1.1);
      gone.jar.visible = gone.k < 1;
      if (gone.to && gone.k < 1) {
        const k = gone.k * gone.k * (3 - 2 * gone.k);
        gone.jar.position.set(lerp(BELT.x, gone.to[0], k), lerp(BELT.y, gone.to[1], k) + Math.sin(k * Math.PI) * (gone.good ? 0.9 : 0.35), lerp(BELT.to, gone.to[2], k));
        gone.jar.rotation.z = gone.good ? 0 : -k * 2.2;
      } else if (gone.to) {
        if (gone.good) ready[gone.slot].jar.visible = true;
        else powder.burst(at.set(...gone.to).setY(1.05), '#8d8478', 16, { size: 0.4, lasts: 1.4, force: 0.6 });
        gone.to = null;
      }

      // Colour comes back with every right jar
      const goal = REACH[line.made];
      reach = calm && reach < goal ? goal : Math.min(goal, reach + dt * 5);
      wave.reach(line.done && reach >= goal ? 1e4 : reach);
      if (party > 0) {
        party -= dt;
        for (const [i, z] of SPOUTS.entries()) powder.burst(at.set(BELT.x + (Math.random() - 0.5) * 2, 4.9, z), HUES[RAINBOW[(i * 2 + Math.floor(t * 3)) % 7]], Math.ceil(dt * 40), { size: 0.8, lasts: 3, force: 1.8, spread: 0.5, push: { x: 0, y: 1, z: 0 } });
      }

      // What is wanted
      const show = line.misses > 0;
      const want = line.order ? line.order.parts.flatMap((n, i) => Array(n).fill(BASES[i])) : [];
      for (const { face, pips } of signs) {
        tone.set(line.done ? HUES[RAINBOW[Math.floor(t / 1.2) % 7]] : line.order ? HUES[line.order.name] : '#000').multiplyScalar(1.15 * begun + 0.02);
        face.color.lerp(tone, 1 - Math.exp(-dt * 5));
        pips.forEach(({ ring, m }, i) => {
          ring.visible = show && i < want.length;
          if (!ring.visible) return;
          ring.position.x = (i - (want.length - 1) / 2) * 0.34;
          m.color.set(HUES[want[i]]);
        });
      }
      parts.start.rotation.x = damp(parts.start.rotation.x, line.on ? 2.4 : 0, 7, dt);
      PULLS.forEach((_, i) => {
        pulled[i] = Math.max(0, pulled[i] - dt * 2.2);
        parts[`pull${i}`].rotation.z = Math.sin(clamp(pulled[i], 0, 1) * Math.PI) * 0.95;
      });
      sound.drone('belt', at.set(BELT.x, 1, BELT.from + line.at), begun * 0.05, 52);
      return words;
    },
    dispose() { owned.forEach((x) => x.dispose()); },
  };
}
