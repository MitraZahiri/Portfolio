import {
  AdditiveBlending, CanvasTexture, Group, InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { open, placeAhead, SMALL } from './lead.js';
import { move } from './motion.js';

const LAYERS = 24; // the fur is this many skins, each a little further out and with more holes
const { damp, lerp } = MathUtils;
const SUN = new Vector3(-0.7, 0.8, 0.5).normalize();

/**
 * Pofi: a small black dog. The shapes come from tools/blender/pofi.py; the fur and the moving are here.
 * spirit: the same dog made of light, that goes where it is told.
 */
export function createPofi(model, environment, { spirit = false } = {}) {
  const group = new Group();
  const owned = [];
  const own = (x) => { owned.push(x); return x; };
  const uniforms = { uDay: { value: 1 }, uTime: { value: 0 }, uSun: { value: SUN } };
  const fur = own(new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float layer; attribute vec4 color;
      uniform float uTime;
      varying float vLayer; varying vec3 vSkin; varying vec3 vN; varying vec3 vEye; varying vec2 vWhite;
      void main() {
        float far = color.r * 1.4 * 0.034;
        vec3 p = position + normal * layer * far * 0.8;
        // Long hair hangs, and leans back; the air moves its tips
        p += (vec3(0.0, -0.85, -0.4) + 0.12 * vec3(sin(uTime * 2.1 + position.z * 30.0), 0.0, cos(uTime * 1.7 + position.x * 30.0))) * far * layer * layer;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vLayer = layer; vSkin = position; vWhite = color.gb; vN = normalize(mat3(modelMatrix) * normal); vEye = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLayer; varying vec3 vSkin; varying vec3 vN; varying vec3 vEye; varying vec2 vWhite;
      uniform float uDay; uniform vec3 uSun;
      float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float soft(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
          mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
      }
      void main() {
        // Strands are long and thin, and lie in locks
        vec3 wave = vSkin + 0.004 * vec3(sin(vSkin.y * 90.0), 0.0, sin(vSkin.y * 70.0 + vSkin.x * 40.0));
        float lock = soft(wave * vec3(95.0, 22.0, 60.0));
        vec3 at = wave * vec3(560.0, 130.0, 430.0);
        float hair = hash(floor(at)) * 0.65 + lock * 0.45;
        if (vLayer > 0.01 && hair < vLayer * 0.92) discard;
        float white = vWhite.x;
        float grizzled = 0.0;
        if (vWhite.y > 0.5) {
          // The face: a white patch over the nose, a thin line up the forehead, and a grey chin. From the head's own middle
          float x = abs(vSkin.x), z = vSkin.z, y = vSkin.y;
          float patchy = smoothstep(0.019, 0.008, x + max(0.0, 0.125 - z) * 0.32) * smoothstep(0.075, 0.1, z) * smoothstep(0.155, 0.14, z) * smoothstep(0.05, 0.062, y);
          float line = smoothstep(0.0048, 0.0018, x) * smoothstep(0.02, 0.05, z) * step(0.06, y) * 0.85;
          float lips = smoothstep(0.115, 0.15, z) * smoothstep(0.068, 0.045, y) * 0.5;
          white = max(patchy, line);
          grizzled = lips;
        }
        white = smoothstep(0.3, 0.7, white + (hair - 0.5) * 0.5);
        white = max(white, grizzled * smoothstep(0.35, 0.75, hair) * 0.42);
        vec3 n = normalize(vN); vec3 eye = normalize(vEye);
        float sun = max(dot(n, uSun) * 0.6 + 0.4, 0.0);
        // Hair shines in a band across the strands
        vec3 along = normalize(vec3(0.0, -0.85, -0.4) - n * dot(n, vec3(0.0, -0.85, -0.4)) + 0.001);
        float across = dot(along, normalize(uSun + eye));
        float sheen = pow(max(1.0 - across * across, 0.0), 22.0) * max(dot(n, uSun) + 0.35, 0.0);
        float rim = pow(1.0 - max(dot(n, eye), 0.0), 2.5);
        float depth = 0.35 + 0.65 * vLayer;
        vec3 black = mix(vec3(0.0035), vec3(0.0125, 0.0105, 0.0105), vLayer * (0.4 + 0.8 * lock));
        vec3 pale = vec3(0.62, 0.59, 0.55) * depth * (0.7 + 0.42 * lock);
        vec3 c = mix(black, pale, white) * (0.45 + 1.3 * sun);
        c += (vec3(0.075, 0.075, 0.085) * sheen * (0.4 + lock) + vec3(0.008, 0.011, 0.017) * rim) * vLayer * (1.0 - white * 0.7);
        gl_FragColor = vec4(c * uDay, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const light = spirit && own(new ShaderMaterial({
    uniforms: { ...uniforms, uShine: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: fur.vertexShader,
    fragmentShader: /* glsl */ `
      varying float vLayer; varying vec3 vSkin; varying vec3 vN; varying vec3 vEye;
      uniform float uShine; uniform float uTime;
      void main() {
        if (!gl_FrontFacing) discard;
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vEye))), 2.2);
        // All seven colours are in it, but only just
        vec3 hue = 0.5 + 0.5 * cos(6.2832 * (vSkin.z * 1.6 + vSkin.y * 0.9 - uTime * 0.12 + vec3(0.0, 0.33, 0.67)));
        float flow = 0.7 + 0.3 * sin(vSkin.y * 38.0 - uTime * 3.0 + sin(vSkin.z * 21.0 + uTime));
        vec3 c = mix(vec3(0.5, 0.78, 1.0), hue, 0.45) * (0.05 + rim) * flow;
        gl_FragColor = vec4(c * uShine * 0.32, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const layers = own(new InstancedBufferAttribute(new Float32Array(LAYERS).map((_, i) => i / (LAYERS - 1)), 1));
  const parts = {};
  for (const mesh of model.scene.children.slice()) {
    const g = own(new InstancedBufferGeometry());
    g.index = mesh.geometry.index;
    for (const name of ['position', 'normal', 'color']) g.setAttribute(name, mesh.geometry.attributes[name]);
    g.setAttribute('layer', layers);
    g.instanceCount = spirit ? 1 : LAYERS;
    const part = new Mesh(g, light || fur);
    part.frustumCulled = false;
    part.position.copy(mesh.position);
    parts[mesh.name] = part;
  }
  const { body, head, jaw, tail } = parts;
  const under = (child, parent) => { child.position.sub(parent.position); parent.add(child); };
  under(jaw, head);
  under(parts.ear_l, head);
  under(parts.ear_r, head);
  for (const part of [head, tail, parts.fore_l, parts.fore_r]) under(part, body);
  group.add(body, parts.hind_l, parts.hind_r);

  // Brown eyes, a big black nose and a pink tongue
  const bodyAt = body.position.clone();
  const headAt = head.position.clone().add(bodyAt);
  const jawAt = jaw.position.clone().add(headAt);
  const shine = (color, roughness, strength) => own(new MeshStandardMaterial({ color, roughness, envMap: environment, envMapIntensity: strength }));
  const wet = shine('#050404', 0.34, 0.45);
  const iris = shine('#3a1608', 0.12, 0.5);
  const pupil = shine('#020101', 0.08, 0.5);
  const pink = shine('#c9566a', 0.42, 1.1);
  const glint = own(new MeshBasicMaterial({ color: '#fff', ...(spirit && { transparent: true, blending: AdditiveBlending }) }));
  const ball = own(new SphereGeometry(1, 24, 16));
  const stick = (parent, material, [x, y, z], [sx, sy, sz]) => {
    const mesh = new Mesh(ball, material);
    // Places are written as if Pofi stood still
    mesh.position.set(x, y, z).sub(parent === head ? headAt : jawAt);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  };
  for (const s of [-1, 1]) {
    stick(head, wet, [s * 0.0355, 0.4515, 0.2885], [0.0182, 0.0162, 0.0125]); // the dark rim
    stick(head, iris, [s * 0.0363, 0.4517, 0.2915], [0.0145, 0.014, 0.0118]);
    stick(head, pupil, [s * 0.0368, 0.4517, 0.2977], [0.0088, 0.0088, 0.0068]);
    stick(head, glint, [s * 0.0368 - 0.004, 0.4565, 0.303], [0.0023, 0.0023, 0.0018]);
    stick(head, pupil, [s * 0.0085, 0.4165, 0.3825], [0.0036, 0.0028, 0.003]); // nostrils
  }
  if (spirit) for (const part of head.children) if (part.geometry === ball) part.visible = part.material === glint;
  const nose = stick(head, wet, [0, 0.419, 0.373], [0.0185, 0.0132, 0.0125]);
  const tongue = stick(jaw, pink, [0, 0.388, 0.342], [0.0175, 0.0042, 0.042]);
  tongue.rotation.x = 0.25;
  if (spirit) nose.visible = tongue.visible = false;

  // A soft shadow under the belly
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  const fade = pen.createRadialGradient(32, 32, 4, 32, 32, 32);
  fade.addColorStop(0, 'rgb(0 0 0 / 0.75)');
  fade.addColorStop(1, 'rgb(0 0 0 / 0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 64);
  const shadow = new Mesh(own(new PlaneGeometry(0.42, 0.72).rotateX(-Math.PI / 2)), own(new MeshBasicMaterial({ map: own(new CanvasTexture(canvas)), transparent: true, depthWrite: false })));
  shadow.position.y = 0.035;
  shadow.visible = !spirit;
  group.add(shadow);

  const at = group.position;
  const trail = []; // where the visitor has walked, so Pofi never runs into anything
  let free = false;
  let sit = 0;
  let still = 0;
  let gait = 0;
  let speed = 0;
  let joy = 0;
  let woof = 0;
  let turn = 0;
  let mouth = 0;
  let side = 1; // which hand of the visitor
  let settled = false;
  let gallop = 0;
  let carries = null; // between the teeth
  let beside = Infinity; // how far the visitor is
  let pinned = 0; // seconds without getting anywhere
  const face = (goal, ease) => { const d = goal - group.rotation.y; group.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * ease; };

  /** A look back over the shoulder, as far as a neck turns. */
  const glance = (goal) => { const d = goal - group.rotation.y; return Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(d), Math.cos(d)))); };

  /** How it holds itself. goal: how fast it wants to be; away and toMe: where the visitor is. */
  function pose(dt, t, away, toMe, goal) {
    still = goal || joy > 0 ? 0 : still + dt;
    sit = damp(sit, still > 1.6 && (free || Math.sin(t * 0.35) > 0.2) ? 1 : 0, 6, dt);
    gallop = damp(gallop, speed > 2.9 ? 1 : 0, 7, dt);
    gait += speed * dt * lerp(15, 5.6, gallop);
    woof = Math.max(0, woof - dt * 4);

    const jump = joy > 0 && away < 1.5 ? Math.abs(Math.sin(t * 7.5)) * 0.13 : 0;
    const moving = Math.min(1, speed / 0.8);
    const swing = moving * Math.min(0.95, 0.42 + speed * 0.1);
    const kick = Math.sin(woof * Math.PI);
    const breathe = Math.sin(t * 5.5) * 0.004;
    body.position.y = lerp(0.2, 0.125, sit) + jump + moving * Math.abs(Math.sin(gait)) * 0.014 * (1 - gallop) + gallop * (0.5 + 0.5 * Math.sin(gait + 0.6)) * 0.06 + breathe;
    body.rotation.x = -0.42 * sit - jump * 1.6 - kick * 0.07 + gallop * Math.sin(gait - 0.7) * 0.17;
    body.rotation.z = Math.sin(t * 11) * 0.03 * (1 - sit) * (1 - moving);
    turn = damp(turn, !free || joy > 0 ? 0 : goal ? (Math.sin(t * 0.9) > 0.72 ? glance(toMe) : 0) : Math.sin(t * 0.6) * 0.3, 4, dt);
    const up = Math.min(0.5, Math.atan2(1.1, Math.max(away, 0.4)) * 0.6) * (goal ? 0 : 1);
    head.rotation.set(0.34 * sit - up * 0.7 - kick * 0.32, turn, Math.sin(t * 0.8) * 0.12 * sit);
    const flap = Math.max(0, Math.sin(gait * (2 - gallop))) * (0.5 + gallop * 0.45) * Math.min(1, speed / 3) + kick * 0.25 + jump * 3;
    parts.ear_l.rotation.z = -flap;
    parts.ear_r.rotation.z = flap;
    tail.rotation.z = Math.sin(t * (joy > 0 ? 24 : 13)) * (joy > 0 ? 0.6 : 0.36);
    for (const [name, beat] of [['fore_l', 0], ['fore_r', lerp(Math.PI, 0.55, gallop)], ['hind_l', Math.PI], ['hind_r', lerp(0, Math.PI + 0.45, gallop)]]) {
      const leg = parts[name];
      const swung = Math.sin(gait + beat) * swing;
      if (name.startsWith('fore')) {
        leg.rotation.x = swung + 0.42 * sit - jump * 3;
        leg.scale.y = 1 + 0.17 * sit;
      } else {
        leg.rotation.x = swung - 1.15 * sit + jump * 2.5;
        leg.position.y = lerp(0.22, 0.095, sit) + jump + (body.position.y - 0.2) * gallop;
        leg.position.z = lerp(-0.17, -0.13, sit);
      }
    }
    // Out of breath, happy, or saying something
    const pants = carries ? 0.24 : free ? 0.3 + Math.sin(t * 15) * 0.05 : 0.07;
    mouth = damp(mouth, Math.max(pants, kick * 0.55), 22, dt);
    jaw.rotation.x = mouth;
    tongue.scale.z = 0.03 + Math.min(0.018, mouth * 0.05);
    shadow.material.opacity = 1 - jump * 4;
  }

  return {
    group,
    get free() { return free; },
    get joy() { return joy > 0; },
    get path() { return trail.length; },
    /** Puts Pofi somewhere, looking at the visitor's side. */
    place(x, z, y = 0, way = 0) {
      at.set(x, y, z);
      group.rotation.y = way;
      trail.length = 0;
      speed = 0;
    },
    release() { free = true; joy = 3.4; still = 0; },
    /** Something went well. Only right beside the visitor: joy does not look where it runs. */
    cheer() { if (free && beside < 2) { joy = Math.max(joy, 1); still = 0; } },
    /** Something in the mouth, or null. */
    hold(thing) {
      if (carries) carries.removeFromParent();
      carries = thing;
      if (!thing) return;
      thing.position.set(0, 0.388, 0.385).sub(headAt);
      thing.rotation.set(0, 0, 0);
      thing.scale.setScalar(0.8);
      head.add(thing);
    },
    bark() { woof = 1; },

    /** me: where the visitor is. day: how bright it is around Pofi. walker: heading and speed of the visitor, and the boxes and bounds they both keep to.
     * walker.lead: { x, z, last } the next point of a way that Pofi shows, instead of a place beside the visitor. */
    update(dt, t, me, day, walker) {
      uniforms.uTime.value = t;
      uniforms.uDay.value = damp(uniforms.uDay.value, day, 4, dt);
      const away = beside = Math.hypot(me.x - at.x, me.z - at.z);
      const toMe = Math.atan2(me.x - at.x, me.z - at.z);
      let goal = 0;
      if (free) {
        at.y = damp(at.y, walker.floor?.(at) ?? 0, walker.floor ? 26 : 9, dt);
        const last = trail.at(-1);
        if (!last || Math.hypot(me.x - last.x, me.z - last.z) > 0.16) trail.push({ x: me.x, z: me.z });
        if (joy > 0) {
          // First of all: to the visitor, and round and round
          if (away > 0.5) goal = Math.min(5.4, 0.7 + (away - 0.4) * 2.4);
          const k = Math.min(1, (damp(speed, goal, 8, dt) * dt) / Math.max(away, 0.01));
          if (goal) { at.x += (me.x - at.x) * k; at.z += (me.z - at.z) * k; }
          speed = damp(speed, goal, 8, dt);
          if (away < 1.5) { joy -= dt; group.rotation.y += dt * 8 * Math.sin(joy * 1.9); } else face(toMe, 1 - Math.exp(-dt * 12));
        } else {
          const { lead } = walker;
          const spot = lead ?? placeAhead(me, walker.heading, side, walker.boxes, walker.bounds) ?? me;
          side = spot.side ?? side;
          let to = spot;
          const straight = Boolean(lead) || open(at, spot, walker.boxes, walker.bounds, 0.12);
          if (straight) trail.splice(0, trail.length - 3);
          else {
            // Something is in between: the way the visitor came is always free
            while (trail.length > 1 && (Math.hypot(trail[0].x - at.x, trail[0].z - at.z) < 0.25 || open(at, trail[1], walker.boxes, walker.bounds, 0.12))) trail.shift();
            to = trail[0];
          }
          const dx = to.x - at.x;
          const dz = to.z - at.z;
          const off = Math.hypot(dx, dz);
          // Runs with the visitor, and makes up for whatever is missing
          let vx = dx * 4.2;
          let vz = dz * 4.2;
          if (lead) { const k = (lead.last ? Math.min(5.6, off * 4.2) : 5.6) / Math.max(off, 0.01); vx = dx * k; vz = dz * k; }
          else if (straight) { vx += walker.speed * Math.sin(walker.heading); vz += walker.speed * Math.cos(walker.heading); }
          else { const k = 6.5 / Math.max(off, 0.01); vx = dx * k; vz = dz * k; }
          // Around the legs, not between them
          const close = Math.max(0, 0.62 - away) * 7;
          vx += ((at.x - me.x) / Math.max(away, 0.05)) * close;
          vz += ((at.z - me.z) / Math.max(away, 0.05)) * close;
          const want = Math.hypot(vx, vz);
          settled = (lead ? lead.last : walker.speed < 0.2) && off < (settled && !lead?.fetch ? 0.75 : 0.25);
          goal = settled ? 0 : Math.min(want, 8.2);
          speed = damp(speed, goal, 9, dt);
          if (goal > 0.05) {
            const next = move(at, { x: (vx / want) * speed * dt, z: (vz / want) * speed * dt }, 0.12, pinned > 0.6 ? [] : walker.boxes, walker.bounds, SMALL);
            // Caught on a corner: a small dog squeezes past, and is never left behind
            const got = Math.hypot(next.x - at.x, next.z - at.z);
            pinned = straight && !lead ? 0 : got < speed * dt * 0.3 || pinned > 0.6 ? pinned + dt : 0;
            at.x = next.x;
            at.z = next.z;
            if (goal > 0.3) face(Math.atan2(vx, vz), 1 - Math.exp(-dt * 11));
          } else { goal = 0; face(toMe, 1 - Math.exp(-dt * 5)); }
        }
      } else {
        speed = 0;
        if (away < 5) face(Math.max(-0.7, Math.min(0.7, toMe)), 1 - Math.exp(-dt * 4));
      }
      pose(dt, t, away, toMe, goal);
    },

    /** The spirit: turned to `way`, at this speed. It never touches the ground. */
    drift(dt, t, way, pace, runs) {
      uniforms.uTime.value = t;
      free = true;
      speed = pace;
      face(way, 1 - Math.exp(-dt * (runs ? 9 : 4)));
      at.y = damp(at.y, runs ? 0.1 + Math.sin(t * 2) * 0.03 : 0.12, 3, dt);
      pose(dt, t, 2, way, runs ? 1 : 0);
    },
    shine(value) { light.uniforms.uShine.value = value; glint.color.setScalar(value * 2.5); },
    dispose() { owned.forEach((x) => x.dispose?.()); },
  };
}
