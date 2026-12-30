import {
  AdditiveBlending, CanvasTexture, Group, MathUtils, Sprite, SpriteMaterial,
} from 'three';
import { createPofi } from './pofi.js';

const PACE = 3.3;
const { damp } = MathUtils;

/**
 * What the other four cages hold: one of Pofi's toys, and a light in the shape of a small dog.
 * It wakes when the cloth is lifted, runs a part of the right way, waits there, and is gone.
 */
export function createSpirit(model, environment, cages, home, toys) {
  const group = new Group();
  const owned = [];
  const own = (x) => { owned.push(x); return x; };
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
  /** What is in them, and how it stirs when the cloth is lifted. */
  const TRACES = [
    { toy: 'ball', word: 'Pofi\'s ball. It rolls, but nobody touched it.', stir: (g, t) => { const x = Math.sin(t * 0.9) * 0.12; g.position.x = x; g.rotation.z = -x / 0.075; } },
    { toy: 'bone', word: 'Pofi\'s bone, chewed at both ends.', stir: (g, t) => { g.rotation.y = 0.5 + Math.sin(t * 1.3) * 0.12; } },
    { toy: 'rope', word: 'Pofi\'s rope. Somebody has to pull at the other end.', stir: (g, t) => { g.rotation.y = -0.4; g.rotation.x = Math.sin(t * 1.7) * 0.2; } },
    { toy: 'duck', word: 'Pofi\'s duck. It squeaks.', stir: (g, t) => { g.rotation.y = Math.sin(t * 0.8) * 0.5; g.scale.y = 1 - 0.09 * Math.max(0, Math.sin(t * 3)) ** 6; } },
  ];
  // Never the same thing in the same cage
  for (let i = TRACES.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [TRACES[i], TRACES[j]] = [TRACES[j], TRACES[i]]; }
  const traces = new Map();
  let n = 0;
  for (const cage of cages) {
    if (cage === home) continue;
    const { toy, word, stir } = TRACES[n++ % TRACES.length];
    const g = new Group();
    g.add(toys.models[toy]);
    g.position.set(cage.x - 0.24, toy === 'bone' ? 0.25 : 0.29, cage.z + 0.2); // beside the lock, where it can be seen
    g.scale.setScalar(1.35);
    g.visible = false;
    group.add(g);
    cage.toy = toy;
    traces.set(cage, { g, word, stir, toy: toys.models[toy] });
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
    /** The toy goes into the bag. */
    take(cage) {
      const { g, toy } = traces.get(cage);
      g.visible = false;
      toy.removeFromParent();
      toy.rotation.set(0, 0, 0);
      toy.position.set(0, 0, 0);
      toy.scale.setScalar(1);
      cage.toy = null;
    },
    /** Pofi is out: whatever still waits somewhere goes out too. */
    rest() { if (phase) { phase = 'go'; speed = 0; } },
    /** Returns 'runs' or 'gone' in the frame in which that happens. */
    update(dt, t, me) {
      for (const { g, stir, toy } of traces.values()) if (g.visible) stir(toy, t);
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
