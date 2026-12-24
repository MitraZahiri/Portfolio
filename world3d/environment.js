/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · SUNNY COASTAL ENVIRONMENT
 * ==============================================================================
 * A flat mint void, like the paper of an ink illustration, with a warm sun casting
 * soft shadows that follow the visitor, sky-lit image based lighting for
 * reflections, and haze that fades the far city back into the paper.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';

// The sun hangs east over the coast, slanting into the hall without blinding its sea view
export const SUN_DIRECTION = new THREE.Vector3(0.78, 0.5, -0.36).normalize();
export const SEA_LEVEL = -6; // a reference height below the town's edge
export const HORIZON = 0xa9e6d6; // the illustration's mint ground

/** The painted sky dome: zenith → horizon gradient, sun glow and paper mottling. */
function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zenith: { value: new THREE.Color('#93dcc8') },
      mid: { value: new THREE.Color('#a2e2d0') },
      horizon: { value: new THREE.Color(HORIZON) },
      below: { value: new THREE.Color('#9ddfcc') },
      sunDir: { value: new THREE.Vector3() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 zenith, mid, horizon, below, sunDir;
      varying vec3 vDir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = h > 0.0
          ? mix(mix(horizon, mid, smoothstep(0.0, 0.18, h)), zenith, smoothstep(0.18, 0.75, h))
          : mix(horizon, below, smoothstep(0.0, -0.2, h));
        // Gouache mottling: broad patches plus fine paper tooth
        float m = fbm(d * 3.5) - 0.5;
        float tooth = noise(d * 260.0) - 0.5;
        col += m * 0.05 + tooth * 0.03;
        // Warm glow around the sun, no hard disc
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += vec3(1.0, 0.97, 0.9) * pow(s, 8.0) * 0.04;
        gl_FragColor = vec4(col * 1.22, 1.0); // back up to the paper's own mint after tone mapping
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function createEnvironment(engine) {
  const { scene, renderer } = engine;

  // --- Sky ---------------------------------------------------------------------
  // Not a sky at all: the mint paper the whole city is drawn on, with a
  // little tooth and mottling so it reads as paper rather than a fill.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2200, 48, 24), skyMaterial());
  sky.material.uniforms.sunDir.value.copy(SUN_DIRECTION);
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);

  // Image based lighting baked from the same painted sky
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMaterial());
  envSky.material.uniforms.sunDir.value.copy(SUN_DIRECTION);
  envScene.add(envSky);
  const envTarget = pmrem.fromScene(envScene, 0.04, 0.1, 500);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.22; // the mint paper only tints reflections a little
  envSky.geometry.dispose();
  envSky.material.dispose();
  pmrem.dispose();

  scene.fog = new THREE.Fog(HORIZON, 260, 1300);

  // --- Lights ------------------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xfff4ea, 0xf0c4b4, 1.15);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d6, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.12;
  const sc = sun.shadow.camera;
  sc.left = -46;
  sc.right = 46;
  sc.top = 46;
  sc.bottom = -46;
  sc.near = 1;
  sc.far = 260;
  scene.add(sun, sun.target);

  const follow = new THREE.Vector3();
  const sunFrom = SUN_DIRECTION.clone();
  function update(playerPosition) {
    // Keep the shadow frustum centred on the visitor for crisp, cheap shadows
    follow.copy(playerPosition);
    sun.target.position.copy(follow);
    sun.position.copy(follow).addScaledVector(sunFrom, 140);
  }

  /** Turn the sun: the tower is lit from the front, the town from over the coast. */
  function setSun(direction = SUN_DIRECTION, fill = 1.15) {
    sunFrom.copy(direction).normalize();
    hemi.intensity = fill;
  }

  return { sky, sun, hemi, update, setSun };
}
