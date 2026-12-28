import {
  AgXToneMapping, BufferAttribute, BufferGeometry, Fog, Group, IcosahedronGeometry, Mesh, PCFShadowMap, PerspectiveCamera,
  Points, PointsMaterial, Raycaster, Scene, Timer, Vector3, WebGLRenderer,
} from 'three';
import { createArrival, GATE } from './arrival.js';
import { createInput } from './input.js';
import { createJourney } from './journey.js';
import { loadModel } from './load.js';
import { clampDt, move, pushCrate } from './motion.js';
import { createBeams, createPowder } from './powder.js';
import { BOUNDS, createRoom, LAMPS, MACHINE, PAINT } from './room.js';
import { COLORS, createState } from './state.js';
import { createSurfaces } from './surface.js';
import { createVisitor } from './visitor.js';
import { createWave } from './wave.js';

const WALK = 2.35;
const RADIUS = 0.34;
const LOST_AFTER = 12; // seconds without progress before a light shows the way
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * First the factory from outside, then in through the gate, then the room.
 * askWho: shows the question and promises 'woman' or 'man'.
 */
export async function startGame(canvas, ui, askWho) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.4;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.fog = new Fog('#23211f', 12, 46);
  const camera = new PerspectiveCamera(52, 1, 0.08, 520);
  const state = createState();
  const wave = createWave(MACHINE);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const timer = new Timer();
  timer.connect(document);
  const loading = loadModel('factory');
  loading.catch(() => {}); // it is awaited later, and fails there
  const [surfaces, building] = await Promise.all([createSurfaces(renderer, wave), loadModel('outside')]);
  const outsideLight = await surfaces.loadLight('outside.webp');
  const powder = createPowder();
  scene.add(powder.points);

  // --- size and speed ---
  let quality = Math.min(devicePixelRatio, 1.75);
  let slow = 0;
  let frames = -60; // the first second is always uneven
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
    if (frames < 90) return;
    if (slow / frames > 0.024 && quality > 0.75) {
      quality = Math.max(0.75, quality - 0.25);
      resize();
    }
    slow = frames = 0;
  }
  addEventListener('resize', resize);
  resize();

  // --- the way in ---
  const journey = createJourney(GATE);
  const arrival = createArrival(building, outsideLight, surfaces, wave, powder);
  scene.add(arrival.group);
  const inner = []; // everything that waits behind the gate
  const sway = { x: 0, y: 0, toX: 0, toY: 0 };
  let arrived;
  const arriving = new Promise((done) => { arrived = done; });
  const leave = new AbortController();
  const on = (type, fn, more) => addEventListener(type, fn, { signal: leave.signal, ...more });
  on('wheel', (e) => {
    if (e.ctrlKey) return; // that is the browser's own zoom
    e.preventDefault();
    journey.wheel(e.deltaY, e.deltaMode);
  }, { passive: false });
  on('keydown', (e) => {
    const way = { ArrowDown: 1, PageDown: 3, ArrowUp: -1, PageUp: -3, KeyW: 1, KeyS: -1 }[e.code];
    if (!way || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    journey.wheel(way * 100);
  });
  on('pointermove', (e) => { sway.toX = (e.clientX / innerWidth) * 2 - 1; sway.toY = (e.clientY / innerHeight) * 2 - 1; });
  ui.enter.addEventListener('click', () => journey.glide(), { signal: leave.signal });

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
    arrival.update(dt, reduced.matches ? 0 : t, p, sway, camera, scene.fog, renderer);
    for (const x of inner) x.visible = p > GATE;
    arrival.group.visible = !journey.done;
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
    orbs[name].visible = false;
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
  leave.abort();
  gate.visible = true;
  const visitor = createVisitor(await loadModel(await askWho()), surfaces);
  visitor.group.position.set(0, 0, 4.6);
  visitor.group.rotation.y = Math.PI;
  arrival.group.removeFromParent();
  arrival.dispose();
  outsideLight.dispose();
  scene.add(visitor.group, visitor.stage);

  const input = createInput(canvas, ui.action);
  const say = (text) => { ui.status.textContent = text; };
  const ray = new Raycaster();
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
    if (name === 'lever') return !wave.running;
    return state.has('stuck', name);
  }

  function handleAction(dt) {
    const me = visitor.group.position;
    near = null;
    let best = Infinity;
    for (const name of ['red', 'blue', 'lever']) {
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
      done.blue += 1;
      room.pullChain(done.blue);
      visitor.tug();
      progress();
      if (done.blue === room.spots.blue.taps) free('blue');
    } else if (near === 'lever' && input.pressed) {
      const works = state.pull();
      room.pullLever(works);
      visitor.tug();
      if (works) {
        wave.start(reduced.matches);
        cloud = reduced.matches ? 0 : 1.5;
        announced = false;
      } else {
        say('The machine needs three colours.');
      }
    }
    if (room.yellowIsLoose && state.has('stuck', 'yellow')) { room.clearSplat(); free('yellow'); }
    if (wave.done && !announced) { announced = true; say('Colour fills the whole room.'); }
  }

  function walk(dt) {
    const axis = input.axis();
    const moving = Boolean(axis.x || axis.z);
    const me = visitor.group.position;
    const dir = {
      x: -Math.sin(yaw) * axis.z + Math.cos(yaw) * axis.x,
      z: -Math.cos(yaw) * axis.z - Math.sin(yaw) * axis.x,
    };
    const { crate } = room;
    const before = crate.x;
    if (moving && Math.abs(dir.x) > 0.35) crate.x = pushCrate(crate, me, dir.x, RADIUS, 1.15 * dt);
    pushing = crate.x !== before;
    if (pushing) progress();
    const next = move(me, { x: dir.x * WALK * dt, z: dir.z * WALK * dt }, RADIUS, room.boxes, BOUNDS);
    const covered = Math.hypot(next.x - me.x, next.z - me.z);
    me.x = next.x;
    me.z = next.z;
    walked += covered;
    if (walked > 2.5) ui.walkKeys.classList.add('gone');
    if (moving) {
      const goal = Math.atan2(dir.x, dir.z);
      const turn = goal - visitor.group.rotation.y;
      visitor.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 11));
      // Walking sideways slowly brings the view around, so no mouse is needed
      if (!input.dragging) yaw -= axis.x * dt * 1.25;
    }
    const turning = near === 'red' && input.acting && !moving;
    if (turning || (near && input.pressed && !moving)) {
      // Hands on the thing: face it
      const spot = room.spots[near];
      const goal = turning ? -Math.PI / 2 : Math.atan2(spot.x - me.x, spot.z - me.z);
      const turn = goal - visitor.group.rotation.y;
      visitor.group.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (near === 'red' ? 1 - Math.exp(-dt * 9) : 0.6);
    }
    visitor.update(dt, dt ? covered / dt : 0, turning ? 'valve' : pushing ? 'push' : null);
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
      powder.burst(point, PAINT[name], Math.ceil(dt * 190), {
        size: 1.3, lasts: 3.4, force: 1.8, spread: 0.7, push: { x: Math.cos(a) * 9, y: 1.5, z: Math.sin(a) * 9 },
      });
    }
  }

  function carry(dt, t) {
    const me = visitor.group.position;
    let i = 0;
    for (const name of COLORS) {
      const orb = orbs[name];
      if (state.has('freed', name)) {
        point.copy(room.exits[name]);
        point.y += Math.sin(t * 2) * 0.08;
        if (flat(me, orb.position) < 0.95 && state.pick(name)) {
          say(`You are carrying the ${name}.`);
          progress();
        }
      } else if (state.has('carried', name)) {
        const a = t * 0.9 + i++ * 2.1;
        point.set(me.x + Math.cos(a) * 0.6, 1.55 + Math.sin(t * 2.2 + i) * 0.1, me.z + Math.sin(a) * 0.6);
      } else if (state.has('poured', name)) {
        point.set(MACHINE.x + (COLORS.indexOf(name) - 1) * 0.56, 1.95, MACHINE.z + 1.6);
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
    yaw -= input.look.x * 0.0045;
    pitch = Math.min(0.95, Math.max(-0.12, pitch + input.look.y * 0.0035));
    head.copy(visitor.group.position).setY(1.5);
    back.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    let room4 = 4;
    // Stay inside the walls, then in front of anything solid
    const limit = (at, along, lo, hi) => {
      if (along > 1e-4) room4 = Math.min(room4, (hi - at) / along);
      if (along < -1e-4) room4 = Math.min(room4, (lo - at) / along);
    };
    limit(head.x, back.x, BOUNDS.minX + 0.5, BOUNDS.maxX - 0.5);
    limit(head.z, back.z, BOUNDS.minZ + 0.5, BOUNDS.maxZ - 0.5);
    limit(head.y, back.y, 0.25, 6.3);
    ray.set(head, back);
    ray.far = room4;
    const hit = ray.intersectObjects(room.solids, false)[0];
    if (hit) room4 = hit.distance - 0.2;
    room4 = Math.max(room4, 0.9);
    // Come closer at once, drift back slowly
    distance = room4 < distance ? room4 : distance + (room4 - distance) * (1 - Math.exp(-dt * 3));
    camera.position.copy(head).addScaledVector(back, distance);
    camera.lookAt(head.x, head.y - 0.1, head.z);
  }

  function showAction() {
    const spot = near && room.spots[near];
    if (spot) {
      point.copy(spot.mark).project(camera);
    }
    const seen = spot && point.z < 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1;
    ui.action.hidden = !spot;
    if (!spot) return;
    // Off screen it waits at the bottom, so it can always be pressed
    const x = seen ? (point.x * 0.5 + 0.5) * canvas.clientWidth : canvas.clientWidth / 2;
    const y = seen ? (-point.y * 0.5 + 0.5) * canvas.clientHeight : canvas.clientHeight - 80;
    ui.action.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    ui.action.style.setProperty('--turn', `${near === 'red' ? done.red : near === 'blue' ? done.blue / 3 : 0}turn`);
    if (ui.action.getAttribute('aria-label') !== spot.label) {
      ui.action.setAttribute('aria-label', spot.label);
      say(spot.label);
    }
  }

  function frame(now) {
    timer.update(now);
    const raw = timer.getDelta();
    const dt = clampDt(raw);
    const t = timer.getElapsed();
    walk(dt);
    handleAction(dt);
    carry(dt, t);
    quiet += dt;
    room.guide(quiet > LOST_AFTER ? state.hint() : null, t);
    room.update(dt, t, state.count('poured') === COLORS.length && !state.lit);
    wave.update(dt);
    powder.update(t);
    dustUp(dt);
    dustCloud.position.y = Math.sin(t * 0.15) * 0.3;
    dustCloud.rotation.y = t * 0.006;
    film(dt);
    showAction();
    input.endFrame();
    renderer.render(scene, camera);
    if (raw < 0.25) watchSpeed(raw);
  }
  await renderer.compileAsync(scene, camera);
  renderer.setAnimationLoop(frame);

  if (import.meta.env.DEV) {
    window.__game = { state, room, visitor, wave, renderer, input, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, free, get quality() { return quality; } };
  }

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      leave.abort();
      removeEventListener('resize', resize);
      input.dispose();
      timer.dispose();
      room.dispose();
      visitor.dispose();
      [surfaces, powder, beams].forEach((x) => x.dispose());
      [dust, dustMaterial, orbGeometry].forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
