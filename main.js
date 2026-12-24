/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD
 * ==============================================================================
 * You arrive at the foot of a tower built out of Mitra's own giant head and
 * climb the yellow stairs around it. Every landing uncovers one more part of
 * her; doors on the landings lead into the rooms (book-buildings in a small
 * town kept out of sight), whose puzzles reveal her thoughts.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { createEngine } from './world3d/engine.js';
import { createEnvironment } from './world3d/environment.js';
import { buildGround } from './world3d/town.js';
import { buildTower, TOWER } from './world3d/tower.js';
import { loadFace, makeFace } from './world3d/face.js';
import { buildBooks } from './world3d/books.js';
import { buildHall } from './world3d/hall.js';
import { buildDreamStair, STAIR_BASE } from './world3d/dreamStair.js';
import { buildWorkshop } from './world3d/workshop.js';
import { buildStudio } from './world3d/studio.js';
import { buildPaperHouse } from './world3d/paperHouse.js';
import { createInteractions } from './world3d/interact.js';
import { createRooms } from './world3d/rooms.js';
import { mountHorizon } from './world3d/puzzles/horizon.js';
import { mountGlass } from './world3d/puzzles/glass.js';
import { mountFrame } from './world3d/puzzles/frame.js';
import { mountGrid } from './world3d/puzzles/grid.js';
import { mountBug } from './world3d/puzzles/bug.js';
import { mountCircuit } from './world3d/puzzles/circuit.js';
import { mountSort } from './world3d/puzzles/sort.js';
import { mountLayers } from './world3d/puzzles/layers.js';
import { mountTone } from './world3d/puzzles/tone.js';
import { mountStamp } from './world3d/puzzles/stamp.js';
import { mountKern } from './world3d/puzzles/kern.js';
import { mountAnchors } from './world3d/puzzles/anchors.js';
import { mountInk } from './world3d/puzzles/ink.js';
import { createPlayer } from './world3d/player.js';
import { BOUNDS, BOOKS, HALL, footprint, hallColliders, hollowColliders } from './world3d/layout.js';
import { createProgress } from './world/progress.js';
import {
  BUILDINGS,
  HALL_PUZZLES,
  HALL_THOUGHTS,
  HALL_LINES,
  HALL_MANIFESTO,
  DREAM_STAIR,
  WORKSHOP_PUZZLES,
  WORKSHOP_THOUGHTS,
  WORKSHOP_LINES,
  WORKSHOP_MANIFESTO,
  WORKSHOP_SCREEN,
  STUDIO_PUZZLES,
  STUDIO_THOUGHTS,
  STUDIO_LINES,
  STUDIO_MANIFESTO,
  STUDIO_SCREEN,
  PAPER_PUZZLES,
  PAPER_THOUGHTS,
  PAPER_LINES,
  PAPER_MANIFESTO,
  PAPER_SCREEN,
  WORK,
  FLOORS,
  TOWER_TEXT,
} from './world/data/mind.js';
import { mountSketchbook } from './world/thoughts.js';
import { mountWork } from './world/work.js';
import { createClimb } from './world/climb.js';
import { createSound } from './world/audio.js';
import { announce, toast, reducedMotion } from './world/ui.js';

const progress = createProgress({
  'sunlit-hall': HALL_PUZZLES,
  'night-workshop': WORKSHOP_PUZZLES,
  'noise-studio': STUDIO_PUZZLES,
  'paper-house': PAPER_PUZZLES,
});
const sound = createSound();

// Mounted before the 3D world, so it works while the town loads (or if WebGL can't)
mountWork(WORK);

// --- World --------------------------------------------------------------------------
const container = document.getElementById('world-canvas');
const intro = document.getElementById('intro');
const startBtn = document.getElementById('start-btn');
const engine = createEngine(container);
const environment = createEnvironment(engine);

// Signs are painted with the brand fonts, so wait for them first
await Promise.all([
  loadFace(),
  ...['700 64px Fredoka', '700 48px Caveat'].map((f) => document.fonts.load(f).catch(() => null)),
]);
const tower = buildTower(engine.scene, {
  floors: FLOORS,
  projects: WORK.projects,
  rooms: Object.fromEntries(BOOKS.map((b) => [b.id, { color: b.color }]).concat([['sunlit-hall', { color: '#ffd98a' }]])),
});

// The town that holds the rooms: only drawn while you are inside one of them
const town = new THREE.Group();
town.name = 'town';
engine.scene.add(town);
buildGround(town);
const books = buildBooks(town, BOOKS, BUILDINGS);
const hall = buildHall(town);
const stair = buildDreamStair(town);
// One more Mitra, dreaming out over the edge behind the hall's arches
const dreamer = makeFace({ closed: true, long: true });
dreamer.scale.setScalar(44);
dreamer.position.set(-52, 12, -160);
dreamer.rotation.y = 0.35;
town.add(dreamer);
// Walk-in books (rooms that are open) get an interior instead of a solid footprint
const workshopBook = books.find((b) => b.id === 'night-workshop' && b.hollow);
const workshop = workshopBook ? buildWorkshop(workshopBook, WORKSHOP_SCREEN) : null;
const studioBook = books.find((b) => b.id === 'noise-studio' && b.hollow);
const studio = studioBook ? buildStudio(studioBook, STUDIO_SCREEN) : null;
const paperBook = books.find((b) => b.id === 'paper-house' && b.hollow);
const paper = paperBook ? buildPaperHouse(paperBook, PAPER_SCREEN) : null;
const hollowIds = new Set(books.filter((b) => b.hollow).map((b) => b.id));

const colliders = [
  ...BOOKS.filter((b) => !hollowIds.has(b.id)).map(footprint),
  ...BOOKS.filter((b) => hollowIds.has(b.id)).flatMap((b) => hollowColliders(b)),
  ...(workshop ? workshop.colliders : []),
  ...(studio ? studio.colliders : []),
  ...(paper ? paper.colliders : []),
  ...hallColliders(),
  ...hall.colliders,
  hall.stairsCollider,
  ...tower.colliders,
];
// Where you stand when a door on the tower opens into a room
const ROOM_SPAWNS = {
  'sunlit-hall': { x: 0, z: -60.5, yaw: 0 },
  'night-workshop': { x: -11, z: -10, yaw: Math.PI / 2 },
  'noise-studio': { x: 11, z: 14, yaw: -Math.PI / 2 },
  'paper-house': { x: 17, z: 25.6, yaw: 0 },
};
// Deep links: ?at=hall, ?at=workshop, ?at=studio, ?at=paper (a room), ?at=top or ?at=3 (a landing)
const ROOM_LINKS = { hall: 'sunlit-hall', inside: 'sunlit-hall', workshop: 'night-workshop', lab: 'night-workshop', studio: 'noise-studio', atelier: 'noise-studio', paper: 'paper-house', press: 'paper-house' };
const link = new URLSearchParams(window.location.search).get('at');
const linkedRoom = ROOM_LINKS[link] || null;
const linkedFloor = link === 'top' ? tower.top : THREE.MathUtils.clamp(Math.floor(Number(link)) || 0, 0, tower.top);

// The town and the tower stand far apart; you are kept inside whichever you are in
const bounds = { ...BOUNDS };
const TOWER_BOUNDS = { minX: TOWER.x - 24, maxX: TOWER.x + 24, minZ: TOWER.z - 24, maxZ: TOWER.z + 24 };
Object.assign(bounds, TOWER_BOUNDS);
const player = createPlayer(engine, { start: tower.standAt(linkedFloor), colliders, surfaces: tower.surfaces, bounds, onStep: (pace) => sound.footstep(pace) });
// Developer hook for automated tests only (?debug)
if (new URLSearchParams(window.location.search).has('debug')) window.__mz = { player, progress, stair, workshop, studio, paper, engine, tower };

const interactions = createInteractions(engine, player, {
  prompt: document.getElementById('prompt'),
  list: document.getElementById('actions-list'),
  panel: document.getElementById('actions'),
});

const rooms = createRooms({ engine, player, interactions, progress });
rooms.add({
  id: 'sunlit-hall',
  name: 'The Sunlit Hall',
  model: hall,
  guide: hall.mitra,
  contains: (p) => p.x > HALL.minX && p.x < HALL.maxX && p.z > HALL.minZ && p.z < HALL.maxZ - 0.2,
  order: HALL_PUZZLES,
  thoughts: HALL_THOUGHTS,
  lines: HALL_LINES,
  manifesto: HALL_MANIFESTO,
  puzzles: { horizon: mountHorizon, glass: mountGlass, frame: mountFrame, grid: mountGrid },
});
if (workshop) {
  rooms.add({
    id: 'night-workshop',
    name: 'Night Workshop',
    model: workshop,
    guide: workshop.mitra,
    contains: workshop.contains,
    order: WORKSHOP_PUZZLES,
    thoughts: WORKSHOP_THOUGHTS,
    lines: WORKSHOP_LINES,
    manifesto: WORKSHOP_MANIFESTO,
    puzzles: { bug: mountBug, circuit: mountCircuit, sort: mountSort },
  });
  // The big screen counts the failing tests down to green
  const drawScreen = () => workshop.screen.draw(progress.total('night-workshop') - progress.solvedCount('night-workshop'));
  drawScreen();
  progress.subscribe((event) => event.building === 'night-workshop' && drawScreen());
}
if (studio) {
  rooms.add({
    id: 'noise-studio',
    name: 'The Noise Studio',
    model: studio,
    guide: studio.mitra,
    contains: studio.contains,
    order: STUDIO_PUZZLES,
    thoughts: STUDIO_THOUGHTS,
    lines: STUDIO_LINES,
    manifesto: STUDIO_MANIFESTO,
    puzzles: { layers: mountLayers, tone: mountTone, stamp: mountStamp },
  });
  // The artboard's title bar counts the edits left until the postcard is exported
  const drawTitle = () => studio.titleBar.draw(progress.total('noise-studio') - progress.solvedCount('noise-studio'));
  drawTitle();
  progress.subscribe((event) => event.building === 'noise-studio' && drawTitle());
}
if (paper) {
  rooms.add({
    id: 'paper-house',
    name: 'Paper House',
    model: paper,
    guide: paper.mitra,
    contains: paper.contains,
    order: PAPER_PUZZLES,
    thoughts: PAPER_THOUGHTS,
    lines: PAPER_LINES,
    manifesto: PAPER_MANIFESTO,
    puzzles: { kern: mountKern, anchors: mountAnchors, ink: mountInk },
  });
  // The poster's title bar counts the corrections left until it is approved for print
  const drawProof = () => paper.titleBar.draw(progress.total('paper-house') - progress.solvedCount('paper-house'));
  drawProof();
  progress.subscribe((event) => event.building === 'paper-house' && drawProof());
}
if (window.__mz) window.__mz.hands = rooms.hands;

engine.onUpdate((dt, t) => {
  player.update(dt);
  rooms.update(dt, t);
  if (town.visible) {
    stair.update(dt, t);
    if (studio) studio.update(dt, t, reducedMotion.matches);
    if (paper) paper.update(dt, t, reducedMotion.matches);
  } else tower.update(dt, t);
  interactions.update(dt);
});

// --- The staircase of books grows with every thought found in the hall --------------
const hallFound = () => progress.solvedCount('sunlit-hall');
const hallTotal = HALL_PUZZLES.length;
stair.setProgress(hallFound(), hallTotal, false);
progress.subscribe((event) => {
  if (event.building !== 'sunlit-hall') return;
  stair.setProgress(hallFound(), hallTotal, event.type !== 'reset');
  if (event.type === 'solve') setTimeout(() => toast(hallFound() >= hallTotal ? DREAM_STAIR.opens : DREAM_STAIR.grows, { ms: 4200 }), 2600);
});
interactions.register({
  id: 'dream-stair',
  objects: [],
  listOnly: true,
  at: stair.lookout,
  reach: 9,
  label: () => DREAM_STAIR.label,
  detail: () => DREAM_STAIR.detail(hallFound(), hallTotal),
  use: () => {
    player.faceTowards(STAIR_BASE.x, STAIR_BASE.z);
    announce(DREAM_STAIR.look(hallFound(), hallTotal));
  },
});

// --- Between the tower and its rooms --------------------------------------------------
const world = document.getElementById('world');
const veil = document.getElementById('veil');
const climb = createClimb(FLOORS, TOWER_TEXT);
const TOWER_SUN = new THREE.Vector3(0.42, 0.62, 0.72);
const TOWER_FOLLOW = 5.6;
const roomContains = {
  'sunlit-hall': (p) => p.x > HALL.minX && p.x < HALL.maxX && p.z > HALL.minZ && p.z < HALL.maxZ + 0.6,
  'night-workshop': workshop && workshop.contains,
  'noise-studio': studio && studio.contains,
  'paper-house': paper && paper.contains,
};
let room = null; // the room you are in; null on the tower
let cameFrom = 0; // the landing whose door you took
let crossing = false;

function setPlace(roomId) {
  room = roomId;
  town.visible = Boolean(room);
  tower.group.visible = !room;
  if (room) environment.setSun();
  else environment.setSun(TOWER_SUN, 1.7);
  Object.assign(bounds, room ? BOUNDS : TOWER_BOUNDS);
  player.setGuide(room ? null : tower.guide, room ? undefined : TOWER_FOLLOW);
  climb.setVisible(!room);
}

/** Close the eyes, change place, open them again. */
function cross(change) {
  if (crossing) return;
  crossing = true;
  veil.classList.add('is-shut');
  setTimeout(() => {
    change();
    setTimeout(() => {
      veil.classList.remove('is-shut');
      crossing = false;
    }, 120);
  }, reducedMotion.matches ? 0 : 300);
}

function enterRoom(id) {
  const landing = FLOORS.findIndex((f) => f.room === id) + 1;
  cross(() => {
    cameFrom = landing;
    setPlace(id);
    const { x, z, yaw } = ROOM_SPAWNS[id];
    player.teleport(x, z, yaw);
  });
}

function leaveRoom() {
  cross(() => {
    rooms.hands.putBack();
    setPlace(null);
    const { x, y, z, yaw } = tower.standAt(cameFrom, { door: true });
    player.teleport(x, z, yaw, y);
  });
}

const buildingOf = (id) => BUILDINGS.find((b) => b.id === id);
tower.doors.forEach(({ room: id, floor, objects, at }) => {
  interactions.register({
    id: `door:${id}`,
    objects,
    at,
    reach: 5,
    zone: () => !room && tower.floorAt(player.position) === floor,
    label: () => TOWER_TEXT.enter(buildingOf(id).name),
    detail: () => buildingOf(id).part,
    use: () => enterRoom(id),
  });
});
interactions.register({
  id: 'leave-room',
  objects: [],
  listOnly: true,
  at: () => player.position,
  reach: 1,
  rank: -1, // always on the list, however full the room is
  label: () => (room ? TOWER_TEXT.leave : null),
  use: leaveRoom,
});

tower.landings.forEach((landing, i) =>
  (landing.posters || []).forEach(({ project, objects, at }) =>
    interactions.register({
      id: `project:${project.title}`,
      objects,
      at,
      reach: 5,
      zone: () => !room && tower.floorAt(player.position) === i,
      label: () => TOWER_TEXT.openProject(project.title),
      detail: () => project.tools,
      use: () => window.open(project.link, '_blank', 'noopener'),
    })
  )
);
interactions.register({
  id: 'say-hello',
  objects: [],
  listOnly: true,
  at: () => player.position,
  reach: 1,
  label: () => (!room && tower.floorAt(player.position) === tower.top ? TOWER_TEXT.hello : null),
  use: () => document.getElementById('work-btn').click(),
});

// Climbing by itself, one floor at a time: the way up for keyboards and screen readers
const floorName = (i) => (i === 0 ? TOWER_TEXT.foot[0] : FLOORS[i - 1].name);
function goToFloor(i) {
  if (reducedMotion.matches) {
    const { x, y, z, yaw } = tower.standAt(i);
    player.teleport(x, z, yaw, y);
  } else player.climbTo(tower.floorDistance(i));
}
/** The next landing above (1) or below (−1) where you stand. */
function nextFloor(dir) {
  const d = tower.guide.distanceAt(player.position) / tower.floorDistance(1);
  const i = dir > 0 ? Math.floor(d + 0.2) + 1 : Math.ceil(d - 0.2) - 1;
  return i >= 0 && i <= tower.top ? i : null;
}
[['climb-up', 1, TOWER_TEXT.climb], ['climb-down', -1, TOWER_TEXT.descend]].forEach(([id, dir, label]) =>
  interactions.register({
    id,
    objects: [],
    listOnly: true,
    at: () => player.position,
    reach: 1,
    rank: dir > 0 ? 1 : 2,
    label: () => {
      const i = room ? null : nextFloor(dir);
      return i === null ? null : label(floorName(i));
    },
    use: () => goToFloor(nextFloor(dir)),
  })
);

// --- The whole picture: a wide view of the tower, before the climb and on request -------
const wide = { on: !linkedRoom && !linkedFloor, blend: 1, until: Infinity };
if (!wide.on) wide.blend = 0;
let nowT = 0;
const wideAt = new THREE.Vector3();
const wideTurn = new THREE.Quaternion();
const wideMatrix = new THREE.Matrix4();
const wideTarget = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
engine.onUpdate((dt, t) => {
  nowT = t;
  if (wide.on && t > wide.until) wide.on = false;
  const goal = wide.on ? 1 : 0;
  if (reducedMotion.matches) wide.blend = goal;
  else wide.blend += Math.sign(goal - wide.blend) * Math.min(Math.abs(goal - wide.blend), dt / 2.6);
  world.classList.toggle('is-wide', wide.blend > 0.3);
  environment.update(wide.blend > 0.5 ? wideTarget.set(TOWER.x, 24, TOWER.z) : player.position);
  if (wide.blend <= 0 || room) return;
  const { camera } = engine;
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const narrow = camera.aspect < 0.9;
  const distance = Math.max(narrow ? 0 : 43 / half, (narrow ? 29 : 34) / (half * camera.aspect)) + 14;
  const angle = 0.3 + (reducedMotion.matches ? 0 : Math.sin(t * 0.12) * 0.16);
  wideAt.set(TOWER.x + Math.sin(angle) * distance, 58, TOWER.z + Math.cos(angle) * distance);
  // Leave room for the caption: beside the drawing, or under it on a phone
  const aside = intro.classList.contains('is-gone') || narrow ? 0 : half * camera.aspect * distance * 0.3;
  wideTarget.set(TOWER.x - Math.cos(angle) * aside, narrow ? 1 : 25, TOWER.z + Math.sin(angle) * aside);
  wideTurn.setFromRotationMatrix(wideMatrix.lookAt(wideAt, wideTarget, UP));
  const k = wide.blend * wide.blend * (3 - 2 * wide.blend);
  camera.position.lerp(wideAt, k);
  camera.quaternion.slerp(wideTurn, k);
});
interactions.register({
  id: 'look-back',
  objects: [],
  listOnly: true,
  at: () => player.position,
  reach: 1,
  rank: 3,
  label: () => (!room && tower.floorAt(player.position) !== null ? TOWER_TEXT.look : null),
  use: () => {
    wide.on = true;
    wide.until = nowT + 8;
  },
});

// --- Where am I ---------------------------------------------------------------------
const placeName = document.getElementById('place-name');
const placePart = document.getElementById('place-part');
let lastPlace = '';
let lastFloor;

engine.onUpdate(() => {
  if (intro.classList.contains('is-gone') === false) return;
  if (room) {
    // Walking out through the doorway leads back to the stairs
    if (!crossing && !roomContains[room](player.position)) leaveRoom();
  } else {
    const floor = tower.floorAt(player.position);
    if (floor !== lastFloor) {
      lastFloor = floor;
      const isNew = floor > climb.highest;
      climb.arrive(floor);
      if (isNew) sound.phrase([0, 2, 4].map((n) => n + (floor % 3)));
    }
  }
  const floor = room ? null : lastFloor;
  let place = [TOWER_TEXT.stairs, ''];
  if (room) place = [buildingOf(room).name, buildingOf(room).part];
  else if (floor === 0) place = TOWER_TEXT.foot;
  else if (floor) place = [FLOORS[floor - 1].name, FLOORS[floor - 1].part];
  if (place[0] === lastPlace) return;
  lastPlace = place[0];
  [placeName.textContent, placePart.textContent] = place;
  if (room) announce(`You are in ${place[0]}.`);
});

// --- Intro ----------------------------------------------------------------------------
const loadingNote = document.getElementById('loading-note');
player.setEnabled(false);
setPlace(null);
climb.setVisible(false);
climb.start();
engine.start();
loadingNote.textContent = '';
startBtn.disabled = false;
startBtn.focus();

function beginClimb() {
  intro.classList.add('is-gone');
  intro.setAttribute('aria-hidden', 'true');
  wide.on = false;
  player.setEnabled(true);
  climb.setVisible(!room);
  document.getElementById('actions').focus({ preventScroll: true });
}
startBtn.addEventListener('click', () => {
  beginClimb();
  announce(TOWER_TEXT.startAnnounce);
});
// A deep link skips the picture and goes straight there
if (linkedRoom) enterRoom(linkedRoom);
if (linkedRoom || linkedFloor) beginClimb();

// --- Touch walk pad -------------------------------------------------------------------
document.querySelectorAll('.walk-btn').forEach((btn) => {
  const dir = btn.dataset.walk;
  const on = (e) => {
    e.preventDefault();
    player.setHold(dir, true);
  };
  const off = () => player.setHold(dir, false);
  btn.addEventListener('pointerdown', on);
  btn.addEventListener('pointerup', off);
  btn.addEventListener('pointercancel', off);
  btn.addEventListener('pointerleave', off);
});

// --- Sketchbook & sound -------------------------------------------------------------
mountSketchbook({
  progress,
  buildings: BUILDINGS,
  thoughts: { 'sunlit-hall': HALL_THOUGHTS, 'night-workshop': WORKSHOP_THOUGHTS, 'noise-studio': STUDIO_THOUGHTS, 'paper-house': PAPER_THOUGHTS },
  order: { 'sunlit-hall': HALL_PUZZLES, 'night-workshop': WORKSHOP_PUZZLES, 'noise-studio': STUDIO_PUZZLES, 'paper-house': PAPER_PUZZLES },
  onReset: () => {
    announce('Every thought is hidden again. Reloading the tower…');
    window.location.reload();
  },
});

const soundBtn = document.getElementById('sound-btn');
function toggleSound() {
  const on = sound.toggle();
  soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  announce(on ? 'Ambient sound on.' : 'Ambient sound off.');
  if (on) sound.phrase([0, 2, 4]);
}
soundBtn.addEventListener('click', toggleSound);
window.addEventListener('keydown', (e) => {
  if ((e.key === 'm' || e.key === 'M') && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (document.querySelector('dialog[open]')) return;
    toggleSound();
  }
});
progress.subscribe((event) => {
  if (event.type === 'solve') sound.phrase([0, 2, 4, 5]);
  if (event.type === 'complete') setTimeout(() => sound.phrase([0, 1, 2, 3, 4, 5, 4, 5]), 900);
});

window.addEventListener('beforeunload', () => {
  climb.dispose();
  player.dispose();
  stair.dispose();
  engine.dispose();
});
