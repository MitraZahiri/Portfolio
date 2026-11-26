/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · 3D ENGINE
 * ==============================================================================
 * Renderer, scene, first-person camera, resize handling, a single render loop
 * with per-frame update hooks, and full GPU disposal on teardown.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';

export function createEngine(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.62;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, container.clientWidth / container.clientHeight, 0.1, 2500);
  camera.rotation.order = 'YXZ'; // yaw, then pitch — a visitor turning their head

  const updaters = new Set();
  const clock = new THREE.Clock();
  let frameId = null;

  function onResize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  }
  window.addEventListener('resize', onResize);

  function frame() {
    frameId = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    updaters.forEach((fn) => fn(dt, t));
    renderer.render(scene, camera);
  }

  return {
    THREE,
    renderer,
    scene,
    camera,
    canvas: renderer.domElement,
    /** Register a per-frame callback (dt seconds, t elapsed); returns an unsubscribe. */
    onUpdate(fn) {
      updaters.add(fn);
      return () => updaters.delete(fn);
    },
    start() {
      if (frameId === null) {
        clock.start();
        frame();
      }
    },
    dispose() {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      scene.traverse((node) => {
        if (node.geometry) node.geometry.dispose();
        const mats = node.material ? (Array.isArray(node.material) ? node.material : [node.material]) : [];
        mats.forEach((m) => {
          Object.values(m).forEach((v) => v && v.isTexture && v.dispose());
          m.dispose();
        });
      });
      renderer.dispose();
    },
  };
}
