import {
  BackSide, CatmullRomCurve3, CircleGeometry, Color, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { PAINT } from './room.js';
import { COLORS } from './state.js';

const { smoothstep, lerp } = MathUtils;
const YARD = new Color('#83888e');
const CLEAR = new Color('#a9c3d6'); // the same air once the colour is back
const LAND = [new Color('#5b5c5d'), new Color('#4a5733')];
const ROOM = new Color('#23211f');
/** Where the leaves of the gate begin to part, as a part of the way in. */
export const GATE = 0.55;

// The last point is exactly where the game puts its camera
const EYES = [[2.6, 5.6, 46], [1.8, 3.8, 34], [0.6, 2.3, 24], [0, 1.9, 15.5], [0, 2.451, 8.485]];
const TARGETS = [[2.9, 9.6, 0], [1.6, 7.2, 4], [0, 3.9, 9.6], [0, 2, 3], [0, 1.4, 4.6]];
/** Where the smoke of the two chimneys comes out. */
const CHIMNEYS = [new Vector3(5.75, 23.9, 12.4), new Vector3(10.2, 27.6, -12.5)];
const path = (points) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'catmullrom', 0.4);

/**
 * The whole factory from outside, and the way in. It has a wave of its own, that
 * paints it once the room is alive. Modelled and lit in tools/blender/outside.py.
 */
export function createArrival(model, light, surfaces, wave, powder) {
  const group = new Group();
  const air = new Group(); // sky, land and rainbow
  const owned = [];
  const leaves = {};
  const made = new Map();
  for (const part of model.scene.children.slice()) {
    group.add(part);
    if (part.name.startsWith('leaf')) leaves[part.name] = part;
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const g = mesh.geometry;
      const { name } = mesh.material;
      const kind = part.name === 'big' ? 'picture' : 'points';
      mesh.material.dispose();
      const [from, to] = kind === 'picture' ? ['uv1', 'lightAt'] : ['color', 'light'];
      g.setAttribute(to, g.attributes[from]);
      g.deleteAttribute(from);
      const key = name + kind;
      if (!made.has(key)) {
        // Lit windows and spilled powder are the only colour out here
        const free = name.startsWith('glow') || name.startsWith('powder');
        const m = surfaces.make(name, kind, free ? wave.free : wave, light);
        if (name.endsWith('night')) m.color.set('#4c4f55');
        if (name.startsWith('grass')) m.side = DoubleSide;
        if (name.startsWith('glow')) { m.color.set('#ff9c3f'); m.userData.glow.value = 1.5; }
        if (name.startsWith('lens')) { m.color.set('#20262b'); m.userData.glow.value = 1; } // a little of the sky in the panes
        made.set(key, m);
      }
      mesh.material = made.get(key);
      owned.push(g);
    });
  }

  const sky = new Mesh(new SphereGeometry(230, 48, 24), new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { uFog: { value: new Color(YARD) }, uTime: { value: 0 }, uClear: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 vDir; uniform vec3 uFog; uniform float uTime; uniform float uClear;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float clouds(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        vec3 c = mix(uFog, uFog * vec3(0.1, 0.108, 0.12), pow(smoothstep(0.0, 0.7, up), 0.6));
        vec2 at = d.xz / (up + 0.16);
        float cloud = smoothstep(0.38, 0.78, clouds(at * 0.9 + vec2(uTime * 0.006, 0.0)));
        c = mix(c, uFog * 1.35, cloud * 0.3 * smoothstep(0.02, 0.3, up));
        // The same sky after the rain
        vec3 blue = mix(uFog, vec3(0.045, 0.16, 0.42), pow(smoothstep(0.0, 0.75, up), 0.55));
        float sun = max(dot(d, normalize(vec3(-0.7, 0.8, 0.5))), 0.0);
        blue += vec3(1.0, 0.8, 0.5) * (0.12 * pow(sun, 6.0) + 0.5 * pow(sun, 90.0));
        blue = mix(blue, vec3(0.86, 0.86, 0.84), smoothstep(0.5, 0.86, clouds(at * 0.7 + vec2(uTime * 0.008, 4.0))) * 0.6 * smoothstep(0.02, 0.25, up));
        c = mix(c, blue, uClear);
        // The town that went on without it, far away in the haze
        float a = atan(d.x, -d.z);
        float roof = 0.012 + 0.03 * noise(vec2(a * 9.0, 3.0)) + 0.022 * hash(vec2(floor(a * 60.0), 1.0)) * step(0.35, noise(vec2(a * 14.0, 8.0)));
        c = mix(c, uFog * 0.74, step(d.y, roof) * 0.75);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  air.add(sky);

  // The land goes on past the yard, into the haze
  const land = new Mesh(new CircleGeometry(225, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: LAND[0] }));
  land.position.y = -0.2;
  air.add(land);

  // The rainbow stands behind the factory, square to where the ride starts, and is wider than all of it
  const home = new Vector3(...EYES[0]);
  const bow = new Mesh(new PlaneGeometry(170, 85), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uGrown: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = vec2(uv.x * 2.0 - 1.0, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vAt; uniform float uGrown;
      vec3 band(float n) {
        return n < 0.5 ? vec3(0.62, 0.27, 0.86) : n < 1.5 ? vec3(0.3, 0.27, 0.86) : n < 2.5 ? vec3(0.16, 0.5, 0.96) : n < 3.5 ? vec3(0.2, 0.78, 0.33)
          : n < 4.5 ? vec3(1.0, 0.86, 0.16) : n < 5.5 ? vec3(1.0, 0.52, 0.1) : vec3(0.94, 0.17, 0.13);
      }
      vec4 arc(float r, float inner, float wide, float turned) {
        float t = (r - inner) / wide; // 0 violet inside, 1 red outside
        float n = clamp((turned > 0.0 ? 1.0 - t : t) * 7.0 - 0.5, 0.0, 6.0);
        return vec4(mix(band(floor(n)), band(floor(n) + 1.0), smoothstep(0.15, 0.85, fract(n))), smoothstep(-0.05, 0.12, t) * smoothstep(1.05, 0.88, t));
      }
      void main() {
        float r = length(vAt);
        // It grows from one foot to the other
        float along = 0.5 + atan(vAt.x, max(vAt.y, 0.0001)) / 3.14159;
        float grown = smoothstep(0.0, 0.12, uGrown * 1.12 - along);
        vec4 one = arc(r, 0.735, 0.115, 0.0);
        vec4 two = arc(r, 0.925, 0.07, 1.0); // the faint second one, the other way round
        vec4 c = r < 0.89 ? vec4(one.rgb, one.a * 0.72) : vec4(two.rgb, two.a * 0.2);
        c.a *= grown * smoothstep(0.02, 0.2, vAt.y);
        gl_FragColor = c; // light, not paint: it is not tone mapped
      }`,
  }));
  {
    const away = new Vector3(...TARGETS[0]).sub(home).setY(0).normalize();
    bow.position.copy(home).addScaledVector(away, 135).setY(85 / 2 - 9);
    bow.lookAt(home.x, bow.position.y, home.z);
    bow.visible = false;
    air.add(bow);
  }

  const eyes = path(EYES);
  const targets = path(TARGETS);
  const eye = new Vector3();
  const target = new Vector3();
  const crack = new Vector3();
  let fresh = 0;
  let next = 0;
  let turn = 0;
  let grown = 0;

  /** The sky clears as the wave goes over the land; then the rainbow grows. */
  function weather(dt, t) {
    const clear = smoothstep(wave.share, 0.2, 0.9);
    if (clear > 0.6) grown = Math.min(1, grown + dt / 4.5);
    bow.visible = grown > 0;
    bow.material.uniforms.uGrown.value = grown * grown * (3 - 2 * grown);
    sky.material.uniforms.uTime.value = t;
    sky.material.uniforms.uClear.value = clear;
    sky.material.uniforms.uFog.value.lerpColors(YARD, CLEAR, clear);
    land.material.color.lerpColors(LAND[0], LAND[1], clear);
    fresh -= dt;
    if (fresh < 0 && clear > 0.3) {
      // The chimneys smoke again, in every colour
      fresh = 0.045;
      const name = COLORS[turn++ % 7];
      // Powder stops in the air quickly, so it is let go all along the plume
      const along = Math.random() ** 1.4;
      crack.copy(CHIMNEYS[turn % 2]);
      crack.x += along ** 1.5 * 13;
      crack.y += along * 9;
      powder.burst(crack, PAINT[name], 2, { size: 1.6 + along * 4, lasts: 5, force: 0.6, spread: 0.5 + along * 1.6, push: { x: 2.4, y: 2.2, z: 0 } });
    }
    return clear;
  }

  return {
    group,
    air,
    /** The rainbow stands. */
    get settled() { return grown === 1; },
    weather,

    /** On foot: how the light, the haze and the open gate are, wherever the camera is. */
    around(camera, fog, renderer, clear, ajar) {
      const { x, z } = camera.position;
      const out = smoothstep(Math.max(Math.abs(x) - 10, Math.abs(z) - 9), -0.8, 3);
      fog.color.lerpColors(ROOM, sky.material.uniforms.uFog.value, out);
      fog.near = lerp(12, 38, out);
      fog.far = lerp(46, 260, out);
      renderer.toneMappingExposure = lerp(1.4, 2.5 - clear * 0.35, out);
      leaves.leaf_l.position.x = -1.94 * ajar;
      leaves.leaf_r.position.x = 1.94 * ajar;
      if (camera.near !== 0.08) { camera.near = 0.08; camera.updateProjectionMatrix(); }
    },

    /**
     * p: how far along the way, 0 to 1. sway: where the mouse is, -1 to 1.
     * open: the gate stays open, because there is nothing left to hide.
     */
    update(dt, t, p, sway, camera, fog, renderer, open) {
      const apart = open ? 1.94 : smoothstep(p, GATE + 0.02, 0.86) * 1.94;
      const clear = weather(dt, t);
      leaves.leaf_l.position.x = -apart;
      leaves.leaf_r.position.x = apart;
      eyes.getPoint(p, eye);
      targets.getPoint(p, target);
      const far = (1 - p) ** 2;
      // A narrow window steps back to see it all, and so does everyone once there is a rainbow
      const step = far * (0.75 * Math.max(0, 1.62 / camera.aspect - 1) + 0.1 * clear);
      eye.x = Math.max(eye.x + (home.x - target.x) * step, -42); // the yard ends there
      eye.z = Math.min(eye.z + (home.z - target.z) * step, 66);
      target.y += far * clear * 3.4;
      eye.x += far * (sway.x * 1.8 + Math.sin(t * 0.16) * 0.5);
      eye.y += far * (Math.sin(t * 0.21) * 0.15 - sway.y * 0.7);
      camera.position.copy(eye);
      camera.lookAt(target);

      const within = 1 - smoothstep(eye.z, 8.9, 14);
      fog.color.lerpColors(sky.material.uniforms.uFog.value, ROOM, within);
      renderer.toneMappingExposure = lerp(2.5 - clear * 0.35, 1.4, within);
      fog.near = lerp(38, 12, within);
      fog.far = lerp(260, 46, within);
      camera.near = eye.z > 14 ? 0.5 : 0.08;
      camera.far = 520;
      camera.updateProjectionMatrix();

      next -= dt;
      if (next < 0 && p < 0.9 && !open) {
        // Colour gets out through the gap under the gate
        next = 0.2;
        const name = COLORS[turn++ % 7];
        crack.set((turn % 7 - 3) * 0.45 + Math.random() * 0.3, 0.12, 10.05);
        powder.burst(crack, PAINT[name], 3, { size: 0.9, lasts: 5, force: 0.35, spread: 0.3, push: { x: 0.15, y: 0.7, z: 1.1 } });
      }
    },

    dispose() {
      owned.forEach((x) => x.dispose());
      for (const x of [sky, land, bow]) { x.geometry.dispose(); x.material.dispose(); }
    },
  };
}
