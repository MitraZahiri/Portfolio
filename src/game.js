import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, Fog, Mesh, PCFShadowMap, PerspectiveCamera, PMREMGenerator,
  Points, PointsMaterial, Raycaster, Scene, SphereGeometry, Timer, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createInput } from './input.js';
import { clampDt, move, pushCrate } from './motion.js';
import { BOUNDS, createRoom, MACHINE } from './room.js';
import { COLORS, createState } from './state.js';
import { createVisitor } from './visitor.js';
import { createWave } from './wave.js';

const WALK = 2.9;
const RADIUS = 0.34;
const LOST_AFTER = 12; // seconds without progress before a lamp shows the way
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function startGame(canvas, ui) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.fog = new Fog('#1b1b1c', 14, 34);
  const pmrem = new PMREMGenerator(renderer);
  const sky = new RoomEnvironment();
  const environment = pmrem.fromScene(sky, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.28;
  sky.dispose();
  pmrem.dispose();

  const camera = new PerspectiveCamera(55, 1, 0.08, 60);
  const state = createState();
  const wave = createWave(MACHINE);
  const room = createRoom(wave);
  const visitor = createVisitor();
  scene.add(room.group, visitor.group);
  visitor.group.position.set(0, 0, 4.6);
  visitor.group.rotation.y = Math.PI;

  // Dust hanging in the light
  const dust = new BufferGeometry();
  const specks = new Float32Array(420 * 3);
  for (let i = 0; i < specks.length; i += 3) {
    specks[i] = Math.random() * 18 - 9;
    specks[i + 1] = Math.random() * 6;
    specks[i + 2] = Math.random() * 16 - 8;
  }
  dust.setAttribute('position', new BufferAttribute(specks, 3));
  const dustMaterial = new PointsMaterial({ color: '#fff', size: 0.018, transparent: true, opacity: 0.4, depthWrite: false });
  const dustCloud = new Points(dust, dustMaterial);
  scene.add(dustCloud);

  const orbGeometry = new SphereGeometry(0.17, 28, 20);
  const orbs = {};
  for (const name of COLORS) {
    orbs[name] = new Mesh(orbGeometry, room.pigment[name]);
    orbs[name].visible = false;
    orbs[name].castShadow = true;
    scene.add(orbs[name]);
  }

  const input = createInput(canvas, ui.action);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const say = (text) => { ui.status.textContent = text; };
  const timer = new Timer();
  timer.connect(document);
  const ray = new Raycaster();
  const done = { red: 0, blue: 0 }; // progress of each hand action
  const head = new Vector3();
  const back = new Vector3();
  const point = new Vector3();
  let yaw = 0;
  let pitch = 0.24;
  let distance = 4.3;
  let quiet = 0;
  let walked = 0;
  let near = null;
  let announced = false;

  const progress = () => { quiet = 0; };

  function free(name) {
    if (!state.free(name)) return;
    orbs[name].visible = true;
    orbs[name].position.copy(room.exits[name]).setY(0.3);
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
      progress();
      if (done.blue === room.spots.blue.taps) free('blue');
    } else if (near === 'lever' && input.pressed) {
      const works = state.pull();
      room.pullLever(works);
      if (works) {
        wave.start(reduced.matches);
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
    if (crate.x !== before) progress();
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
    visitor.update(dt, dt ? covered / dt : 0, near && input.acting);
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
    let room4 = 4.3;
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
    dustCloud.position.y = Math.sin(t * 0.15) * 0.3;
    dustCloud.rotation.y = t * 0.006;
    film(dt);
    showAction();
    input.endFrame();
    renderer.render(scene, camera);
    if (raw < 0.25) watchSpeed(raw);
  }
  renderer.setAnimationLoop(frame);

  if (import.meta.env.DEV) {
    window.__game = { state, room, visitor, wave, renderer, input, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, free, get quality() { return quality; } };
  }

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      removeEventListener('resize', resize);
      input.dispose();
      timer.dispose();
      room.dispose();
      visitor.dispose();
      environment.dispose();
      [dust, dustMaterial, orbGeometry].forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
