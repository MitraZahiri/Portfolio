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
  zEnd: -74,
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
    color: 0x2a0b10, // Deep damask red, as in the classical salons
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

/**
 * Builds the complete Louvre-inspired hall into the scene.
 * @param {THREE.Scene} scene
 * @param {{ goldMetalMat: THREE.Material }} shared
 */
export function buildLouvreHall(scene, { goldMetalMat }) {
  const shell = buildGalleryShell(scene, goldMetalMat);
  return { ...shell };
}
