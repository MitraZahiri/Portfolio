/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · 3D ENGINE
 * ==============================================================================
 * Renderer, scene, camera, resize handling, a single render loop with
 * per-frame update hooks, and full GPU disposal on teardown.
 *
 * The frame is drawn like an ink illustration: the scene renders into an
 * offscreen target, then one full-screen pass traces contour lines where depth
 * or colour jumps, and stipples the shadows with dots, before tone mapping.
 * Mitra's realistic heads opt out by writing alpha 0 (see face.js).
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
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the illustration's flat colours true
  renderer.toneMappingExposure = 0.85;
  renderer.localClippingEnabled = true; // rooms are sliced out of the giant heads
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, container.clientWidth / container.clientHeight, 0.1, 2500);
  camera.rotation.order = 'YXZ'; // yaw, then pitch — a visitor turning their head

  // --- Ink pass -------------------------------------------------------------------
  const pixelRatio = () => Math.min(window.devicePixelRatio, 1.75);
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  target.depthTexture = new THREE.DepthTexture(1, 1);
  const ink = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: target.texture },
      tDepth: { value: target.depthTexture },
      texel: { value: new THREE.Vector2() },
      near: { value: camera.near },
      far: { value: camera.far },
      inkColor: { value: new THREE.Color('#2a2230') },
      strength: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      #include <packing>
      uniform sampler2D tColor, tDepth;
      uniform vec2 texel;
      uniform float near, far, strength;
      uniform vec3 inkColor;
      varying vec2 vUv;
      float viewZ(vec2 uv) {
        float d = texture2D(tDepth, uv).x;
        return -perspectiveDepthToViewZ(d, near, far);
      }
      float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
      void main() {
        vec4 here = texture2D(tColor, vUv);
        vec3 col = here.rgb;
        float z = viewZ(vUv);
        // Depth edges, relative to distance so lines stay even near and far
        float zl = viewZ(vUv - vec2(texel.x, 0.0));
        float zr = viewZ(vUv + vec2(texel.x, 0.0));
        float zd = viewZ(vUv - vec2(0.0, texel.y));
        float zu = viewZ(vUv + vec2(0.0, texel.y));
        float dz = (abs(zl + zr - 2.0 * z) + abs(zd + zu - 2.0 * z)) / max(z, 0.5);
        float depthEdge = smoothstep(0.02, 0.06, dz);
        // Colour edges: the inside lines (window frames, tiles, folds)
        float l = luma(col);
        float cl = abs(luma(texture2D(tColor, vUv - vec2(texel.x, 0.0)).rgb) - l)
                 + abs(luma(texture2D(tColor, vUv + vec2(texel.x, 0.0)).rgb) - l)
                 + abs(luma(texture2D(tColor, vUv - vec2(0.0, texel.y)).rgb) - l)
                 + abs(luma(texture2D(tColor, vUv + vec2(0.0, texel.y)).rgb) - l);
        float colourEdge = smoothstep(0.3, 0.6, cl / max(l, 0.08));
        // Fade lines into the paper with distance, like a lighter pen far away
        float fade = 1.0 - smoothstep(120.0, 700.0, z);
        float inked = step(0.5, here.a); // Mitra's heads are flesh, not drawing: they write alpha 0
        float edge = max(depthEdge, colourEdge * 0.7) * fade * strength * inked;
        // Stipple the shadows: dot density follows darkness
        vec2 cell = floor(gl_FragCoord.xy / 2.0);
        float dark = clamp((0.09 - l) * 9.0, 0.0, 1.0); // only the real shadows (linear light)
        float dots = step(0.001, dark) * step(hash(cell), dark * 0.7) * fade * 0.4 * strength * inked;
        col = mix(col, inkColor * 0.25, dots);
        col = mix(col, inkColor * 0.18, edge * 0.85);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const quadScene = new THREE.Scene();
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ink);
  quad.frustumCulled = false;
  quadScene.add(quad);
  function sizeTarget() {
    const pr = pixelRatio();
    const w = Math.max(1, Math.floor(container.clientWidth * pr));
    const h = Math.max(1, Math.floor(container.clientHeight * pr));
    target.setSize(w, h);
    ink.uniforms.texel.value.set(1 / w, 1 / h);
  }
  sizeTarget();

  const updaters = new Set();
  const clock = new THREE.Clock();
  let frameId = null;

  function onResize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(pixelRatio());
    sizeTarget();
  }
  window.addEventListener('resize', onResize);

  function frame() {
    frameId = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    updaters.forEach((fn) => fn(dt, t));
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCamera);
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
      target.dispose();
      quad.geometry.dispose();
      ink.dispose();
      renderer.dispose();
    },
  };
}
