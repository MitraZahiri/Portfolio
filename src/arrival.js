import {
  BackSide, BufferAttribute, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, Path, PlaneGeometry, ShaderMaterial, Shape, ShapeGeometry,
  SphereGeometry, Vector2, Vector3,
} from 'three';
import { PAINT } from './room.js';
import { COLORS } from './state.js';

const { smoothstep, lerp } = MathUtils;
const YARD = new Color('#83888e');
const CLEAR = new Color('#a9c3d6'); // the same air once the colour is back
const ROOM = new Color('#23211f');
const DUSK = new Color('#1f2840'); // the same air in the evening
const grey = new Color();
const LATE = new Vector3(0.1, 0.135, 0.26); // what is left of the light then
/** Where the leaves of the gate begin to part, as a part of the way in. */
export const GATE = 0.55;

// The last point is exactly where the game puts its camera
const EYES = [[12, 5.4, 53], [8, 3.8, 38], [2.4, 2.3, 25.5], [0, 1.9, 15.5], [0, 2.451, 8.485]];
const TARGETS = [[19, 9.4, 0], [11, 6.8, 4], [0, 3.9, 9.6], [0, 2, 3], [0, 1.4, 4.6]];
/** Where the smoke of the three chimneys comes out. */
const CHIMNEYS = [new Vector3(13.6, 27.2, -15.5), new Vector3(19.4, 27.2, -16), new Vector3(25.2, 27.2, -16.5)];
const path = (points) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'catmullrom', 0.4);

/**
 * The whole factory from outside, and the way in. It has a wave of its own, that
 * paints it once the room is alive. Modelled and lit in tools/blender/outside.py.
 */
export function createArrival(model, light, surfaces, wave, powder, pictures) {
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

  // Two photographs: the sky after the rain, and the trees all around (tools/plants)
  const sky = new Mesh(new SphereGeometry(230, 48, 24), new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { uFog: { value: new Color(YARD) }, uTime: { value: 0 }, uClear: { value: 0 }, uDusk: { value: 0 }, uSky: { value: pictures.sky } },
    // It goes along with the eye, so it is always far away
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w; }',
    fragmentShader: /* glsl */ `
      varying vec3 vDir; uniform vec3 uFog; uniform float uTime; uniform float uClear; uniform float uDusk; uniform sampler2D uSky;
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
        if (uClear < 1.0) {
          float cloud = smoothstep(0.38, 0.78, clouds(at * 0.9 + vec2(uTime * 0.006, 0.0)));
          c = mix(c, uFog * 1.35, cloud * 0.3 * smoothstep(0.02, 0.3, up));
        }
        if (uClear > 0.0) {
          float round = atan(d.x, -d.z) / 6.28318 + 0.62 + uTime * 0.00012;
          float high = asin(clamp(d.y, -1.0, 1.0)) / 1.38;
          // No seam where the angle jumps, and no star of stretched clouds overhead
          vec3 blue = textureLod(uSky, vec2(round, 1.0 - clamp(high, 0.004, 0.996)), 0.0).rgb;
          blue = mix(blue, vec3(0.1, 0.24, 0.52), smoothstep(0.7, 0.98, high));
          blue = mix(blue * 0.62, uFog, 0.75 * smoothstep(0.16, 0.0, high));
          float sun = max(dot(d, normalize(vec3(-0.7, 0.8, 0.5))), 0.0);
          blue += vec3(1.0, 0.82, 0.55) * (0.1 * pow(sun, 8.0) + 0.6 * pow(sun, 200.0));
          c = mix(c, blue, uClear);
        }
        if (uDusk > 0.0) {
          // The sun has just gone, behind the factory; the first stars are out
          float west = 0.5 + 0.5 * dot(normalize(d.xz + 0.0001), normalize(vec2(-0.35, -1.0)));
          vec3 late = mix(vec3(0.05, 0.075, 0.17), vec3(0.008, 0.015, 0.05), smoothstep(0.05, 0.75, up));
          late += vec3(0.85, 0.3, 0.1) * exp(-up * 7.0) * (0.12 + 0.88 * west * west) * 0.7;
          late += dot(c, vec3(0.3333)) * vec3(0.05, 0.035, 0.06) * (0.4 + west);
          vec2 grid = vec2(atan(d.x, d.z) * 46.0, asin(d.y) * 60.0);
          float star = step(0.975, hash(floor(grid))) * smoothstep(0.16, 0.0, length(fract(grid) - 0.5));
          late += star * vec3(0.6, 0.66, 0.8) * smoothstep(0.22, 0.6, up);
          c = mix(c, late, uDusk);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = 5; // last of all, only where nothing stands in front
  sky.frustumCulled = false;
  air.add(sky);

  const woods = new Mesh(new CylinderGeometry(118, 118, 23, 64, 1, true), new MeshBasicMaterial({ map: pictures.trees, side: BackSide, alphaTest: 0.4, alphaToCoverage: true }));
  const uWoods = { value: 0 };
  const uEvening = { value: 0 };
  woods.material.onBeforeCompile = (shader) => {
    shader.uniforms.uClear = uWoods;
    shader.uniforms.uDusk = uEvening;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uClear;\nuniform float uDusk;')
      .replace('#include <opaque_fragment>', `outgoingLight = mix(vec3(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722))) * 0.95, outgoingLight, uClear) * mix(vec3(0.5), vec3(0.045, 0.055, 0.09), uDusk);
        #include <opaque_fragment>`);
  };
  woods.position.set(9, 10.6, 0);
  air.add(woods);

  // The land goes on past the walls, into the haze
  // Under the paint house it is cut away: there the stair goes down
  const outline = new Shape().absarc(0, 0, 225, 0, Math.PI * 2);
  outline.holes.push(new Path([[-11, 1], [9.8, 1], [9.8, 20.9], [-11, 20.9]].map(([x, y]) => new Vector2(x, y))));
  const round = new ShapeGeometry(outline, 40).rotateX(-Math.PI / 2);
  {
    const [p, uv] = [round.attributes.position, round.attributes.uv];
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / 1.7, p.getZ(k) / 1.7);
    round.setAttribute('light', new BufferAttribute(new Float32Array(p.count * 4).fill(0.39), 4));
  }
  const land = new Mesh(round, surfaces.make('ground', 'points', wave));
  land.position.y = -0.2;
  land.renderOrder = 4;
  air.add(land);

  // The rainbow stands behind the factory, square to where the ride starts, and is wider than all of it
  const home = new Vector3(...EYES[0]);
  const bow = new Mesh(new PlaneGeometry(170, 85), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uGrown: { value: 0 }, uDusk: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = vec2(uv.x * 2.0 - 1.0, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vAt; uniform float uGrown; uniform float uDusk;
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
        c.a *= grown * smoothstep(0.02, 0.2, vAt.y) * (1.0 - 0.9 * uDusk);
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
  let dusk = 0;
  const haze = sky.material.uniforms.uFog.value; // what the fog takes its colour from

  /** The sky clears as the wave goes over the land; then the rainbow grows. */
  function weather(dt, t) {
    const clear = smoothstep(wave.share, 0.2, 0.9);
    if (clear > 0.6) grown = Math.min(1, grown + dt / 4.5);
    bow.visible = grown > 0;
    bow.material.uniforms.uGrown.value = grown * grown * (3 - 2 * grown);
    sky.material.uniforms.uTime.value = t;
    sky.material.uniforms.uClear.value = clear;
    haze.lerpColors(YARD, CLEAR, clear).lerp(DUSK, dusk);
    uWoods.value = clear;
    fresh -= dt;
    if (fresh < 0 && clear > 0.3) {
      // The chimneys smoke again, in every colour
      fresh = 0.045;
      const name = COLORS[turn++ % 7];
      // Powder stops in the air quickly, so it is let go all along the plume
      const along = Math.random() ** 1.4;
      crack.copy(CHIMNEYS[turn % 3]);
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
    /** 0 is the day, 1 is the evening, when the windows are lit. */
    set dusk(value) {
      dusk = sky.material.uniforms.uDusk.value = bow.material.uniforms.uDusk.value = uEvening.value = value;
    },
    get dusk() { return dusk; },
    weather,

    /** On foot: how the light, the haze and the open gate are, wherever the camera is. */
    around(camera, fog, renderer, clear, ajar, mist = 0) {
      const { x, z } = camera.position;
      const out = smoothstep(Math.max(Math.abs(x) - 10, Math.abs(z) - 9), -0.8, 3);
      fog.color.lerpColors(ROOM, sky.material.uniforms.uFog.value, out);
      surfaces.day.value.set(1, 1, 1).lerp(LATE, dusk * out); // the hall keeps its lamps
      // Mist is greyer than the haze far away
      const { r, g, b } = fog.color;
      fog.color.lerp(grey.setScalar(r * 0.21 + g * 0.72 + b * 0.07), mist * 0.75);
      fog.near = lerp(lerp(12, 38, out), 1, mist);
      fog.far = lerp(lerp(46, 260, out), 24, mist);
      renderer.toneMappingExposure = lerp(1.4, 2.5 - clear * 0.35, out) * (1 - 0.3 * mist);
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
      surfaces.day.value.set(1, 1, 1).lerp(LATE, dusk * (1 - within));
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
      for (const x of [sky, woods, land, bow]) { x.geometry.dispose(); x.material.dispose(); }
    },
  };
}
