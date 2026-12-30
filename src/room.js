import {
  AdditiveBlending, BoxGeometry, BufferAttribute, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Plane, PlaneGeometry,
  CanvasTexture, ShaderMaterial, Vector3,
} from 'three';
import { BOXES, CART, EXITS, SHUTTER, TUBES } from './layout.js';
import { COLORS } from './state.js';
import TINTS from './tints.json' with { type: 'json' };
import { SHUTTER_TOP } from './tricks.js';

/** Which tint each colour of the rainbow is mixed from. */
const TINT = { red: 'red', orange: 'flame', yellow: 'yellow', green: 'lime', blue: 'blue', indigo: 'indigo', violet: 'violet' };
export const PAINT = Object.fromEntries(COLORS.map((name) => [name, TINTS[TINT[name]]]));
export const MACHINE = new Vector3(0, 1.7, -1.5);
/** Where the lamps hang; the same list as in tools/blender/factory.py. */
export const LAMPS = [
  { x: 0.6, y: 5.55, z: 3.2, r: 0.42, power: 2.4 }, { x: -7, y: 4.7, z: -3, r: 0.3, power: 1 }, { x: 7, y: 4.7, z: 3.5, r: 0.3, power: 1 },
  { x: 4.9, y: 4.7, z: -5.4, r: 0.3, power: 1 }, { x: -5.4, y: 4.7, z: 5.6, r: 0.3, power: 1 }, { x: -4, y: 4.9, z: -6.3, r: 0.26, power: 1 },
];
const GUIDE = {
  red: [-8.4, -3], orange: [3.4, 7.8], yellow: [4.6, 5], green: [], blue: [6.6, -5], indigo: [9.2, -3.3], violet: [-2.4, -8],
  machine: [0, -0.4], lever: [2.35, 0.6],
};
const FREE_AT = 7.9; // how far the cart must roll before the yellow is loose

/** The grey room: a powder paint factory, modelled and lit in Blender. */
export function createRoom(model, surfaces, powder, wave) {
  const group = new Group();
  const solids = []; // what the camera must not look through
  const boxes = []; // what nobody can walk through
  const owned = [];
  const parts = {};
  const own = (x) => { owned.push(x); return x; };

  // --- what came from Blender ---
  const made = new Map();
  const surface = (name, kind = 'points', cut = false) => {
    const key = name + kind + cut;
    if (!made.has(key)) made.set(key, surfaces.make(name, kind, undefined, undefined, cut));
    return made.get(key);
  };
  for (const part of model.scene.children.slice()) {
    parts[part.name] = part;
    group.add(part);
    part.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const g = own(mesh.geometry);
      const name = mesh.material.name;
      mesh.material.dispose();
      if (part.name === 'shell') {
        g.setAttribute('lightAt', g.attributes.uv1);
        g.deleteAttribute('uv1');
        mesh.material = surface(name, 'picture', true);
      } else {
        g.setAttribute('light', g.attributes.color);
        g.deleteAttribute('color');
        mesh.material = surface(name, 'points', part.name === 'static');
      }
      if (name === 'art') mesh.renderOrder = -1; // under the glass and the powder
      mesh.updateMatrix();
    });
  }
  const { gear_a: gearA, gear_b: gearB, gear_c: gearC, lever_arm: arm, valve, bucket, chain, cart, spill, shutter, button } = parts;
  let knob;
  arm.traverse((m) => {
    if (m.isMesh && m.material.name === 'paint.yellow') knob = m.material = surfaces.make('paint.yellow');
  });
  spill.traverse((m) => {
    if (m.isMesh && m.material.name === 'powder.yellow') m.material = surfaces.make('powder.yellow', 'points', wave.free);
  });
  // What has gone up into the housing is not drawn
  shutter.traverse((m) => {
    if (!m.isMesh) return;
    m.material = surfaces.make(m.material.name);
    m.material.clippingPlanes = [new Plane(new Vector3(0, -1, 0), SHUTTER_TOP + 0.03)];
  });
  let bucketPowder;
  bucket.traverse((m) => { if (m.isMesh && m.material.name === 'powder.blue') bucketPowder = m; });
  bucketPowder.material = surfaces.make('powder.blue', 'points', wave.free);
  bucketPowder.material.userData.glow.value = 0.15;

  // --- glass, and the powder that moves inside it ---
  const add = (geometry, material, x, y, z) => {
    const mesh = new Mesh(own(geometry), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const lit = (geometry, v) => {
    const n = geometry.attributes.position.count;
    return geometry.setAttribute('light', new BufferAttribute(new Float32Array(n * 4).fill(v), 4));
  };
  const glass = own(new MeshPhysicalMaterial({
    color: '#cfdcda', transparent: true, opacity: 0.16, roughness: 0.07, envMap: surfaces.environment, envMapIntensity: 1.6, depthWrite: false,
  }));
  const pigment = Object.fromEntries(COLORS.map((name) => {
    // Loose colour is never grey: it is the only colour in the room at first
    const m = surfaces.make(`powder.${TINT[name]}`, 'live', { key: 'free', apply() {} });
    // The darker ones hide in dark places, so they shine more
    m.userData.glow.value = { indigo: 1.1, violet: 0.6, orange: 0.35 }[name] ?? 0.12;
    return [name, m];
  }));
  const column = (r, h) => new CylinderGeometry(r, r, h, 36).translate(0, h / 2, 0);
  const fills = {};
  COLORS.forEach((name, i) => {
    const { x, z } = TUBES[i];
    add(new CylinderGeometry(0.122, 0.122, 0.88, 30, 1, true), glass, x, 1.1, z).renderOrder = 3;
    fills[name] = add(column(0.11, 0.84), pigment[name], x, 0.68, z);
    fills[name].scale.y = 0.001;
    fills[name].visible = false;
    fills[name].userData.goal = 0;
  });
  add(new CylinderGeometry(0.33, 0.33, 1.06, 44, 1, true), glass, -9.5, 2.75, -3).renderOrder = 3;
  const jar = add(column(0.31, 0.86), pigment.red, -9.5, 2.225, -3);
  const rope = add(lit(new CylinderGeometry(0.012, 0.012, 1, 8), 0.25), surface('steel.steel'), 7.6, 5, -5.6);

  // A soft shadow that travels with the cart
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  pen.filter = 'blur(6px)';
  pen.fillRect(14, 14, 36, 36);
  const softTexture = own(new CanvasTexture(canvas));
  // At the end the light breaks in the dust above the machine
  const bow = add(new PlaneGeometry(17, 6.2), own(new ShaderMaterial({
    uniforms: { uShow: { value: 0 } }, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vAt; void main() { vAt = vec2(uv.x * 2.0 - 1.0, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vAt; uniform float uShow;
      vec3 hump(vec3 x) { return max(vec3(0.0), 1.0 - x * x); }
      void main() {
        float t = (length(vAt) - 0.6) / 0.17; // 0 violet inside, 1 red outside
        vec3 c = hump(vec3(t - 0.86, t - 0.56, t - 0.28) * vec3(2.6, 3.0, 3.2)) + vec3(0.35, 0.0, 0.25) * hump(vec3((t - 0.04) * 5.0));
        float edge = smoothstep(0.0, 0.18, t) * smoothstep(1.12, 0.92, t);
        gl_FragColor = vec4(c * edge * smoothstep(0.0, 0.35, vAt.y) * uShow * 0.2, 1.0);
      }`,
  })), 0, 3.3, -3.6);
  bow.renderOrder = 4;
  bow.visible = false;

  const soft = own(new MeshBasicMaterial({ map: softTexture, transparent: true, opacity: 0.8, depthWrite: false }));
  const cartShadow = add(new PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2), soft, 4.6, 0.012, 5);

  // --- simple shapes for walking and for the camera ---
  const unseen = own(new MeshBasicMaterial());
  const block = (b) => {
    const { x, z, hw, hd, height, gap = 0 } = b;
    boxes.push(b);
    if (height) {
      const mesh = new Mesh(own(new BoxGeometry(hw * 2, height, hd * 2)), unseen);
      mesh.position.set(x, gap + height / 2, z);
      mesh.updateMatrixWorld();
      solids.push(mesh);
    }
    return b;
  };
  for (const b of [...BOXES, SHUTTER]) block(b);
  const body = new Mesh(own(new CylinderGeometry(1.32, 1.32, 3.2, 28)), unseen);
  body.position.set(MACHINE.x, 1.9, MACHINE.z);
  body.updateMatrixWorld();
  solids.push(body);
  SHUTTER.gap = 0;
  const crate = block({ ...CART });
  const crateSolid = solids.at(-1);

  const wheels = 0.17;
  let pressed = 0;
  let rainbow = 0;
  let bucketY = 4.3;
  let bucketTilt = 0;
  let leverGoal = -0.55;
  let running = 0;
  let cleared = false;
  const at = new Vector3();
  arm.rotation.x = -0.55;

  return {
    group, crate, pigment, gate: parts.gate,
    solids, boxes, // these two change when the way down is opened

    /** Where each thing is used from, and how. */
    spots: {
      red: { x: -9.1, z: -3, mark: new Vector3(-9.1, 1.98, -3), reach: 1.7, hold: 1.8, label: 'Hold E to turn the valve' },
      blue: { x: 6.4, z: -5.6, mark: new Vector3(6.4, 1.6, -5.6), reach: 1.5, taps: 5, label: 'Press E quickly to pull the chain' },
      indigo: { x: 9.2, z: -3.3, mark: new Vector3(9.3, 1.75, -3.3), reach: 1.3, taps: 1, label: 'Press E to lift the shutter, then run' },
      cage: { x: 0, z: 0, mark: new Vector3(), reach: 1.75, taps: 1, label: '' }, // whichever is close; see garden.js
      door: { x: 0, z: 0, mark: new Vector3(), reach: 2, taps: 1, label: '' }, // the locked ones outside
      cellar: { x: 0, z: 0, mark: new Vector3(), reach: 0, taps: 1, label: '' }, // whatever is close down there; see cellar.js
      lever: { x: 2.35, z: 0.35, mark: new Vector3(2.35, 1.95, -0.15), reach: 1.4, taps: 1, label: 'Press E to pull the lever' },
    },
    /** Where a freed colour floats. */
    exits: Object.fromEntries(Object.entries(EXITS).map(([name, p]) => [name, new Vector3(...p)])),

    turnValve(amount) {
      valve.rotation.x = -amount * Math.PI * 3;
      jar.scale.y = Math.max(0.001, 1 - amount);
      jar.visible = amount < 1;
    },
    /** amount: 0 up under the roof, 1 tipped out. It slips back when nobody pulls. */
    hangBucket(amount) {
      bucketY = 4.3 - amount * 2.85;
      if (amount >= 1 && !bucketTilt) {
        bucketTilt = 2.1;
        powder.burst(at.set(7.6, 1.7, -5.1), PAINT.blue, 60, { size: 0.5, lasts: 2.6, force: 1.3, wait: 0.5 });
      }
    },
    tugChain() { chain.position.y = -0.35; },
    pressButton() { pressed = 1; },
    /** How high the shutter stands open. */
    openShutter(gap) { SHUTTER.gap = gap; shutter.position.y = gap; },
    showRainbow() { bow.visible = true; },
    get yellowIsLoose() { return crate.x >= FREE_AT; },
    clearSplat() {
      cleared = true;
      powder.burst(at.set(4.6, 0.15, 5), PAINT.yellow, 60, { size: 0.5, lasts: 2.4, force: 1.5, spread: 0.9 });
    },
    fill(name) {
      fills[name].visible = true;
      fills[name].userData.goal = 1;
      powder.burst(at.copy(fills[name].position).setY(1.6), PAINT[name], 26, { size: 0.24, lasts: 1.3, force: 0.8 });
    },
    pullLever(works) { arm.rotation.x = works ? 0.75 : -0.2; leverGoal = -0.55; if (works) running = 1; },

    /** The light swells around the thing that needs the visitor. */
    guide(name, t, green) {
      const [x, z] = name === 'green' ? [green.x, green.z] : GUIDE[name] ?? [0, 0];
      const goal = GUIDE[name] ? 1.5 + Math.sin(t * 2.6) * 0.9 : 0; // slow, never a flash
      const g = surfaces.guide.value;
      if (goal) { g.x = x; g.y = z; }
      g.z += (goal - g.z) * 0.06;
    },

    update(dt, t, ready) {
      const ease = 1 - Math.exp(-dt * 5);
      cart.position.x = cartShadow.position.x = crateSolid.position.x = crate.x;
      crateSolid.updateMatrixWorld();
      // The boards rattle a little on the old rails
      cartShadow.position.y = spill.visible && !cleared ? 0.13 : 0.012;
      cart.rotation.z = Math.sin((crate.x / wheels) * 2) * 0.004;
      if (cleared && spill.visible) {
        spill.scale.multiplyScalar(1 - ease * 0.7);
        if (spill.scale.x < 0.03) spill.visible = false;
      }
      pressed = Math.max(0, pressed - dt * 1.5);
      button.position.x = 9.4 + pressed * 0.035;
      if (bow.visible) bow.material.uniforms.uShow.value = rainbow = Math.min(1, rainbow + dt / 3);
      bucket.position.y += (bucketY - bucket.position.y) * ease;
      bucket.rotation.x += (bucketTilt - bucket.rotation.x) * ease * 0.6;
      if (bucket.rotation.x > 1.2) bucketPowder.visible = false;
      chain.position.y += (0 - chain.position.y) * ease;
      const top = 6.5;
      rope.scale.y = top - bucket.position.y - 0.7;
      rope.position.y = (top + bucket.position.y + 0.7) / 2;
      for (const f of Object.values(fills)) f.scale.y += (f.userData.goal - f.scale.y) * ease * 0.6;
      arm.rotation.x += (leverGoal - arm.rotation.x) * (1 - Math.exp(-dt * 2.2));
      knob.userData.glow.value = ready ? 1.2 + Math.sin(t * 4) * 0.9 : 0;
      // 22, 10 and 19 teeth
      gearA.rotation.z += dt * running * 0.8;
      gearB.rotation.z -= dt * running * 0.8 * 2.2;
      gearC.rotation.z += dt * running * 0.8 * (22 / 19);
    },

    dispose() { owned.forEach((x) => x.dispose()); },
  };
}
