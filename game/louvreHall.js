/**
 * ==============================================================================
 * MITRA ZAHIRI — DIGITAL MUSEUM · LOUVRE-INSPIRED GALLERY ARCHITECTURE
 * ==============================================================================
 * Builds the classical "Grande Galerie" shell around the exhibition runway:
 * damask-red walls, stone pilasters with gilded capitals, a ribbed vault with a
 * long skylight, salon-hung paintings, marble busts, velvet rope barriers and
 * the glass pyramids on the exterior plaza.
 *
 * Performance notes:
 * - Repeated elements (pilasters, capitals, ribs, frames, stanchions) are
 *   InstancedMesh → one draw call per element type.
 * - Geometries & materials are shared; everything is attached to the scene so
 *   the global disposeThreeScene() traversal releases it.
 * - No additional lights are introduced (keeps shader programs stable).
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';

export const HALL = Object.freeze({
  halfWidth: 8.5,
  floorY: 1.2,
  ceilingY: 8.6,
  zStart: 12.6,
  zEnd: -80,
});

const _matrix = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _yAxis = new THREE.Vector3(0, 1, 0);

function setInstance(mesh, index, x, y, z, rotY = 0, sx = 1, sy = 1, sz = 1) {
  _pos.set(x, y, z);
  _quat.setFromAxisAngle(_yAxis, rotY);
  _scale.set(sx, sy, sz);
  _matrix.compose(_pos, _quat, _scale);
  mesh.setMatrixAt(index, _matrix);
}

/**
 * Walls, wainscot, cornice, pilasters and the ribbed skylight vault.
 */
function buildGalleryShell(scene, goldMetalMat) {
  const { halfWidth, floorY, ceilingY, zStart, zEnd } = HALL;
  const wallHeight = ceilingY - floorY;
  const length = zStart - zEnd;
  const zMid = (zStart + zEnd) / 2;

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x3d1016, // Deep damask red, as in the classical salons
    roughness: 0.92,
    metalness: 0.05,
  });
  const wainscotMat = new THREE.MeshStandardMaterial({
    color: 0x120c09,
    roughness: 0.55,
    metalness: 0.25,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x1c1a1f,
    roughness: 0.7,
    metalness: 0.15,
  });

  const wallGeo = new THREE.PlaneGeometry(length, wallHeight);
  const wainscotGeo = new THREE.BoxGeometry(0.12, 1.1, length);
  const corniceGeo = new THREE.BoxGeometry(0.3, 0.12, length);

  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.set(side * halfWidth, floorY + wallHeight / 2, zMid);
    wall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    wall.receiveShadow = true;
    scene.add(wall);

    const wainscot = new THREE.Mesh(wainscotGeo, wainscotMat);
    wainscot.position.set(side * (halfWidth - 0.06), floorY + 0.55, zMid);
    scene.add(wainscot);

    const dado = new THREE.Mesh(corniceGeo, goldMetalMat);
    dado.scale.set(0.5, 0.4, 1);
    dado.position.set(side * (halfWidth - 0.08), floorY + 1.12, zMid);
    scene.add(dado);

    const cornice = new THREE.Mesh(corniceGeo, goldMetalMat);
    cornice.position.set(side * (halfWidth - 0.15), ceilingY - 0.3, zMid);
    scene.add(cornice);
  });

  // End wall closing the gallery vista, behind the final exhibit
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(halfWidth * 2, wallHeight), wallMat);
  endWall.position.set(0, floorY + wallHeight / 2, zEnd);
  endWall.receiveShadow = true;
  scene.add(endWall);

  const endCornice = new THREE.Mesh(new THREE.BoxGeometry(halfWidth * 2, 0.12, 0.3), goldMetalMat);
  endCornice.position.set(0, ceilingY - 0.3, zEnd + 0.15);
  scene.add(endCornice);

  // Pilasters with gilded capitals, one bay every 7 m on both walls
  const bayZs = [];
  for (let z = zStart - 3; z > zEnd + 1; z -= 7) bayZs.push(z);

  const pilasterGeo = new THREE.BoxGeometry(0.4, wallHeight, 0.7);
  const capitalGeo = new THREE.BoxGeometry(0.6, 0.28, 0.95);
  const pilasters = new THREE.InstancedMesh(pilasterGeo, stoneMat, bayZs.length * 2);
  const capitals = new THREE.InstancedMesh(capitalGeo, goldMetalMat, bayZs.length * 2);

  let i = 0;
  bayZs.forEach((z) => {
    [-1, 1].forEach((side) => {
      setInstance(pilasters, i, side * (halfWidth - 0.2), floorY + wallHeight / 2, z);
      setInstance(capitals, i, side * (halfWidth - 0.3), ceilingY - 0.62, z);
      i++;
    });
  });
  pilasters.castShadow = true;
  scene.add(pilasters, capitals);

  // Ribbed vault: transverse ribs across the ceiling
  const ribZs = [];
  for (let z = zStart - 1; z > zEnd; z -= 3.5) ribZs.push(z);
  const ribGeo = new THREE.BoxGeometry(halfWidth * 2, 0.16, 0.2);
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x6b5520,
    roughness: 0.35,
    metalness: 0.8,
  });
  const ribs = new THREE.InstancedMesh(ribGeo, ribMat, ribZs.length);
  ribZs.forEach((z, idx) => setInstance(ribs, idx, 0, ceilingY - 0.1, z));
  scene.add(ribs);

  // Long skylight lantern running down the centre of the vault
  const skylight = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, length),
    new THREE.MeshBasicMaterial({ color: 0x2e271b })
  );
  skylight.rotation.x = Math.PI / 2;
  skylight.position.set(0, ceilingY - 0.02, zMid);
  scene.add(skylight);

  return { bayZs };
}

// ------------------------------------------------------------------------------
// Salon-hung paintings (procedural "old master" canvases, zero image assets)
// ------------------------------------------------------------------------------
const SALON_STYLES = ['landscape', 'portrait', 'seascape', 'stillLife', 'geometric', 'nocturne'];

function varnish(ctx, w, h) {
  // Warm aged varnish + vignette, the signature of gallery-lit oil paintings
  ctx.fillStyle = 'rgba(120, 72, 20, 0.18)';
  ctx.fillRect(0, 0, w, h);
  const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.7);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.65)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

function paintSalonCanvas(style, seed) {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  if (style === 'landscape' || style === 'seascape' || style === 'nocturne') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (style === 'nocturne') {
      sky.addColorStop(0, '#0b1426');
      sky.addColorStop(1, '#1d2a3d');
    } else {
      sky.addColorStop(0, '#5d7896');
      sky.addColorStop(0.6, '#d9b77e');
      sky.addColorStop(1, '#7a5a35');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    if (style === 'nocturne') {
      ctx.fillStyle = '#f3e4b8';
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.25, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    const horizon = h * (style === 'seascape' ? 0.62 : 0.58);
    if (style === 'seascape') {
      const sea = ctx.createLinearGradient(0, horizon, 0, h);
      sea.addColorStop(0, '#36506b');
      sea.addColorStop(1, '#101a26');
      ctx.fillStyle = sea;
      ctx.fillRect(0, horizon, w, h - horizon);
      ctx.strokeStyle = 'rgba(255,240,210,0.25)';
      for (let i = 0; i < 26; i++) {
        const y = horizon + rand() * (h - horizon);
        const x = rand() * w;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 20 + rand() * 40, y);
        ctx.stroke();
      }
    } else {
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = ['#4a4a2c', '#33361f', '#1e2114'][layer];
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 32) {
          ctx.lineTo(x, horizon + layer * 30 - Math.sin(x * 0.012 + seed + layer) * 26 - rand() * 12);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (style === 'portrait') {
    ctx.fillStyle = '#1b130d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2d2016';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 1.05, w * 0.3, h * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    const face = ctx.createRadialGradient(w / 2 - 10, h * 0.38, 4, w / 2, h * 0.42, 70);
    face.addColorStop(0, '#d8b48a');
    face.addColorStop(1, '#6e4a2c');
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.42, 48, 64, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'stillLife') {
    ctx.fillStyle = '#16100b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3b2617';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ['#8c2d1d', '#b9893a', '#6f7a34', '#a0522d'].forEach((c, idx) => {
      const g = ctx.createRadialGradient(150 + idx * 70 - 12, h * 0.6 - 12, 4, 150 + idx * 70, h * 0.6, 40);
      g.addColorStop(0, '#f1d9a8');
      g.addColorStop(0.3, c);
      g.addColorStop(1, '#100804');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(150 + idx * 70, h * 0.6, 34 + rand() * 10, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    ctx.fillStyle = '#0f1118';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = ['#8b1e2b', '#d4af37', '#1e3a5f', '#e8e1d2'][i % 4];
      ctx.globalAlpha = 0.55 + rand() * 0.4;
      ctx.fillRect(rand() * w * 0.8, rand() * h * 0.8, 40 + rand() * 140, 30 + rand() * 120);
    }
    ctx.globalAlpha = 1;
  }

  varnish(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSalonPaintings(scene, bayZs) {
  const { halfWidth, floorY } = HALL;
  const materials = SALON_STYLES.map(
    (style, idx) =>
      new THREE.MeshStandardMaterial({
        map: paintSalonCanvas(style, 97 + idx * 131),
        // Picture-light glow: canvases read as gallery-lit even between spotlights
        emissive: 0xffffff,
        emissiveIntensity: 0.42,
        roughness: 0.55,
        metalness: 0.05,
      })
  );

  materials.forEach((mat) => {
    mat.emissiveMap = mat.map;
  });

  const canvasGeo = new THREE.PlaneGeometry(1, 1);
  const frameGeo = new THREE.BoxGeometry(1, 1, 0.08);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xb8902c,
    roughness: 0.32,
    metalness: 0.9,
  });

  // Salon hang: a large canvas per bay, with a smaller one stacked above
  const placements = [];
  for (let b = 0; b < bayZs.length - 1; b++) {
    const zCenter = (bayZs[b] + bayZs[b + 1]) / 2;
    [-1, 1].forEach((side) => {
      const large = (b + (side > 0 ? 1 : 0)) % 2 === 0;
      placements.push({ side, z: zCenter, y: floorY + 3.0, w: large ? 3.4 : 2.6, h: large ? 2.5 : 1.95 });
      placements.push({ side, z: zCenter - 1.3, y: floorY + 5.4, w: 1.5, h: 1.15 });
      placements.push({ side, z: zCenter + 1.3, y: floorY + 5.4, w: 1.5, h: 1.15 });
    });
  }

  const frames = new THREE.InstancedMesh(frameGeo, frameMat, placements.length);
  placements.forEach((p, idx) => {
    const rotY = p.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const wallX = p.side * (halfWidth - 0.05);
    setInstance(frames, idx, wallX, p.y, p.z, rotY, p.w + 0.28, p.h + 0.28, 1);

    const painting = new THREE.Mesh(canvasGeo, materials[(idx * 7) % materials.length]);
    painting.scale.set(p.w, p.h, 1);
    painting.rotation.y = rotY;
    painting.position.set(p.side * (halfWidth - 0.1), p.y, p.z);
    scene.add(painting);
  });
  scene.add(frames);
}

// ------------------------------------------------------------------------------
// Marble busts on pedestals & velvet rope barriers
// ------------------------------------------------------------------------------
function buildSculptureAndRopes(scene, goldMetalMat) {
  const { halfWidth, floorY, zStart, zEnd } = HALL;

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xd8d2c4,
    roughness: 0.38,
    metalness: 0.02,
  });
  const pedestalMat = new THREE.MeshStandardMaterial({
    color: 0x14151b,
    roughness: 0.45,
    metalness: 0.4,
  });

  const pedestalGeo = new THREE.BoxGeometry(0.7, 1.3, 0.7);
  const shouldersGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.14, 0.05),
      new THREE.Vector2(0.3, 0.22),
      new THREE.Vector2(0.27, 0.36),
      new THREE.Vector2(0.09, 0.42),
      new THREE.Vector2(0.0, 0.42),
    ],
    24
  );
  const headGeo = new THREE.SphereGeometry(0.15, 24, 18);

  // Busts sit on the side opposite each exhibit so the runway stays clear
  const bustSpots = [
    { x: -6.4, z: -4 },
    { x: 6.4, z: -14 },
    { x: -6.4, z: -26 },
    { x: 6.4, z: -38 },
    { x: -6.4, z: -50 },
    { x: 6.4, z: -60 },
    { x: -6.4, z: -60 },
  ];

  bustSpots.forEach(({ x, z }) => {
    const group = new THREE.Group();
    group.position.set(x, floorY, z);
    group.rotation.y = x < 0 ? Math.PI / 2.4 : -Math.PI / 2.4;

    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = 0.65;
    pedestal.castShadow = true;
    group.add(pedestal);

    const shoulders = new THREE.Mesh(shouldersGeo, marbleMat);
    shoulders.position.y = 1.3;
    shoulders.scale.set(1, 1, 0.62);
    shoulders.castShadow = true;
    group.add(shoulders);

    const head = new THREE.Mesh(headGeo, marbleMat);
    head.position.y = 1.86;
    head.scale.set(0.9, 1.15, 1);
    head.castShadow = true;
    group.add(head);

    scene.add(group);
  });

  // Velvet ropes run in front of the salon walls
  const postSpacing = 3.5;
  const postZs = [];
  for (let z = zStart - 2; z > zEnd + 2; z -= postSpacing) postZs.push(z);

  const postGeo = new THREE.CylinderGeometry(0.035, 0.05, 0.95, 12);
  const finialGeo = new THREE.SphereGeometry(0.06, 12, 10);
  const baseGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.04, 16);
  const posts = new THREE.InstancedMesh(postGeo, goldMetalMat, postZs.length * 2);
  const finials = new THREE.InstancedMesh(finialGeo, goldMetalMat, postZs.length * 2);
  const bases = new THREE.InstancedMesh(baseGeo, goldMetalMat, postZs.length * 2);

  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0x6e0f1c,
    roughness: 0.85,
    metalness: 0.05,
  });
  const ropeX = halfWidth - 1.3;
  const postTop = floorY + 0.92;

  let i = 0;
  [-1, 1].forEach((side) => {
    const ropePoints = [];
    postZs.forEach((z, idx) => {
      setInstance(posts, i, side * ropeX, floorY + 0.5, z);
      setInstance(finials, i, side * ropeX, floorY + 1.0, z);
      setInstance(bases, i, side * ropeX, floorY + 0.02, z);
      i++;

      // Catenary-like sag between consecutive posts
      if (idx < postZs.length - 1) {
        const next = postZs[idx + 1];
        for (let k = 0; k < 8; k++) {
          const t = k / 8;
          ropePoints.push(
            new THREE.Vector3(side * ropeX, postTop - Math.sin(t * Math.PI) * 0.22, z + (next - z) * t)
          );
        }
      } else {
        ropePoints.push(new THREE.Vector3(side * ropeX, postTop, z));
      }
    });

    const ropeCurve = new THREE.CatmullRomCurve3(ropePoints);
    const rope = new THREE.Mesh(
      new THREE.TubeGeometry(ropeCurve, ropePoints.length * 2, 0.028, 6, false),
      ropeMat
    );
    scene.add(rope);
  });

  scene.add(posts, finials, bases);
}

// ------------------------------------------------------------------------------
// Glass pyramids & reflecting pools on the exterior plaza
// ------------------------------------------------------------------------------
function buildPlazaPyramids(scene, goldMetalMat) {
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x9fb7d6,
    roughness: 0.05,
    metalness: 0.9,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const latticeMat = new THREE.MeshBasicMaterial({
    color: 0xd4af37,
    wireframe: true,
    transparent: true,
    opacity: 0.35,
  });
  const innerGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffd9a0,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  });
  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x04070d,
    roughness: 0.04,
    metalness: 1.0,
  });

  const pyramidGeo = new THREE.ConeGeometry(4.2, 5.2, 4, 1, true);
  const latticeGeo = new THREE.ConeGeometry(4.22, 5.22, 4, 7, true);
  const glowGeo = new THREE.ConeGeometry(3.6, 4.4, 4, 1, false);
  const poolGeo = new THREE.PlaneGeometry(11, 11);
  const edgeGeo = new THREE.EdgesGeometry(new THREE.ConeGeometry(4.24, 5.24, 4, 1, false));
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xd4af37 });
  const poolRimGeo = new THREE.BoxGeometry(11.3, 0.06, 0.15);

  [-15, 15].forEach((x) => {
    const group = new THREE.Group();
    group.position.set(x, 0, 32);
    group.rotation.y = Math.PI / 4; // Square base aligned with the plaza axes

    const glass = new THREE.Mesh(pyramidGeo, glassMat);
    glass.position.y = 2.6;
    group.add(glass);

    const lattice = new THREE.Mesh(latticeGeo, latticeMat);
    lattice.position.y = 2.6;
    group.add(lattice);

    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    edges.position.y = 2.6;
    group.add(edges);

    const glow = new THREE.Mesh(glowGeo, innerGlowMat);
    glow.position.y = 2.2;
    group.add(glow);
    scene.add(group);

    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.015, 32);
    scene.add(pool);

    [-1, 1].forEach((s) => {
      const rimA = new THREE.Mesh(poolRimGeo, goldMetalMat);
      rimA.position.set(x, 0.03, 32 + s * 5.6);
      scene.add(rimA);
      const rimB = new THREE.Mesh(poolRimGeo, goldMetalMat);
      rimB.rotation.y = Math.PI / 2;
      rimB.position.set(x + s * 5.6, 0.03, 32);
      scene.add(rimB);
    });
  });
}

/**
 * Builds the complete Louvre-inspired hall into the scene.
 * @param {THREE.Scene} scene
 * @param {{ goldMetalMat: THREE.Material }} shared
 */
export function buildLouvreHall(scene, { goldMetalMat }) {
  // Warm skylight bounce from the vault, cool shadow from the floor
  scene.add(new THREE.HemisphereLight(0xffe2b8, 0x140806, 0.5));

  const shell = buildGalleryShell(scene, goldMetalMat);
  buildSalonPaintings(scene, shell.bayZs);
  buildSculptureAndRopes(scene, goldMetalMat);
  buildPlazaPyramids(scene, goldMetalMat);
  return { ...shell };
}
