import {
  BufferAttribute, BufferGeometry, DoubleSide, Euler, Group, InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, Mesh, MeshBasicMaterial,
  Quaternion, Sphere, SRGBColorSpace, TubeGeometry, CatmullRomCurve3, Vector2, Vector3, Vector4,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import PLAN from './garden.json' with { type: 'json' };
import SHEET from './plants.json' with { type: 'json' };
import { CAGES, inGarden, OUTSIDE } from './layout.js';

/**
 * Everything that grows outside. The plants are photographs cut out of their paper
 * (tools/plants), standing on small cards that move in the wind.
 */

const { cells, across, down, sunk } = SHEET;
const [MX0, MX1, MZ0, MZ1] = PLAN.meadow;
const SUN = new Vector3(-0.7, 0.8, 0.5).normalize(); // to the sun; the same one as in Blender
const SKYLIGHT = new Vector3(0.62, 0.72, 0.9).multiplyScalar(0.38);
const SUNLIGHT = new Vector3(1, 0.87, 0.72).multiplyScalar(1.7 / Math.PI);
const RAINBOW = ['red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet'];

/** The same garden every time. */
function dice(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (a, b) => a + (b - a) * next();
  const bell = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return { next, between, bell, pick: (list) => list[Math.floor(next() * list.length)] };
}

/** How much of the sun reaches a place: 0 to 1. Boxes are what throws a shadow. */
export function sunlit(x, y, z, boxes) {
  for (const b of boxes) {
    const lo = [b.x - b.hw, b.gap ?? 0, b.z - b.hd];
    const hi = [b.x + b.hw, (b.gap ?? 0) + b.height, b.z + b.hd];
    const from = [x, y, z];
    const way = [SUN.x, SUN.y, SUN.z];
    let near = 0.05;
    let far = 200;
    for (let i = 0; i < 3 && near < far; i++) {
      const a = (lo[i] - from[i]) / way[i];
      const c = (hi[i] - from[i]) / way[i];
      near = Math.max(near, Math.min(a, c));
      far = Math.min(far, Math.max(a, c));
    }
    if (near < far) return 0;
  }
  return 1;
}

/** What the cards of grass and of leaves have in common. place: GLSL that puts `transformed` in the world, and sets vLit, vUp and vAtlas. */
function cardMaterial(atlas, wave, uniforms, head, place, key) {
  const m = new MeshBasicMaterial({ map: atlas, side: DoubleSide, alphaTest: 0.42, alphaToCoverage: true });
  m.onBeforeCompile = (shader) => {
    wave.apply(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vLit; varying float vUp; varying vec2 vAtlas; varying vec3 vWay; varying float vTone;
        uniform float uTime; uniform vec2 uWind;
        const vec2 CELLS = vec2(${across}.0, ${down}.0);
        vec2 inCell(float cell, vec2 at) { return (vec2(mod(cell + 0.5, CELLS.x) - 0.5, floor((cell + 0.5) / CELLS.x)) + vec2(at.x, 1.0 - at.y)) / CELLS; }
        // Gusts wander over the land; every plant answers a little late
        float gust(vec2 p) {
          float a = sin(dot(p, uWind) * 0.32 - uTime * 1.25), b = sin(dot(p, vec2(-uWind.y, uWind.x)) * 0.21 + uTime * 0.43 + a);
          return 0.45 + 0.35 * a + 0.3 * b;
        }
        ${head}`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(0.0);\n${place}\nvWay = transformed - cameraPosition;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uDay; varying vec3 vLit; varying float vUp; varying vec2 vAtlas; varying vec3 vWay; varying float vTone;')
      .replace('#include <map_fragment>', /* glsl */ `
        vec4 leaf = texture2D(map, vAtlas);
        // Far away thin blades would melt into nothing: they are drawn a little fuller there
        vec2 texel = vAtlas * vec2(textureSize(map, 0));
        float lod = 0.5 * log2(max(dot(dFdx(texel), dFdx(texel)), dot(dFdy(texel), dFdy(texel))) + 1e-6);
        leaf.a *= 1.0 + max(lod, 0.0) * 0.28;
        diffuseColor = leaf;
        // Leaves let the light through: seen against the sun they glow
        float against = pow(max(dot(normalize(vWay), vec3(${SUN.toArray().map((v) => v.toFixed(4)).join(', ')})), 0.0), 3.0);
        vec3 through = vec3(1.25, 1.2, 0.55) * against * 0.8;
        diffuseColor.rgb *= vLit * vec3(0.86, 0.96, 0.62) * (1.0 + through) * mix(0.42, 1.0, vUp) * vTone * uDay;`);
  };
  m.customProgramCacheKey = () => key + wave.key;
  return m;
}

/** A grid of points on a card: x -0.5 to 0.5, y 0 to 1. turns: how many cards cross each other. */
function cards(turns, rows, columns = 1) {
  const at = [];
  const index = [];
  for (let t = 0; t < turns; t++) {
    const first = at.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) at.push(i / columns - 0.5, j / rows, (t / turns) * Math.PI);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const a = first + j * (columns + 1) + i;
        index.push(a, a + 1, a + columns + 2, a, a + columns + 2, a + columns + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setIndex(index);
  return g;
}

export async function createPlants(surfaces, wave) {
  const [atlas, meadow] = await Promise.all([surfaces.loadLight('plants.webp', true), surfaces.loadLight('meadow.webp')]);
  atlas.colorSpace = SRGBColorSpace;
  atlas.anisotropy = 4;
  const group = new Group(); // the yard, the meadow and the trees
  const garden = new Group(); // only seen from close by
  const owned = [];
  const own = (x) => { owned.push(x); return x; };
  const feet = [new Vector4(0, 0, 1e4, 0), new Vector4(0, 0, 1e4, 0)]; // who walks through the grass
  const shared = { uTime: { value: 0 }, uWind: { value: new Vector2(0.86, -0.5).normalize() }, uDay: surfaces.day };

  // --- the meadow: a patch of grass that goes along with the eye, but every tuft stays where it is
  const grasses = [
    // name, share, size from, to
    ['tuft1', 0.6, 0.24, 0.44], ['tuft2', 0.22, 0.28, 0.42], ['weeds', 0.08, 0.2, 0.32], ['daisies', 0.05, 0.24, 0.36], ['tuft3', 0.05, 0.4, 0.75],
  ];
  const patches = [];
  function patch(count, side, from, grow, rows, seed) {
    const R = dice(seed);
    const base = own(cards(2, rows));
    const g = own(new InstancedBufferGeometry());
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    const seat = new Float32Array(count * 4);
    const kind = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      let roll = R.next();
      const [name, , a, b] = grasses.find((x) => (roll -= x[1]) < 0) ?? grasses[0];
      seat.set([R.next() * side, R.next() * side, R.next() * Math.PI, R.next()], i * 4);
      kind.set([cells[name], R.between(a, b) * grow, sunk[name], R.between(0.78, 1.18)], i * 4);
    }
    g.setAttribute('seat', new InstancedBufferAttribute(seat, 4));
    g.setAttribute('kind', new InstancedBufferAttribute(kind, 4));
    g.instanceCount = count;
    const uniforms = { ...shared, uEye: { value: new Vector3() }, uNear: { value: new Vector3() }, uFeet: { value: feet }, uMeadow: { value: meadow }, uSide: { value: side }, uFrom: { value: from } };
    const m = own(cardMaterial(atlas, wave, uniforms, /* glsl */ `
      attribute vec4 seat; attribute vec4 kind;
      uniform vec3 uEye; uniform vec3 uNear; uniform vec4 uFeet[2]; uniform sampler2D uMeadow; uniform float uSide; uniform float uFrom;`, /* glsl */ `
      vec2 p = seat.xy + floor((uEye.xz - seat.xy) / uSide + 0.5) * uSide;
      vec2 onMap = (p - vec2(${MX0.toFixed(1)}, ${MZ0.toFixed(1)})) / vec2(${(MX1 - MX0).toFixed(1)}, ${(MZ1 - MZ0).toFixed(1)});
      vec4 there = textureLod(uMeadow, onMap, 0.0);
      // Beyond the wall it grows as well, in the plain light of the day
      float out_ = step(0.0, -min(min(onMap.x, onMap.y), min(1.0 - onMap.x, 1.0 - onMap.y)));
      there = mix(there, vec4(0.46, 0.44, 0.43, 1.0), out_);
      float away = distance(p, uEye.xz);
      float patchy = 0.55 + 0.45 * sin(p.x * 0.43 + sin(p.y * 0.31) * 2.0) * sin(p.y * 0.37 + sin(p.x * 0.23) * 2.0);
      float size = kind.y * step(seat.w, there.a * (0.55 + 0.6 * patchy)) * smoothstep(uSide * 0.5, uSide * 0.4, away) * smoothstep(uFrom, uFrom + 3.0, distance(p, uNear.xz));
      size *= 0.75 + 0.5 * patchy;
      float h = max(position.y - kind.z, 0.0);
      float turn = seat.z + position.z;
      vec2 side = vec2(cos(turn), sin(turn));
      vec2 blow = uWind * gust(p) * 0.34 + side.yx * 0.05 * sin(uTime * 3.1 + seat.z * 9.0);
      for (int i = 0; i < 2; i++) { // feet push it aside
        vec2 d = p - uFeet[i].xy;
        float press = exp(-dot(d, d) / uFeet[i].w) * step(uFeet[i].z, 1.0);
        blow += normalize(d + 0.001) * press * 1.5;
        size *= 1.0 - 0.45 * press;
      }
      transformed = vec3(p.x, 0.0, p.y) + vec3(side.x * position.x, position.y - kind.z - 0.03, side.y * position.x) * size * vec3(1.25, 0.85, 1.25);
      transformed.xz += blow * h * h * size;
      transformed.y -= dot(blow, blow) * h * h * size * 0.4;
      if (size < 0.02) transformed = vec3(0.0, -50.0, 0.0);
      vec3 l = there.rgb * there.rgb * 3.0;
      vLit = l * vec3(1.0 + 0.16 * (kind.w - 1.0), 1.0, 0.92);
      vTone = kind.w; vUp = clamp(h * 1.9 + 0.12, 0.0, 1.0); vAtlas = inCell(kind.x, vec2(position.x + 0.5, position.y));`, 'grass'));
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2; // after the walls and hedges that hide it
    group.add(mesh);
    patches.push({ g, uniforms, side, full: count });
  }
  patch(30000, 27, -4, 1, 2, 3);
  patch(17000, 116, 10.5, 2, 1, 4);

  // --- leaves and flowers: cards that stay
  const leafCard = own(cards(1, 1, 2));
  const leaf = own(cardMaterial(atlas, wave, shared, /* glsl */ `
      attribute vec4 seat; attribute vec4 turned; attribute vec4 kind; attribute vec3 lit;
      vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`, /* glsl */ `
      // kind: cell, how much it moves, 1 if it stands on the ground, tone
      vec3 c = vec3(position.x, position.y - 0.5 * (1.0 - kind.z), 0.0);
      c.z = (0.25 - dot(c.xy - vec2(0.0, 0.5 * kind.z), c.xy - vec2(0.0, 0.5 * kind.z))) * 0.5 * (1.0 - kind.z); // a little hollow, like a hand
      transformed = seat.xyz + spin(turned, c) * seat.w;
      float free = mix(1.0, position.y * position.y, kind.z) * kind.y;
      transformed.xz += uWind * gust(seat.xz) * free * 0.16;
      transformed += vec3(sin(uTime * 2.3 + seat.x * 5.0 + position.y * 2.0), sin(uTime * 2.9 + seat.z * 7.0), cos(uTime * 2.6 + seat.y * 6.0)) * 0.018 * free;
      vLit = lit; vTone = kind.w; vUp = mix(0.88, clamp(0.35 + position.y * 0.8, 0.0, 1.0), kind.z);
      vAtlas = inCell(kind.x, vec2(position.x + 0.5, position.y));`, 'leaf'));

  const casts = OUTSIDE.filter((b) => b.height > 0.5);
  const facing = new Quaternion();
  const tip = new Euler();
  const spin = new Quaternion();
  const FRONT = new Vector3(0, 0, 1);
  const n = new Vector3();

  /** A bed for cards that are drawn together. */
  function bunch(into) {
    const [seat, turned, kind, lit] = [[], [], [], []];
    return {
      add(name, x, y, z, size, q, light, { sway = 1, stands = 0, tone = 1 } = {}) {
        seat.push(x, y, z, size);
        turned.push(q.x, q.y, q.z, q.w);
        kind.push(cells[name], sway, stands, tone);
        lit.push(light.x, light.y, light.z);
      },
      done() {
        if (!seat.length) return null;
        const g = own(new InstancedBufferGeometry());
        g.index = leafCard.index;
        g.setAttribute('position', leafCard.attributes.position);
        for (const [name, list, size] of [['seat', seat, 4], ['turned', turned, 4], ['kind', kind, 4], ['lit', lit, 3]]) {
          g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(list), size));
        }
        g.instanceCount = seat.length / 4;
        const [lo, hi] = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)];
        for (let i = 0; i < seat.length; i += 4) { n.set(seat[i], seat[i + 1], seat[i + 2]); lo.min(n); hi.max(n); }
        g.boundingSphere = new Sphere(lo.clone().add(hi).multiplyScalar(0.5), lo.distanceTo(hi) / 2 + 1.5);
        const mesh = new Mesh(g, leaf);
        into.add(mesh);
        return mesh;
      },
    };
  }
  /** Sky and sun on a card. open: how much of the sky it sees. */
  const lightOn = (x, y, z, normal, open, boxes = casts) => {
    const sun = sunlit(x, y, z, boxes) * (0.35 + 0.65 * Math.max(0, normal.dot(SUN)));
    return new Vector3(
      SKYLIGHT.x * open + SUNLIGHT.x * sun, SKYLIGHT.y * open + SUNLIGHT.y * sun, SKYLIGHT.z * open + SUNLIGHT.z * sun,
    );
  };
  const face = (R, normal, wild) => {
    facing.setFromUnitVectors(FRONT, normal);
    return facing.clone().multiply(spin.setFromEuler(tip.set(R.bell() * wild, R.bell() * wild, R.next() * Math.PI * 2)));
  };
  const upright = (yaw, lean = 0) => new Quaternion().setFromEuler(new Euler(lean, yaw, 0, 'YXZ'));

  // Hedges: twigs that lie on their sides and on top
  const hedges = [];
  const { tall: TOP } = PLAN;
  for (const [i, [x, z, hw, hd]] of PLAN.hedges.entries()) {
    const R = dice(100 + i);
    const b = bunch(garden);
    const others = casts.filter((c) => !(Math.abs(c.x - x) < 0.01 && Math.abs(c.z - z) < 0.01));
    const [front, end, top] = [hw * 4 * TOP, hd * 4 * TOP, hw * hd * 4];
    for (let k = 0; k < (front + end + top) * 27; k++) {
      const s = R.next() < 0.5 ? -1 : 1;
      const part = R.next() * (front + end + top);
      const y = R.between(0.04, TOP - 0.02);
      if (part < front) n.set(0, 0, s);
      else if (part < front + end) n.set(s, 0, 0);
      else n.set(0, 1, 0);
      const px = x + (n.x ? s * hw : R.between(-hw, hw));
      const pz = z + (n.z ? s * hd : R.between(-hd, hd));
      const py = n.y ? TOP : y;
      const deep = R.between(-0.09, 0.05);
      const normal = n.clone();
      b.add(R.next() < 0.8 ? 'spray3' : 'spray2', px + normal.x * deep, py + normal.y * deep, pz + normal.z * deep, R.between(0.27, 0.46), face(R, normal, 0.42),
        lightOn(px + normal.x * 0.1, py + 0.05, pz + normal.z * 0.1, normal, (0.42 + 0.5 * (py / TOP)) * (deep < -0.04 ? 0.6 : 1), others), { sway: 0.22, tone: R.between(0.78, 1.25) });
    }
    const { geometry } = b.done();
    hedges.push({ x, z, hw, hd, geometry, full: geometry.instanceCount });
  }

  // Ivy: on the walls of the garden and at the corners of the paint house
  {
    const b = bunch(garden);
    const outside = bunch(group);
    const R = dice(7);
    const { minX, maxX, minZ, maxZ } = PLAN.bounds;
    const climb = (into, x, z, normal, tall, wide) => {
      for (let k = 0; k < tall * wide * 34; k++) {
        const y = R.next() ** 1.25 * tall;
        const d = R.bell() * 0.42 * wide * (1.15 - 0.75 * (y / tall));
        const px = x + (normal.x ? 0 : d) + normal.x * 0.05;
        const pz = z + (normal.z ? 0 : d) + normal.z * 0.05;
        const hangs = R.next() < 0.3;
        const q = hangs ? facing.setFromUnitVectors(FRONT, normal).clone().multiply(upright(0).setFromEuler(tip.set(-0.12, R.bell() * 0.2, R.bell() * 0.25))) : face(R, normal, 0.24);
        into.add(hangs ? 'ivy1' : 'ivy2', px, y, pz, hangs ? R.between(0.5, 0.8) : R.between(0.26, 0.5), q, lightOn(px + normal.x * 0.15, y, pz + normal.z * 0.15, normal, 0.6), { sway: 0.12, tone: R.between(0.75, 1.2) });
      }
    };
    for (let k = 0; k < 15; k++) {
      const side = k % 3;
      const t = R.between(0.05, 0.95);
      const normal = [new Vector3(1, 0, 0), new Vector3(-1, 0, 0), new Vector3(0, 0, 1)][side];
      const z = minZ + (maxZ - minZ) * t;
      if (side === 0 && Math.abs(z - PLAN.way.z) < 2) continue;
      climb(b, [minX, maxX, minX + (maxX - minX) * t][side], side === 2 ? minZ : z, normal, R.between(1.8, 3.3), R.between(0.7, 1.9));
    }
    for (const [x, tall] of [[-11, 5.6], [6.1, 3.6], [11.7, 5.2]]) climb(b, x, -20.95, new Vector3(0, 0, -1), tall, 1.5);
    for (const [z, tall] of [[8.7, 5], [2.4, 3.2], [-5, 4.6], [-12.6, 5.6], [-19.6, 5.9]]) climb(outside, -11.45, z, new Vector3(-1, 0, 0), tall, 1.5);
    climb(outside, -10.6, 9.65, new Vector3(0, 0, 1), 4.4, 1.1);
    climb(outside, 24.9, 3.05, new Vector3(0, 0, 1), 5.6, 1.6);
    climb(outside, 27.6, 20.05, new Vector3(0, 0, 1), 4.6, 1.2);
    b.done();
    outside.done();
  }

  // Flowers: beds with one colour after the other, wild ones, pots, and ferns where it is damp
  {
    const b = bunch(garden);
    const R = dice(21);
    const plant = (name, x, y, z, size, light) => {
      const yaw = R.next() * Math.PI;
      const l = light ?? lightOn(x, y + size * 0.7, z, SUN, 0.85);
      for (const turn of [0, Math.PI / 2]) b.add(name, x, y - sunk[name] * size, z, size, upright(yaw + turn, R.bell() * 0.06), l, { sway: 0.8, stands: 1, tone: R.between(0.85, 1.12) });
    };
    for (const [x, z, hw, hd] of PLAN.beds) {
      const long = hw > hd;
      for (let k = 0; k < hw * hd * 4 * 19; k++) {
        const t = R.next();
        const across_ = R.between(-1, 1);
        const px = long ? x - hw + 0.14 + t * (hw * 2 - 0.28) : x + across_ * (hw - 0.14);
        const pz = long ? z + across_ * (hd - 0.14) : z - hd + 0.14 + t * (hd * 2 - 0.28);
        const band = MathUtils.clamp(Math.floor(t * 7 + R.bell() * 0.22), 0, 6);
        plant(RAINBOW[band], px, 0.3, pz, R.between(0.42, 0.72));
      }
    }
    const taken = [...PLAN.hedges, ...PLAN.beds, PLAN.greenhouse, ...CAGES.map((c) => [c.x, c.z, 0.9, 1])];
    const free = (x, z) => !taken.some(([a, c, hw, hd]) => Math.abs(x - a) < hw + 0.15 && Math.abs(z - c) < hd + 0.15);
    const { minX, maxX, minZ, maxZ } = PLAN.bounds;
    for (let k = 0; k < 26; k++) { // wild ones keep together
      const [cx, cz, name] = [R.between(minX + 1, maxX - 1), R.between(minZ + 0.6, maxZ - 1.8), R.pick(RAINBOW)];
      for (let i = 0; i < 6; i++) {
        const [x, z] = [cx + R.bell() * 0.5, cz + R.bell() * 0.5];
        if (inGarden({ x: x - 0.2, z }) && inGarden({ x: x + 0.2, z }) && free(x, z)) plant(name, x, 0, z, R.between(0.32, 0.56));
      }
    }
    for (const [x, z, hw, hd] of PLAN.hedges) {
      for (let k = 0; k < (hw + hd) * 2.4; k++) {
        const s = R.next() < 0.5 ? -1 : 1;
        const [px, pz] = hw > hd ? [x + R.between(-hw, hw), z + s * (hd + 0.2)] : [x + s * (hw + 0.2), z + R.between(-hd, hd)];
        plant('fern', px, 0, pz, R.between(0.35, 0.7));
      }
    }
    for (let k = 0; k < 40; k++) {
      const x = R.between(minX + 0.4, maxX - 0.4);
      if (free(x, minZ + 0.35)) plant('fern', x, 0, minZ + R.between(0.25, 0.5), R.between(0.4, 0.85));
    }
    const [gx, gz] = PLAN.greenhouse;
    for (let k = 0; k < 22; k++) plant(R.pick(['fern', 'weeds', ...RAINBOW]), gx + R.between(-1.4, 1.4), 0, gz + R.between(-1.9, 1.9), R.between(0.4, 0.8));
    b.done();
  }

  // Bushes, and trees with a trunk of their own
  const bark = surfaces.make('bark', 'points', wave);
  const trunks = [];
  function crown(b, R, x, y, z, r, flat, count, size, name) {
    // Round lumps of leaves, not one ball
    const lumps = Array.from({ length: 9 }, (_, i) => {
      const a = i * 2.4 + R.next();
      const up = i / 8;
      const w = r * 0.62 * Math.sqrt(1 - (up * 1.7 - 0.75) ** 2 * 0.8);
      return new Vector3(x + Math.cos(a) * w, y + (up * 1.5 - 0.72) * r * flat, z + Math.sin(a) * w);
    });
    for (let k = 0; k < count; k++) {
      const c = lumps[k % 9];
      const d = new Vector3(R.bell(), R.bell(), R.bell()).normalize();
      const q = c.clone().addScaledVector(d, r * 0.46 * R.between(0.55, 1.05));
      if (q.y < 0.08) continue;
      const outward = q.clone().sub(n.set(x, y, z)).divideScalar(r);
      const depth = Math.min(1, outward.length());
      const normal = outward.clone().normalize().lerp(d, 0.4).normalize();
      // The side away from the sun, and the inside, are darker
      const side = MathUtils.smoothstep(outward.dot(SUN), -0.65, 0.55);
      const l = lightOn(q.x, q.y, q.z, normal, 0.3 + 0.55 * depth * (0.6 + 0.4 * MathUtils.clamp(outward.y + 0.5, 0, 1)), []);
      l.sub(n.copy(SUNLIGHT).multiplyScalar((1 - side) * (0.35 + 0.65 * Math.max(0, normal.dot(SUN)))));
      b.add(R.next() < 0.85 ? name : 'spray2', q.x, q.y, q.z, size * R.between(0.75, 1.25), face(R, normal, 0.6), l, { sway: 1, tone: R.between(0.8, 1.2) });
    }
    return lumps;
  }
  for (const [i, [x, z, r]] of PLAN.bushes.entries()) {
    const b = bunch(group);
    crown(b, dice(300 + i), x, r * 0.42, z, r, 0.72, Math.round(150 * r * r), 0.42, 'spray3');
    b.done();
  }
  for (const [i, [x, z, tall, r]] of PLAN.trees.entries()) {
    const R = dice(500 + i);
    const here = i === 0; // the apple tree in the garden is seen from close by
    const b = bunch(here ? garden : group);
    const middle = tall - r * 0.72;
    const lumps = crown(b, R, x, middle, z, r, 0.85, Math.round((here ? 125 : 40) * r * r), here ? 0.62 : 1.25, here ? 'spray1' : 'spray3');
    b.done();
    const thick = here ? 0.2 : 0.045 * tall;
    const fork = new Vector3(x + R.bell() * 0.15, tall * 0.34, z + R.bell() * 0.15);
    const limbs = [[[new Vector3(x, -0.15, z), new Vector3(x + R.bell() * 0.08, tall * 0.16, z), fork], thick],
      ...lumps.map((to) => [[fork.clone().setY(fork.y - 0.25), fork.clone().lerp(to, 0.45).setY(MathUtils.lerp(fork.y, to.y, 0.58)), to], thick * 0.42])];
    for (const [points, w] of limbs) {
      const way = new CatmullRomCurve3(points);
      const g = new TubeGeometry(way, 7, w, 9);
      const [p, uv] = [g.attributes.position, g.attributes.uv];
      const light = new Float32Array(p.count * 4);
      for (let k = 0; k < p.count; k++) {
        const t = Math.floor(k / 10) / 7;
        const centre = way.getPointAt(t);
        n.fromBufferAttribute(p, k).sub(centre);
        const slim = (w === thick ? 1.3 - 0.45 * t + 0.5 * Math.max(0, 0.25 - t) * 4 * (0.7 + 0.3 * Math.sin(k * 2.1)) : 1.1 - 0.85 * t) * (1 + 0.08 * Math.sin(k * 5.7));
        const normal = n.clone().normalize();
        n.multiplyScalar(slim).add(centre);
        p.setXYZ(k, n.x, n.y, n.z);
        uv.setXY(k, uv.getY(k) * Math.max(1, Math.round(w * 7)), t * way.getLength());
        const sun = 0.42 * Math.max(0, normal.dot(SUN));
        const l = [0, 1, 2].map((c) => SKYLIGHT.getComponent(c) * 0.6 + SUNLIGHT.getComponent(c) * sun);
        light.set([...l.map((v) => Math.sqrt(v / 3)), 1], k * 4);
      }
      g.computeVertexNormals();
      g.setAttribute('light', new BufferAttribute(light, 4));
      trunks.push(g);
    }
  }
  const wood = own(mergeGeometries(trunks));
  trunks.forEach((g) => g.dispose());
  group.add(new Mesh(wood, bark));

  let lush = 1;
  return {
    group,
    garden,
    /** quality: fewer tufts on a slow machine. */
    thin(quality) { lush = quality; for (const p of patches) p.g.instanceCount = Math.round(p.full * MathUtils.clamp(quality, 0.4, 1)); },
    /** walkers: who bends the grass, [{ x, z, size }]. */
    update(t, camera, walkers = []) {
      shared.uTime.value = t;
      camera.getWorldDirection(n).setY(0).normalize();
      for (const p of patches) p.uniforms.uEye.value.copy(camera.position).addScaledVector(n, p.side * 0.32);
      for (const p of patches) p.uniforms.uNear.value.copy(patches[0].uniforms.uEye.value);
      // Far away a hedge needs fewer leaves: what is behind them is green as well
      for (const h of hedges) {
        const far = Math.hypot(Math.max(0, Math.abs(camera.position.x - h.x) - h.hw), Math.max(0, Math.abs(camera.position.z - h.z) - h.hd));
        h.geometry.instanceCount = Math.round(h.full * MathUtils.clamp(1.25 - far / 14, 0.3, 1) * (0.55 + 0.45 * lush));
      }
      for (const [i, f] of feet.entries()) {
        const w = walkers[i];
        if (w) f.set(w.x, w.z, 0, w.size);
        else f.z = 1e4;
      }
    },
    dispose() { [atlas, meadow, ...owned].forEach((x) => x.dispose()); },
  };
}
