/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · TOWN GROUND & COAST
 * ==============================================================================
 * Chequered plaza and main street, raised sidewalks, a stone seafront promenade
 * with a low wall and a yellow pipe rail, all on a pink slab adrift in the mint.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { plaster } from './textures.js';
import { checker, PALETTE } from './headHouses.js';
import { buildIsland } from './island.js';
import { STREET, PLAZA, PROMENADE, COAST_Z } from './layout.js';
import { SEA_LEVEL } from './environment.js';

function texturedPlane(tex, w, h, repeatPerMetre, mat = {}) {
  const t = tex.clone();
  t.needsUpdate = true;
  t.repeat.set(w * repeatPerMetre, h * repeatPerMetre);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, ...mat })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildGround(scene) {
  // The illustration's floors: orange-and-black chequer (one square per metre)
  const cobble = checker;
  const paving = plaster(PALETTE.pinkLight, 13);

  // A pink floor all around, on a slab adrift in the mint
  buildIsland(scene);

  // Plaza
  const plaza = texturedPlane(cobble, PLAZA.maxX - PLAZA.minX, PLAZA.maxZ - PLAZA.minZ, 1 / 8);
  plaza.position.set(0, 0.0, (PLAZA.minZ + PLAZA.maxZ) / 2);
  scene.add(plaza);

  // Main street
  const streetLen = STREET.zMax - STREET.zMin;
  const street = texturedPlane(cobble, STREET.halfWidth * 2, streetLen, 1 / 8);
  street.position.set(0, 0.0, (STREET.zMin + STREET.zMax) / 2);
  scene.add(street);

  // Raised sidewalks with kerbs
  const walkMat = new THREE.MeshStandardMaterial({ map: paving, roughness: 0.85 });
  const kerbMat = new THREE.MeshStandardMaterial({ color: PALETTE.cut, roughness: 0.7 });
  [-1, 1].forEach((side) => {
    const x = side * (STREET.halfWidth + STREET.sidewalk / 2);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(STREET.sidewalk, 0.14, streetLen), walkMat);
    walk.position.set(x, 0.07, (STREET.zMin + STREET.zMax) / 2);
    walk.receiveShadow = true;
    scene.add(walk);
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, streetLen), kerbMat);
    kerb.position.set(side * (STREET.halfWidth + 0.1), 0.09, (STREET.zMin + STREET.zMax) / 2);
    kerb.receiveShadow = true;
    scene.add(kerb);
  });

  // Seafront promenade
  const promW = PROMENADE.maxX - PROMENADE.minX;
  const promD = PROMENADE.maxZ - PROMENADE.minZ;
  const prom = texturedPlane(paving, promW, promD, 1 / 3, { roughness: 0.8 });
  prom.position.set(0, 0.01, (PROMENADE.minZ + PROMENADE.maxZ) / 2);
  scene.add(prom);

  // Sea wall dropping to the water
  const wallMat = new THREE.MeshStandardMaterial({ map: plaster(PALETTE.pink, 17), roughness: 0.9 });
  const seaWall = new THREE.Mesh(new THREE.BoxGeometry(promW, -SEA_LEVEL + 3, 1.2), wallMat);
  seaWall.position.set(0, (SEA_LEVEL - 3) / 2, COAST_Z - 0.3);
  seaWall.receiveShadow = true;
  scene.add(seaWall);
  const coping = new THREE.Mesh(new THREE.BoxGeometry(promW, 0.25, 1.4), kerbMat);
  coping.position.set(0, 0.12, COAST_Z - 0.3);
  coping.receiveShadow = true;
  scene.add(coping);

  // A yellow pipe rail along the edge, like the illustration's frames (one draw call per part)
  const railMat = new THREE.MeshStandardMaterial({ color: PALETTE.yellow, roughness: 0.6 });
  const postGeo = new THREE.CylinderGeometry(0.09, 0.09, 1.05, 10);
  const count = Math.floor(promW / 2);
  const posts = new THREE.InstancedMesh(postGeo, railMat, count);
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    m.makeTranslation(PROMENADE.minX + 1 + i * 2, 0.77, COAST_Z + 0.05);
    posts.setMatrixAt(i, m);
  }
  posts.castShadow = true;
  scene.add(posts);
  [1.25, 0.75].forEach((y) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, promW, 10), railMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, y, COAST_Z + 0.05);
    rail.castShadow = true;
    scene.add(rail);
  });
}
