/**
 * ==============================================================================
 * MITRA ZAHIRI — DIGITAL MUSEUM
 * ==============================================================================
 * A high-end, 3D WebGL virtual gallery inspired by Sébastien Lempens.
 * Features:
 * - Monumental exterior museum plaza & facade with towering brutalist pillars.
 * - 3D walking character avatar strolling from outside into the grand interior.
 * - Modular drop-in architecture ready for custom 3D models (GLTF / GLB).
 * - Smooth scroll & drag rail with normalized wheel mechanics.
 * - Raycaster dossier interaction, Web Audio ambience, and GSAP animations.
 * 100% English. Completely eliminates PointerLock for effortless freedom.
 * ==============================================================================
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { buildLouvreHall } from './game/louvreHall.js';
import { createPuzzleState } from './game/puzzleState.js';
import { tracePiecePath, renderRevealArtwork } from './game/revealArt.js';
import { mountPuzzleHud } from './game/puzzleUI.js';
import { mountPuzzleBoard } from './game/puzzleBoard.js';

// ==============================================================================
// 1. CURATED EXHIBIT & PROJECT DATA (100% ENGLISH)
// ==============================================================================
// `fragment` is the trait carried by the puzzle piece hidden behind each work.
const EXHIBITS_DATA = [
  {
    id: 'curator-self',
    number: '00',
    title: 'Untitled (Self-Portrait)',
    subtitle: 'The Curator’s Veiled Canvas',
    desc: 'A canvas that stays veiled until every fragment hidden throughout the galleries has been found and set back in place. Look behind the paintings.',
    tech: ['Puzzle', 'Exploration', 'Curiosity'],
    curatorField: 'Hidden Collection',
    position: { x: 4.5, y: 3.4, z: -3 },
    rotation: { x: 0, y: -Math.PI / 4, z: 0 },
    color: '#a78bfa',
    glowColor: '#c4b5fd',
    scrollProgress: 0.385,
    imageUrl: null,
    mystery: true,
    fragment: 'Wonder',
  },
  {
    id: 'ray-os',
    number: '01',
    title: 'RĀY OS',
    subtitle: 'AI-Powered Pocket Olfactory Scanner',
    desc: 'An embedded sensory scanner integrating micro-sensor arrays with on-device TinyML neural inference to digitize, analyze, and profile volatile aromatic compounds in real time.',
    tech: ['C++', 'ESP32', 'TinyML', 'Embedded Systems', 'Hardware Architecture'],
    curatorField: 'Embedded Systems & Sensory AI',
    position: { x: -4.5, y: 3.4, z: -14 },
    rotation: { x: 0, y: Math.PI / 4, z: 0 },
    color: '#10b981',
    glowColor: '#34d399',
    scrollProgress: 0.48,
    imageUrl: null,
    fragment: 'Curiosity',
  },
  {
    id: 'pooshoo',
    number: '02',
    title: 'PooSHoo',
    subtitle: 'Smart Hardware Device & Flutter Mobile Companion',
    desc: 'An automated pet-care hardware ecosystem paired with a cross-platform Flutter application, communicating over low-latency Bluetooth Low Energy (BLE) with telemetry sync.',
    tech: ['Flutter', 'Dart', 'BLE (Bluetooth)', 'IoT Hardware', 'UI/UX Design'],
    curatorField: 'Mobile Architecture & Physical IoT',
    position: { x: 4.5, y: 3.4, z: -26 },
    rotation: { x: 0, y: -Math.PI / 4, z: 0 },
    color: '#f59e0b',
    glowColor: '#fbbf24',
    scrollProgress: 0.62,
    imageUrl: null,
    fragment: 'Empathy',
  },
  {
    id: 'ideal-systems',
    number: '03',
    title: 'Ideal Systems',
    subtitle: 'Corporate Identity & Monolithic Logo Architecture',
    desc: 'A comprehensive branding system constructed around the geometric morphology of the letter "B", embodying structural precision, digital perspective lines, and scalable design tokens.',
    tech: ['Adobe Illustrator', 'Brand Identity', 'Vector Geometry', 'Grid Systems'],
    curatorField: 'Vector Identity & Typography',
    position: { x: -4.5, y: 3.4, z: -38 },
    rotation: { x: 0, y: Math.PI / 3.5, z: 0 },
    color: '#3b82f6',
    glowColor: '#60a5fa',
    scrollProgress: 0.76,
    imageUrl: null,
    fragment: 'Precision',
  },
  {
    id: 'windmill-brand',
    number: '04',
    title: 'Windmill Brand',
    subtitle: 'Modern Corporate Identity & Artisan Packaging',
    desc: 'A timeless identity bridging heritage artisan aesthetics with contemporary minimalism, translating kinetic rotational momentum into abstract geometric emblems and sustainable packaging kits.',
    tech: ['Logo Design', 'Visual Identity', 'Typography', 'Minimalism'],
    curatorField: 'Abstract Geometry & Editorial Craft',
    position: { x: 4.5, y: 3.4, z: -50 },
    rotation: { x: 0, y: -Math.PI / 3.5, z: 0 },
    color: '#ec4899',
    glowColor: '#f472b6',
    scrollProgress: 0.88,
    imageUrl: null,
    fragment: 'Heritage',
  },
  {
    id: 'karekok-publications',
    number: '05',
    title: 'Karekok Publications',
    subtitle: 'National Exam Prep Book Cover Series (TYT / AYT / LGS)',
    desc: 'A flagship textbook cover collection reaching millions of students nationwide, featuring stark high-contrast typography, mathematical tessellation art, and vibrant modular color coding.',
    tech: ['Cover Design', 'Editorial Grid', 'Color Theory', 'Print Production'],
    curatorField: 'Educational Publishing & Large-Scale Print',
    position: { x: 0, y: 3.4, z: -77 }, // Closes the vista on the end wall
    rotation: { x: 0, y: 0, z: 0 },
    color: '#d4af37',
    glowColor: '#fef08a',
    scrollProgress: 1.0,
    imageUrl: null,
    fragment: 'Impact',
  },
];

// ==============================================================================
// 2. THREE.JS SCENE, CAMERA, & RENDERER SETUP
// ==============================================================================
const container = document.getElementById('webgl-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050609);
scene.fog = new THREE.FogExp2(0x050609, 0.026);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
// Initial camera position outside in the grand plaza
camera.position.set(0, 2.2, 44);
camera.rotation.order = 'YXZ'; // Yaw then pitch, like a visitor turning their head

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // Static shadow map caching
renderer.shadowMap.needsUpdate = true;
container.appendChild(renderer.domElement);

// ==============================================================================
// 3. MONUMENTAL EXTERIOR ARCHITECTURE & PLAZA
// ==============================================================================
// Ambient Cool Night Skylight
const ambientLight = new THREE.AmbientLight(0x101524, 0.65);
scene.add(ambientLight);

// 1. Exterior Stone Plaza Floor (Z = 52 down to Z = 22, Y = 0)
const plazaFloorGeo = new THREE.PlaneGeometry(48, 32);
const plazaFloorMat = new THREE.MeshStandardMaterial({
  color: 0x0a0c14,
  roughness: 0.35,
  metalness: 0.6,
});
const plazaFloor = new THREE.Mesh(plazaFloorGeo, plazaFloorMat);
plazaFloor.rotation.x = -Math.PI / 2;
plazaFloor.position.set(0, 0, 36);
plazaFloor.receiveShadow = true;
scene.add(plazaFloor);

// Plaza Guideline Brass Inlays (Shared geometry & material)
const plazaRunnerGeo = new THREE.BoxGeometry(0.06, 0.02, 28);
const goldMetalMat = new THREE.MeshStandardMaterial({
  color: 0xd4af37,
  roughness: 0.2,
  metalness: 0.95,
});

[-6, 0, 6].forEach((x) => {
  const runner = new THREE.Mesh(plazaRunnerGeo, goldMetalMat);
  runner.position.set(x, 0.01, 36);
  scene.add(runner);
});

// 2. Grand Entrance Stone Steps (Z = 22 to Z = 13, Y ascends from 0.0 to 1.2)
const stepCount = 8;
const stepDepth = (22 - 13) / stepCount;
const stepHeight = 1.2 / stepCount;

const stepMat = new THREE.MeshStandardMaterial({
  color: 0x0c0f18,
  roughness: 0.4,
  metalness: 0.5,
});
const nosingGeo = new THREE.BoxGeometry(26.1, 0.02, 0.04);

for (let i = 0; i < stepCount; i++) {
  const stepGeo = new THREE.BoxGeometry(26, stepHeight * (i + 1), stepDepth);
  const stepMesh = new THREE.Mesh(stepGeo, stepMat);
  stepMesh.position.set(
    0,
    (stepHeight * (i + 1)) / 2,
    22 - i * stepDepth - stepDepth / 2
  );
  stepMesh.receiveShadow = true;
  stepMesh.castShadow = true;
  scene.add(stepMesh);

  // Gilded Step Nosing Strip (reusing nosingGeo and goldMetalMat)
  const nosing = new THREE.Mesh(nosingGeo, goldMetalMat);
  nosing.position.set(
    0,
    stepHeight * (i + 1) + 0.01,
    22 - i * stepDepth - stepDepth
  );
  scene.add(nosing);
}

// 3. Colossal Brutalist Entrance Pillars (Z = 13, Y = 1.2 to 26)
const pillarMat = new THREE.MeshStandardMaterial({
  color: 0x0e111a,
  roughness: 0.65,
  metalness: 0.45,
});
const pillarGeo = new THREE.BoxGeometry(2.4, 25, 2.6);

const pillarPositionsX = [-12, -5.5, 5.5, 12];
pillarPositionsX.forEach((px) => {
  const pillar = new THREE.Mesh(pillarGeo, pillarMat);
  pillar.position.set(px, 1.2 + 12.5, 13);
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  scene.add(pillar);

  // Architectural Ground Uplight shooting beams up each pillar
  const uplight = new THREE.SpotLight(0xffecd1, 16, 28, Math.PI / 5, 0.5, 1.2);
  uplight.position.set(px, 1.3, 15);
  uplight.target = pillar;
  scene.add(uplight.target);
  scene.add(uplight);
});

// 4. Monumental Museum Entablature / Upper Header Facade (Y = 22 to 28, Z = 13)
const entablatureGeo = new THREE.BoxGeometry(32, 6.5, 3.2);
const entablature = new THREE.Mesh(entablatureGeo, pillarMat);
entablature.position.set(0, 24.5, 13);
entablature.castShadow = true;
scene.add(entablature);

// Procedural Gilded Inscription Plaque on Facade
function createFacadeHeaderCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#080a12';
  ctx.fillRect(0, 0, 2048, 512);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6;
  ctx.strokeRect(30, 30, 2048 - 60, 512 - 60);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 96px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('M I T R A   Z A H I R I', 1024, 210);

  ctx.fillStyle = '#d4af37';
  ctx.font = '600 44px "Space Grotesk", monospace';
  ctx.fillText('MUSEUM OF SPATIAL COMPUTING & ARCHITECTURE', 1024, 320);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

const facadePlaque = new THREE.Mesh(
  new THREE.PlaneGeometry(22, 5.2),
  new THREE.MeshStandardMaterial({
    map: createFacadeHeaderCanvas(),
    roughness: 0.3,
    metalness: 0.8,
  })
);
facadePlaque.position.set(0, 24.5, 14.65);
scene.add(facadePlaque);

// 5. Monumental Glass & Brass Portal (Z = 13)
// Smoked Glass Wall
const glassWallMat = new THREE.MeshPhysicalMaterial({
  color: 0x111624,
  transmission: 0.75,
  opacity: 0.85,
  transparent: true,
  roughness: 0.1,
  metalness: 0.2,
  ior: 1.5,
});
const glassWall = new THREE.Mesh(new THREE.PlaneGeometry(28, 18), glassWallMat);
glassWall.position.set(0, 10, 13);
scene.add(glassWall);

// Giant Brass Portal Archway
const portalFrame = new THREE.Mesh(
  new THREE.BoxGeometry(5.8, 8.2, 0.4),
  goldMetalMat
);
portalFrame.position.set(0, 1.2 + 4.1, 13);
scene.add(portalFrame);

// Volumetric Beam streaming out of the portal into the plaza
const portalBeam = new THREE.SpotLight(0xffe8c2, 18, 22, Math.PI / 4, 0.7, 1);
portalBeam.position.set(0, 6, 11);
portalBeam.target.position.set(0, 0, 24);
scene.add(portalBeam.target);
scene.add(portalBeam);

// ==============================================================================
// 4. INTERIOR ROTUNDA & EXHIBITION HALLWAY (Z = 13 down to -75, Y = 1.2)
// ==============================================================================
// Reflective Obsidian Interior Runway Floor
const interiorFloorGeo = new THREE.PlaneGeometry(36, 95);
const interiorFloorMat = new THREE.MeshStandardMaterial({
  color: 0x07090e,
  roughness: 0.12, // Wet obsidian sheen
  metalness: 0.88,
});
const interiorFloor = new THREE.Mesh(interiorFloorGeo, interiorFloorMat);
interiorFloor.rotation.x = -Math.PI / 2;
interiorFloor.position.set(0, 1.2, -34);
interiorFloor.receiveShadow = true;
scene.add(interiorFloor);

// Interior Vaulted Ceiling
const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(36, 95),
  new THREE.MeshStandardMaterial({ color: 0x030406, roughness: 0.95 })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.set(0, 8.6, -34);
scene.add(ceiling);

// Interior Brass Runner Rails (Shared geometry & material)
const interiorRunnerGeo = new THREE.BoxGeometry(0.05, 0.02, 90);
[-4.8, 0, 4.8].forEach((posX) => {
  const guide = new THREE.Mesh(interiorRunnerGeo, goldMetalMat);
  guide.position.set(posX, 1.21, -34);
  scene.add(guide);
});

// Rotunda Circular Gold Ring (at Z = 0)
const rotundaRingGeo = new THREE.RingGeometry(3.6, 3.68, 64);
const rotundaRingMat = new THREE.MeshStandardMaterial({
  color: 0xd4af37,
  roughness: 0.2,
  metalness: 0.95,
  side: THREE.DoubleSide,
});
const rotundaRing = new THREE.Mesh(rotundaRingGeo, rotundaRingMat);
rotundaRing.rotation.x = -Math.PI / 2;
rotundaRing.position.set(0, 1.22, 0);
scene.add(rotundaRing);

// Warm Skylight Beam at Rotunda
const rotundaSpot = new THREE.SpotLight(0xffecd1, 7.5, 18, Math.PI / 4, 0.6, 1);
rotundaSpot.position.set(0, 8.2, 0);
rotundaSpot.target.position.set(0, 1.2, 0);
scene.add(rotundaSpot.target);
scene.add(rotundaSpot);

// Louvre-inspired gallery shell, salon paintings, sculpture & plaza pyramids
buildLouvreHall(scene, { goldMetalMat });

// Floating Atmospheric Dust Particles throughout World
const particleCount = 550;
const particleGeo = new THREE.BufferGeometry();
const particlePositions = new Float32Array(particleCount * 3);

for (let i = 0; i < particleCount * 3; i += 3) {
  particlePositions[i] = (Math.random() - 0.5) * 32;
  particlePositions[i + 1] = Math.random() * 8.5 + 0.4;
  particlePositions[i + 2] = 45 - Math.random() * 120;
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

const particleMat = new THREE.PointsMaterial({
  color: 0xd4af37,
  size: 0.04,
  transparent: true,
  opacity: 0.5,
  blending: THREE.AdditiveBlending,
});
const dustParticles = new THREE.Points(particleGeo, particleMat);
scene.add(dustParticles);

// ==============================================================================
// 5. 3D VISITOR AVATAR (WALKING ENGINE + DROP-IN 3D MODEL SLOT)
// ==============================================================================
const avatarRoot = new THREE.Group();
scene.add(avatarRoot);

// Stylized architectural mannequin group
const proceduralAvatarGroup = new THREE.Group();
avatarRoot.add(proceduralAvatarGroup);

const mannequinMat = new THREE.MeshStandardMaterial({
  color: 0x141824,
  roughness: 0.35,
  metalness: 0.75,
});
const goldAccentMat = new THREE.MeshStandardMaterial({
  color: 0xd4af37,
  roughness: 0.2,
  metalness: 0.95,
  emissive: 0xd4af37,
  emissiveIntensity: 0.2,
});

// Pelvis & Torso
const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.18, 16), mannequinMat);
pelvis.position.y = 0.92;
proceduralAvatarGroup.add(pelvis);

const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.22), mannequinMat);
torso.position.y = 1.22;
torso.castShadow = true;
proceduralAvatarGroup.add(torso);

const spineGold = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.23), goldAccentMat);
spineGold.position.set(0, 1.22, 0.01);
proceduralAvatarGroup.add(spineGold);

// Head & Visor
const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 24), mannequinMat);
head.position.y = 1.56;
head.castShadow = true;
proceduralAvatarGroup.add(head);

const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.12), goldAccentMat);
visor.position.set(0, 1.56, -0.08); // Facing -Z towards museum
proceduralAvatarGroup.add(visor);

// Legs & Walk Pivots
const leftLegPivot = new THREE.Group();
leftLegPivot.position.set(-0.11, 0.88, 0);
proceduralAvatarGroup.add(leftLegPivot);

const leftThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.44, 12), mannequinMat);
leftThigh.position.y = -0.22;
leftThigh.castShadow = true;
leftLegPivot.add(leftThigh);

const leftShin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.42, 12), mannequinMat);
leftShin.position.set(0, -0.62, 0.02);
leftShin.castShadow = true;
leftLegPivot.add(leftShin);

const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.16), goldAccentMat);
leftFoot.position.set(0, -0.84, -0.04);
leftLegPivot.add(leftFoot);

const rightLegPivot = new THREE.Group();
rightLegPivot.position.set(0.11, 0.88, 0);
proceduralAvatarGroup.add(rightLegPivot);

const rightThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.44, 12), mannequinMat);
rightThigh.position.y = -0.22;
rightThigh.castShadow = true;
rightLegPivot.add(rightThigh);

const rightShin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.42, 12), mannequinMat);
rightShin.position.set(0, -0.62, 0.02);
rightShin.castShadow = true;
rightLegPivot.add(rightShin);

const rightFoot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.16), goldAccentMat);
rightFoot.position.set(0, -0.84, -0.04);
rightLegPivot.add(rightFoot);

// Arms
const leftArmPivot = new THREE.Group();
leftArmPivot.position.set(-0.24, 1.36, 0);
proceduralAvatarGroup.add(leftArmPivot);

const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.58, 12), mannequinMat);
leftArm.position.y = -0.29;
leftArm.castShadow = true;
leftArmPivot.add(leftArm);

const rightArmPivot = new THREE.Group();
rightArmPivot.position.set(0.24, 1.36, 0);
proceduralAvatarGroup.add(rightArmPivot);

const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.58, 12), mannequinMat);
rightArm.position.y = -0.29;
rightArm.castShadow = true;
rightArmPivot.add(rightArm);

// Dedicated Avatar Rim Light
const avatarLight = new THREE.PointLight(0xd4af37, 2.2, 5.5);
avatarLight.position.set(0, 2.0, 1.4);
avatarRoot.add(avatarLight);

// ==============================================================================
// 6. 3D VISITOR AVATAR SYSTEM
// ==============================================================================
// Procedural architectural mannequin with kinematic limb articulation serves as the
// native zero-dependency avatar.

// ==============================================================================
// 7. EXHIBIT PLINTHS & FRAMED PROCEDURAL ARTWORKS
// ==============================================================================
const interactiveArtworks = [];

// Power-of-Two (POT: 1024x512) Canvas Texture Optimization
function createProceduralArtworkCanvas(exhibit) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, 1024, 512);
  gradient.addColorStop(0, '#0c101c');
  gradient.addColorStop(1, '#05060a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = exhibit.color;
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 1024 - 56, 512 - 56);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(38, 38, 1024 - 76, 512 - 76);

  if (exhibit.mystery) {
    // Veiled canvas: draped cloth folds and a single question mark
    for (let i = 0; i < 14; i++) {
      const x = 60 + i * 66;
      const fold = ctx.createLinearGradient(x, 0, x + 66, 0);
      fold.addColorStop(0, 'rgba(167, 139, 250, 0.02)');
      fold.addColorStop(0.5, 'rgba(167, 139, 250, 0.12)');
      fold.addColorStop(1, 'rgba(167, 139, 250, 0.02)');
      ctx.fillStyle = fold;
      ctx.fillRect(x, 48, 66, 512 - 96);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.font = 'bold 190px "Cinzel", Georgia, serif';
    ctx.fillText('?', 512, 320);
    ctx.fillStyle = exhibit.color;
    ctx.font = '600 22px "Space Grotesk", monospace';
    ctx.fillText('UNTITLED (SELF-PORTRAIT) // FIND THE SIX FRAGMENTS', 512, 440);
    const veiled = new THREE.CanvasTexture(canvas);
    veiled.needsUpdate = true;
    return veiled;
  }

  ctx.fillStyle = exhibit.color;
  ctx.font = '600 22px "Space Grotesk", monospace';
  ctx.fillText(`EXHIBIT // NO. ${exhibit.number}`, 70, 90);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px "Cinzel", Georgia, serif';
  ctx.fillText(exhibit.title, 70, 155);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 24px "Inter", sans-serif';
  ctx.fillText(exhibit.subtitle, 70, 205);

  // Hexagon geometry emblem
  ctx.save();
  ctx.translate(512, 330);
  ctx.strokeStyle = exhibit.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const x = Math.cos(angle) * 75;
    const y = Math.sin(angle) * 75;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(212, 175, 55, 0.75)';
  ctx.font = '500 18px "Space Grotesk", monospace';
  ctx.fillText('CURATOR: MITRA ZAHIRI // DIGITAL ARCHIVE', 70, 465);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Shared Geometries & Materials across all 5 Exhibition Plinths (Zero Duplication)
const plinthBlockGeo = new THREE.BoxGeometry(4.6, 4.8, 0.6);
const plinthBlockMat = new THREE.MeshStandardMaterial({
  color: 0x0e1118,
  roughness: 0.6,
  metalness: 0.35,
});
const plinthBaseTrimGeo = new THREE.BoxGeometry(4.7, 0.08, 0.7);
const plinthFrameGeo = new THREE.BoxGeometry(3.6, 2.5, 0.14);
const plinthBevelGeo = new THREE.BoxGeometry(3.64, 2.54, 0.04);
const artworkCanvasGeo = new THREE.PlaneGeometry(3.3, 2.2);
const HINGE_OFFSET = 1.8; // Half the frame width

// Puzzle state + hidden fragment resources (shared by every painting)
const puzzle = createPuzzleState(EXHIBITS_DATA.map((ex) => ex.id));
const artworkRegistry = new Map();

const puzzlePieceShape = new THREE.Shape();
tracePiecePath(puzzlePieceShape, -0.4, -0.4, 0.8, 0.8, { top: 1, right: -1, bottom: 1, left: 1 });
const puzzlePieceGeo = new THREE.ExtrudeGeometry(puzzlePieceShape, {
  depth: 0.06,
  bevelEnabled: true,
  bevelThickness: 0.015,
  bevelSize: 0.015,
  bevelSegments: 2,
  curveSegments: 10,
});
puzzlePieceGeo.center();
const puzzlePieceMat = new THREE.MeshStandardMaterial({
  color: 0xd4af37,
  roughness: 0.22,
  metalness: 0.9,
  emissive: 0xfbbf24,
  emissiveIntensity: 0.45,
});

function createGlintTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 244, 214, 1)');
  grad.addColorStop(0.25, 'rgba(251, 191, 36, 0.6)');
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255, 250, 235, 0.9)';
  g.fillRect(31, 4, 2, 56);
  g.fillRect(4, 31, 56, 2);
  return new THREE.CanvasTexture(c);
}
const glintMat = new THREE.SpriteMaterial({
  map: createGlintTexture(),
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

// Build the Exhibition Plinths and Works (5 projects + the veiled self-portrait)
EXHIBITS_DATA.forEach((exhibit) => {
  const group = new THREE.Group();
  group.position.set(exhibit.position.x, 0, exhibit.position.z);
  group.rotation.set(exhibit.rotation.x, exhibit.rotation.y, exhibit.rotation.z);

  // Anthracite Plinth Block (Shared Geometry & Material)
  const block = new THREE.Mesh(plinthBlockGeo, plinthBlockMat);
  block.position.y = 3.6;
  block.castShadow = true;
  block.receiveShadow = true;
  group.add(block);

  // Plinth Base Trim (Shared Geometry & Material)
  const baseTrim = new THREE.Mesh(plinthBaseTrimGeo, goldMetalMat);
  baseTrim.position.y = 1.24;
  group.add(baseTrim);

  // Hinge pivot on the frame's left edge — the painting swings open like a
  // cabinet door to reveal the puzzle fragment hidden in the plinth niche.
  const hinge = new THREE.Group();
  hinge.position.set(-HINGE_OFFSET, 0, 0);
  group.add(hinge);

  // Gilded Outer Frame (Individual Material for Emissive Aura on hover)
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x141824,
    roughness: 0.25,
    metalness: 0.85,
    emissive: 0x000000,
  });
  const frame = new THREE.Mesh(plinthFrameGeo, frameMat);
  frame.position.set(HINGE_OFFSET, 3.6, 0.35);
  hinge.add(frame);

  // Gold Bevel Edge (Shared Geometry & Material)
  const bevel = new THREE.Mesh(plinthBevelGeo, goldMetalMat);
  bevel.position.set(HINGE_OFFSET, 3.6, 0.38);
  hinge.add(bevel);

  // Canvas Artwork (Shared Geometry + Unique POT Texture)
  const canvasTexture = createProceduralArtworkCanvas(exhibit);
  const canvasMesh = new THREE.Mesh(
    artworkCanvasGeo,
    new THREE.MeshStandardMaterial({
      map: canvasTexture,
      roughness: 0.22,
      metalness: 0.15,
    })
  );
  canvasMesh.position.set(HINGE_OFFSET, 3.6, 0.43);
  hinge.add(canvasMesh);

  // Hidden Puzzle Fragment resting in the niche behind the canvas
  const piece = new THREE.Mesh(puzzlePieceGeo, puzzlePieceMat);
  piece.position.set(0, 3.6, 0.31);
  piece.visible = !puzzle.isCollected(exhibit.id);
  group.add(piece);

  // Glint on the frame corner hinting that a fragment is still hidden here
  const glint = new THREE.Sprite(glintMat);
  glint.scale.set(0.55, 0.55, 1);
  glint.position.set(HINGE_OFFSET * 2 - 0.05, 4.82, 0.48);
  glint.visible = !puzzle.isCollected(exhibit.id);
  hinge.add(glint);

  // Static light target so the cone stays put while the painting swings
  const lightTarget = new THREE.Object3D();
  lightTarget.position.set(0, 3.6, 0.43);
  group.add(lightTarget);

  // Overhead Dedicated SpotLight Casting Cone on Artwork
  const spotLight = new THREE.SpotLight(0xfff3db, 14, 12, Math.PI / 4.8, 0.55, 1.2);
  spotLight.position.set(0, 6.8, 1.8);
  spotLight.target = lightTarget;
  spotLight.castShadow = !exhibit.mystery; // Keep shadow-map budget at 5 passes
  group.add(spotLight);

  scene.add(group);

  canvasMesh.userData = {
    exhibitData: exhibit,
    frameRef: frame,
    groupRef: group,
  };
  interactiveArtworks.push(canvasMesh);
  artworkRegistry.set(exhibit.id, { exhibit, hinge, piece, glint, canvasMesh, busy: false });
});

// ==============================================================================
// 8. NAVIGATION, SMOOTH SCROLL RAIL, & MOUSE DRAGGING
// ==============================================================================
let scrollProgress = 0;       // 0.0 (Exterior Plaza) to 1.0 (End of Museum)
let currentScroll = 0;        // Smooth lerped progress
const MIN_Z = 42;             // Starting Z in the exterior plaza
const MAX_Z = -70;            // Final Z inside the gallery

const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
let isAutoTour = false;

const welcomeBanner = document.getElementById('welcome-banner');
function fadeWelcomeBanner() {
  if (welcomeBanner && !welcomeBanner.classList.contains('faded')) {
    welcomeBanner.classList.add('faded');
  }
}

const cursorDot = document.getElementById('cursor-dot');
const cursorRing = document.getElementById('cursor-ring');

// 1. Normalized Mouse Wheel Scrolling
window.addEventListener(
  'wheel',
  (e) => {
    if (isPuzzleUIBlocking()) return;
    if (isAutoTour) isAutoTour = false;

    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 34; // Windows line mode
    else if (e.deltaMode === 2) delta *= 800;

    const step = delta / 980;
    scrollProgress = Math.max(0, Math.min(1, scrollProgress + step));
    fadeWelcomeBanner();
  },
  { passive: true }
);

// 2. Click & Drag Anywhere to Stroll
let isMouseDragging = false;
let dragStartY = 0;
let dragStartScroll = 0;

window.addEventListener('mousedown', (e) => {
  if (
    e.target.closest('#hud-header') ||
    e.target.closest('#hud-footer') ||
    e.target.closest('#exhibit-card') ||
    e.target.closest('#progress-rail') ||
    e.target.closest('#audio-toggle-btn') ||
    e.target.closest('.audio-hud-dock') ||
    e.target.closest('.ui-layer')
  ) {
    return;
  }

  isMouseDragging = true;
  dragStartY = e.clientY;
  dragStartScroll = scrollProgress;
  document.body.classList.add('is-dragging');
});

window.addEventListener('mousemove', (e) => {
  mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;

  if (cursorDot && cursorRing) {
    cursorDot.style.left = `${e.clientX}px`;
    cursorDot.style.top = `${e.clientY}px`;
    cursorRing.style.left = `${e.clientX}px`;
    cursorRing.style.top = `${e.clientY}px`;
  }

  if (isMouseDragging) {
    if (isAutoTour) isAutoTour = false;
    const diffY = dragStartY - e.clientY;
    const sensitivity = 0.0018;
    scrollProgress = Math.max(0, Math.min(1, dragStartScroll + diffY * sensitivity));
    fadeWelcomeBanner();
  }
});

window.addEventListener('mouseup', () => {
  if (isMouseDragging) {
    isMouseDragging = false;
    document.body.classList.remove('is-dragging');
  }
});

// 3. Touch Drag
let touchStartY = 0;
let touchStartScroll = 0;

window.addEventListener(
  'touchstart',
  (e) => {
    if (e.touches && e.touches[0]) {
      touchStartY = e.touches[0].clientY;
      touchStartScroll = scrollProgress;
    }
  },
  { passive: true }
);

window.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches && e.touches[0] && !isPuzzleUIBlocking()) {
      if (isAutoTour) isAutoTour = false;
      const currentY = e.touches[0].clientY;
      const diffY = touchStartY - currentY;
      const sensitivity = 0.0022;
      scrollProgress = Math.max(0, Math.min(1, touchStartScroll + diffY * sensitivity));
      fadeWelcomeBanner();
    }
  },
  { passive: true }
);

// 4. Keyboard Navigation
window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'PageDown') {
    if (isAutoTour) isAutoTour = false;
    scrollProgress = Math.min(1, scrollProgress + 0.06);
    fadeWelcomeBanner();
  } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'PageUp') {
    if (isAutoTour) isAutoTour = false;
    scrollProgress = Math.max(0, scrollProgress - 0.06);
    fadeWelcomeBanner();
  } else if (e.code === 'Home') {
    scrollProgress = 0;
    fadeWelcomeBanner();
  } else if (e.code === 'End') {
    scrollProgress = 1;
    fadeWelcomeBanner();
  } else if (e.code === 'Space') {
    e.preventDefault();
    toggleAutoTour();
    fadeWelcomeBanner();
  }
});

// ==============================================================================
// 9. RAYCASTING & CURATORIAL DOSSIER
// ==============================================================================
const raycaster = new THREE.Raycaster();
const pointerVector = new THREE.Vector2();

const exhibitCard = document.getElementById('exhibit-card');
const cardBadge = document.getElementById('card-badge');
const cardTitle = document.getElementById('card-title');
const cardSubtitle = document.getElementById('card-subtitle');
const cardDesc = document.getElementById('card-desc');
const cardTechList = document.getElementById('card-tech-list');
const cardCurator = document.getElementById('card-curator');
const cardCloseBtn = document.getElementById('card-close-btn');

let currentlyHoveredArtwork = null;
let pinnedArtwork = null;          // Dossier stays open for a clicked painting
let currentDossierExhibit = null;
const cardRevealBtn = document.getElementById('card-reveal-btn');

function syncRevealButton() {
  if (!cardRevealBtn || !currentDossierExhibit) return;
  const found = puzzle.isCollected(currentDossierExhibit.id);
  cardRevealBtn.disabled = found;
  cardRevealBtn.classList.toggle('is-found', found);
  cardRevealBtn.textContent = found
    ? `✓ Fragment found — “${currentDossierExhibit.fragment}”`
    : 'Look behind the painting  (E)';
}

function unpinDossier() {
  pinnedArtwork = null;
  if (!currentlyHoveredArtwork) hideExhibitDossier();
}

function showExhibitDossier(exhibit) {
  currentDossierExhibit = exhibit;
  syncRevealButton();
  cardBadge.textContent = `EXHIBIT // NO. ${exhibit.number}`;
  cardTitle.textContent = exhibit.title;
  cardSubtitle.textContent = exhibit.subtitle;
  cardDesc.textContent = exhibit.desc;
  cardCurator.textContent = exhibit.curatorField;

  cardTechList.innerHTML = '';
  exhibit.tech.forEach((techName) => {
    const pill = document.createElement('span');
    pill.className = 'tech-badge-pill';
    pill.textContent = techName;
    cardTechList.appendChild(pill);
  });

  document.body.classList.add('cursor-hover');

  gsap.killTweensOf(exhibitCard);
  gsap.to(exhibitCard, {
    autoAlpha: 1,
    y: 0,
    duration: 0.4,
    ease: 'power3.out',
  });
}

function hideExhibitDossier() {
  document.body.classList.remove('cursor-hover');

  gsap.killTweensOf(exhibitCard);
  gsap.to(exhibitCard, {
    autoAlpha: 0,
    y: 24,
    duration: 0.3,
    ease: 'power2.in',
  });
}

// Escape dismisses the dossier (the puzzle board handles its own Escape)
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !currentDossierExhibit || isPuzzleUIBlocking()) return;
  if (exhibitCard && exhibitCard.style.visibility === 'hidden') return;
  if (currentlyHoveredArtwork && currentlyHoveredArtwork.userData.frameRef) {
    currentlyHoveredArtwork.userData.frameRef.material.emissive.set(0x000000);
  }
  pinnedArtwork = null;
  currentlyHoveredArtwork = null;
  hideExhibitDossier();
});

if (cardCloseBtn) {
  cardCloseBtn.addEventListener('click', () => {
    pinnedArtwork = null;
    currentlyHoveredArtwork = null;
    hideExhibitDossier();
  });
}

let hasPendingRaycast = false;

function updateRaycastInteraction() {
  if (!hasPendingRaycast || isPuzzleUIBlocking()) return;
  hasPendingRaycast = false;

  raycaster.setFromCamera(pointerVector, camera);
  const intersects = raycaster.intersectObjects(interactiveArtworks, false);

  if (intersects.length > 0) {
    const hitArtwork = intersects[0].object;
    const exhibit = hitArtwork.userData.exhibitData;

    if (currentlyHoveredArtwork !== hitArtwork) {
      if (currentlyHoveredArtwork && currentlyHoveredArtwork.userData.frameRef) {
        currentlyHoveredArtwork.userData.frameRef.material.emissive.set(0x000000);
      }

      currentlyHoveredArtwork = hitArtwork;
      if (!pinnedArtwork) showExhibitDossier(exhibit);

      if (hitArtwork.userData.frameRef) {
        hitArtwork.userData.frameRef.material.emissive.set(exhibit.color);
        hitArtwork.userData.frameRef.material.emissiveIntensity = 0.55;
      }
    }
  } else {
    if (currentlyHoveredArtwork) {
      if (currentlyHoveredArtwork.userData.frameRef) {
        currentlyHoveredArtwork.userData.frameRef.material.emissive.set(0x000000);
      }
      currentlyHoveredArtwork = null;
      if (!pinnedArtwork) hideExhibitDossier();
    }
  }
}

// Throttled pointer tracking (raycasting executes synchronized to RAF)
window.addEventListener(
  'pointermove',
  (e) => {
    pointerVector.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerVector.y = -(e.clientY / window.innerHeight) * 2 + 1;
    hasPendingRaycast = true;
  },
  { passive: true }
);

// Click artwork to glide directly into close focus
window.addEventListener('click', (e) => {
  if (
    e.target.closest('#hud-header') ||
    e.target.closest('#hud-footer') ||
    e.target.closest('#exhibit-card') ||
    e.target.closest('#audio-toggle-btn') ||
    e.target.closest('.audio-hud-dock') ||
    e.target.closest('.ui-layer')
  ) {
    return;
  }

  raycaster.setFromCamera(pointerVector, camera);
  const intersects = raycaster.intersectObjects(interactiveArtworks, false);

  if (intersects.length > 0) {
    const exhibit = intersects[0].object.userData.exhibitData;
    if (exhibit && typeof exhibit.scrollProgress === 'number') {
      isAutoTour = false;
      scrollProgress = exhibit.scrollProgress;
      pinnedArtwork = intersects[0].object;
      showExhibitDossier(exhibit);
      playAcousticChime(Number(exhibit.number));
    }
  }
});

// ==============================================================================
// 10. HUD TELEMETRY, PROGRESS SCRUBBING, & AUTO-TOUR
// ==============================================================================
const roomIndicator = document.getElementById('room-indicator');
const depthReadout = document.getElementById('depth-readout');
const progressThumb = document.getElementById('progress-thumb');
const scrollPercentage = document.getElementById('scroll-percentage');
const navNodes = document.querySelectorAll('.nav-node');
const tourBtn = document.getElementById('tour-btn');

// Atmosphere Lighting Presets (Void, Dusk, Neo)
const ATMOSPHERES = [
  {
    name: 'VOID',
    bg: '#050609',
    fog: '#050609',
    ambient: '#101524',
    portal: '#ffe8c2',
  },
  {
    name: 'DUSK',
    bg: '#180c08',
    fog: '#180c08',
    ambient: '#3a1e12',
    portal: '#ff9858',
  },
  {
    name: 'NEO',
    bg: '#040d12',
    fog: '#040d12',
    ambient: '#06262e',
    portal: '#38efc6',
  },
];

let currentAtmosphereIdx = 0;
const atmosphereBtn = document.getElementById('atmosphere-btn');
const atmosphereLabel = document.getElementById('atmosphere-label');

if (atmosphereBtn) {
  atmosphereBtn.addEventListener('click', () => {
    currentAtmosphereIdx = (currentAtmosphereIdx + 1) % ATMOSPHERES.length;
    const preset = ATMOSPHERES[currentAtmosphereIdx];

    if (atmosphereLabel) {
      atmosphereLabel.textContent = preset.name;
    }

    const targetBg = new THREE.Color(preset.bg);
    const targetFog = new THREE.Color(preset.fog);
    const targetAmbient = new THREE.Color(preset.ambient);
    const targetPortal = new THREE.Color(preset.portal);

    gsap.to(scene.background, {
      r: targetBg.r,
      g: targetBg.g,
      b: targetBg.b,
      duration: 1.2,
      ease: 'power2.out',
    });

    gsap.to(scene.fog.color, {
      r: targetFog.r,
      g: targetFog.g,
      b: targetFog.b,
      duration: 1.2,
      ease: 'power2.out',
    });

    gsap.to(ambientLight.color, {
      r: targetAmbient.r,
      g: targetAmbient.g,
      b: targetAmbient.b,
      duration: 1.2,
      ease: 'power2.out',
    });

    gsap.to(portalBeam.color, {
      r: targetPortal.r,
      g: targetPortal.g,
      b: targetPortal.b,
      duration: 1.2,
      ease: 'power2.out',
    });

    playAcousticChime(currentAtmosphereIdx + 2);
  });
}

function toggleAutoTour() {
  isAutoTour = !isAutoTour;
  if (tourBtn) {
    tourBtn.classList.toggle('playing', isAutoTour);
  }
}

if (tourBtn) {
  tourBtn.addEventListener('click', toggleAutoTour);
}

navNodes.forEach((node) => {
  node.addEventListener('click', () => {
    const targetProg = parseFloat(node.getAttribute('data-progress'));
    if (!isNaN(targetProg)) {
      isAutoTour = false;
      scrollProgress = targetProg;
      fadeWelcomeBanner();
      playAcousticChime();
    }
  });
});

// Interactive Progress Rail scrubbing
const progressRail = document.getElementById('progress-rail');
if (progressRail) {
  const updateProgressFromRail = (clientY) => {
    const rect = progressRail.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    if (isAutoTour) isAutoTour = false;
    scrollProgress = ratio;
    fadeWelcomeBanner();
  };

  progressRail.addEventListener('click', (e) => {
    updateProgressFromRail(e.clientY);
  });

  let isRailDragging = false;
  progressRail.addEventListener('mousedown', (e) => {
    isRailDragging = true;
    updateProgressFromRail(e.clientY);
  });
  window.addEventListener('mousemove', (e) => {
    if (isRailDragging) updateProgressFromRail(e.clientY);
  });
  window.addEventListener('mouseup', () => {
    if (isRailDragging) isRailDragging = false;
  });
}

// ==============================================================================
// 11. GENERATIVE WEB AUDIO AMBIENCE & ACCESSIBLE HUD CONTROLS
// ==============================================================================
let audioCtx = null;
let masterGainNode = null;
let isAudioActive = false;

// Cached DOM elements
const soundBtn = document.getElementById('sound-btn');
const audioToggleBtn = document.getElementById('audio-toggle-btn');
const audioStatusText = document.getElementById('audio-status-text');
const a11yAnnouncer = document.getElementById('a11y-announcer');

function initWebAudio() {
  if (audioCtx) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  audioCtx = new AudioContext();

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(260, audioCtx.currentTime);

  masterGainNode = audioCtx.createGain();
  masterGainNode.gain.setValueAtTime(0, audioCtx.currentTime);

  [55.0, 82.4, 110.0].forEach((freq) => {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    const lfo = audioCtx.createOscillator();
    lfo.frequency.setValueAtTime(0.06, audioCtx.currentTime);
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.setValueAtTime(2.0, audioCtx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start();

    osc.connect(filter);
    osc.start();
  });

  filter.connect(masterGainNode);
  masterGainNode.connect(audioCtx.destination);
}

function updateAudioUIState() {
  // Sync top HUD sound button
  if (soundBtn) {
    soundBtn.classList.toggle('active', isAudioActive);
    soundBtn.setAttribute('aria-pressed', isAudioActive ? 'true' : 'false');
    soundBtn.setAttribute('title', isAudioActive ? 'Mute Ambient Audio' : 'Enable Ambient Audio');
  }

  // Sync fixed bottom-right audio toggle button
  if (audioToggleBtn) {
    audioToggleBtn.classList.toggle('is-playing', isAudioActive);
    audioToggleBtn.setAttribute('aria-pressed', isAudioActive ? 'true' : 'false');
    audioToggleBtn.setAttribute(
      'aria-label',
      isAudioActive ? 'Mute Museum Ambience (Currently Playing)' : 'Unmute Museum Ambience (Currently Muted)'
    );
  }

  // Update status text pill
  if (audioStatusText) {
    audioStatusText.textContent = isAudioActive ? 'AUDIO ON' : 'AUDIO OFF';
  }

  // Screen reader polite announcement (WCAG 2.2 AA)
  if (a11yAnnouncer) {
    a11yAnnouncer.textContent = isAudioActive
      ? 'Museum audio ambience activated.'
      : 'Museum audio ambience muted.';
  }
}

function toggleAudio() {
  initWebAudio();
  if (!audioCtx) return;

  isAudioActive = !isAudioActive;

  if (isAudioActive) {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (masterGainNode) {
      masterGainNode.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGainNode.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 0.15);
    }
  } else {
    if (masterGainNode) {
      masterGainNode.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGainNode.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
    }
    // Suspend context after smooth fade out to save CPU cycles
    setTimeout(() => {
      if (!isAudioActive && audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend();
      }
    }, 180);
  }

  updateAudioUIState();
}

// Attach event listeners defensively
if (soundBtn) {
  soundBtn.addEventListener('click', toggleAudio);
}

if (audioToggleBtn) {
  audioToggleBtn.addEventListener('click', (e) => {
    e.preventDefault();
    toggleAudio();
  });
}

// Global keyboard shortcut: 'M' toggles audio (when not in an input)
window.addEventListener('keydown', (e) => {
  if ((e.key === 'm' || e.key === 'M') && !e.target.matches('input, textarea, select')) {
    toggleAudio();
  }
});

function playAcousticChime(noteIndex = 1) {
  if (!audioCtx || !isAudioActive) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  const scale = [261.63, 329.63, 392.0, 523.25, 659.25];
  const freq = scale[noteIndex % scale.length];

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 1.2);

  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.06, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 1.6);
}

window.addEventListener('pointerdown', () => {
  if (!audioCtx) initWebAudio();
}, { once: true });

// ==============================================================================
// 11b. PUZZLE HUNT — LOOK BEHIND THE PAINTINGS
// ==============================================================================
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const lookPrompt = document.getElementById('look-prompt');
const lookPromptText = document.getElementById('look-prompt-text');
const museumToast = document.getElementById('museum-toast');
let promptExhibit = null;
let promptDirty = true;
let revealsInFlight = 0;
let toastTimer = null;

// Overridden once the assembly board is mounted
let isPuzzleUIBlocking = () => false;

function announce(message) {
  if (!a11yAnnouncer) return;
  a11yAnnouncer.textContent = '';
  requestAnimationFrame(() => {
    a11yAnnouncer.textContent = message;
  });
}

function showToast(html) {
  if (!museumToast) return;
  museumToast.innerHTML = html;
  museumToast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => museumToast.classList.remove('is-visible'), 3600);
}

function findPromptExhibit() {
  let best = null;
  let bestDist = 0.03;
  EXHIBITS_DATA.forEach((ex) => {
    const d = Math.abs(currentScroll - ex.scrollProgress);
    if (d < bestDist && !puzzle.isCollected(ex.id) && !artworkRegistry.get(ex.id).busy) {
      best = ex;
      bestDist = d;
    }
  });
  return best;
}

function updateLookPrompt() {
  if (!lookPrompt) return;
  const next = isPuzzleUIBlocking() ? null : findPromptExhibit();
  if (next === promptExhibit && !promptDirty) return;
  promptDirty = false;
  promptExhibit = next;
  if (next) {
    lookPromptText.textContent = `Look behind “${next.title}”`;
    lookPrompt.hidden = false;
  } else {
    lookPrompt.hidden = true;
  }
}

function playDiscoveryChord() {
  [0, 2, 4].forEach((note, i) => setTimeout(() => playAcousticChime(note), i * 140));
}

function onFragmentCollected(exhibit, entry) {
  puzzle.collect(exhibit.id);
  entry.glint.visible = false;
  syncRevealButton();
  playDiscoveryChord();
  const n = puzzle.collectedCount;
  const done = n === puzzle.total;
  showToast(
    `<span class="toast-eyebrow">FRAGMENT ${n} / ${puzzle.total}</span>` +
      `<strong>${exhibit.fragment}</strong>` +
      `<span class="toast-sub">${
        done ? 'All fragments found — open the puzzle to assemble them.' : 'Hidden behind ' + exhibit.title
      }</span>`
  );
  announce(
    `Fragment ${n} of ${puzzle.total} found behind ${exhibit.title}: ${exhibit.fragment}.` +
      (done ? ' All fragments found. Open the puzzle (P) to assemble them.' : '')
  );
}

function finishReveal(entry) {
  entry.busy = false;
  revealsInFlight = Math.max(0, revealsInFlight - 1);
  promptDirty = true;
}

function revealFragmentBehind(exhibit) {
  const entry = exhibit && artworkRegistry.get(exhibit.id);
  if (!entry || entry.busy || puzzle.isCollected(exhibit.id)) return;

  entry.busy = true;
  revealsInFlight++;
  promptDirty = true;
  isAutoTour = false;
  if (tourBtn) tourBtn.classList.remove('playing');
  scrollProgress = exhibit.scrollProgress;

  const { hinge, piece } = entry;
  gsap.killTweensOf([hinge.rotation, piece.position, piece.rotation, piece.scale]);

  // Reduced motion: no swinging door or spinning piece — the find is instant
  if (prefersReducedMotion.matches) {
    piece.visible = false;
    onFragmentCollected(exhibit, entry);
    finishReveal(entry);
    renderer.shadowMap.needsUpdate = true;
    return;
  }

  gsap
    .timeline({ onComplete: () => finishReveal(entry) })
    .to(hinge.rotation, { y: -1.15, duration: 0.9, ease: 'power3.inOut' })
    .to(piece.position, { z: 1.05, y: 3.85, duration: 0.7, ease: 'power2.out' }, '-=0.25')
    .to(piece.rotation, { y: Math.PI * 2, duration: 1.1, ease: 'power2.inOut' }, '<')
    .add(() => onFragmentCollected(exhibit, entry))
    .to(piece.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.45, ease: 'back.in(2)' }, '+=0.35')
    .add(() => {
      piece.visible = false;
    })
    .to(hinge.rotation, { y: 0, duration: 0.9, ease: 'power3.inOut' }, '+=0.15');
}

if (cardRevealBtn) {
  cardRevealBtn.addEventListener('click', () => revealFragmentBehind(currentDossierExhibit));
}
if (lookPrompt) {
  lookPrompt.addEventListener('click', () => revealFragmentBehind(promptExhibit));
}

window.addEventListener('keydown', (e) => {
  if (e.code !== 'KeyE' || e.repeat || isPuzzleUIBlocking()) return;
  if (e.target.matches && e.target.matches('input, textarea, select')) return;
  revealFragmentBehind(promptExhibit || (pinnedArtwork && pinnedArtwork.userData.exhibitData));
});

// Fragment inventory HUD + the hidden artwork the fragments are cut from
const puzzlePieces = EXHIBITS_DATA.map((ex) => ({ id: ex.id, fragment: ex.fragment, title: ex.title }));
const puzzleHud = mountPuzzleHud({ puzzle, pieces: puzzlePieces });
const revealArtworkReady = renderRevealArtwork();
revealArtworkReady.then((artwork) => puzzleHud.setArtwork(artwork));

// Returns every painting & hidden fragment to its untouched state (after a reset)
function resetHiddenFragments() {
  artworkRegistry.forEach((entry) => {
    gsap.killTweensOf([entry.hinge.rotation, entry.piece.position, entry.piece.rotation, entry.piece.scale]);
    entry.busy = false;
    entry.hinge.rotation.y = 0;
    entry.piece.position.set(0, 3.6, 0.31);
    entry.piece.rotation.set(0, 0, 0);
    entry.piece.scale.set(1, 1, 1);
    entry.piece.visible = true;
    entry.glint.visible = true;
  });
  revealsInFlight = 0;
  promptDirty = true;
  renderer.shadowMap.needsUpdate = true;
  syncRevealButton();
}

const puzzleBoard = mountPuzzleBoard({
  puzzle,
  pieces: puzzlePieces,
  artworkReady: revealArtworkReady,
  announce,
  onPlace: (slotIndex) => playAcousticChime(slotIndex),
  onReset: resetHiddenFragments,
});
isPuzzleUIBlocking = () => puzzleBoard.isOpen();

// --- The payoff: the veiled self-portrait becomes the signed canvas ---------------
const selfPortrait = EXHIBITS_DATA.find((ex) => ex.mystery);
const selfPortraitOriginal = selfPortrait
  ? { title: selfPortrait.title, subtitle: selfPortrait.subtitle, desc: selfPortrait.desc }
  : null;
let revealTexture = null;
let veiledTexture = null;

function unveilSelfPortrait() {
  const entry = selfPortrait && artworkRegistry.get(selfPortrait.id);
  if (!entry) return;
  revealArtworkReady.then((artwork) => {
    const material = entry.canvasMesh.material;
    if (!veiledTexture) veiledTexture = material.map;
    if (!revealTexture) {
      revealTexture = new THREE.CanvasTexture(artwork);
      revealTexture.colorSpace = THREE.SRGBColorSpace;
    }
    material.map = revealTexture;
    material.emissive.set(0xffffff);
    material.emissiveMap = revealTexture;
    material.emissiveIntensity = 0.35;
    material.needsUpdate = true;
  });
  Object.assign(selfPortrait, {
    title: 'Self-Portrait (Signed)',
    subtitle: 'Mitra Zahiri — assembled from six fragments',
    desc: 'Wonder, curiosity, empathy, precision, heritage and impact: the six traits hidden behind the works in this museum, set back together into a single signature.',
  });
  if (currentDossierExhibit === selfPortrait) showExhibitDossier(selfPortrait);
}

function veilSelfPortrait() {
  const entry = selfPortrait && artworkRegistry.get(selfPortrait.id);
  if (!entry || !veiledTexture) return;
  const material = entry.canvasMesh.material;
  material.map = veiledTexture;
  material.emissive.set(0x000000);
  material.emissiveMap = null;
  material.emissiveIntensity = 1;
  material.needsUpdate = true;
  Object.assign(selfPortrait, selfPortraitOriginal);
}

function celebrateCompletion() {
  [0, 1, 2, 3, 4, 3, 4].forEach((note, i) => setTimeout(() => playAcousticChime(note), i * 160));
  showToast(
    '<span class="toast-eyebrow">THE HIDDEN CANVAS</span><strong>You found me.</strong>' +
      '<span class="toast-sub">The self-portrait in the rotunda is now signed.</span>'
  );
}

puzzle.subscribe((event) => {
  if (event.type === 'complete') {
    unveilSelfPortrait();
    celebrateCompletion();
  } else if (event.type === 'reset') {
    veilSelfPortrait();
  }
});
if (puzzle.isComplete()) unveilSelfPortrait();

const puzzleOpenBtn = document.getElementById('puzzle-open-btn');
if (puzzleOpenBtn) {
  puzzleOpenBtn.addEventListener('click', () => {
    isAutoTour = false;
    if (tourBtn) tourBtn.classList.remove('playing');
    puzzleBoard.open();
  });
}

window.addEventListener('keydown', (e) => {
  if (e.code !== 'KeyP' || e.repeat || isPuzzleUIBlocking()) return;
  if (e.target.matches && e.target.matches('input, textarea, select')) return;
  puzzleBoard.open();
});

// ==============================================================================
// 12. MAIN ANIMATION & AVATAR LOCOMOTION LOOP
// ==============================================================================
let lastTimestamp = performance.now();
let lastScrollProgress = 0;
let walkCyclePhase = 0;
let gazeYaw = 0;
const GAZE_RANGE = 0.07; // Scroll distance within which the visitor turns toward a work
let animFrameId = null;

// Telemetry DOM Cache Guards (Eliminates Layout Thrashing in RAF)
let lastDisplayedPct = -1;
let lastDisplayedDepth = '';
let lastActiveRoomName = '';
let lastActiveNodeIdx = -1;

function animate() {
  animFrameId = requestAnimationFrame(animate);

  const currentTimestamp = performance.now();
  const delta = Math.min((currentTimestamp - lastTimestamp) / 1000, 0.1);
  const elapsedTime = currentTimestamp * 0.001;
  lastTimestamp = currentTimestamp;

  // 1. Auto-Tour Progress
  if (isAutoTour) {
    scrollProgress += 0.00032;
    if (scrollProgress >= 1.0) scrollProgress = 0;
  }

  // 2. Smooth Lerp Scroll & Mouse Coordinates
  currentScroll += (scrollProgress - currentScroll) * 0.065;
  mouse.x += (mouse.targetX - mouse.x) * 0.08;
  mouse.y += (mouse.targetY - mouse.y) * 0.08;

  // 3. Avatar Walking Locomotion & Spatial Trajectory
  const cameraTargetZ = MIN_Z + currentScroll * (MAX_Z - MIN_Z);
  const avatarTargetZ = cameraTargetZ - 4.2;

  // Stair elevation profile:
  // In Plaza (Z > 22): Y = 0.0
  // On Grand Steps (13 < Z <= 22): smoothly ascends to 1.2
  // Inside Museum (Z <= 13): Y = 1.2
  let avatarElevation = 0.0;
  if (avatarTargetZ > 22) {
    avatarElevation = 0.0;
  } else if (avatarTargetZ > 13) {
    const t = (22 - avatarTargetZ) / (22 - 13);
    avatarElevation = t * 1.2;
  } else {
    avatarElevation = 1.2;
  }

  avatarRoot.position.set(0, avatarElevation, avatarTargetZ);

  // Avatar walk cycle kinematics
  const strollVelocity = Math.abs(currentScroll - lastScrollProgress);
  lastScrollProgress = currentScroll;
  const isStrolling = strollVelocity > 0.00012 || isAutoTour;

  if (isStrolling || revealsInFlight > 0) {
    // Dynamic Shadow Map Update only when motion occurs (Saves 5 passes when idle)
    renderer.shadowMap.needsUpdate = true;
  }

  if (isStrolling) {
    walkCyclePhase += delta * (strollVelocity * 240 + (isAutoTour ? 4.2 : 0));
    const legAngle = Math.sin(walkCyclePhase * 7) * 0.58;
    const armAngle = -Math.sin(walkCyclePhase * 7) * 0.44;

    leftLegPivot.rotation.x = legAngle;
    rightLegPivot.rotation.x = -legAngle;
    leftArmPivot.rotation.x = armAngle;
    rightArmPivot.rotation.x = -armAngle;

    proceduralAvatarGroup.position.y = Math.abs(Math.sin(walkCyclePhase * 14)) * 0.04;
    head.rotation.y = Math.sin(walkCyclePhase * 7) * 0.05;
  } else {
    // Idle breathing posture
    leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0, 8, delta);
    rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, 0, 8, delta);
    leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, 0, 8, delta);
    rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, 0, 8, delta);
    proceduralAvatarGroup.position.y = Math.sin(elapsedTime * 2.2) * 0.012;
  }

  // 4. Camera Follows Avatar Smoothly from Behind
  camera.position.z = avatarTargetZ + 4.2;
  camera.position.y = avatarElevation + 1.85 + mouse.y * 0.35;
  camera.position.x = mouse.x * 0.9;
  // 4b. Visitor gaze: turn toward the nearest work so it is framed, not beside you
  let gazeTarget = 0;
  let gazeDist = GAZE_RANGE;
  let gazeExhibit = null;
  EXHIBITS_DATA.forEach((ex) => {
    const d = Math.abs(currentScroll - ex.scrollProgress);
    if (d < gazeDist) {
      gazeDist = d;
      gazeExhibit = ex;
    }
  });
  if (gazeExhibit) {
    const w = 1 - gazeDist / GAZE_RANGE;
    const weight = w * w * (3 - 2 * w); // smoothstep
    const dx = gazeExhibit.position.x - camera.position.x;
    const dz = gazeExhibit.position.z - camera.position.z;
    if (dz < 0) gazeTarget = Math.atan2(-dx, -dz) * 0.82 * weight;
  }
  gazeYaw = THREE.MathUtils.damp(gazeYaw, gazeTarget, 3.2, delta);
  camera.rotation.y = -mouse.x * 0.06 + gazeYaw;
  camera.rotation.x = mouse.y * 0.035;

  // 5. Floating Dust Animation
  if (dustParticles) {
    dustParticles.rotation.y = elapsedTime * 0.012;
  }

  // 5b. Fragment glints breathe so visitors notice paintings still hiding a piece
  glintMat.opacity = 0.45 + Math.sin(elapsedTime * 2.6) * 0.35;
  glintMat.rotation = elapsedTime * 0.4;

  // 5c. Proximity prompt & auto-unpin of the dossier when strolling away
  updateLookPrompt();
  if (pinnedArtwork) {
    const pinnedEx = pinnedArtwork.userData.exhibitData;
    if (Math.abs(currentScroll - pinnedEx.scrollProgress) > 0.09) unpinDossier();
  }

  // 6. Synchronized Raycasting (Executed at display refresh rate, only when pointer moved)
  updateRaycastInteraction();

  // 7. HUD Telemetry Updates (Guarded with State Cache: 0 Reflows when values unchanged)
  const pct = Math.round(currentScroll * 100);
  if (pct !== lastDisplayedPct) {
    lastDisplayedPct = pct;
    if (scrollPercentage) {
      scrollPercentage.textContent = `${pct.toString().padStart(2, '0')}%`;
    }
    if (progressThumb) {
      progressThumb.style.height = `${pct}%`;
    }
  }

  const depthStr = `Z: ${cameraTargetZ.toFixed(1)}m`;
  if (depthStr !== lastDisplayedDepth) {
    lastDisplayedDepth = depthStr;
    if (depthReadout) {
      depthReadout.textContent = depthStr;
    }
  }

  // Telemetry Stage & Stepper Activation
  let currentRoomName = 'STAGE 01 // EXTERIOR PLAZA';
  let activeNodeIdx = 0;

  if (currentScroll > 0.94) {
    currentRoomName = 'STAGE 08 // KAREKOK ARCHIVE';
    activeNodeIdx = 7;
  } else if (currentScroll > 0.82) {
    currentRoomName = 'STAGE 07 // WINDMILL BRAND';
    activeNodeIdx = 6;
  } else if (currentScroll > 0.70) {
    currentRoomName = 'STAGE 06 // IDEAL SYSTEMS';
    activeNodeIdx = 5;
  } else if (currentScroll > 0.55) {
    currentRoomName = 'STAGE 05 // POOSHOO COMPANION';
    activeNodeIdx = 4;
  } else if (currentScroll > 0.42) {
    currentRoomName = 'STAGE 04 // RĀY OS SENSORY';
    activeNodeIdx = 3;
  } else if (currentScroll > 0.28) {
    currentRoomName = 'STAGE 03 // INTERIOR ROTUNDA';
    activeNodeIdx = 2;
  } else if (currentScroll > 0.12) {
    currentRoomName = 'STAGE 02 // MONUMENTAL PORTAL & STEPS';
    activeNodeIdx = 1;
  }

  if (roomIndicator && currentRoomName !== lastActiveRoomName) {
    lastActiveRoomName = currentRoomName;
    roomIndicator.textContent = currentRoomName;
  }

  if (activeNodeIdx !== lastActiveNodeIdx) {
    lastActiveNodeIdx = activeNodeIdx;
    navNodes.forEach((node, idx) => {
      node.classList.toggle('active', idx === activeNodeIdx);
    });
  }

  // Render Scene
  renderer.render(scene, camera);
}

animate();

// ==============================================================================
// 13. RESPONSIVE RESIZE
// ==============================================================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.needsUpdate = true;
});

// ==============================================================================
// 14. COMPLETE SCENE & GPU RESOURCE DISPOSAL LIFECYCLE (ECC MANDATE)
// ==============================================================================
export function disposeThreeScene() {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
  }

  scene.traverse((node) => {
    if (node.geometry) {
      node.geometry.dispose();
    }
    if (node.material) {
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach((mat) => {
        const textureKeys = [
          'map', 'alphaMap', 'aoMap', 'bumpMap', 'displacementMap',
          'emissiveMap', 'envMap', 'lightMap', 'metalnessMap',
          'normalMap', 'roughnessMap'
        ];
        textureKeys.forEach((key) => {
          if (mat[key] && typeof mat[key].dispose === 'function') {
            mat[key].dispose();
          }
        });
        mat.dispose();
      });
    }
  });

  // Textures swapped off the self-portrait are not reachable via the traversal
  [revealTexture, veiledTexture].forEach((tex) => tex && tex.dispose());

  if (renderer) {
    renderer.dispose();
  }
}

window.addEventListener('beforeunload', disposeThreeScene);
