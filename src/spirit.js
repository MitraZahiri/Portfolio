import {
  AdditiveBlending, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, RingGeometry, SphereGeometry, Sprite, SpriteMaterial, Vector2,
} from 'three';
import { createPofi } from './pofi.js';

const PACE = 3.3;
const { damp } = MathUtils;

/**
 * What the other four cages hold: something of Pofi's, and a light in the shape of a small dog.
 * It wakes when the cloth is lifted, runs a part of the right way, waits there, and is gone.
 */
export function createSpirit(model, environment, cages, home) {
  const group = new Group();
  const owned = [];
  const own = (x) => { owned.push(x); return x; };
  const solid = (color, roughness = 0.5, metalness = 0) => own(new MeshStandardMaterial({ color, roughness, metalness, envMap: environment, envMapIntensity: 1.1 }));
  const light = (color, opacity, map = null) => own(new MeshBasicMaterial({ color, map, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
  const mesh = (parent, g, m, x = 0, y = 0, z = 0) => { const o = new Mesh(own(g), m); o.position.set(x, y, z); parent.add(o); return o; };
  const picture = (size, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    draw(canvas.getContext('2d'), size);
    return own(new CanvasTexture(canvas));
  };
  const halo = picture(64, (pen) => {
    const g = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.25, 'rgb(255 255 255 / 0.4)');
    g.addColorStop(1, 'rgb(255 255 255 / 0)');
    pen.fillStyle = g;
    pen.fillRect(0, 0, 64, 64);
  });
  const paw = picture(64, (pen) => {
    pen.fillStyle = '#fff';
    for (const [x, y, w, h] of [[32, 42, 13, 11], [13, 26, 5.5, 8], [25, 14, 5.5, 8.5], [39, 14, 5.5, 8.5], [51, 26, 5.5, 8]]) {
      pen.beginPath();
      pen.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      pen.fill();
    }
  });

  /** Each one builds itself into `g`, in a cage that stands at 0, and may move with the time. */
  const TRACES = [
    { word: 'A ball. It rolls, but nobody touched it.', build(g) {
      const ball = mesh(g, new SphereGeometry(0.085, 32, 20), solid('#b3170f', 0.62), 0, 0.27, 0.12);
      const band = mesh(ball, new CylinderGeometry(0.0862, 0.0862, 0.028, 40, 1, true), solid('#e9dcc0', 0.7));
      band.rotation.x = Math.PI / 2;
      return (t) => { const x = Math.sin(t * 0.9) * 0.24; ball.position.x = x; ball.rotation.z = -x / 0.085; };
    } },
    { word: 'A bowl of water. It is still moving.', build(g) {
      const side = [[0, 0], [0.15, 0], [0.17, 0.02], [0.14, 0.09], [0.125, 0.09], [0.12, 0.03], [0, 0.03]].map(([x, y]) => new Vector2(x, y));
      mesh(g, new LatheGeometry(side, 40), solid('#2c5f9e', 0.3), 0, 0.19, 0.12);
      const water = mesh(g, new CylinderGeometry(0.129, 0.129, 0.004, 40), solid('#20343c', 0.04), 0, 0.262, 0.12);
      const rings = [0, 1, 2].map(() => { const r = mesh(g, new RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), light('#cfe9ff', 0.5), 0, water.position.y + 0.004, 0.12); r.material = r.material.clone(); own(r.material); return r; });
      return (t) => rings.forEach((r, i) => { const k = (t * 0.45 + i / 3) % 1; r.scale.setScalar(0.012 + k * 0.108); r.material.opacity = 0.75 * (1 - k); });
    } },
    { word: 'Paw prints, made of light. They lead out through the bars.', build(g) {
      const flat = new PlaneGeometry(0.13, 0.13).rotateX(-Math.PI / 2).rotateY(Math.PI);
      const prints = Array.from({ length: 11 }, (_, i) => mesh(g, flat, light('#ffe7a8', 1, paw), (i % 2 ? 0.07 : -0.07) + Math.sin(i * 0.5) * 0.06, i < 3 ? 0.235 : 0.1, -0.16 + i * 0.19));
      return (t) => prints.forEach((p, i) => { p.material.opacity = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.4 - i * 0.6)); });
    } },
    { word: 'A lantern. Somebody lit it a moment ago.', build(g) {
      const iron = solid('#1d1a18', 0.5, 0.4);
      mesh(g, new CylinderGeometry(0.075, 0.085, 0.03, 24), iron, 0, 0.215, 0.1);
      mesh(g, new CylinderGeometry(0.02, 0.08, 0.06, 24), iron, 0, 0.43, 0.1);
      for (let i = 0; i < 4; i++) mesh(g, new CylinderGeometry(0.005, 0.005, 0.18, 6), iron, Math.cos(i * 1.571 + 0.78) * 0.068, 0.315, 0.1 + Math.sin(i * 1.571 + 0.78) * 0.068);
      const flame = mesh(g, new SphereGeometry(0.024, 16, 12), own(new MeshBasicMaterial({ color: new Color('#ffd27a').multiplyScalar(3) })), 0, 0.3, 0.1);
      const glow = new Sprite(own(new SpriteMaterial({ map: halo, color: '#ffb347', blending: AdditiveBlending, depthWrite: false, transparent: true })));
      glow.position.copy(flame.position);
      g.add(glow);
      return (t) => { const k = 1 + 0.12 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3); flame.scale.set(1, 1.7 * k, 1); glow.scale.setScalar(0.85 * k); };
    } },
  ];
  // Never the same thing in the same cage
  for (let i = TRACES.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [TRACES[i], TRACES[j]] = [TRACES[j], TRACES[i]]; }
  const traces = new Map();
  let n = 0;
  for (const cage of cages) {
    if (cage === home) continue;
    const g = new Group();
    const { word, build } = TRACES[n++ % TRACES.length];
    const move = build(g);
    g.position.set(cage.x, 0, cage.z);
    g.visible = false;
    group.add(g);
    traces.set(cage, { g, word, move });
  }

  const dog = createPofi(model, environment, { spirit: true });
  dog.group.visible = false;
  group.add(dog.group);
  const glow = new Sprite(own(new SpriteMaterial({ map: halo, color: '#a9cfff', blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })));
  glow.scale.setScalar(1.5);
  group.add(glow);

  const at = dog.group.position;
  let phase = null; // 'wake', 'run', 'wait', 'go'
  let since = 0;
  let shine = 0;
  let way = [];
  let step = 0;
  let last = 0;
  let speed = 0;
  let met = 0;

  return {
    group,
    get met() { return met; },
    get phase() { return phase; },
    at,
    /** points: the way from this cage to Pofi, or null if Pofi is out already and no light is left. Returns what the visitor sees. */
    wake(cage, points) {
      const trace = traces.get(cage);
      trace.g.visible = true;
      if (!points) return trace.word;
      dog.place(cage.x + 0.05, cage.z - 0.05, 0.2, 0);
      way = points;
      step = 0;
      speed = 0;
      // A good part of the way, but never up to the cage: that is for the ears
      last = Math.max(4, Math.min(way.length - 14, 32));
      phase = 'wake';
      since = 0;
      met++;
      return trace.word;
    },
    /** Pofi is out: whatever still waits somewhere goes out too. */
    rest() { if (phase) { phase = 'go'; speed = 0; } },
    /** Returns 'runs' or 'gone' in the frame in which that happens. */
    update(dt, t, me) {
      for (const { g, move } of traces.values()) if (g.visible) move(t);
      if (!phase) return null;
      since += dt;
      let news = null;
      const near = Math.hypot(me.x - at.x, me.z - at.z);
      if (phase === 'wake' && since > 2.6) { phase = 'run'; since = 0; news = 'runs'; }
      if (phase === 'run') {
        // It never gets out of sight, and never lets itself be caught
        const pace = near > 5.5 ? 0 : near < 2.6 ? PACE * 1.6 : PACE;
        speed = damp(speed, pace, 4, dt);
        let left = speed * dt;
        while (left > 0 && step < last) {
          const to = way[Math.min(step + 2, way.length - 1)]; // a little ahead, so that corners become round
          const d = Math.hypot(to.x - at.x, to.z - at.z);
          const k = Math.min(1, left / Math.max(d, 1e-4));
          at.x += (to.x - at.x) * k;
          at.z += (to.z - at.z) * k;
          left -= d;
          if (Math.hypot(to.x - at.x, to.z - at.z) < 0.35) step++;
        }
        if (step >= last || since > 40) { phase = 'wait'; since = 0; speed = 0; }
      } else if (phase === 'wait' && (near < 1.9 || since > 14)) { phase = 'go'; since = 0; news = 'gone'; }
      const to = phase === 'run' && speed > 0.5 ? way[Math.min(step + 3, way.length - 1)] : me;
      dog.drift(dt, t, Math.atan2(to.x - at.x, to.z - at.z), speed, phase === 'run' && speed > 0.5);
      shine = damp(shine, phase === 'go' ? 0 : 1, phase === 'go' ? 3 : 1.8, dt);
      dog.shine(shine * (0.88 + 0.12 * Math.sin(t * 3.1)));
      dog.group.visible = shine > 0.02;
      glow.position.set(at.x, at.y + 0.3, at.z);
      glow.material.opacity = 0.22 * shine;
      if (phase === 'go' && shine < 0.02) phase = null;
      return news;
    },
    dispose() { dog.dispose(); owned.forEach((x) => x.dispose()); },
  };
}
