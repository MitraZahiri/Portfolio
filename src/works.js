import {
  AdditiveBlending, CanvasTexture, Color, CylinderGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Plane, PlaneGeometry, RepeatWrapping, SphereGeometry, Sprite,
  SpriteMaterial, Vector3,
} from 'three';
import { createBenches } from './benches.js';
import { createCloth, EMPTY, KEPT, LONG, WIDE } from './cloth.js';
import { createEasel } from './easel.js';
import { LIFT, WORKS } from './layout.js';
import { play, PLAYERS, STEP } from './music.js';
import { code } from './oled.js';
import { PICTURES, showPicture } from './pictures.js';
import { createRiddle, PIECES } from './riddle.js';
import { drawPiece, drawProgram, PROGRAMS } from './screens.js';
import { drawStroke } from './stroke.js';
import TINTS from './tints.json' with { type: 'json' };

const { damp, lerp, smoothstep } = MathUtils;
const { belt: BELT, start: START, stations: STATIONS, stop: STOP, hall, high: HIGH } = WORKS;
const RAINBOW = ['red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet'].map((name) => TINTS[name]);
const AIR = new Color('#2a2a2c');
const BRIGHT = new Color(1.5, 1.46, 1.4); // cloth under the lamps
const ABOVE = 0.012; // the cloth over the belt
const OVER = { from: new Vector3(STOP, BELT.y + 2.62, BELT.z - 0.95), to: new Vector3(STOP, BELT.y, BELT.z - 0.27) };
const NEAR = { python: 0.95, js: 0.95, cpp: 0.95, scope: 0.8, meter: 0.5, me: 1.6, ship: 1.5 }; // how near the camera goes to a screen
const { door: DOOR, den: DEN, me: ME, panels: PANELS } = WORKS;
const CODED = ['me', 'ship']; // stations that show what a picture is made of
const SHOW = ['face2', 'ship', 'me', 'balcony', 'face1', 'face3']; // on the computers
const DREAM = 7; // seconds for a program, and as many for a picture
const NAMES = { python: 'the Python program', js: 'the JavaScript program', cpp: 'the C++ program' };

/**
 * The great hall over the lift: two lines with the way between them. One carries a cloth with an empty
 * piece for the visitor, the other what was drawn before. Around them computers, instruments and measuring
 * things, three puzzles, and a door to a small room full of pictures made of code. The rules are in cloth.js,
 * riddle.js, puzzles.js, memory.js and music.js, the shapes and the light come from tools/blender/works.py.
 */
export function createWorks(model, { surfaces, wave, powder, sound, solid, boxes, cloth: painted, kept: linen, memory, world }) {
  const group = new Group();
  const line = createCloth({ ...BELT, stop: STOP });
  const riddle = createRiddle();
  const benches = createBenches({ surfaces, wave, powder, sound });
  const easel = createEasel(world, line, { x: STOP, y: BELT.y + ABOVE, z: BELT.z });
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
      const free = ['walls', 'start', 'seal'].includes(part.name);
      const key = name + free;
      if (!made.has(key)) made.set(key, surfaces.make(name, 'points', free ? wave.free : wave.mild));
      mesh.material = made.get(key);
    });
  }
  group.visible = false;
  group.add(easel.sheet, easel.ring, benches.group);
  const add = (geometry, material, [x, y, z], parent = group) => {
    const mesh = new Mesh(own(geometry), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const sheet = (w, h) => {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [w, h];
    const map = own(new CanvasTexture(canvas));
    map.colorSpace = 'srgb';
    map.anisotropy = 8;
    return { pen: canvas.getContext('2d'), map, w, h };
  };

  // --- lamps
  const round = sheet(64, 64);
  {
    const g = round.pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.22, 'rgb(255 255 255 / 0.38)');
    g.addColorStop(1, 'rgb(255 255 255 / 0)');
    round.pen.fillStyle = g;
    round.pen.fillRect(0, 0, 64, 64);
  }
  const bulb = own(new MeshBasicMaterial({ color: new Color(7, 4.8, 2.6) }));
  const ball = own(new SphereGeometry(0.1, 18, 12));
  const glow = own(new SpriteMaterial({ map: round.map, color: '#fff', blending: AdditiveBlending, depthWrite: false, fog: false }));
  const WARM = new Color('#ffc98a').multiplyScalar(0.6);
  glow.color.copy(WARM);
  for (const [x, y, z] of WORKS.lamps) {
    const b = new Mesh(ball, bulb);
    b.position.set(x, y + 0.04, z);
    const s = new Sprite(glow);
    s.position.set(x, y, z);
    s.scale.setScalar(2.1);
    group.add(b, s);
  }
  const lamps = WORKS.lamps.map(([x, y, z]) => ({ x, y, z, power: 1 }));
  { // and one in the small room
    const [x, y, z] = [(DEN.minX + DEN.maxX) / 2, DEN.high - 0.66, (DEN.minZ + DEN.maxZ) / 2];
    const b = new Mesh(ball, bulb);
    b.position.set(x, y, z);
    group.add(b);
    lamps.push({ x, y, z, power: 1 });
  }

  // --- the belt, with a seam every 45 cm
  const rubber = sheet(128, 128);
  {
    const { pen, w: n } = rubber;
    pen.fillStyle = '#2b2927';
    pen.fillRect(0, 0, n, n);
    for (let i = 0; i < 900; i++) { pen.fillStyle = `rgb(${120 + Math.random() * 60} ${110 + Math.random() * 50} 100 / 0.08)`; pen.fillRect(Math.random() * n, Math.random() * n, 1, 1 + Math.random() * 3); }
    pen.fillStyle = '#57504a';
    pen.fillRect(0, 0, 5, n);
    pen.fillStyle = '#121110';
    pen.fillRect(5, 0, 4, n);
  }
  rubber.map.wrapS = rubber.map.wrapT = RepeatWrapping;
  const long = BELT.to - BELT.from;
  rubber.map.repeat.set(long / 0.45, 4);
  const lit = (map, more) => own(new MeshStandardMaterial({ map, roughness: 0.9, envMap: surfaces.environment, envMapIntensity: 0.5, ...more }));
  const black = lit(rubber.map);
  for (const z of [BELT.z, WORKS.other]) add(new PlaneGeometry(long, BELT.hw * 2 - 0.02).rotateX(-Math.PI / 2), black, [(BELT.from + BELT.to) / 2, BELT.y + 0.002, z]);

  // --- the cloth: its front goes ahead, and whoever stands on the way between the lines reads it from there
  const ends = [new Plane(new Vector3(1, 0, 0), -BELT.from), new Plane(new Vector3(-1, 0, 0), BELT.to)];
  painted.flipY = true;
  painted.anisotropy = 8;
  const cloth = add(new PlaneGeometry(LONG, WIDE).rotateX(-Math.PI / 2).rotateY(Math.PI), own(new MeshBasicMaterial({ map: painted, color: BRIGHT, fog: false, clippingPlanes: ends })), [0, BELT.y + ABOVE, BELT.z]);
  // The other one is turned round, because it lies on the other side of the way
  linen.flipY = true;
  linen.anisotropy = 8;
  const old = add(new PlaneGeometry(LONG, WIDE).rotateX(-Math.PI / 2), own(new MeshBasicMaterial({ map: linen, color: BRIGHT, fog: false, clippingPlanes: ends })), [0, BELT.y + ABOVE, WORKS.other]);
  const drawn = sheet(4096, Math.round((4096 * WIDE) / LONG));
  const layer = own(new MeshBasicMaterial({ map: drawn.map, color: BRIGHT, fog: false, transparent: true, depthWrite: false, clippingPlanes: ends, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  add(new PlaneGeometry(LONG, WIDE).rotateX(-Math.PI / 2), layer, [0, 0.003, 0], old).renderOrder = 1;
  let trip = 0;
  /** What was drawn here before, other pieces every time the cloth comes; what is still free says so. */
  function remember() {
    const { pen, w, h, map } = drawn;
    const k = w / LONG;
    pen.clearRect(0, 0, w, h);
    const drawings = memory.places(KEPT.at.length, trip++);
    KEPT.at.forEach((middle, i) => {
      // Read from the way it begins at the end of the cloth that comes last out of the machine
      const [x, y, pw, ph] = [(LONG - KEPT.at[KEPT.at.length - 1 - i] - KEPT.w / 2) * k, ((WIDE - KEPT.h) / 2) * k, KEPT.w * k, KEPT.h * k];
      pen.save();
      pen.translate(x, y);
      if (drawings[i]) {
        pen.beginPath();
        pen.rect(16, 16, pw - 32, ph - 32);
        pen.clip();
        for (const stroke of drawings[i]) drawStroke(pen, stroke, pw, ph);
      } else {
        pen.fillStyle = 'rgb(94 78 58 / 0.6)';
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        ['still free', 'henüz boş', 'هنوز خالی'].forEach((text, n) => { pen.font = `italic 600 ${n === 2 ? 58 : 48}px Georgia, serif`; pen.fillText(text, pw / 2, ph / 2 + (n - 1) * 76); });
      }
      pen.restore();
    });
    map.needsUpdate = true;
  }
  remember();
  easel.sheet.material.clippingPlanes = ends;
  easel.sheet.material.color.copy(BRIGHT);
  easel.sheet.material.fog = false;

  // --- the picture that hangs in the hall afterwards
  const [hx, hy, hz, hw, hh] = WORKS.banner;
  const flag = sheet(1200, 1040);
  const banner = add(new PlaneGeometry(hw, (hw * 1040) / 1200).translate(0, (-hw * 1040) / 2400, 0).rotateY(Math.PI), own(new MeshBasicMaterial({ map: flag.map, color: BRIGHT, fog: false })), [hx, hy + hh / 2, hz]);
  banner.visible = false;
  const rod = add(new CylinderGeometry(0.035, 0.035, hw + 0.4, 12).rotateZ(Math.PI / 2), own(new MeshBasicMaterial({ color: '#7a4a26' })), [hx, hy + hh / 2, hz - 0.01]);
  rod.visible = false;
  let hung = 0;
  function hang() {
    const { pen, w, map } = flag;
    pen.fillStyle = '#ebe2cf';
    pen.fillRect(0, 0, w, 1040);
    for (const stroke of memory.drawings[0]) drawStroke(pen, stroke, w, 900);
    RAINBOW.forEach((c, i) => { pen.fillStyle = c; pen.fillRect((i * w) / 7, 900, w / 7 + 1, 12); });
    pen.fillStyle = '#2a2320';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = '700 52px Georgia, serif';
    pen.fillText('Everybody wins   ·   Herkes kazandı   ·   همه برنده‌اند', w / 2, 978, w * 0.94);
    map.needsUpdate = true;
    banner.visible = rod.visible = true;
    hung = 0;
  }

  if (memory.drawings.length) hang(); // from the last visit

  // --- pictures that are made of code, in their frames and over the door
  const frames = [['me', ME[0], ME[1], ME[2] + 0.004, 's', ME[3], ME[3] * 1.2, '#ffdf8a'], ...PANELS.map(([name, x, y, z, side], i) => [name, x, y, z, side, 1.05, 1.4, ['#ff9d8a', '#8fd0ff', '#ffd257', '#d8a0ff', '#ffb070', '#8be39a'][i]])].map(([name, x, y, z, side, wide, tall, ink]) => {
    const { w, h } = PICTURES[name];
    const s = sheet(w * 6, h * 6);
    const mesh = add(new PlaneGeometry(wide, tall).rotateY({ s: 0, n: Math.PI, w: -Math.PI / 2 }[side]), own(new MeshBasicMaterial({ map: s.map, color: new Color(1.25, 1.25, 1.25) })), [x, y, z]);
    return { name, ink, mesh, ...s };
  });
  /** As dots of light, or written with the bytes it is made of. */
  function develop({ name, ink, pen, w, h, map }, bytes) {
    pen.globalCompositeOperation = 'source-over';
    pen.fillStyle = '#080b0d';
    pen.fillRect(0, 0, w, h);
    if (bytes) {
      pen.fillStyle = '#fff';
      pen.font = '700 11px Consolas, ui-monospace, monospace';
      pen.textBaseline = 'top';
      pen.textAlign = 'left';
      const rows = code(PICTURES[name], Math.floor(w / pen.measureText('0').width));
      for (let y = 0; y * 10 < h; y++) pen.fillText(rows[y % rows.length], 0, y * 10);
      // Bright where there is light, dim where there is none
      const light = document.createElement('canvas');
      [light.width, light.height] = [w, h];
      const p = light.getContext('2d');
      p.fillStyle = '#26343b';
      p.fillRect(0, 0, w, h);
      showPicture(p, name, 0, 0, w, h, ink);
      pen.globalCompositeOperation = 'multiply';
      pen.drawImage(light, 0, 0);
    } else showPicture(pen, name, 0, 0, w, h, ink);
    pen.globalCompositeOperation = 'source-over';
    map.needsUpdate = true;
  }
  frames.forEach((f) => develop(f, false));
  let bared = null; // the picture whose code can be seen
  function bare(what) {
    if (what === bared) return;
    const touched = (f) => (f.name === 'me') === (what === 'me') || (f.name === 'me') === (bared === 'me');
    const was = bared;
    bared = what;
    for (const f of frames) if (what ? touched(f) : (f.name === 'me') === (was === 'me')) develop(f, Boolean(what) && (f.name === 'me') === (what === 'me'));
  }

  const [above, across, up] = DOOR.screen;
  const lintel = sheet(1152, 384);
  const over = add(new PlaneGeometry(across, up).rotateY(-Math.PI / 2), own(new MeshBasicMaterial({ map: lintel.map, color: new Color(1.4, 1.4, 1.4) })), [hall.maxX - 0.068, above, DOOR.z]);
  over.name = 'lintel';
  /** The three pieces as they are read now, from left to right. */
  function drawLintel() {
    const { pen, w, h, map } = lintel;
    pen.fillStyle = '#080b0d';
    pen.fillRect(0, 0, w, h);
    PIECES.forEach((p, i) => {
      const reading = riddle.reading(p);
      showPicture(pen, `word${i + 1}`, (i * w) / 3, 0, w / 3, h, reading === 'right' ? '#ffdf8a' : '#e0694f', reading);
      if (riddle.whole) return;
      pen.fillStyle = reading === 'right' ? '#ffdf8a' : '#e0694f';
      pen.fillRect((i * w) / 3 + 20, h - 10, w / 3 - 40, 4);
    });
    map.needsUpdate = true;
  }
  drawLintel();
  let lift = 0; // how far the door is up

  // --- screens and dials
  const glass = (w, h, wide, tall, [x, y, z], side) => {
    const s = sheet(w, h);
    const m = own(new MeshBasicMaterial({ map: s.map }));
    add(new PlaneGeometry(wide, tall).rotateY(side < 0 ? Math.PI : 0), m, [x, y, z]);
    return s;
  };
  const computers = Object.keys(PROGRAMS).map((what) => {
    const { at: [x, y, z] } = STATIONS[what];
    return { what, ran: null, drawn: -1, ...glass(480, 360, 0.53, 0.4, [x, y, z + 0.035], -1) };
  });
  const [ox, oy, oz] = STATIONS.scope.at;
  const tube = glass(360, 300, 0.34, 0.283, [ox - 0.1, oy + 0.02, oz - 0.006], 1);
  const [vx, vy, vz] = STATIONS.meter.at;
  const dial = glass(256, 150, 0.19, 0.111, [vx, vy + 0.05, vz + 0.004], 1);
  const signal = new Float32Array(1024);

  // --- for the camera
  const solids = boxes.filter((b) => b.height).map(solid);
  const block = (x, y, z, w, height, d) => solids.push(solid({ x, z, hw: w, hd: d, height, gap: y }));
  const [cx, cz, w, d] = [(hall.minX + hall.maxX) / 2, (hall.minZ + hall.maxZ) / 2, (hall.maxX - hall.minX) / 2, (hall.maxZ - hall.minZ) / 2];
  const shaft = [LIFT.z - LIFT.side, LIFT.z + LIFT.side];
  block(cx, HIGH - 0.3, cz, w + 1, 1, d + 1);
  block(cx, 0, hall.minZ - 0.5, w + 1, HIGH, 0.5);
  block(cx, 0, hall.maxZ + 0.5, w + 1, HIGH, 0.5);
  const [g0, g1] = [DOOR.z - DOOR.hw, DOOR.z + DOOR.hw];
  for (const [a, b] of [[hall.minZ - 1, g0], [g1, hall.maxZ + 1]]) block(hall.maxX + 0.2, 0, (a + b) / 2, 0.2, HIGH, (b - a) / 2);
  block(hall.maxX + 0.2, DOOR.high, DOOR.z, 0.2, HIGH - DOOR.high, DOOR.hw);
  block(hall.maxX + 0.2, 0, DOOR.z, 0.2, DOOR.high, DOOR.hw);
  const shut = solids.at(-1);
  { // the small room
    const [mx, mz, w2, d2] = [(DEN.minX + DEN.maxX) / 2, (DEN.minZ + DEN.maxZ) / 2, (DEN.maxX - DEN.minX) / 2, (DEN.maxZ - DEN.minZ) / 2];
    block(mx, DEN.high - 0.12, mz, w2 + 0.4, 0.5, d2 + 0.4);
    block(DEN.maxX + 0.2, 0, mz, 0.3, DEN.high, d2 + 0.4);
    for (const s of [-1, 1]) block(mx, 0, mz + s * (d2 + 0.2), w2 + 0.4, DEN.high, 0.3);
  }
  for (const [a, b] of [[hall.minZ - 1, shaft[0]], [shaft[1], hall.maxZ + 1]]) block(hall.minX - 0.2, 0, (a + b) / 2, 0.2, HIGH, (b - a) / 2);

  const place = { lamps, slope: false };
  const at = new Vector3();
  const spotAt = (what) => at.set(...STATIONS[what].at);
  const playing = new Set();
  let reach = -2;
  let step = 0;
  let ahead = 0; // seconds until the next step of the music
  let pulse = 0;
  let loud = 0;
  let pressed = 0;
  let party = 0;
  let scope = false;
  let volts = 0;
  let measured = false;
  let stars = 0;
  let bow = 0;
  let ticked = -1;
  let together = false;
  let look = 0; // seconds of a close look that are left
  let puzzle = null; // the one somebody bends over
  let glad = false;

  function label(what) {
    if (PROGRAMS[what]) return riddle.reading(what) === 'right' ? `Press E to run ${NAMES[what]}` : 'Press E to read the code another way';
    if (CODED.includes(what)) return 'Press E to see what this picture is made of';
    if (what === 'scope') return `Press E to turn the oscilloscope ${scope ? 'off' : 'on'}`;
    if (what === 'meter') return 'Press E to measure the electricity';
    return `Press E to ${playing.has(what) ? 'stop' : 'play'} the ${what}`;
  }

  function drawScope(t) {
    const { pen, w: a, h: b, map } = tube;
    pen.fillStyle = '#04120c';
    pen.fillRect(0, 0, a, b);
    pen.strokeStyle = scope ? 'rgb(90 200 140 / 0.28)' : 'rgb(90 200 140 / 0.1)';
    pen.lineWidth = 1.5;
    pen.beginPath();
    for (let i = 1; i < 10; i++) { pen.moveTo((i * a) / 10, 0); pen.lineTo((i * a) / 10, b); }
    for (let i = 1; i < 8; i++) { pen.moveTo(0, (i * b) / 8); pen.lineTo(a, (i * b) / 8); }
    pen.stroke();
    if (scope) {
      const heard = sound.wave(signal);
      for (const [wide, ink] of [[9, 'rgb(80 255 160 / 0.25)'], [3, '#b6ffd6']]) {
        pen.lineWidth = wide;
        pen.strokeStyle = ink;
        pen.beginPath();
        for (let i = 0; i <= 180; i++) {
          // Without a sound it shows the mains, as every oscilloscope does
          const v = heard && loud > 0.004 ? signal[i * 5] * 2.4 : Math.sin(i * 0.105 + t * 5) * 0.42;
          pen.lineTo((i / 180) * a, b / 2 - Math.max(-0.95, Math.min(0.95, v)) * b * 0.46);
        }
        pen.stroke();
      }
    }
    map.needsUpdate = true;
  }
  function drawDial() {
    const { pen, w: a, h: b, map } = dial;
    pen.fillStyle = '#f1ead8';
    pen.fillRect(0, 0, a, b);
    pen.strokeStyle = pen.fillStyle = '#26211d';
    pen.textAlign = 'center';
    pen.font = '700 19px Georgia, serif';
    const turn = (k) => -Math.PI * (0.86 - 0.72 * k);
    for (let i = 0; i <= 25; i++) {
      const q = turn(i / 25);
      const l = i % 5 ? 8 : 15;
      pen.lineWidth = i % 5 ? 1.5 : 3;
      pen.beginPath();
      pen.moveTo(a / 2 + Math.cos(q) * 118, b + 6 + Math.sin(q) * 118);
      pen.lineTo(a / 2 + Math.cos(q) * (118 - l), b + 6 + Math.sin(q) * (118 - l));
      pen.stroke();
      if (i % 5 === 0) pen.fillText(i * 10, a / 2 + Math.cos(q) * 88, b + 12 + Math.sin(q) * 88);
    }
    pen.fillText('V ~', a / 2, b - 18);
    const q = turn(volts);
    pen.strokeStyle = '#b3170f';
    pen.lineWidth = 4;
    pen.beginPath();
    pen.moveTo(a / 2, b + 6);
    pen.lineTo(a / 2 + Math.cos(q) * 112, b + 6 + Math.sin(q) * 112);
    pen.stroke();
    map.needsUpdate = true;
  }
  drawDial();
  drawScope(0);

  return {
    group, line, place, solids, easel, playing, riddle,
    /** Something went well: Pofi is glad about it. Asked once. */
    get glad() { const was = glad; glad = false; return was; },
    /** The door is up. */
    get opened() { return riddle.open; },
    /** The code of a picture can be seen. */
    get bared() { return bared !== null; },
    /** Who wrote the line? Returns what to say. */
    answer(poet) {
      if (riddle.answer(poet)) {
        shut.position.y = -60;
        shut.updateMatrixWorld();
        glad = true;
        party = 4;
        look = 3.4;
        sound.strike('thunk', at.set(hall.maxX, 1.5, DOOR.z), 0.9, 0.7);
        [392, 523, 659, 784].forEach((freq, i) => sound.tone(at, { type: 'triangle', freq, lasts: 1.2, volume: 0.14, when: 0.14 * i }));
        return 'Rumi. When I saw you, what could not be came to be. The door goes up.';
      }
      sound.strike('clunk', at.set(hall.maxX, 1.5, DOOR.z), 0.4, 0.8);
      return 'No, it is not that one. The same line hangs in a frame, somewhere in this hall.';
    },
    get painting() { return line.stage === 'painting'; },
    /** Something with a screen or a dial is worth a close look. */
    get looking() { return look > 0; },
    leave() { look = 0; puzzle = null; },
    /** The puzzle somebody bends over, for the page; null if there is none. */
    get puzzle() { return look > 0 && puzzle ? benches.view(puzzle) : null; },
    /** What can be clicked there. */
    get hits() { return benches.hits(puzzle); },
    /** Does something at the puzzle. Returns what to say. */
    solve(id) {
      const { says, won } = benches.act(puzzle, id);
      if (!won) return says;
      glad = true;
      party = 3;
      return benches.won === benches.names.length ? `${says} That was the last of the three puzzles.` : says;
    },
    /** Where the camera hangs while somebody paints or looks closely, and where it looks. */
    view: { from: OVER.from.clone(), to: OVER.to.clone() },

    find(me, spot) {
      spot.label = '';
      if (line.stage === 'painting') return;
      const close = look > 0; // then only a computer that still reads its code in a wrong way wants another E
      const take = (what, [x, y, z], reachOf, text) => { Object.assign(spot, { what, x, z, reach: reachOf, label: text }); spot.mark.set(x, y, z); };
      let best = Infinity;
      for (const [what, s] of Object.entries(STATIONS)) {
        const [x, y, z] = s.at;
        const far = Math.hypot(me.x - x, me.z - z - s.side * 0.7);
        if (far > 1.05 || far > best) continue;
        best = far;
        if (close && !(PIECES.includes(what) && riddle.reading(what) !== 'right')) continue;
        take(what, close ? [x, y - 0.4, z + s.side * 0.3] : [x, y + (what === 'setar' ? 0.1 : -0.02), z + s.side * 0.12], 2.6, label(what));
      }
      if (close || best < Infinity) return;
      const found = benches.near(me);
      if (found) { const { at: [x, y, z], side } = WORKS.puzzles[found]; take(found, [x, y, z + side * 0.2], 2.6, benches.label(found)); return; }
      if (line.stage === 'still' && Math.hypot(me.x - START[0], me.z - START[2]) < 1.8) take('start', START, 2.4, 'Press E to start the line');
      // From both sides, all along the empty piece
      const off = Math.abs(me.z - BELT.z);
      if (line.stage === 'here' && Math.abs(me.x - STOP) < 1.9 && off < 2.4) { take('cloth', [STOP, BELT.y + 0.25, BELT.z + Math.sign(me.z - BELT.z) * 0.5], 4, 'Press E to paint on the cloth'); return; }
      if (!riddle.open && Math.hypot(me.x - hall.maxX + 0.9, me.z - DOOR.z) < 1.5) take('door', [hall.maxX - 0.1, 1.35, DOOR.z], 2.4, riddle.whole ? 'Press E to answer the door' : 'Press E to look at the door');
    },

    /** Returns what to say. */
    use(what) {
      puzzle = null;
      if (WORKS.puzzles[what]) { puzzle = what; look = 3600; return benches.look(what, this.view); }
      if (NEAR[what]) {
        const { at: [x, y, z], side } = STATIONS[what];
        this.view.from.set(x + 0.12, y + 0.1, z + side * NEAR[what]);
        this.view.to.set(x - (what === 'scope' ? 0.02 : 0), y, z);
        look = CODED.includes(what) ? 14 : 4;
      }
      if (what === 'cloth') { this.view.from.copy(OVER.from); this.view.to.copy(OVER.to); }
      if (what === 'start') {
        line.start();
        pressed = 1;
        sound.strike('thunk', at.set(...START), 0.8, 1.2);
        return memory.places(1, 0).length ? 'Both lines run. One brings a white cloth with an empty piece, the other what was drawn here before.' : 'Both lines run. One brings a white cloth with an empty piece, the other a cloth that waits for memories.';
      }
      if (what === 'cloth') {
        line.sit();
        return 'This piece is still empty. It is yours. Draw with the mouse, or with the arrow keys and the space bar.';
      }
      if (what === 'door') {
        this.view.from.set(hall.maxX - 4.4, 2.5, DOOR.z);
        this.view.to.set(hall.maxX, 2.6, DOOR.z);
        look = riddle.whole ? 3600 : 5; // as long as the question is open
        sound.strike('clunk', at.set(hall.maxX, 1.3, DOOR.z), 0.4, 1.4);
        return riddle.whole ? 'The line is whole. The door asks: who wrote it?' : `The door is shut. On the screen over it a line of writing is in three pieces, and ${riddle.right ? `only ${riddle.right} of them can be read` : 'none of them can be read'}. Each computer in the hall has one, and reads its code in a wrong way.`;
      }
      if (CODED.includes(what)) {
        bare(what);
        sound.tone(spotAt(what), { type: 'square', freq: 660, lasts: 0.08, volume: 0.05 });
        return what === 'me' ? 'It is me, in 3840 bytes. I made the tool that turns pictures into code.' : 'Every picture in this room is C code: my painted stones, one bit for every dot of light.';
      }
      if (PROGRAMS[what] && riddle.reading(what) !== 'right') {
        const news = riddle.turn(what);
        drawLintel();
        const c = computers.find((x) => x.what === what);
        c.drawn = -1;
        sound.tone(spotAt(what), { type: 'square', freq: news === 'wrong' ? 330 : 880, lasts: 0.09, volume: 0.05 });
        if (news === 'wrong') return 'The same bytes, read another way. No, this is still noise.';
        glad = true;
        party = 2;
        if (what === 'cpp') stars = 6;
        if (what === 'python') bow = 2.2;
        return news === 'whole' ? 'That is it! The line is whole now. The screen over the door shows all of it, and the door has a question.' : `That is it: a piece of handwriting. ${riddle.right} of 3 on the screen over the door.`;
      }
      if (PROGRAMS[what]) {
        glad = what === 'js';
        const c = computers.find((x) => x.what === what);
        c.ran = 0;
        sound.tone(spotAt(what), { type: 'square', freq: 880, lasts: 0.08, volume: 0.05 });
        if (what === 'python') bow = 2.2;
        if (what === 'cpp') stars = 6;
        return PROGRAMS[what].says;
      }
      if (what === 'scope') {
        scope = !scope;
        sound.strike('clunk', spotAt(what), 0.3, 1.9);
        return scope ? 'A green line dances: this is what the hall sounds like.' : 'The oscilloscope is off.';
      }
      if (what === 'meter') {
        measured = !measured;
        sound.strike('clunk', spotAt(what), 0.2, 2.2);
        return measured ? 'The needle jumps to 220 volts. That is the electricity you made in the basement.' : 'The needle falls back to zero.';
      }
      if (playing.delete(what)) { together = false; return `The ${what} is quiet.`; }
      if (!playing.size) { step = 0; ahead = 0.05; }
      playing.add(what);
      if (playing.size === PLAYERS.length) { together = true; party = 3; return 'Setar, daf, tombak and gramophone: now they play together, and the lamps dance.'; }
      return `The ${what} plays. ${playing.size} of ${PLAYERS.length} play together.`;
    },

    /** Done painting. share: everybody may see it. Returns what to say. */
    finish(share = false) {
      if (!line.finish()) return 'The cloth waits. Nobody has to paint.';
      const stays = memory.keep(line.strokes);
      hang();
      party = 6;
      sound.strike('bell', at.set(STOP, 3, BELT.z), 0.9);
      [523, 659, 784, 1047].forEach((freq, i) => sound.tone(at, { type: 'triangle', freq, lasts: 1.1, volume: 0.14, when: 0.12 * i }));
      return `Your picture hangs on the wall now, and the other line will carry it. ${stays ? 'It is kept in this browser: it will be here when you come back.' : 'This browser keeps nothing, so it is only here today.'}${share ? ' It is on its way to Mitra too, who looks at it before everybody can see it.' : ''} Everybody wins.`;
    },

    /** The light around the thing that needs the visitor. Returns where Pofi waits. */
    guide(lost, t) {
      const next = riddle.hint();
      const s = { still: START, here: [STOP, 0, BELT.z - 0.6] }[line.made ? '' : line.stage] ?? (next === 'door' ? [hall.maxX - 0.8, 0, DOOR.z] : next ? STATIONS[next].at : benches.hint());
      const g = surfaces.guide.value;
      if (s) { g.x = s[0]; g.y = s[2]; }
      g.z += ((s && lost ? 1 + Math.sin(t * 2.6) * 0.6 : 0) - g.z) * 0.06;
      if (!s) return null;
      if (s[0] > 58) return { x: s[0] - 0.7, z: DOOR.z + 1.2 };
      if (s[2] < hall.minZ + 1) return { x: s[0] + 1.4, z: s[2] + 1.6 };
      return s[2] > 0 ? { x: s[0] + 1.3, z: s[2] - 1.3 } : { x: s[0] + 1.1, z: BELT.z - 2.3 };
    },

    /** How the air is up here. k: how much of it there is already, on the way up. */
    air(k, fog, renderer) {
      at.set(1, 1, 1);
      surfaces.day.value.lerp(at, k);
      fog.color.lerp(AIR, k);
      fog.near = lerp(fog.near, 24, k);
      fog.far = lerp(fog.far, 130, k);
      renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, 1.05, k);
    },

    /** inside: the visitor is up here, at `me`. Returns what to say, or null. */
    update(dt, t, { inside, calm, me }) {
      if (!inside) { sound.drone('belt', at.set(STOP, 1, BELT.z), 0, 50); return null; }
      look = Math.max(0, look - dt);
      if (!look) bare(null);
      if (riddle.open && lift < 1) {
        lift = calm ? 1 : Math.min(1, lift + dt / 2.6);
        const y = smoothstep(lift, 0, 1) * (DOOR.high - 0.08);
        parts.door.position.y = parts.seal.position.y = y;
      }
      benches.update(dt, t, { calm, me });
      const before = line.front;
      const news = line.update(dt);
      let words = null;
      if (news === 'here') {
        sound.strike('clunk', at.set(STOP, 1, BELT.z), 0.5);
        words = line.made ? 'The cloth is back, with a new empty piece.' : 'The line stops. In the middle of the cloth one piece is still empty.';
      }
      if (news === 'gone') { easel.clean(); remember(); }
      if (line.moving && line.front > before) rubber.map.offset.x = (rubber.map.offset.x - (line.front - before) / 0.45) % 1;
      cloth.visible = line.stage !== 'still';
      cloth.position.x = line.front - LONG / 2;
      old.visible = cloth.visible;
      old.position.x = cloth.position.x;
      easel.sheet.position.x = line.front - (EMPTY[0] + EMPTY[1]) / 2;
      easel.sheet.visible = cloth.visible && line.strokes.length > 0;
      easel.update(dt);
      sound.drone('belt', at.set(STOP, 1, BELT.z), line.moving ? 0.05 : 0, 52);
      pressed = Math.max(0, pressed - dt * 2.5);
      parts.start.position.z = START[2] + 0.028 * (line.stage === 'still' ? pressed : Math.max(pressed, 0.7));

      // The more is painted, the more of the hall has its colour back
      const goal = line.made ? 75 : line.share ? lerp(2.5, 24, line.share) : -2;
      if (goal > reach) reach = calm ? goal : Math.min(goal, reach + dt * (line.made ? 9 : 6));
      wave.reach(reach >= 75 ? 1e4 : reach);
      hung = calm ? 1 : Math.min(1, hung + dt / 1.8);
      if (banner.visible) banner.scale.y = Math.max(0.01, smoothstep(hung, 0, 1));
      if (party > 0) {
        party -= dt;
        for (let i = 0; i < 3; i++) powder.burst(at.set(me.x + (Math.random() - 0.5) * 9, 3.2 + Math.random() * 2, me.z + (Math.random() - 0.3) * 7), RAINBOW[Math.floor(Math.random() * 7)], Math.ceil(dt * 90), { size: 0.7, lasts: 2.8, force: 2.2, spread: 0.3, push: { x: 0, y: 0.3, z: 0 } });
      }

      // The music, a little ahead of the clock so that it never stumbles
      if (playing.size) {
        ahead -= dt;
        while (ahead < 0.14) {
          for (const who of playing) for (const note of play(who, step)) sound.tone(spotAt(who), { ...note, when: Math.max(0, ahead) });
          if (step % 6 === 0) pulse = 1;
          step += 1;
          ahead = Math.max(ahead, -0.05) + STEP;
        }
      }
      pulse = Math.max(0, pulse - dt * 1.9);
      const dance = together && !calm ? pulse : 0;
      if (together) glow.color.set(RAINBOW[Math.floor(step / 6) % 7]).lerp(WARM, 1 - dance * 0.75).multiplyScalar(1 + dance * 0.5);
      else glow.color.copy(WARM);
      if (playing.has('gramophone')) parts.record.rotation.y -= dt * 8.2;

      // Screens are drawn only for somebody who can read them
      for (const c of computers) if (c.ran !== null) { c.ran += dt; if (c.ran > 14) c.ran = null; }
      const tick = Math.floor(t * 15);
      if (tick !== ticked) {
        ticked = tick;
        for (const c of computers) {
          const [x, , z] = STATIONS[c.what].at;
          if (c.drawn >= 0 && Math.hypot(me.x - x, me.z - z) > 11) continue;
          c.drawn = tick;
          const n = PIECES.indexOf(c.what);
          const beat = Math.floor(t / DREAM);
          if (c.ran === null && riddle.reading(c.what) !== 'right') drawPiece(c.pen, c.w, c.h, { what: c.what, name: `word${n + 1}`, reading: riddle.reading(c.what), t: calm ? 0 : t, show: showPicture });
          else if (c.ran === null && !riddle.whole) drawPiece(c.pen, c.w, c.h, { what: c.what, name: `word${n + 1}`, reading: 'right', t: 0, show: showPicture });
          else if (c.ran === null && (beat + n) % 2) { // between two programs it shows a picture
            c.pen.fillStyle = '#07110f';
            c.pen.fillRect(0, 0, c.w, c.h);
            showPicture(c.pen, SHOW[(Math.floor((beat + n) / 2) + n * 2) % SHOW.length], 0, 8, c.w, c.h - 16, PROGRAMS[c.what].ink);
          } else drawProgram(c.pen, c.w, c.h, c.what, calm ? 1e3 : t, c.ran);
          c.map.needsUpdate = true;
        }
        if (scope && sound.wave(signal)) loud = damp(loud, signal.reduce((m, v) => Math.max(m, Math.abs(v)), 0), 9, 1 / 15);
        const close = Math.hypot(me.x - ox, me.z - oz) < 12;
        if (close) drawScope(calm ? 0 : t);
        const want = measured ? 0.88 + (calm ? 0 : Math.sin(t * 7) * 0.006) : 0;
        if (close && Math.abs(want - volts) > 0.001) { volts = damp(volts, want, 6, 1 / 15); drawDial(); }
      }
      if (stars > 0) { stars -= dt; const x = 49.8 + (Math.random() - 0.5) * 9; powder.burst(at.set(x, 4 + Math.random() * 2.2, -3 + Math.random() * 6), '#fff2b8', Math.random() < 0.5 ? 1 : 2, { size: 0.16, lasts: 3.2, force: 0.1 }); }
      if (bow > 0) {
        bow -= dt;
        const k = 1 - bow / 2.2;
        const q = Math.PI * k;
        const [x, , z] = STATIONS.python.at;
        RAINBOW.forEach((c, i) => powder.burst(at.set(x + Math.cos(q) * (2.4 - i * 0.13), 1.4 + Math.sin(q) * (2 - i * 0.13), z - 0.9), c, 2, { size: 0.16, lasts: 3.6, force: 0.05, spread: 0.03 }));
      }
      return words;
    },
    dispose() { easel.dispose(); benches.dispose(); painted.dispose(); linen.dispose(); owned.forEach((x) => x.dispose()); },
  };
}
