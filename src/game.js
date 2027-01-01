import {
  AgXToneMapping, BufferAttribute, BufferGeometry, Fog, Group, IcosahedronGeometry, MathUtils, Mesh, PCFShadowMap, PerspectiveCamera,
  Points, PointsMaterial, Quaternion, Raycaster, RepeatWrapping, Scene, Timer, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { createArrival, GATE } from './arrival.js';
import { createCellar } from './cellar.js';
import { forFingers, thisDevice } from './device.js';
import { createGarden } from './garden.js';
import { createTrack, nextStep, waitAt } from './guide.js';
import { createInput } from './input.js';
import { createJourney } from './journey.js';
import { ABOVE, ABOVE_OPEN, ALOFT, behindHouse, BOUNDS, CELLAR, DUCKED, GATEWAY, ground, HEDGES, HIDES, indoors, inGarden, inLift, JETS, LANDING, LIFT, onStair, OUTSIDE, RADIUS, RIDING, TALL, TRACK, TUBES, WORKS, YARD } from './layout.js';
import { open } from './lead.js';
import { loadModel } from './load.js';
import { createWays } from './maze.js';
import { createMemory, pack } from './memory.js';
import { clampDt, isUnder, move, pushCrate } from './motion.js';
import { createPlants } from './plants.js';
import { createPofi } from './pofi.js';
import { createBeams, createPowder } from './powder.js';
import { createRoom, LAMPS, MACHINE, PAINT } from './room.js';
import SERVICE from './service.json';
import { createService } from './service.js';
import { bearing, createSound, warmth } from './sound.js';
import { createSpirit } from './spirit.js';
import { COLORS, createState } from './state.js';
import { createSurfaces } from './surface.js';
import { createRunner, SHUTTER_TOP, shutterGap, steamAt, steamHits } from './tricks.js';
import { TOYS } from './play.js';
import { createToys } from './toys.js';
import { createVisitor } from './visitor.js';
import { createWave } from './wave.js';
import { createWorks } from './works.js';

const WALK = 2.35;
const RUN = 4.6;
const SNEAK = 1.4;
const LYING = ['orange', 'green', 'indigo', 'violet']; // loose already, but not easy to reach
const LOST_AFTER = 12; // seconds without progress before a light shows the way
const STUCK_AFTER = 5; // the same in the basement
const EVENING = 9.5; // seconds the lit factory is shown
const LOOK_FIRST = 3.2; // seconds with the rainbow in the room before the gate opens
/** The places Pofi leads to: the small door, and the corner of the lift where there is room for a dog. */
const HATCH = { x: CELLAR.stair.x, z: CELLAR.stair.wall - 1.5 };
const BESIDE = { x: HATCH.x + 1.05, z: HATCH.z + 0.2 };
const CORNER = { x: LIFT.x1 - 0.42, z: LIFT.z + LIFT.side - 0.32 };
const DOWNWARDS = createTrack([[HATCH.x, HATCH.z + 0.2], [HATCH.x, CELLAR.stair.foot + 0.9], [-7.3, -9.6], [-5.5, -7]]);
/** Where the visitor walks during the ride: how far along it, and z. The gate is wide enough when they get there. */
const PATH = [[0, 26], [0.55, 11.6], [0.68, 10.4], [1, 4.6]];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Where all visitors' drawings are kept, or null. */
const service = createService(SERVICE);

/** The browser may refuse to keep anything. */
const shelf = () => { try { return localStorage; } catch { return null; } };

/**
 * First the factory from outside, then in through the gate, then the room. When
 * the room is alive the gate opens. Whoever walks out sees the colour paint the whole
 * factory, and then hears somebody call from a maze behind it. Under the factory
 * there is a plant that gives all of it light again.
 */
export async function startGame(canvas, ui) {
  const device = thisDevice();
  // Without an alpha of its own: the soft edges of the grass would let the page shine through
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!context) throw new Error('No WebGL 2');
  // A phone takes the picture away when its memory is full
  canvas.addEventListener('webglcontextlost', () => { renderer.setAnimationLoop(null); ui.lost(); }, { once: true });
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.4;
  renderer.localClippingEnabled = true; // for the shutter
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.fog = new Fog('#23211f', 12, 46);
  const camera = new PerspectiveCamera(52, 1, 0.08, 520);
  const state = createState();
  const wave = createWave(MACHINE);
  const outer = createWave(MACHINE, { speed: 13, reach: 80, wide: 2.4, rich: 2 }); // the one that paints the factory from outside
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const timer = new Timer();
  timer.connect(document);
  const loading = loadModel('factory');
  const later = Promise.all([loadModel('garden'), loadModel('pofi')]);
  const dressing = loadModel('visitor');
  for (const x of [loading, later, dressing]) x.catch(() => {}); // they are awaited later, and fail there
  const [surfaces, building] = await Promise.all([createSurfaces(renderer, wave, device), loadModel('outside')]);
  const [outsideLight, skyPicture, treePicture, plants] = await Promise.all([
    surfaces.loadLight('outside.webp'), surfaces.loadLight('sky.webp', true), surfaces.loadLight('trees.webp', true), createPlants(surfaces, outer),
  ]);
  skyPicture.wrapS = treePicture.wrapS = RepeatWrapping;
  treePicture.repeat.set(2, -1); // twice around, and pictures are stored from the top
  treePicture.offset.y = 1;
  const powder = createPowder();
  scene.add(powder.points);

  // --- size and speed ---
  let quality = device.sharp;
  let { lush } = device; // how much grass there is
  plants.thin(lush);
  let slow = 0;
  let frames = -60; // the first second is always uneven
  let tired = false; // this machine was told that it has a hard time
  /** wide: 1 while the whole factory is shown. A phone held upright sees too little beside, so its view is wider. */
  function lens(wide) {
    const fov = 52 + (20 + 16 * wide) * MathUtils.smoothstep(1.1 - camera.aspect, 0, 0.6);
    if (Math.abs(fov - camera.fov) < 1e-3) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  function resize() {
    const w = innerWidth;
    const h = innerHeight;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(quality);
    renderer.setSize(w, h, false);
    powder.uniforms.uHeight.value = h * quality * 0.96;
  }
  function watchSpeed(raw) {
    if (++frames <= 0) return;
    slow += raw;
    if (frames < device.patience) return;
    // On a slow machine there is less grass first, and only then a coarser picture
    if (slow / frames > 0.0195 && lush > 0.45) plants.thin(lush -= 0.2);
    else if (slow / frames > 0.024 && quality > device.least) {
      quality = Math.max(device.least, quality - 0.25);
      resize();
    } else if (slow / frames > 0.04 && device.touch && !tired) { // nothing is left to take away, and it still stumbles
      tired = true;
      ui.tell('This is hard work for your phone. On a computer it runs better.');
    }
    slow = frames = 0;
  }
  addEventListener('resize', resize);
  resize();

  // --- the visitor stands in front of the gate, and walks in with the wheel ---
  const visitor = createVisitor(await dressing, surfaces, device.shadow);
  visitor.group.position.set(3.4, 0, PATH[0][1]);
  visitor.group.rotation.y = Math.PI;
  scene.add(visitor.group, visitor.stage);
  function stroll(dt, p) {
    const at = visitor.group.position;
    const i = Math.max(1, PATH.findIndex(([q]) => q >= p));
    const [[p0, z0], [p1, z1]] = [PATH[i - 1], PATH[i]];
    const z = z0 + ((z1 - z0) * (p - p0)) / (p1 - p0);
    const step = z - at.z;
    const pace = dt ? Math.min(Math.abs(step) / dt, 5) : 0;
    at.set(3.4 * Math.max(0, 1 - p / 0.5) ** 2, 0, z);
    const turn = (step > 0.004 ? 0 : Math.PI) - visitor.group.rotation.y; // whoever scrolls back walks back
    visitor.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 7));
    visitor.update(dt, pace, null);
  }

  // --- the way in ---
  const journey = createJourney(GATE);
  const arrival = createArrival(building, outsideLight, surfaces, outer, powder, { sky: skyPicture, trees: treePicture });
  scene.add(arrival.group, arrival.air);
  arrival.group.add(plants.group);
  const inner = []; // everything that waits behind the gate
  const sway = { x: 0, y: 0, toX: 0, toY: 0 };
  let arrived;
  const arriving = new Promise((done) => { arrived = done; });
  let hands = null; // what listens to the wheel and the keys during a ride
  function takeWheel() {
    hands = new AbortController();
    const { signal } = hands;
    addEventListener('wheel', (e) => {
      if (e.ctrlKey) return; // that is the browser's own zoom
      e.preventDefault();
      journey.wheel(e.deltaY, e.deltaMode);
    }, { signal, passive: false });
    addEventListener('keydown', (e) => {
      const way = { ArrowDown: 1, PageDown: 3, ArrowUp: -1, PageUp: -3, KeyW: 1, KeyS: -1 }[e.code];
      if (!way || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      journey.wheel(way * 100);
    }, { signal });
    let finger = null; // the one that pulls the visitor in
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') finger ??= { id: e.pointerId, y: e.clientY }; }, { signal });
    addEventListener('pointermove', (e) => {
      if (e.pointerId !== finger?.id) return;
      journey.swipe(finger.y - e.clientY);
      finger.y = e.clientY;
    }, { signal });
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (e.pointerId === finger?.id) finger = null; }, { signal });
    addEventListener('pointermove', (e) => { sway.toX = (e.clientX / innerWidth) * 2 - 1; sway.toY = (e.clientY / innerHeight) * 2 - 1; }, { signal });
    ui.enter.addEventListener('click', () => journey.glide(), { signal });
  }
  takeWheel();

  /** One frame of the way in. */
  function arrivalFrame(now) {
    timer.update(now);
    const raw = timer.getDelta();
    const dt = clampDt(raw);
    const t = timer.getElapsed();
    journey.update(dt);
    // Without motion there is no ride: one cut, from the yard into the room
    if (reduced.matches && journey.started && inner.length) journey.jump();
    const p = reduced.matches && !journey.done ? 0 : journey.at;
    const ease = reduced.matches ? 0 : 1 - Math.exp(-dt * 2.5);
    sway.x += (sway.toX - sway.x) * ease;
    sway.y += (sway.toY - sway.y) * ease;
    lens((1 - p) ** 2);
    arrival.update(dt, reduced.matches ? 0 : t, p, sway, camera, scene.fog, renderer, false);
    for (const x of inner) x.visible = p > GATE;
    arrival.group.visible = arrival.air.visible = !journey.done;
    stroll(dt, p);
    plants.update(reduced.matches ? 0 : t, camera);
    powder.update(t);
    ui.enter.classList.toggle('waiting', journey.waiting || (reduced.matches && journey.started && !inner.length));
    ui.enter.classList.toggle('gone', p > GATE + 0.12);
    renderer.render(scene, camera);
    if (raw < 0.25 && inner.length) watchSpeed(raw);
    if (journey.done) arrived();
  }
  await renderer.compileAsync(scene, camera);
  renderer.setAnimationLoop(arrivalFrame);
  ui.outside();

  const room = createRoom(await loading, surfaces, powder, wave);
  const [gardenModel, pofiModel] = await later;
  const garden = createGarden(gardenModel, surfaces, outer.mild);
  const pofi = createPofi(pofiModel, surfaces.environment);
  const ways = createWays(garden.home);
  const home = createWays(HATCH, 0.5); // out of the maze again
  const sound = createSound();
  const toys = createToys(surfaces.environment, sound);
  const spirit = createSpirit(pofiModel, surfaces.environment, garden.cages, garden.home, toys);
  garden.group.add(plants.garden, spirit.group);
  pofi.place(garden.home.x, garden.home.z, 0.11);
  pofi.group.visible = false;
  scene.add(garden.group, pofi.group, toys.group);
  const beams = createBeams(LAMPS);

  // Dust hanging in the light
  const dust = new BufferGeometry();
  const specks = new Float32Array(420 * 3);
  for (let i = 0; i < specks.length; i += 3) {
    specks[i] = Math.random() * 18 - 9;
    specks[i + 1] = Math.random() * 6;
    specks[i + 2] = Math.random() * 16 - 8;
  }
  dust.setAttribute('position', new BufferAttribute(specks, 3));
  const dustMaterial = new PointsMaterial({ color: '#fff', size: 0.014, transparent: true, opacity: 0.35, depthWrite: false });
  const dustCloud = new Points(dust, dustMaterial);

  // A clump of loose powder
  const orbGeometry = new IcosahedronGeometry(0.115, 9);
  {
    const p = orbGeometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) * 46, p.getY(i) * 46, p.getZ(i) * 46];
      const k = 1 + 0.05 * Math.sin(x + 2 * Math.sin(y)) + 0.04 * Math.sin(y * 1.7 + z) + 0.025 * Math.sin(z * 3.1 + x * 2);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    orbGeometry.computeVertexNormals();
  }
  const orbs = {};
  for (const name of COLORS) {
    orbs[name] = new Mesh(orbGeometry, room.pigment[name]);
    orbs[name].visible = LYING.includes(name);
    orbs[name].position.copy(room.exits[name]);
    orbs[name].castShadow = true;
    scene.add(orbs[name]);
  }

  const { gate } = room;
  gate.visible = false; // it would stand in the way; it is shut again once the visitor is in
  {
    const all = [room.group, beams.group, dustCloud];
    const hidden = new Group();
    hidden.add(...all);
    await renderer.compileAsync(hidden, camera, scene);
    // Handed to the graphics card one by one, behind the shut gate, so nothing stumbles when it opens
    const meshes = [];
    for (const x of all) x.traverse((m) => { if ((m.isMesh || m.isPoints) && m.visible) meshes.push(m); });
    for (const m of meshes) m.visible = false;
    scene.add(...all);
    for (const m of meshes) {
      m.visible = true;
      await new Promise(requestAnimationFrame);
    }
    inner.push(...all);
    slow = 0;
    frames = -60; // loading is no measure of speed
    journey.unlock();
  }
  await arriving;
  hands.abort();
  gate.visible = true;
  visitor.group.position.set(0, 0, 4.6);
  visitor.group.rotation.y = Math.PI;

  const playing = new AbortController(); // listens for toys, thumbs and puzzles
  const input = createInput(canvas, ui.action, ui.stick);
  ui.onThumbs(input.flip, playing.signal);
  const word = device.touch ? forFingers : (text) => text;
  const say = (text) => { ui.status.textContent = word(text); };
  const ray = new Raycaster();
  const finger = new Raycaster(); // the mouse, at a puzzle
  const mouse = new Vector2();
  const done = { red: 0, blue: 0 }; // progress of each hand action
  const head = new Vector3();
  const back = new Vector3();
  const point = new Vector3();
  let yaw = 0;
  let pitch = 0.24;
  let distance = 4;
  let quiet = 0;
  let walked = 0;
  let near = null;
  let announced = false;
  let trail = 0;
  let cloud = 0;
  let pushing = false;
  let ducked = false;
  let pace = WALK;
  let tall = 1.5; // where the camera looks: the head
  let lifted = Infinity; // seconds since the button of the shutter was pressed
  let gap = 0;
  let idle = 0; // seconds since the last pull on the chain
  let leak = 0;
  let wait = 0; // seconds until the gate opens
  let opened = false;
  let ajar = 0; // how far it is open, 0 to 1
  let beckon = 0; // seconds in which the camera turns to the gate
  let show = null; // 'out', 'look', 'back' while the factory is shown from the front
  let shown = 0; // how far the camera is over there, 0 to 1
  let rest = 0; // seconds to look at it
  let called = false;
  let bounds = BOUNDS;
  let nextWord = 0; // seconds until Pofi says something again
  let searching = 0; // seconds outside without finding Pofi
  let told = '';
  let gaze = 0; // how much the camera looks at Pofi instead of the visitor
  let gazing = 0; // seconds left of that
  let gazed = garden.home; // the cage it looks at
  let mist = 0; // between the hedges, until Pofi is found
  let cellar = null; // the basement, once it is loaded
  let below = false; // down there, or on the lower half of the stair
  let tour = 0; // seconds since the main switch in which the factory is shown in the evening
  let sunk = false; // the same for Pofi, who is always a little ahead
  let aloft = false; // up in the works
  let works = null; // the hall up there, once it is loaded
  let boarding = 0; // seconds in which the lift waits for Pofi
  let visited = false; // the works
  let stand = null; // where Pofi waits in the works
  let led = false; // all the way down to the compressor
  let plan = 0; // seconds until Pofi thinks again about the way
  let feast = null; // the last machine that was cheered
  let errand = null; // where Pofi waits, to show what needs the visitor
  let bent = 0; // how far the camera is over the cloth
  let steep = 0; // the camera leans with the stair
  const ahead = new Vector3();
  const feet = []; // who walks through the grass
  const walker = { heading: 0, speed: 0, boxes: room.boxes, bounds }; // whom Pofi runs ahead of
  const ears = new Vector3();
  const voice = new Vector3();
  const own = { place: new Vector3(), turn: new Quaternion() };
  const still = { x: 0, y: 0 };
  const used = new Set();
  const runner = createRunner(TRACK, HIDES);

  const belowWave = createWave(new Vector3(CELLAR.main[0], CELLAR.main[1] + CELLAR.floor, CELLAR.main[2]), { speed: 5.2, reach: 26 });
  let upstairs = room.boxes;
  const worksWave = createWave(new Vector3(WORKS.stop, 0.7, WORKS.belt.z));

  /** Fetched while the visitor is still looking for Pofi, and handed to the graphics card bit by bit. */
  async function prepareCellar() {
    const made = createCellar(await loadModel('cellar'), surfaces, belowWave, powder, sound, garden);
    await renderer.compileAsync(made.group, camera, scene);
    await renderer.compileAsync(made.hoist, camera, scene);
    scene.add(made.group, made.hoist, made.carried);
    cellar = made;
  }

  /** Fetched while the visitor goes down the stair. Until then the lift has nowhere to go. */
  async function prepareWorks() {
    const [model, cloth, kept, , others] = await Promise.all([loadModel('works'), surfaces.loadLight('cloth.webp', true), surfaces.loadLight('memory.webp', true), surfaces.hang(), service?.shown().catch(() => []) ?? []]);
    const made = createWorks(model, { surfaces, wave: worksWave, powder, sound, solid: garden.solid, boxes: ABOVE.filter((b) => b.height), cloth, kept, memory: createMemory(shelf(), others.map((o) => o.drawing)), world: canvas });
    ui.quiz(answerDoor, playing.signal);
    ui.onPuzzle(tinker, playing.signal);
    canvas.addEventListener('pointerdown', (e) => { const id = touched(e); if (id) tinker(id); }, { signal: playing.signal });
    canvas.addEventListener('pointermove', (e) => { canvas.classList.toggle('useful', Boolean(touched(e))); }, { signal: playing.signal });
    ui.easel(made.easel, handIn, playing.signal, Boolean(service));
    await renderer.compileAsync(made.group, camera, scene);
    scene.add(made.group);
    made.place.lamps.push(cellar.lift.lamp);
    works = made;
  }

  const progress = () => { quiet = 0; };

  function free(name) {
    if (!state.free(name)) return;
    orbs[name].visible = true;
    orbs[name].position.copy(room.exits[name]).setY(0.3);
    powder.burst(orbs[name].position, PAINT[name], 30, { size: 0.35, lasts: 1.8, force: 1.1 });
    say(`The ${name} is loose.`);
    progress();
  }

  function usable(name) {
    if (name === 'lever') return !wave.running && !opened && wait <= 0;
    if (name === 'cage' || name === 'door' || name === 'cellar') return Boolean(room.spots[name].label);
    if (name === 'indigo') return state.has('stuck', name) && !shutterGap(lifted);
    return state.has('stuck', name);
  }

  function handleAction(dt) {
    const me = visitor.group.position;
    near = null;
    room.spots.cage.label = '';
    if (called) garden.find(me, room.spots.cage);
    room.spots.door.label = '';
    if (opened && !show && !below && !aloft) garden.knock(me, room.spots.door);
    room.spots.cellar.label = '';
    if (cellar && called && !show && !touring() && !boarding) {
      const spot = room.spots.cellar;
      if (!aloft) cellar.find(me, below, spot, pofi.free);
      else if (!cellar.lift.find(me, spot)) works.find(me, spot);
    }
    let best = Infinity;
    for (const name of ['red', 'blue', 'indigo', 'lever', 'cage', 'door', 'cellar']) {
      if ((below || aloft) && name !== 'cellar') continue; // the paint room is right beside
      const spot = room.spots[name];
      const d = flat(me, spot);
      if (d < spot.reach && d < best && usable(name)) { near = name; best = d; }
    }
    if (near === 'red') {
      if (input.acting) done.red = Math.min(1, done.red + dt / room.spots.red.hold);
      room.turnValve(done.red);
      if (input.acting) progress();
      if (done.red === 1) free('red');
    } else if (near === 'blue' && input.pressed) {
      done.blue = Math.min(1, done.blue + 0.22);
      idle = 0;
      room.tugChain();
      visitor.tug();
      progress();
      if (done.blue === 1) free('blue');
    } else if (near === 'indigo' && input.pressed) {
      lifted = 0;
      room.pressButton();
      visitor.tug();
      say('The shutter is open. It will not wait.');
      progress();
    } else if (near === 'cage' && input.pressed) {
      useCage(room.spots.cage.cage);
    } else if (near === 'cellar' && room.spots.cellar.what !== 'throttle' && input.pressed) {
      useCellar(room.spots.cellar.what);
    } else if (near === 'door' && input.pressed) {
      visitor.tug();
      const { mark } = room.spots.door;
      powder.burst(point.copy(mark).setY(2.6), '#b9b0a0', 12, { size: 0.3, lasts: 1.3, force: 0.4, spread: 0.6 });
      ui.locked();
      say('This door is locked. It is not open yet.');
    } else if (near === 'lever' && input.pressed) {
      const works = state.pull();
      room.pullLever(works);
      visitor.tug();
      if (works) {
        wait = 0;
        ui.lit();
        wave.start(reduced.matches);
        cloud = reduced.matches ? 0 : 1.5;
        announced = false;
      } else {
        say('The machine needs all seven colours.');
      }
    }
    if (room.yellowIsLoose && state.has('stuck', 'yellow')) { room.clearSplat(); free('yellow'); }
    if (wave.done && !announced) { announced = true; room.showRainbow(); wait = LOOK_FIRST; say('Colour fills the whole room, and a rainbow stands in the dust.'); }
  }

  function useCellar(what) {
    visitor.tug();
    progress();
    if (what === 'crank') {
      boarding = 2.5;
      plan = 0;
      return;
    }
    if (aloft) {
      say(works.use(what));
      if (what === 'cloth') { ui.paint(true); works.easel.eye = camera; canvas.focus({ preventScroll: true }); }
      if (what === 'door' && works.riddle.whole) ui.ask(true);
      ui.puzzle(works.puzzle);
      gladden();
      return;
    }
    if (what === 'gate') ui.locked();
    if (what === 'hatch' && !pofi.free) {
      ui.locked();
      say('A small iron door. It is locked. Something down there is asleep.');
      return;
    }
    say(cellar.use(what));
    if (what === 'hatch') {
      // The way down is cut out of the wall, for feet and for the camera
      const paint = room.boxes.filter((b) => !OUTSIDE.includes(b));
      upstairs = [...paint, ...cellar.boxes(false)];
      const whole = garden.solids.filter((m) => !cellar.boxes(false).includes(m.userData.box));
      room.solids = room.solids.filter((m) => !whole.includes(m));
      room.solids.push(...cellar.boxes(false).filter((b) => b.height && !OUTSIDE.includes(b)).map(garden.solid));
      room.boxes = upstairs;
      if (pofi.free) nextWord = 0.4;
      prepareWorks().catch((error) => console.warn('No works:', error)); // the lift stays dark then
    }
    if (what === 'main' && cellar.on) {
      errand = null;
      powder.burst(point.set(CELLAR.main[0], CELLAR.main[1] + CELLAR.floor, CELLAR.main[2] + 0.2), '#ffe9a8', 40, { size: 0.12, lasts: 0.8, force: 2.6 });
      belowWave.start(reduced.matches);
    }
  }

  const gladden = () => { if (works.glad) { pofi.cheer(); nextWord = 0.3; } };

  /** What of a puzzle is under the mouse: the name of what it does, or undefined. */
  function touched(e) {
    if (!works?.puzzle || bent < 0.9) return undefined;
    mouse.set((e.clientX / canvas.clientWidth) * 2 - 1, 1 - (e.clientY / canvas.clientHeight) * 2);
    finger.setFromCamera(mouse, camera);
    return finger.intersectObjects(works.hits, false)[0]?.object.userData.act;
  }

  /** Something is done at a puzzle, with a button or on the thing itself. */
  function tinker(id) {
    if (!works.puzzle) return;
    if (id === 'leave') {
      works.leave();
      canvas.focus({ preventScroll: true });
    } else {
      const words = works.solve(id);
      if (words) say(words);
      gladden();
    }
    ui.puzzle(works.puzzle);
    progress();
  }

  /** What the visitor told the door; null: nothing, they went away. */
  function answerDoor(poet) {
    ui.ask(false);
    works.leave();
    canvas.focus({ preventScroll: true });
    if (!poet) return;
    say(works.answer(poet));
    ui.note(works.opened ? null : 'Not that one');
    gladden();
    progress();
  }

  /** Done at the cloth. share: Mitra gets it too, and may show it to everybody. */
  function handIn(share) {
    const { strokes } = works.line;
    const sends = share && strokes.length > 0;
    const drawing = sends ? pack(strokes) : null;
    leaveCloth(works.finish(sends));
    if (!sends) return;
    service.send(drawing).then(
      () => ui.tell('Sent. When Mitra says yes, everybody can see it here.'),
      () => ui.tell('It could not be sent, but it is kept in this browser.'),
    );
  }

  /** Away from the cloth, and a look at the wall where the picture hangs now. */
  function leaveCloth(words) {
    ui.paint(false);
    works.easel.eye = null;
    canvas.focus({ preventScroll: true });
    say(words);
    if (works.line.stage !== 'goes') return;
    const me = visitor.group.position;
    yaw = Math.atan2(me.x - WORKS.banner[0], me.z - WORKS.banner[2]) + 0.32; // beside the visitor, not behind them
    pitch = -0.16;
    pofi.cheer();
    nextWord = 0.2;
    progress();
  }

  /** Down the stair and up again; the evening; and Pofi, who shows what is next. */
  function downstairs(dt, t) {
    if (!cellar) return;
    const me = visitor.group.position;
    if (cellar.opened) {
      // Halfway down one storey is left for the other: on the stair both are the same
      if (onStair(me)) below = me.z > -17;
      const { lift } = cellar;
      if (boarding > 0) {
        boarding = inLift(me) ? Math.max(0, boarding - dt) : 0;
        if (inLift(pofi.group.position)) boarding = Math.min(boarding, 0.5);
        if (inLift(me) && !boarding) {
          if (!inLift(pofi.group.position)) pofi.place(CORNER.x, CORNER.z, lift.floor, -Math.PI / 2);
          if (lift.go()) say(lift.up ? 'The gate shuts. The lift goes down.' : 'The gate shuts. The lift goes up, slowly, past the old bricks.');
        }
      }
      const arrived = lift.update(dt, t, cellar.on && tour === Infinity && Boolean(works), below || aloft);
      if (arrived) {
        aloft = arrived === 'up';
        below = sunk = !aloft;
        bounds = aloft ? ALOFT : YARD;
        visited ||= aloft;
        progress();
        plan = 0;
        say(aloft ? 'A huge hall, with two long lines and the way between them. There are poems and code on its walls, computers, and things that make music. It is grey, all but the paint.' : 'The basement again.');
      }
      room.boxes = lift.moving ? RIDING : aloft ? (works.opened ? ABOVE_OPEN : ABOVE) : below ? cellar.boxes(true) : upstairs;
    }
    me.y = storey(me, below);
    visitor.cellar = aloft ? works.place : below || me.y < -0.3 ? cellar.place : null;
    const holding = below && near === 'cellar' && room.spots.cellar.what === 'throttle' && input.acting;
    if (holding) progress();
    const news = cellar.update(dt, t, { me, below, holding, flicker: pofi.free && !cellar.opened, pofi: pofi.group.position, calm: reduced.matches });
    if (news === 'cold') { say('The glass is full: liquid nitrogen, colder than any winter. Now hold the throttle of the turbine, and keep its needle in the green.'); progress(); }
    if (news === 'blow') say('Pffff! A little too much. Let go for a moment, and go on.');
    if (news === 'ready') { say('The turbine sings. Now the main switch: pull it while its lamp is green.'); progress(); }
    // Every machine that runs is worth a small feast
    if (cellar.plant.stage !== feast) {
      if (feast && below) {
        pofi.cheer();
        nextWord = 0.15;
        for (const name of COLORS) powder.burst(point.copy(me).setY(me.y + 1.1), PAINT[name], 7, { size: 0.28, lasts: 2, force: 1.6, push: { x: 0, y: 1.2, z: 0 } });
      }
      feast = cellar.plant.stage;
    }
    belowWave.update(dt);
    sound.cave = Math.max(MathUtils.smoothstep(-me.y, 0.3, 3), aloft ? 0.6 : 0);
    if (works) upInTheWorks(dt, t);
    if (aloft) { errand = null; return; }

    const hint = below && !cellar.on && quiet > STUCK_AFTER ? cellar.plant.hint() : null;
    const beside = cellar.guide(hint, t);
    if (!beside || (errand && flat(errand, beside) > 0.1)) errand = null;
    if (beside && !errand && open(pofi.group.position, beside, room.boxes, YARD, 0.12)) { errand = beside; nextWord = 0.8; }

    if (cellar.since > 3.6 && tour === 0) tour = 1e-6;
    if (tour > 0 && tour < Infinity) evening(dt);
  }

  /** Under the feet: the lift, the stair or the floor. low: whoever it is has gone down. */
  const storey = (p, low) => ((below || aloft) && inLift(p) ? cellar.lift.floor : ground(p, low));

  function upInTheWorks(dt, t) {
    const words = works.update(dt, t, { inside: aloft, calm: reduced.matches, me: visitor.group.position });
    if (words) { say(words); progress(); }
    ui.secret(aloft && works.bared);
    stand = aloft ? works.guide(quiet > LOST_AFTER, t) : null;
  }

  /** Pofi shows the way: out of the maze, down the stair, into the lift and to the belt. */
  function lead(dt) {
    if ((plan -= dt) > 0) return;
    plan = 0.1;
    const was = walker.lead;
    walker.lead = null;
    if (!pofi.free || pofi.joy || show || touring() || !cellar) return;
    const me = visitor.group.position;
    const at = pofi.group.position;
    const go = (goal, from = () => []) => { walker.lead = goal && nextStep(at, goal, from, room.boxes, bounds); };
    const follow = (way) => go(waitAt(way.from(me), me, room.boxes, bounds), way.from);
    const front = { x: aloft ? LIFT.x1 + 1.4 : LANDING.x, z: LIFT.z };
    const aboard = () => go(inLift(at) || open(at, CORNER, room.boxes, bounds, 0.13) ? CORNER : front);
    if ((below || aloft) && inLift(me)) aboard();
    else if (aloft) go(stand);
    else if (below && cellar.lift.power && !visited) { if (flat(me, LANDING) < 2.2) aboard(); else go(front); }
    else if (!led) {
      if (cellar.opened && (below || onStair(me) || flat(me, HATCH) < 2.6)) {
        led = flat(me, { x: -5.5, z: -7 }) < 2.4 || cellar.plant.stage !== 'still';
        if (!led) follow(DOWNWARDS);
      } else if (inGarden(me) && inGarden(at)) {
        if (home.walk(me) < 2.4 && !cellar.opened) go(BESIDE, home.from);
        else follow(home);
      }
    }
    if (walker.lead && !was && !below && !aloft) say('Pofi knows the way out. Follow, Pofi waits for you.');
  }

  /** The factory from the front, while the evening comes and its windows light up one after the other. */
  function evening(dt) {
    tour += dt;
    const shut = tour < 0.5 || (tour > EVENING && tour < EVENING + 0.55);
    ui.blink(shut);
    if (tour > 0.5 && !arrival.dusk) {
      arrival.dusk = 1;
      visitor.daylight = 0.16;
      ui.watch(true);
      say('It is evening. The electricity runs through the whole factory, and window after window lights up.');
    }
    if (tour > 0.5) surfaces.power.value = reduced.matches ? 1e3 : Math.max(0, tour - 1.5) * 13;
    if (tour > EVENING + 0.55) {
      tour = Infinity;
      surfaces.power.value = 1e3;
      ui.watch(false);
      say('The factory is awake.');
    }
  }
  const touring = () => tour > 0.5 && tour < EVENING + 0.5;

  function useCage(cage) {
    visitor.tug();
    if (cage.lifted && cage !== garden.home) {
      const { toy } = cage;
      if (!toys.bag.take(toy)) return;
      spirit.take(cage);
      toys.speak(toy, point.set(cage.x, 0.5, cage.z));
      powder.burst(point.set(cage.x, 0.5, cage.z + 0.3), '#ffe39a', 22, { size: 0.2, lasts: 1.4, force: 0.9, push: { x: 0, y: 0.9, z: 0.5 } });
      showBag();
      say(`The ${toy} is in your bag. ${toys.bag.found} of ${TOYS.length} toys.${pofi.free ? ' Press its number to throw it.' : ' Pofi will want to play with it.'}`);
      return;
    }
    if (!cage.lifted) {
      cage.lifted = true;
      powder.burst(point.set(cage.x, 0.9, cage.z), '#cfc4ad', 26, { size: 0.4, lasts: 1.6, force: 1.2, spread: 0.5 });
      gazed = cage;
      if (cage === garden.home) {
        say('Pofi! A small black dog looks up at you.');
        nextWord = 0.25;
        gazing = 60;
      } else {
        say(spirit.wake(cage, pofi.free ? null : ways.from({ x: cage.x, z: cage.z + 1.1 })));
        gazing = 2.6;
      }
      return;
    }
    cage.opened = true;
    pofi.release();
    if (toys.bag.found) showBag();
    spirit.rest();
    ui.hear(null);
    nextWord = 0.2;
    gazing = 4.5;
    say(`${spirit.met ? 'The lights were Pofi\'s. They go home. ' : ''}Pofi is free, and comes along with you.${toys.bag.found ? ' Press 1 to 4 to throw a toy from your bag.' : ''}${toys.bag.found < TOYS.length ? ' There are still toys of Pofi\'s in the other cages.' : ''}`);
    for (let i = 0; i < spirit.met; i++) powder.burst(point.set(cage.x, 1 + i * 0.3, cage.z), '#dcecff', 26, { size: 0.3, lasts: 2.8, force: 0.9, push: { x: 0, y: -0.4, z: 0 } });
    for (const name of COLORS) powder.burst(point.set(cage.x, 0.6, cage.z + 0.4), PAINT[name], 9, { size: 0.42, lasts: 2.4, force: 1.7, push: { x: 0, y: 1.1, z: 0.6 } });
  }

  const showBag = () => ui.bag(toys.bag.where, pofi.free);

  /** Out of the bag, and as far as there is room. */
  function throwToy(name) {
    if (ui.asking) return;
    if (!pofi.free || show || touring() || works?.painting || boarding || cellar?.lift.moving || toys.bag.where(name) !== 'bag' || toys.bag.out) return;
    const me = visitor.group.position;
    // The camera's way and a little to the right, or the visitor's own back would hide all of it
    const way = yaw + Math.PI - 0.42;
    if (!toys.throw(name, me, way, room.boxes, bounds, (p) => storey(p, below))) { say('There is no room to throw it here.'); return; }
    visitor.group.rotation.y = way;
    visitor.tug();
    progress();
    nextWord = 0.1;
    showBag();
    say(`You throw the ${name}. Pofi runs!`);
  }
  ui.onToy(throwToy, playing.signal);

  /** What Pofi does with it. Returns the place Pofi runs to. */
  function fetching(dt) {
    const { lead: toy, news, name } = toys.update(dt, visitor.group.position, pofi, room.boxes, bounds);
    if (news === 'grab') say(`Pofi has the ${name}.`);
    if (news === 'back') { pofi.cheer(); nextWord = 0.1; say(`Pofi brings the ${name} back. Again?`); }
    if (news === 'lost') say(`The ${name} is back in your bag.`);
    if (news) showBag();
    return toy;
  }

  /** The way the visitor came in is the way out. */
  function openGate() {
    opened = true;
    gate.visible = false;
    arrival.group.visible = arrival.air.visible = true;
    bounds = YARD;
    room.boxes.push(...OUTSIDE);
    room.solids.push(...garden.solids);
    beckon = 2.4;
    say('The gate is open. Daylight falls in.');
  }

  /** The rainbow stands, and somebody calls. */
  function call() {
    called = true;
    pofi.group.visible = true;
    sound.start().catch((error) => console.warn('No sound:', error)); // the captions take over
    ui.call(sound);
    nextWord = 1.4;
    prepareCellar().catch((error) => console.warn('No basement:', error)); // its door stays shut then
    say('Turn your speakers up. Someone is calling from behind the factory. The closer you are, the louder and the faster.');
  }

  /** Out of the gate the colour comes along, and the whole factory is shown from the front, once. */
  function showing(dt, t) {
    const me = visitor.group.position;
    if (!show && !called && me.z > 12.6) {
      show = 'out';
      outer.start(reduced.matches);
      ui.watch(true);
      say('The colour runs out through the gate and over the whole factory. A rainbow stands above it.');
    }
    if (!show) return;
    if (show === 'out' && arrival.settled) { show = 'look'; rest = 3.4; call(); }
    if (show === 'look' && (rest -= dt) < 0) { show = 'back'; yaw = 0; pitch = 0.16; ui.watch(false); }
    const goal = show === 'back' ? 0 : 1;
    shown = reduced.matches ? goal : Math.min(1, Math.max(0, shown + (goal ? dt / 3.4 : -dt / 2.2)));
    const turn = Math.PI - visitor.group.rotation.y; // the visitor looks back at it too
    visitor.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 4));
    if (show === 'back' && shown === 0) { show = null; return; }
    own.place.copy(camera.position);
    own.turn.copy(camera.quaternion);
    arrival.update(dt, reduced.matches ? 0 : t, 0, still, camera, scene.fog, renderer, true);
    const k = MathUtils.smootherstep(shown, 0, 1);
    lens(k);
    camera.position.lerpVectors(own.place, camera.position, k);
    camera.quaternion.copy(own.turn.slerp(camera.quaternion, k));
    outer.uniforms.uRich.value = MathUtils.lerp(1.5, 2, shown); // from close by the colours need less help
    if (camera.position.z < 22) { camera.near = 0.08; camera.updateProjectionMatrix(); }
    visitor.group.visible = true;
  }

  /** What is outside: the air, the garden, and Pofi. */
  function company(dt, t) {
    outer.update(dt);
    const me = visitor.group.position;
    const inside = !below && indoors(me);
    if (opened) {
      ajar = MathUtils.damp(ajar, 1, 1.6, dt);
      if (Math.random() < dt * 9 && !show && inside && !called) { // colour drifts out through the gate
        powder.burst(point.set((Math.random() - 0.5) * 3, 0.3 + Math.random() * 1.6, 7.6), PAINT[COLORS[Math.floor(Math.random() * 7)]], 3, { size: 0.7, lasts: 2.6, force: 0.4, spread: 0.3, push: { x: 0, y: 0.3, z: 2.4 } });
      }
    }
    garden.update(dt, t);
    if (!called) return;
    const news = spirit.update(dt, t, me);
    if (news === 'runs') say('A light in the shape of a small dog. It looks at you, and runs.');
    if (news === 'gone') {
      say('It is gone. Listen.');
      powder.burst(point.copy(spirit.at).setY(0.45), '#dcecff', 40, { size: 0.26, lasts: 2.6, force: 0.7, push: { x: 0, y: 0.8, z: 0 } });
    }
    const lost = inGarden(me) && !pofi.free;
    mist = MathUtils.damp(mist, lost ? 1 : 0, lost ? 0.7 : 0.45, dt);
    if (lost && !reduced.matches && Math.random() < dt * 5) { // small lights that hang between the hedges
      powder.burst(point.set(me.x + (Math.random() - 0.5) * 9, 0.3 + Math.random() * 1.7, me.z + (Math.random() - 0.5) * 9), '#fff0bd', 1, { size: 0.09, lasts: 5, force: 0.12, push: { x: 0, y: 0.12, z: 0 } });
    }
    const { x, y, z } = pofi.group.position;
    walker.heading = visitor.group.rotation.y;
    walker.bounds = bounds;
    walker.boxes = room.boxes;
    if (onStair(pofi.group.position)) sunk = z > -17;
    if (cellar?.opened) walker.floor = (at) => storey(at, sunk);
    const down = MathUtils.smoothstep(-y, 0.2, 2);
    lead(dt);
    const toy = fetching(dt);
    const day = aloft ? 0.62 : indoors(pofi.group.position) ? 0.55 : MathUtils.lerp(1, 0.42, arrival.dusk);
    const waits = walker.lead || toys.bag.out ? null : errand;
    pofi.update(dt, t, waits ?? me, MathUtils.lerp(day, cellar?.on ? 0.6 : 0.34, down), waits ? { ...walker, heading: waits.heading, speed: 0 } : toys.bag.out ? { ...walker, lead: toy } : walker);
    voice.set(x, y + 0.4, z);
    ears.copy(me);
    ears.y += 1.5;
    // On foot, not through the hedges: the right turn is heard as a quicker bark
    const lonely = !pofi.free;
    const far = lonely ? ways.feel(me) : flat(me, voice);
    const hedged = lonely && !HEDGES.every((h) => open(me, voice, [h], YARD, 0));
    camera.getWorldDirection(ahead);
    sound.hear(voice, ears, ahead, !below && !aloft && behindHouse(me, voice) ? 0.6 : inGarden(me) !== inGarden(voice) ? 0.35 : hedged ? 0.25 : 0);

    nextWord -= dt;
    const calls = Boolean(walker.lead?.last) && far > 2.6; // come on!
    if (calls) nextWord = Math.min(nextWord, 2.2);
    const { gap: silence, volume } = warmth(far);
    if (nextWord <= 0) {
      const chance = Math.random();
      const word = pofi.joy ? 'bark-3' : lonely ? (chance < 0.12 && far > 6 ? 'whine' : 'bark-2') : chance < 0.6 && !errand && !calls ? 'pant' : 'bark-2';
      const lasts = sound.play(word, lonely ? volume : 0.5);
      if (word.startsWith('bark')) { pofi.bark(); garden.stir(); }
      nextWord = Math.max(lasts * 0.62, 0.24) + (pofi.joy ? 0.4 : garden.home.lifted && lonely ? 1.6 : lonely ? silence : errand || calls ? 2.6 : 7 + Math.random() * 9);
    } else if (lonely && !garden.home.lifted) nextWord = Math.min(nextWord, silence + 0.3); // coming closer is heard at once

    // Nobody has to have ears for this: the words can be seen as well
    if (!lonely) { ui.hear(calls && !sound.heard ? bearing(me, yaw, voice) : null, far); return; }
    if (!garden.home.lifted && !show) searching += dt;
    const seen = !show && !garden.home.lifted && (!sound.heard || searching > 100);
    const way = bearing(me, yaw, voice);
    ui.hear(seen ? way : null, far);
    const side = Math.abs(way) < 0.09 ? 'ahead' : Math.abs(way) > 0.4 ? 'behind you' : way > 0 ? 'to the right' : 'to the left';
    if (seen && side !== told) { told = side; say(`A bark, ${side}.`); }
  }

  /** What moves by itself: the chain slips, the shutter falls, the cart rolls back, steam blows. */
  function resist(dt, t) {
    if (below || aloft) return;
    const me = visitor.group.position;
    idle += dt;
    if (state.has('stuck', 'blue') && idle > 0.35) done.blue = Math.max(0, done.blue - dt * 0.35);
    room.hangBucket(done.blue);
    if (state.has('stuck', 'yellow') && !pushing) room.crate.x = Math.max(room.crate.min, room.crate.x - dt * 0.3);

    lifted += dt;
    // It never shuts anybody in, and once the store is empty it stays open
    const inside = me.z > 6.7 && me.x > -5 && me.x < -2.6;
    gap = inside || !state.has('stuck', 'indigo') ? Math.min(SHUTTER_TOP, gap + dt * 3) : shutterGap(lifted);
    room.openShutter(gap);

    if (!state.has('stuck', 'violet')) return;
    if (me.z < -7.4 && me.x > -2.6 && me.x < 3) {
      const jet = steamHits(JETS, me.x, ducked ? DUCKED : TALL, t);
      if (jet) me.x = Math.max(jet.x - jet.half, me.x - dt * 8);
    }
    leak += dt;
    if (leak < 0.03 || flat(me, { x: 0, z: -7.4 }) > 11) return;
    leak = 0;
    for (const jet of JETS) {
      const { on, soon } = steamAt(jet, t);
      if (!on && !soon) continue;
      for (const y of jet.over ? [1.5] : [0.36, 1]) {
        powder.burst(point.set(jet.x, y, -7.5), '#eef2f3', on ? 3 : 1, { size: on ? 0.7 : 0.2, lasts: 0.75, force: 0.4, spread: 0.06, push: { x: 0, y: 0, z: on ? -3.3 : -0.8 } });
      }
    }
  }

  function walk(dt) {
    const axis = (show && show !== 'back') || touring() || works?.painting ? { x: 0, z: 0 } : input.axis();
    const moving = Boolean(axis.x || axis.z);
    if (moving && works?.looking) { works.leave(); ui.ask(false); ui.puzzle(null); }
    const me = visitor.group.position;
    const dir = {
      x: -Math.sin(yaw) * axis.z + Math.cos(yaw) * axis.x,
      z: -Math.cos(yaw) * axis.z - Math.sin(yaw) * axis.x,
    };
    ducked = input.ducking || (ducked && isUnder(me, RADIUS, room.boxes, TALL));
    const running = input.running && moving && !ducked;
    const goalPace = ducked ? SNEAK : running ? RUN : WALK;
    // Ducking out of a run becomes a slide
    pace = moving ? pace + (goalPace - pace) * (1 - Math.exp(-dt * (ducked ? 2.6 : 9))) : Math.min(pace, WALK);
    const { crate } = room;
    const before = crate.x;
    if (moving && !below && !aloft && Math.abs(dir.x) > 0.35) crate.x = pushCrate(crate, me, dir.x, RADIUS, (running ? 1.9 : 1.15) * dt);
    pushing = crate.x !== before;
    if (pushing) progress();
    const next = move(me, { x: dir.x * pace * dt, z: dir.z * pace * dt }, RADIUS, room.boxes, bounds, ducked ? DUCKED : TALL);
    const covered = Math.hypot(next.x - me.x, next.z - me.z);
    me.x = next.x;
    me.z = next.z;
    walked += covered;
    walker.speed = dt ? covered / dt : 0;
    if (running) used.add('run');
    if (ducked) used.add('duck');
    // The keys come back when someone walks into a thing they could duck under
    const low = !ducked && room.boxes.some((b) => b.gap >= DUCKED && b.gap < TALL && Math.abs(me.x - b.x) < b.hw + RADIUS + 0.1 && Math.abs(me.z - b.z) < b.hd + RADIUS + 0.1);
    ui.walkKeys.classList.toggle('gone', walked > 2.5);
    ui.moreKeys.classList.toggle('gone', walked <= 2.5 || (used.size === 2 && !low));
    ui.moreKeys.classList.toggle('low', low);
    ui.thumbs.classList.toggle('low', low);
    if (moving) {
      const goal = Math.atan2(dir.x, dir.z);
      const turn = goal - visitor.group.rotation.y;
      visitor.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 11));
      // Walking sideways slowly brings the view around, so no mouse is needed
      if (!input.dragging) yaw -= axis.x * dt * 1.25;
    }
    const turning = (near === 'red' || (near === 'cellar' && room.spots.cellar.what === 'throttle')) && input.acting && !moving;
    if (turning || (near && input.pressed && !moving)) {
      // Hands on the thing: face it
      const spot = room.spots[near];
      const goal = near === 'red' ? -Math.PI / 2 : Math.atan2(spot.x - me.x, spot.z - me.z);
      const turn = goal - visitor.group.rotation.y;
      visitor.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (turning ? 1 - Math.exp(-dt * 9) : 0.6);
    }
    visitor.update(dt, dt ? covered / dt : 0, turning ? 'valve' : pushing ? 'push' : null, ducked);
  }

  /** Powder that follows whatever is loose, and the big cloud when the lever works. */
  function dustUp(dt) {
    trail += dt;
    if (trail > 0.09) {
      trail = 0;
      for (const name of COLORS) if (orbs[name].visible) powder.burst(orbs[name].position, PAINT[name], 2, { size: 0.3, lasts: 1.4, force: 0.2, spread: 0.12 });
    }
    if (cloud <= 0) return;
    cloud -= dt;
    point.copy(MACHINE);
    for (const name of COLORS) {
      const a = Math.random() * Math.PI * 2;
      point.set(MACHINE.x + Math.cos(a) * 1.4, 0.5 + Math.random() * 3, MACHINE.z + Math.sin(a) * 1.4);
      powder.burst(point, PAINT[name], Math.ceil(dt * 80), {
        size: 1.3, lasts: 3.4, force: 1.8, spread: 0.7, push: { x: Math.cos(a) * 9, y: 1.5, z: Math.sin(a) * 9 },
      });
    }
  }

  function carry(dt, t) {
    if (below || aloft) return;
    const me = visitor.group.position;
    const got = (name) => {
      ui.found(name);
      say(`You are carrying the ${name}. ${COLORS.length - state.count('stuck') - state.count('freed')} of ${COLORS.length}.`);
      progress();
    };
    const run = state.has('stuck', 'green') && runner.update(dt, me);
    let i = 0;
    for (const name of COLORS) {
      const orb = orbs[name];
      if (state.has('stuck', name) && LYING.includes(name)) {
        point.copy(room.exits[name]);
        if (name === 'green') { point.x = orb.position.x = run.x; point.z = orb.position.z = run.z; }
        point.y += Math.sin(t * (name === 'green' ? 7 : 2)) * 0.07;
        if (flat(me, orb.position) < 0.95 && state.free(name) && state.pick(name)) {
          powder.burst(orb.position, PAINT[name], 30, { size: 0.35, lasts: 1.8, force: 1.1 });
          got(name);
        }
      } else if (state.has('freed', name)) {
        point.copy(room.exits[name]);
        point.y += Math.sin(t * 2) * 0.08;
        if (flat(me, orb.position) < 0.95 && state.pick(name)) got(name);
      } else if (state.has('carried', name)) {
        const a = t * 0.9 + (i++ * Math.PI * 2) / 7;
        point.set(me.x + Math.cos(a) * 0.6, 1.55 + Math.sin(t * 2.2 + i) * 0.1, me.z + Math.sin(a) * 0.6);
      } else if (state.has('poured', name)) {
        const tube = TUBES[COLORS.indexOf(name)];
        point.set(tube.x, 1.62, tube.z);
        if (orb.visible && orb.position.distanceTo(point) < 0.12) {
          orb.visible = false;
          room.fill(name);
        }
      } else continue;
      orb.position.lerp(point, 1 - Math.exp(-dt * 5));
      orb.rotation.set(t * 0.7, t * 0.9, 0);
    }
    if (state.count('carried') && flat(me, MACHINE) < 3.9) {
      for (const name of state.pour()) {
        visitor.wear(name);
        say(`The machine takes the ${name}.`);
      }
      if (state.count('poured') === COLORS.length) say('The lever is ready.');
      progress();
    }
  }

  function film(dt) {
    input.busy = Boolean(works?.painting || works?.puzzle);
    if (works?.painting || works?.puzzle) input.look.x = input.look.y = 0;
    yaw -= input.look.x * 0.0045;
    if (beckon > 0) {
      // Once, to where the daylight comes in
      beckon = input.look.x ? 0 : beckon - dt;
      const me = visitor.group.position;
      const turn = Math.atan2(me.x, me.z - 9.6) - yaw;
      yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 2.2));
    }
    pitch = Math.min(0.95, Math.max(-0.12, pitch + input.look.y * 0.0035));
    // Nobody looks over the hedges before Pofi is found
    if (called && !pofi.free && inGarden(visitor.group.position)) pitch = Math.min(pitch, 0.17);
    head.copy(visitor.group.position);
    head.y += tall;
    // When Pofi is found the camera comes round to the side, so that both can be seen
    const cage = gazed;
    if (gazing > 0) gazing = flat(head, cage) > 3 ? 0 : gazing - dt;
    gaze = MathUtils.damp(gaze, gazing > 0 ? 1 : 0, 2.6, dt);
    if (gaze > 0.002) {
      point.copy(cage === garden.home ? pofi.group.position : cage).setY(0.5);
      if (gazing > 0 && !input.dragging) {
        const swing = Math.atan2(head.x - cage.x, head.z - cage.z) + 1.05 - yaw;
        yaw += Math.atan2(Math.sin(swing), Math.cos(swing)) * (1 - Math.exp(-dt * 2.2));
      }
      head.lerp(point, gaze * 0.7);
    }
    // On the stair the view leans with the steps: down the way it goes down, up the way it goes up
    const stairs = cellar?.opened && onStair(head) && head.z > CELLAR.stair.top - 0.8;
    steep = MathUtils.damp(steep, stairs ? Math.cos(yaw) * -0.5 : 0, 5, dt);
    const tilt = MathUtils.clamp(pitch + steep, -0.6, 1.1);
    back.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt));
    tall += ((ducked ? 0.95 : 1.5) - tall) * (1 - Math.exp(-dt * 8));
    let room4 = 4 - gaze * 1.7;
    // Stay inside the walls, then in front of anything solid
    const limit = (at, along, lo, hi) => {
      if (along > 1e-4) room4 = Math.min(room4, (hi - at) / along);
      if (along < -1e-4) room4 = Math.min(room4, (lo - at) / along);
    };
    // The open gate is no wall
    const under = below || Boolean(cellar?.opened && onStair(head));
    const inside = !under && indoors(head);
    const through = opened && Math.abs(head.x) < GATEWAY;
    const here = inside ? BOUNDS : aloft ? ALOFT : YARD;
    limit(head.x, back.x, here.minX + 0.2, here.maxX - 0.2);
    limit(head.z, back.z, here.minZ + 0.2, (through ? YARD : here).maxZ - 0.2);
    const lift = (below || aloft) && inLift(head) ? cellar.lift : null;
    if (lift) limit(head.y, back.y, lift.floor + 0.2, lift.floor + 2.2);
    else limit(head.y, back.y, under ? CELLAR.floor + 0.25 : 0.25, inside ? 6.3 : aloft ? 7.2 : 30);
    ray.set(head, back);
    ray.far = room4;
    const hit = ray.intersectObjects(cellar?.lift.moving ? cellar.lift.camera.ride : aloft ? aloftSolids() : under ? cellar.solids : room.solids, false)[0];
    if (hit) room4 = hit.distance - 0.2;
    room4 = Math.max(room4, 0.12);
    // Come closer at once, drift back slowly
    distance = room4 < distance ? room4 : distance + (room4 - distance) * (1 - Math.exp(-dt * 3));
    camera.position.copy(head).addScaledVector(back, distance);
    camera.lookAt(head.x, head.y - 0.1 * Math.min(1, distance), head.z);
    // With its back to a wall the camera looks through the visitor's own eyes
    visitor.group.visible = distance > 0.62;
    // Over the cloth, while somebody paints
    bent = MathUtils.damp(bent, works?.painting || works?.looking ? 1 : 0, reduced.matches ? 60 : 4.5, dt);
    if (bent < 0.002) return;
    const k = MathUtils.smoothstep(bent, 0, 0.98);
    own.place.copy(camera.position);
    own.turn.copy(camera.quaternion);
    camera.position.copy(works.view.from);
    const narrow = Math.max(1, (1.5 * Math.tan(26 * MathUtils.DEG2RAD)) / (camera.aspect * Math.tan((camera.fov / 2) * MathUtils.DEG2RAD)));
    if (works.painting) camera.position.y += (narrow - 1) * 2.4; // a narrow window needs to see all of it too
    if (works.puzzle) camera.position.sub(works.view.to).multiplyScalar(narrow).add(works.view.to);
    camera.lookAt(works.view.to);
    camera.position.lerpVectors(own.place, camera.position, k);
    camera.quaternion.copy(own.turn.slerp(camera.quaternion, k));
    if (k > 0.4) visitor.group.visible = false;
  }

  let high = null;
  const aloftSolids = () => (high ??= [...works.solids, ...cellar.lift.camera.high]);

  function showAction() {
    const spot = near && room.spots[near];
    if (spot) {
      point.copy(spot.mark).project(camera);
    }
    const seen = spot && point.z < 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1;
    ui.action.hidden = !spot;
    if (!spot) return;
    // Off screen it waits at the bottom, so it can always be pressed
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const edge = device.touch ? 44 : 0; // a finger needs all of the button
    const x = seen ? MathUtils.clamp((point.x * 0.5 + 0.5) * w, edge, w - edge) : w / 2;
    const y = seen ? MathUtils.clamp((-point.y * 0.5 + 0.5) * h, edge, h - edge) : h - (device.touch ? 170 : 80);
    ui.action.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    ui.action.style.setProperty('--turn', `${near === 'red' ? done.red : near === 'blue' ? done.blue : near === 'cellar' ? { flywheel: cellar.plant.speed, throttle: cellar.plant.spin }[room.spots.cellar.what] ?? 0 : 0}turn`);
    const label = word(spot.label);
    if (ui.action.getAttribute('aria-label') !== label) {
      ui.action.setAttribute('aria-label', label);
      say(label);
    }
  }

  function frame(now) {
    timer.update(now);
    const raw = timer.getDelta();
    const dt = clampDt(raw);
    const t = timer.getElapsed();
    walk(dt);
    downstairs(dt, t);
    handleAction(dt);
    resist(dt, t);
    carry(dt, t);
    company(dt, t);
    quiet += dt;
    if (!below && !aloft) room.guide(quiet > LOST_AFTER ? state.hint() : null, t, runner.position);
    room.update(dt, t, state.count('poured') === COLORS.length && !state.lit);
    wave.update(dt);
    powder.update(t);
    dustUp(dt);
    dustCloud.position.y = Math.sin(t * 0.15) * 0.3;
    dustCloud.rotation.y = t * 0.006;
    if (!show && !touring()) lens(0);
    film(dt);
    if (opened) {
      const clear = arrival.weather(show ? 0 : dt, t);
      if (touring()) {
        lens(1);
        arrival.update(dt, reduced.matches ? 0 : t, 0, still, camera, scene.fog, renderer, true);
        visitor.group.visible = true;
      } else {
        arrival.around(camera, scene.fog, renderer, clear, ajar, show ? 0 : mist);
        if (cellar?.opened && (below || onStair(camera.position))) cellar.air(camera, scene.fog, renderer, renderer.toneMappingExposure);
        const risen = below || aloft ? cellar.lift.share : 0;
        if (works && risen > 0 && (aloft || cellar.lift.moving)) works.air(MathUtils.smoothstep(risen, 0.15, 0.85), scene.fog, renderer);
        showing(dt, t);
      }
      // Only what can be seen from here is drawn
      const eye = camera.position;
      const deep = (below || aloft) && !touring();
      const inside = !deep && indoors(eye);
      for (const x of inner) x.visible = !deep && (inside || eye.z > 9);
      // From the basement the garden can only be seen up the stair
      const upwards = deep && !aloft && !cellar.lift.moving && (eye.z < -11 || Math.abs(eye.x - CELLAR.stair.x) < 2.4);
      garden.group.visible = upwards || (!deep && !inside && (eye.x < -11 || eye.x > 44 || eye.z < -20));
      arrival.group.visible = arrival.air.visible = !deep || upwards;
      if (touring() && cellar) cellar.group.visible = cellar.hoist.visible = false;
      if (works) works.group.visible = aloft || (cellar.lift.moving && cellar.lift.share > 0.25);
      if (works && (aloft || cellar.lift.moving)) { cellar.hoist.visible = true; cellar.group.visible = cellar.lift.moving && cellar.lift.share < 0.7; }
      if (!deep || upwards) feet[0] = { x: visitor.group.position.x, z: visitor.group.position.z, size: 0.3 };
      if (called) feet[1] = { x: pofi.group.position.x, z: pofi.group.position.z, size: 0.14 };
      plants.update(reduced.matches ? 0 : t, camera, feet);
    }
    showAction();
    input.endFrame();
    renderer.render(scene, camera);
    if (raw < 0.25) watchSpeed(raw);
    if (wait > 0 && (wait -= dt) <= 0) openGate();
  }
  await renderer.compileAsync(scene, camera);
  renderer.setAnimationLoop(frame);

  if (import.meta.env.DEV) {
    window.__game = { toys, throwToy, get cellar() { return cellar; }, get below() { return below; }, get aloft() { return aloft; }, get works() { return works; }, get lead() { return walker.lead; }, get tour() { return tour; }, get errand() { return errand; }, get pitch() { return pitch; }, set pitch(v) { pitch = v; }, surfaces, state, room, visitor, garden, pofi, spirit, ways, get mist() { return mist; }, sound, wave, outer, journey, arrival, plants, get show() { return show; }, get called() { return called; }, get ajar() { return ajar; }, renderer, input, runner, camera, get gap() { return gap; }, get now() { return timer.getElapsed(); }, get ducked() { return ducked; }, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, free, get quality() { return quality; }, get lush() { return lush; } };
  }

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      hands.abort();
      playing.abort();
      removeEventListener('resize', resize);
      input.dispose();
      timer.dispose();
      room.dispose();
      cellar?.dispose();
      works?.dispose();
      visitor.dispose();
      arrival.dispose();
      plants.dispose();
      [surfaces, powder, beams, garden, spirit, toys, pofi, sound].forEach((x) => x.dispose());
      [dust, dustMaterial, orbGeometry].forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
