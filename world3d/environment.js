/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · SUNNY COASTAL ENVIRONMENT
 * ==============================================================================
 * Physically based sky (Preetham) with drifting clouds, a warm sun casting
 * soft shadows that follow the visitor, sky-lit image based lighting for
 * reflections, atmospheric haze and an animated, reflective sea.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { waterNormals } from './textures.js';

// The sun hangs east over the coast, slanting into the hall without blinding its sea view
export const SUN_DIRECTION = new THREE.Vector3(0.78, 0.5, -0.36).normalize();
export const SEA_LEVEL = -6; // the town sits on a low cliff above the water

export function createEnvironment(engine) {
  const { scene, renderer } = engine;

  // --- Sky -------------------------------------------------------------------
  const sky = new Sky();
  sky.scale.setScalar(4000);
  const u = sky.material.uniforms;
  u.turbidity.value = 2.2;
  u.rayleigh.value = 3.0;
  u.mieCoefficient.value = 0.0025;
  u.mieDirectionalG.value = 0.82;
  u.sunPosition.value.copy(SUN_DIRECTION);
  u.cloudCoverage.value = 0.35;
  u.cloudDensity.value = 0.45;
  scene.add(sky);

  // Image based lighting baked from the sky (without the sun disc)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(4000);
  envSky.material.uniforms = THREE.UniformsUtils.clone(u);
  envSky.material.uniforms.showSunDisc.value = 0;
  envScene.add(envSky);
  const envTarget = pmrem.fromScene(envScene, 0.02, 0.1, 5000);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.55;
  envSky.geometry.dispose();
  envSky.material.dispose();
  pmrem.dispose();

  scene.fog = new THREE.Fog(0xbfdcf0, 320, 2400);

  // --- Lights ------------------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xcfeaff, 0xd8b98a, 0.9);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d6, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  const sc = sun.shadow.camera;
  sc.left = -46;
  sc.right = 46;
  sc.top = 46;
  sc.bottom = -46;
  sc.near = 1;
  sc.far = 260;
  scene.add(sun, sun.target);

  // --- Sea -----------------------------------------------------------------------
  const normals = waterNormals();
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(3000, 1400),
    new THREE.MeshStandardMaterial({
      color: 0x0f6a8c,
      roughness: 0.42,
      metalness: 0.05,
      normalMap: normals,
      normalScale: new THREE.Vector2(0.7, 0.7),
      envMapIntensity: 0.55,
    })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, SEA_LEVEL, -780);
  sea.receiveShadow = true;
  scene.add(sea);

  const follow = new THREE.Vector3();
  function update(dt, t, playerPosition) {
    u.time.value = t;
    normals.offset.set(t * 0.004, t * 0.0065);
    // Keep the shadow frustum centred on the visitor for crisp, cheap shadows
    follow.copy(playerPosition);
    follow.y = 0;
    sun.target.position.copy(follow);
    sun.position.copy(follow).addScaledVector(SUN_DIRECTION, 140);
  }

  return { sky, sun, hemi, sea, update };
}
