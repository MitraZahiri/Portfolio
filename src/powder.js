import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ConeGeometry, DoubleSide, DynamicDrawUsage, Group, Mesh, NormalBlending, Points, ShaderMaterial } from 'three';

const MANY = 1100;

/** Clouds of coloured powder. The graphics card moves them; we only say where each grain starts. */
export function createPowder() {
  const geometry = new BufferGeometry();
  const put = (name, size) => {
    const a = new BufferAttribute(new Float32Array(MANY * size), size).setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, a);
    return a;
  };
  const start = put('position', 3);
  const speed = put('speed', 3);
  const life = put('life', 3); // born, lasts, size
  const colour = put('tone', 3);
  life.array.fill(-100);
  const uniforms = { uTime: { value: 0 }, uHeight: { value: 800 } };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec3 speed; attribute vec3 life; attribute vec3 tone;
      uniform float uTime; uniform float uHeight;
      varying vec3 vTone; varying float vShow; varying float vSpin;
      void main() {
        float age = uTime - life.x;
        float t = age / max(life.y, 0.001);
        // Air stops powder quickly; then it hangs and sinks
        vec3 p = position + speed * (1.0 - exp(-age * 2.4)) / 2.4;
        p.y = max(p.y - age * age * 0.07, 0.04);
        p.xz += vec2(sin(age * 1.7 + position.y * 9.0), cos(age * 1.3 + position.x * 9.0)) * 0.09 * age;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        bool on = age >= 0.0 && t < 1.0;
        gl_PointSize = on ? min(life.z * (0.35 + 1.5 * sqrt(t)) * uHeight / -mv.z, uHeight * 0.45) : 0.0;
        if (!on) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vShow = smoothstep(0.0, 0.06, t) * pow(1.0 - t, 1.6) * smoothstep(0.3, 1.6, -mv.z);
        vTone = tone; vSpin = position.x * 40.0 + life.x * 7.0;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vTone; varying float vShow; varying float vSpin;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float a = atan(q.y, q.x) + vSpin;
        float edge = 0.4 + 0.045 * sin(a * 3.0) + 0.03 * sin(a * 7.0 + vSpin);
        float puff = smoothstep(edge, 0.0, length(q));
        gl_FragColor = vec4(vTone * (0.75 + 0.5 * (0.5 - q.y)), puff * vShow * 0.42);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 5;
  const tone = new Color();
  let next = 0;

  return {
    points,
    uniforms,
    /** Throws `count` grains from `at`. `push` is their main direction. */
    burst(at, color, count, { size = 0.35, lasts = 2, force = 1.4, push = null, spread = 0.1, wait = 0 } = {}) {
      tone.set(color);
      for (let n = 0; n < count; n++) {
        const i = next;
        next = (next + 1) % MANY;
        const a = Math.random() * Math.PI * 2;
        const up = Math.random() * 1.6 - 0.6;
        const flat = Math.sqrt(Math.max(0, 1 - up * up));
        const f = force * (0.35 + Math.random() * 0.9);
        const s = spread * Math.random();
        start.setXYZ(i, at.x + Math.cos(a) * s, at.y + (Math.random() - 0.5) * spread, at.z + Math.sin(a) * s);
        speed.setXYZ(i, Math.cos(a) * flat * f + (push?.x ?? 0), up * f + (push?.y ?? 0), Math.sin(a) * flat * f + (push?.z ?? 0));
        life.setXYZ(i, uniforms.uTime.value + Math.random() * wait, lasts * (0.6 + Math.random() * 0.7), size * (0.6 + Math.random() * 0.8));
        const shade = 0.75 + Math.random() * 0.5;
        colour.setXYZ(i, tone.r * shade, tone.g * shade, tone.b * shade);
      }
      for (const x of [start, speed, life, colour]) x.needsUpdate = true;
    },
    update(t) { uniforms.uTime.value = t; },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}

/** Soft light falling from each lamp through the dust. */
export function createBeams(lamps) {
  const group = new Group();
  const geometry = new ConeGeometry(1, 1, 40, 1, true).translate(0, -0.5, 0);
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying float vDown; varying vec3 vN; varying vec3 vV;
      void main() {
        vDown = -position.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal; vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vDown; varying vec3 vN; varying vec3 vV;
      void main() {
        float side = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
        float a = side * pow(1.0 - vDown, 1.7) * smoothstep(0.0, 0.06, vDown) * smoothstep(0.5, 3.0, length(vV));
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.66) * a * 0.075, 1.0);
      }`,
  });
  for (const { x, y, z, r } of lamps) {
    const beam = new Mesh(geometry, material);
    beam.position.set(x, y, z);
    beam.scale.set(r * 5.4, y * 0.86, r * 5.4);
    beam.renderOrder = 4;
    group.add(beam);
  }
  return { group, dispose() { geometry.dispose(); material.dispose(); } };
}
