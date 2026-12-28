import {
  BackSide, CatmullRomCurve3, CircleGeometry, Color, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { PAINT } from './room.js';

const { smoothstep, lerp } = MathUtils;
const YARD = new Color('#83888e');
const ROOM = new Color('#23211f');
/** Where the leaves of the gate begin to part, as a part of the way in. */
export const GATE = 0.55;

// The last point is exactly where the game puts its camera
const EYES = [[-10, 5.4, 47], [-8, 3.6, 34], [-2.6, 2, 23.5], [0, 1.9, 15.5], [0, 2.451, 8.485]];
const TARGETS = [[-0.6, 9.4, 0], [-1.6, 7.6, 4], [0, 3.9, 9.6], [0, 2, 3], [0, 1.4, 4.6]];
const path = (points) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'catmullrom', 0.4);

/** The whole factory from outside, and the way in. Modelled and lit in tools/blender/outside.py. */
export function createArrival(model, light, surfaces, wave, powder) {
  const group = new Group();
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
    uniforms: { uFog: { value: YARD }, uTime: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 vDir; uniform vec3 uFog; uniform float uTime;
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
  group.add(sky);

  // The land goes on past the yard, into the haze
  const land = new Mesh(new CircleGeometry(225, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#5b5c5d' }));
  land.position.y = -0.2;
  group.add(land);

  const eyes = path(EYES);
  const targets = path(TARGETS);
  const eye = new Vector3();
  const target = new Vector3();
  const crack = new Vector3();
  const names = ['red', 'blue', 'yellow'];
  let next = 0;
  let turn = 0;

  return {
    group,

    /** p: how far along the way, 0 to 1. sway: where the mouse is, -1 to 1. */
    update(dt, t, p, sway, camera, fog, renderer) {
      const apart = smoothstep(p, GATE + 0.02, 0.86) * 1.94;
      leaves.leaf_l.position.x = -apart;
      leaves.leaf_r.position.x = apart;
      sky.material.uniforms.uTime.value = t;

      eyes.getPoint(p, eye);
      targets.getPoint(p, target);
      const far = (1 - p) ** 2;
      eye.z += far * 47 * Math.max(0, 1.62 / camera.aspect - 1); // a narrow window steps back to see it all
      eye.z = Math.min(eye.z, 67); // the yard ends there
      eye.x += far * (sway.x * 1.8 + Math.sin(t * 0.16) * 0.5);
      eye.y += far * (Math.sin(t * 0.21) * 0.15 - sway.y * 0.7);
      camera.position.copy(eye);
      camera.lookAt(target);

      const within = 1 - smoothstep(eye.z, 8.9, 14);
      fog.color.lerpColors(YARD, ROOM, within);
      renderer.toneMappingExposure = lerp(2.5, 1.4, within);
      fog.near = lerp(38, 12, within);
      fog.far = lerp(260, 46, within);
      camera.near = eye.z > 14 ? 0.5 : 0.08;
      camera.far = 520;
      camera.updateProjectionMatrix();

      // Colour gets out through the gap under the gate
      next -= dt;
      if (next < 0 && p < 0.9) {
        next = 0.22;
        const name = names[turn++ % 3];
        crack.set((turn % 3 - 1) * 1.1 + Math.random() * 0.5, 0.12, 10.05);
        powder.burst(crack, PAINT[name], 3, { size: 0.9, lasts: 5, force: 0.35, spread: 0.3, push: { x: 0.15, y: 0.7, z: 1.1 } });
      }
    },

    dispose() {
      owned.forEach((x) => x.dispose());
      for (const x of [sky, land]) { x.geometry.dispose(); x.material.dispose(); }
    },
  };
}
