/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD
 * ==============================================================================
 * A walkable, sunny town floating on a sea of clouds, in first person. Every book-shaped building
 * is one part of how Mitra thinks; the Sunlit Hall at the cliff edge is open, and its
 * puzzles reveal her thoughts about design.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { createEngine } from './world3d/engine.js';
import { createEnvironment } from './world3d/environment.js';
import { buildGround } from './world3d/town.js';
import { buildClouds } from './world3d/clouds.js';
import { buildSkyTower } from './world3d/skyTower.js';
import { buildBalloons } from './world3d/balloons.js';
import { buildBooks } from './world3d/books.js';
import { buildHall } from './world3d/hall.js';
import { buildLife } from './world3d/life.js';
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
import { START, BOUNDS, BOOKS, HALL, footprint, hallColliders, hollowColliders } from './world3d/layout.js';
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
} from './world/data/mind.js';
import { mountSketchbook } from './world/thoughts.js';
import { mountWork } from './world/work.js';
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

// Intro shortcuts: one button per open room, switched on once the town is built
const ROOM_SPAWNS = { 'sunlit-hall': 'inside', 'night-workshop': 'lab', 'noise-studio': 'atelier', 'paper-house': 'press' };
const roomButtons = BUILDINGS.filter((b) => b.open && ROOM_SPAWNS[b.id]).map((b) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action-btn';
  button.dataset.room = b.id;
  button.disabled = true;
  const part = document.createElement('small');
  part.textContent = b.part;
  button.append(b.name, part);
  return button;
});
document.getElementById('intro-rooms').append(...roomButtons);

// --- World --------------------------------------------------------------------------
const container = document.getElementById('world-canvas');
const engine = createEngine(container);
const environment = createEnvironment(engine);
buildGround(engine.scene);
const clouds = buildClouds(engine.scene);
// Stacked cities rise out of the clouds: one over the left shoulder of the hall, one far off right
const skyTowers = [
  buildSkyTower(engine.scene, { x: -95, z: -235 }, 7, 15),
  buildSkyTower(engine.scene, { x: 210, z: -400 }, 21, 11),
];
const balloons = buildBalloons(engine.scene);

// Signs are painted with the brand fonts, so wait for them first
await Promise.all(
  ['700 64px Fredoka', '700 48px Caveat'].map((f) => document.fonts.load(f).catch(() => null))
);
const books = buildBooks(engine.scene, BOOKS, BUILDINGS);
const hall = buildHall(engine.scene);
const life = buildLife(engine.scene);
const stair = buildDreamStair(engine.scene);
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
  ...life.colliders,
];
// Deep links: ?at=hall (in front of the Sunlit Hall), ?at=inside (in the hall), ?at=studio, ?at=paper …
const SPAWNS = {
  hall: { x: 0, z: -48, yaw: 0 },
  inside: { x: 0, z: -60.5, yaw: 0 },
  arches: { x: 0, z: -71, yaw: 0 },
  sketch: { x: -6, z: -66, yaw: Math.PI / 2 },
  stair: { x: 14, z: -75, yaw: 0.3 },
  workshop: { x: -5.2, z: -10, yaw: Math.PI / 2 },
  lab: { x: -11, z: -10, yaw: Math.PI / 2 },
  studio: { x: 5.2, z: 14, yaw: -Math.PI / 2 },
  atelier: { x: 11, z: 14, yaw: -Math.PI / 2 },
  paper: { x: 17, z: 31.5, yaw: 0 },
  press: { x: 17, z: 25.6, yaw: 0 },
};
const spawn = SPAWNS[new URLSearchParams(window.location.search).get('at')] || START;
const player = createPlayer(engine, { start: spawn, colliders, bounds: BOUNDS, onStep: (pace) => sound.footstep(pace) });
// Developer hook for automated tests only (?debug)
if (new URLSearchParams(window.location.search).has('debug')) window.__mz = { player, progress, stair, workshop, studio, paper, engine };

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
  environment.update(dt, t, player.position);
  life.update(dt, t);
  clouds.update(dt, t);
  skyTowers.forEach((tower) => tower.update(dt, t));
  balloons.update(dt, t);
  stair.update(dt, t);
  rooms.update(dt, t);
  if (studio) studio.update(dt, t, reducedMotion.matches);
  if (paper) paper.update(dt, t, reducedMotion.matches);
  interactions.update(dt);
});

// Knock on the doors of the rooms that are still being built
books.filter((book) => !book.hollow).forEach((book) => {
  const doorMeshes = book.group.children.filter((c) => c.isMesh && c.position.y < 3.4 && Math.abs(c.position.x) < 1.3);
  interactions.register({
    id: `door:${book.id}`,
    objects: doorMeshes,
    at: book.door,
    reach: 4.2,
    label: () => `Knock on ${book.name}`,
    detail: () => book.part,
    use: () => {
      if (book.isMind) toast(`${book.name} — ${book.part}. This room in my head is still being built… soon!`);
      else toast(`${book.name}: ${book.part}.`);
    },
  });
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

// --- Where am I ---------------------------------------------------------------------
const WORKSHOP_INFO = BUILDINGS.find((b) => b.id === 'night-workshop');
const STUDIO_INFO = BUILDINGS.find((b) => b.id === 'noise-studio');
const PAPER_INFO = BUILDINGS.find((b) => b.id === 'paper-house');
const placeName = document.getElementById('place-name');
const placePart = document.getElementById('place-part');
let lastPlace = '';

function placeAt(p) {
  if (workshop && workshop.contains(p)) return [WORKSHOP_INFO.name, WORKSHOP_INFO.part];
  if (studio && studio.contains(p)) return [STUDIO_INFO.name, STUDIO_INFO.part];
  if (paper && paper.contains(p)) return [PAPER_INFO.name, PAPER_INFO.part];
  if (p.z > 28) return ['The Plaza', 'a city inside my head'];
  if (p.z > -50) return ['Main Street', 'walk toward the edge of the sky'];
  if (p.z > -58 || Math.abs(p.x) > 9) return ['The Promenade', 'a sea of clouds below'];
  return ['The Sunlit Hall', 'my love for design'];
}

engine.onUpdate(() => {
  const [name, part] = placeAt(player.position);
  if (name === lastPlace) return;
  lastPlace = name;
  placeName.textContent = name;
  placePart.textContent = part;
  announce(`You are in ${name}.`);
});

// --- Intro ----------------------------------------------------------------------------
const intro = document.getElementById('intro');
const startBtn = document.getElementById('start-btn');
const loadingNote = document.getElementById('loading-note');
player.setEnabled(false);
engine.start();
loadingNote.textContent = '';
[startBtn, ...roomButtons].forEach((button) => {
  button.disabled = false;
});
startBtn.focus();

function beginWalk(message) {
  intro.classList.add('is-gone');
  intro.setAttribute('aria-hidden', 'true');
  player.setEnabled(true);
  document.getElementById('actions').focus({ preventScroll: true });
  if (message) announce(message);
}

startBtn.addEventListener('click', () =>
  beginWalk(
    spawn === START ? 'You are standing in the plaza. The main street leads to the cliff edge, the sea of clouds and the Sunlit Hall.' : ''
  )
);
// The room itself announces where you are and little Mitra says hello
roomButtons.forEach((button) =>
  button.addEventListener('click', () => {
    const { x, z, yaw } = SPAWNS[ROOM_SPAWNS[button.dataset.room]];
    player.teleport(x, z, yaw);
    beginWalk();
  })
);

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
    announce('Every thought is hidden again. Reloading the town…');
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
  player.dispose();
  stair.dispose();
  engine.dispose();
});
