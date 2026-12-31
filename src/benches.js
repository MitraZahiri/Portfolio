import {
  BoxGeometry, BufferAttribute, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { WORKS } from './layout.js';
import { BATTERY, CABLE, createCable, createCans, createScales, LITRES, SACKS, WANTED } from './puzzles.js';
import TINTS from './tints.json' with { type: 'json' };

const { damp, lerp } = MathUtils;
const PLACES = WORKS.puzzles;
const BOW = ['red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet'].map((name) => TINTS[name]);
const TOP = 0.9; // of the tables
const POUR = 0.9; // seconds
const LITRE = 0.095; // metres of paint in a can
const ROUND = 0.15;
const PIECE = 0.2; // metres of cable
/** Where the camera is and where it looks, seen from the bench. */
const VIEW = {
  cans: [[0, 1.95, 2.35], [0, 0.86, 0]],
  scales: [[0, 2.05, 2.5], [0, 0.88, 0]],
  cable: [[0, 1.75, 2.6], [0, 1.42, 0]],
};
const LABELS = { cans: 'Press E to look at the two cans', scales: 'Press E to look at the old scales', cable: 'Press E to look at the broken cable' };
/** A short last row takes the tools along, so that the page hides less of the bench. */
const together = (rows, tools) => (rows.at(-1).length < 4 ? [...rows.slice(0, -1), [...rows.at(-1), ...tools]] : [...rows, tools]);
/** Unlike Object.assign it keeps what is worked out when somebody asks. */
const extend = (to, from) => Object.defineProperties(to, Object.getOwnPropertyDescriptors(from));
const litres = (n) => `${n} ${n === 1 ? 'litre' : 'litres'}`;

/**
 * Three puzzles in the great hall that can be thought through: the rules are in puzzles.js. Each has a view
 * for the page: what it is about, what happened last, and its buttons; the same can be done by clicking the things.
 */
export function createBenches({ surfaces, wave, powder, sound }) {
  const group = new Group();
  const owned = [];
  const own = (x) => { owned.push(x); return x; };
  const benches = {};
  const at = new Vector3();
  const made = new Map();
  /** The same materials as the rest of the hall. free: it never lost its colour. */
  const stuff = (name, free = false) => {
    if (!made.has(name + free)) made.set(name + free, surfaces.make(name, 'points', free ? wave.free : wave.mild));
    return made.get(name + free);
  };
  const plain = (color, more) => own(new MeshBasicMaterial({ color, fog: false, ...more }));
  /** Light from the lamps above, as Blender would have stored it on the corners. */
  function put(parent, geometry, material, [x, y, z] = [0, 0, 0], tile = 0) {
    const g = own(geometry);
    const n = g.attributes.normal;
    const light = new Float32Array(n.count * 4);
    for (let i = 0; i < n.count; i++) {
      const k = 0.36 + 0.17 * n.getY(i) + 0.05 * n.getZ(i);
      light.set([k * 1.05, k, k * 0.92, 1], i * 4);
    }
    g.setAttribute('light', new BufferAttribute(light, 4));
    if (tile) { const { uv } = g.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tile, uv.getY(i) * tile); }
    const mesh = new Mesh(g, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const box = (parent, name, size, place, tile = 1) => put(parent, new BoxGeometry(...size), typeof name === 'string' ? stuff(name) : name, place, tile);
  const rod = (parent, name, r, long, place, turn = [0, 0, 0]) => { const m = put(parent, new CylinderGeometry(r, r, long, 24), typeof name === 'string' ? stuff(name) : name, place); m.rotation.set(...turn); return m; };

  /** A few words on something. */
  function sign(parent, text, [w, h], place, { ink = '#26211d', size = 0.8 } = {}) {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [Math.round((w / h) * 128), 128];
    const pen = canvas.getContext('2d');
    pen.fillStyle = ink;
    pen.font = `700 ${128 * size}px Georgia, serif`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(text, canvas.width / 2, 70, canvas.width * 0.94);
    const map = own(new CanvasTexture(canvas));
    map.colorSpace = 'srgb';
    map.anisotropy = 8;
    const mesh = new Mesh(own(new PlaneGeometry(w, h)), plain('#ffffff', { map, transparent: true, depthWrite: false }));
    mesh.renderOrder = 4; // over the glass
    mesh.position.set(...place);
    parent.add(mesh);
    return mesh;
  }

  function bench(name, wide) {
    const { at: [x, , z], side } = PLACES[name];
    const g = new Group();
    g.position.set(x, 0, z);
    g.rotation.y = side < 0 ? Math.PI : 0;
    group.add(g);
    const b = { group: g, hits: [], news: '', won: false };
    benches[name] = b;
    if (wide) {
      box(g, 'wood', [wide, 0.06, 1], [0, TOP - 0.03, -0.25], 1.4);
      box(g, 'wood', [wide - 0.2, 0.12, 0.04], [0, TOP - 0.12, 0.17]);
      for (const s of [-1, 1]) for (const d of [-0.65, 0.15]) box(g, 'wood', [0.09, TOP - 0.06, 0.09], [s * (wide / 2 - 0.1), (TOP - 0.06) / 2, d], 0.24);
      const shade = document.createElement('canvas');
      shade.width = shade.height = 64;
      const pen = shade.getContext('2d');
      pen.filter = 'blur(6px)';
      pen.fillRect(14, 14, 36, 36);
      const dark = new Mesh(own(new PlaneGeometry(wide * 1.5, 1.6).rotateX(-Math.PI / 2)), plain('#000000', { alphaMap: null, map: own(new CanvasTexture(shade)), transparent: true, opacity: 0.6, depthWrite: false }));
      dark.position.set(0, 0.012, -0.25);
      g.add(dark);
    }
    return b;
  }
  const hit = (b, mesh, act) => { mesh.userData.act = act; b.hits.push(mesh); return mesh; };
  const world = (b, x, y, z) => b.group.localToWorld(at.set(x, y, z));
  const note = (b, freq, when = 0, volume = 0.13) => sound.tone(world(b, 0, 1.2, 0), { type: 'triangle', freq, lasts: 0.7, volume, when });
  const click = (b, rate = 1.6) => sound.strike('clunk', world(b, 0, 1, 0), 0.35, rate);

  // ---------------------------------------------------------------- two cans, and exactly four litres
  {
    const b = bench('cans', 2.1);
    const cans = createCans();
    const g = b.group;
    const blue = own(new MeshStandardMaterial({ color: TINTS.blue, roughness: 0.25, envMap: surfaces.environment, envMapIntensity: 0.9, emissive: TINTS.blue, emissiveIntensity: 0.45 }));
    const glass = own(new MeshStandardMaterial({ color: '#dfeeea', roughness: 0.08, transparent: true, opacity: 0.2, side: DoubleSide, depthWrite: false, envMap: surfaces.environment, envMapIntensity: 1.3 }));
    const unseen = plain('#000000', { visible: false });
    const X = [-0.42, 0.42];
    box(g, 'paint.sea', [1.5, 0.09, 0.09], [0, TOP + 0.95, -0.42]);
    for (const s of [-1, 1]) box(g, 'paint.sea', [0.07, 0.95, 0.07], [s * 0.72, TOP + 0.475, -0.42]);
    const parts = X.map((x, i) => {
      const tall = LITRES[i] * LITRE + 0.035;
      const can = new Group();
      can.position.set(x, TOP, 0);
      g.add(can);
      const hull = new Mesh(own(new CylinderGeometry(ROUND, ROUND, tall, 40, 1, true).translate(0, tall / 2, 0)), glass);
      hull.renderOrder = 3;
      can.add(hull);
      for (const y of [0.008, tall]) { const ring = put(can, new TorusGeometry(ROUND, 0.008, 10, 48).rotateX(Math.PI / 2), stuff('steel.brass'), [0, y, 0]); ring.renderOrder = 1; }
      rod(can, 'steel.brass', ROUND, 0.012, [0, 0.006, 0]);
      const paint = new Mesh(own(new CylinderGeometry(ROUND - 0.008, ROUND - 0.008, 1, 40).translate(0, 0.5, 0)), blue);
      paint.position.y = 0.012;
      can.add(paint);
      sign(can, String(LITRES[i]), [0.13, 0.13], [0, 0.13, ROUND + 0.004], { ink: '#fff6df' });
      const cover = new Mesh(own(new CylinderGeometry(ROUND + 0.04, ROUND + 0.04, tall + 0.06, 12).translate(0, tall / 2, 0)), unseen);
      can.add(hit(b, cover, `pour${i}`));
      // Its tap
      rod(g, 'steel.brass', 0.03, 0.34, [x, TOP + 0.87, -0.2], [Math.PI / 2, 0, 0]);
      rod(g, 'steel.brass', 0.03, 0.12, [x, TOP + 0.82, -0.04]);
      const knob = put(g, new TorusGeometry(0.06, 0.016, 10, 28), stuff('paint.red', true), [x, TOP + 0.97, -0.12]);
      const grip = new Mesh(own(new BoxGeometry(0.2, 0.34, 0.1)), unseen); // easier to click than the thin wheel
      grip.position.set(x, TOP + 0.9, -0.08);
      g.add(hit(b, grip, `fill${i}`));
      return { can, paint, knob, level: 0 };
    });
    const stream = new Mesh(own(new CylinderGeometry(0.014, 0.014, 1, 12).translate(0, -0.5, 0)), blue);
    stream.visible = false;
    g.add(stream);
    let since = Infinity;
    let doing = null; // { what, can }
    const green = new Color('#1f8a3a');
    const first = new Color(TINTS.blue);
    extend(b, {
      act(id) {
        const [, what, n] = /^(fill|empty|pour)(\d)$/.exec(id) ?? [];
        if (!what) return null;
        const can = Number(n);
        const name = ['big', 'small'][can];
        if (!cans[what](can)) {
          b.news = { fill: `The ${name} can is full already.`, empty: `The ${name} can is empty already.`, pour: cans.holds[can] ? 'There is no room in the other one.' : `The ${name} can is empty.` }[what];
          return b.news;
        }
        doing = { what, can };
        since = 0;
        sound.tone(world(b, X[can], 1.2, 0), { type: 'noise', freq: what === 'fill' ? 900 : 620, lasts: 0.8, volume: 0.12, soft: 0.1 });
        const [big, small] = cans.holds;
        b.news = `${{ fill: `You fill the ${name} can`, empty: `You empty the ${name} can`, pour: `You pour the ${name} can into the other` }[what]}. Big: ${litres(big)}. Small: ${litres(small)}.`;
        return b.news;
      },
      get done() { return cans.done; },
      reset: () => { cans.reset(); b.news = ''; since = Infinity; },
      goal: `Two cans: one holds 5 litres, one holds 3. The green needs exactly ${WANTED} litres of blue in the big one.`,
      hint: 'Fill the big can and pour it into the small one. What stays behind is worth keeping.',
      solved: () => `Exactly four litres${cans.moves === 6 ? ', and in six moves: nobody can do it in fewer' : `, in ${cans.moves} moves. Six are enough`}. The blue turns green.`,
      rows: () => [[0, 1].flatMap((i) => [
        { id: `fill${i}`, label: `Fill the ${LITRES[i]}` }, { id: `pour${i}`, label: `Pour ${LITRES[i]} into ${LITRES[1 - i]}` }, { id: `empty${i}`, label: `Empty the ${LITRES[i]}` },
      ])],
      cheer: () => powder.burst(world(b, X[0], 1.5, 0), '#2c9a3c', 60, { size: 0.35, lasts: 2.4, force: 1.3 }),
      update(dt, t, calm) {
        since += dt;
        const busy = since < POUR && !calm;
        const k = busy ? Math.sin((since / POUR) * Math.PI) : 0;
        parts.forEach((p, i) => {
          p.level = calm ? cans.holds[i] : damp(p.level, cans.holds[i], busy ? 5 : 9, dt);
          p.paint.visible = p.level > 0.02;
          p.paint.scale.y = Math.max(0.001, p.level * LITRE);
          const lifts = busy && doing.can === i && doing.what !== 'fill';
          const way = i ? 1 : -1; // the big one leans to the right
          p.can.rotation.z = lifts && doing.what === 'pour' ? way * k * 0.95 : 0;
          p.can.rotation.x = lifts && doing.what === 'empty' ? k * 0.9 : 0;
          p.can.position.set(X[i] - (lifts && doing.what === 'pour' ? way * k * 0.36 : 0), TOP + (lifts ? k * (doing.what === 'pour' ? 0.42 : 0.12) : 0), lifts && doing.what === 'empty' ? k * 0.1 : 0);
          p.knob.rotation.z = damp(p.knob.rotation.z, busy && doing.what === 'fill' && doing.can === i ? 2 : 0, 8, dt);
        });
        stream.visible = busy && since > 0.12 && since < POUR - 0.2 && doing.what === 'fill';
        if (stream.visible) { stream.position.set(X[doing.can], TOP + 0.77, -0.04); stream.scale.y = Math.max(0.02, 0.75 - parts[doing.can].level * LITRE); }
        blue.color.lerp(cans.done && !busy ? green : first, 1 - Math.exp(-dt * 2.5));
        blue.emissive.copy(blue.color);
      },
    });
  }

  // ---------------------------------------------------------------- nine sacks, and one with a stone in it
  {
    const b = bench('scales', 2.6);
    const scales = createScales();
    const g = b.group;
    const MID = TOP + 0.78;
    rod(g, 'steel.brass', 0.17, 0.04, [0, TOP + 0.02, -0.4]);
    rod(g, 'steel.brass', 0.025, 0.8, [0, TOP + 0.4, -0.4]);
    const beam = new Group();
    beam.position.set(0, MID, -0.4);
    g.add(beam);
    rod(beam, 'steel.brass', 0.018, 1.36, [0, 0, 0], [0, 0, Math.PI / 2]);
    put(beam, new SphereGeometry(0.045, 24, 16), stuff('steel.brass'));
    const needle = put(beam, new CylinderGeometry(0.002, 0.012, 0.3, 10).translate(0, -0.15, 0), stuff('paint.red', true), [0, 0, 0.035]);
    needle.name = 'needle';
    const ARM = 0.66;
    const HANG = 0.52;
    const pans = [-1, 1].map((s) => {
      const p = new Group();
      g.add(p);
      put(p, new CylinderGeometry(0.27, 0.22, 0.035, 40), stuff('steel.brass'), [0, -HANG, 0]);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
        put(p, new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(Math.cos(a) * 0.255, -HANG + 0.015, Math.sin(a) * 0.255)]), 2, 0.005, 6), stuff('steel.steel'));
      }
      return { group: p, s };
    });
    const cloth = stuff('sack.kraft', true);
    const chosen = plain('#f4bd1b');
    const sacks = Array.from({ length: SACKS }, (_, i) => {
      const s = new Group();
      // Full at the bottom, tied at the neck, and open above the string
      const shape = new LatheGeometry([[0, 0], [0.075, 0], [0.1, 0.03], [0.105, 0.07], [0.092, 0.115], [0.06, 0.15], [0.03, 0.17], [0.026, 0.18], [0.045, 0.205], [0.055, 0.225], [0.03, 0.215], [0, 0.2]].map((q) => new Vector2(...q)), 36);
      const p = shape.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const [x, y, z] = [p.getX(k), p.getY(k), p.getZ(k)];
        const a = Math.atan2(z, x);
        const folds = 1 + (y > 0.12 ? 0.11 * Math.sin(a * 9 + i) : 0.03 * Math.sin(a * 3 + i * 1.7) + 0.02 * Math.sin(a * 5 - y * 40));
        p.setXYZ(k, x * folds, y, z * folds);
      }
      shape.computeVertexNormals();
      hit(b, put(s, shape, cloth, [0, 0, 0], 1.4), `sack${i}`);
      put(s, new TorusGeometry(0.031, 0.007, 8, 24).rotateX(Math.PI / 2), stuff('paint.red', true), [0, 0.176, 0]);
      sign(s, String(i + 1), [0.1, 0.1], [0, 0.072, 0.114], { ink: '#2a1c15', size: 0.95 });
      g.add(s);
      return s;
    });
    const stone = put(g, new SphereGeometry(0.07, 32, 24).scale(1.15, 0.75, 1), stuff('paint.indigo', true));
    const ring = put(stone, new TorusGeometry(0.052, 0.006, 8, 36).rotateX(Math.PI / 2), stuff('steel.brass', true), [0, 0.034, 0]);
    ring.scale.set(1.1, 1, 1);
    stone.visible = false;
    let tilt = 0;
    let picking = false;
    let shine = 0;
    const to = new Vector3();
    const mark = put(g, new TorusGeometry(0.13, 0.007, 8, 40).rotateX(Math.PI / 2), chosen);
    mark.visible = false;
    extend(b, {
      act(id) {
        const n = /^sack(\d)$/.exec(id)?.[1];
        if (n !== undefined) {
          const sack = Number(n);
          if (picking || !scales.left) {
            const was = scales.choose(sack);
            picking = false;
            b.news = was === null ? '' : `No, sack ${sack + 1} is only paint. The stone was in number ${was + 1}. Somebody mixes the sacks, and the scales are ready again.`;
            if (was !== null) click(b, 0.8);
            return b.news;
          }
          if (scales.move(sack)) click(b, 2.4);
          b.news = `Sack ${sack + 1}: ${{ shelf: 'back on the table', left: 'on the left pan', right: 'on the right pan' }[scales.where[sack]]}.`;
          return b.news;
        }
        if (id === 'clear') { scales.clear(); click(b, 2); b.news = scales.left ? 'All sacks are on the table.' : b.news; return b.news; }
        if (id === 'pick') { picking = !picking; b.news = picking ? 'Which one has the stone in it?' : ''; return b.news; }
        if (id !== 'weigh') return null;
        const news = scales.weigh();
        if (!news) return null;
        if (news !== 'uneven') { click(b, 1.2); note(b, news === 'level' ? 392 : 330); }
        b.news = {
          uneven: 'Put the same number of sacks on both sides, or it tells you nothing.',
          level: 'Level: both sides weigh the same.', left: 'The left side goes down.', right: 'The right side goes down.',
        }[news] + (scales.left || news === 'uneven' ? '' : ' That was the last time. Which sack has the stone?');
        return b.news;
      },
      get done() { return scales.done; },
      reset: () => { scales.reset(); picking = false; b.news = ''; },
      goal: 'Nine sacks look the same, but one has a stone in it and is a little heavier. The old scales still work twice.',
      hint: 'A scale has three answers, not two: left, right, and level. How would you share nine sacks between three answers?',
      solved: () => `There it is: a painted stone in sack ${scales.heavy + 1}. Three, three and three, then one, one and one. Every weighing leaves only a third.`,
      rows: () => {
        const pick = picking || !scales.left;
        return [
          scales.where.map((where, i) => ({ id: `sack${i}`, label: String(i + 1), mark: pick ? '' : { shelf: '', left: 'left', right: 'right' }[where], say: pick ? `The stone is in sack ${i + 1}` : `Sack ${i + 1}, ${where === 'shelf' ? 'on the table' : `on the ${where} pan`}` })),
          scales.left
            ? [{ id: 'weigh', label: scales.left === 1 ? 'Weigh once more' : 'Weigh', off: pick || Boolean(scales.lean) }, { id: 'clear', label: 'Clear the pans', off: scales.where.every((w) => w === 'shelf') }, { id: 'pick', label: 'I know which one', on: pick }]
            : [{ id: 'clear', label: 'Clear the pans', off: scales.where.every((w) => w === 'shelf') }],
        ];
      },
      cheer: () => powder.burst(world(b, 0, 1.6, 0), '#e6b010', 60, { size: 0.3, lasts: 2.4, force: 1.4 }),
      update(dt, t, calm) {
        const goal = { left: 0.17, right: -0.17 }[scales.lean] ?? 0;
        tilt = calm ? goal : damp(tilt, goal + (scales.lean ? Math.sin(t * 5) * 0.008 : 0), 3.2, dt);
        beam.rotation.z = tilt;
        for (const p of pans) p.group.position.set(Math.cos(tilt) * ARM * p.s, MID + Math.sin(tilt) * ARM * p.s, -0.4);
        const count = { left: 0, right: 0 };
        scales.where.forEach((where, i) => {
          if (where === 'shelf') to.set((i - 4) * 0.265, TOP, 0.09);
          else {
            const n = count[where]++;
            const p = pans[where === 'left' ? 0 : 1].group.position;
            to.set(p.x + (n % 2 ? 0.1 : -0.1), p.y - HANG + 0.018, p.z + (n < 2 ? 0.1 : -0.1));
          }
          if (calm) sacks[i].position.copy(to); else sacks[i].position.lerp(to, 1 - Math.exp(-dt * 11));
        });
        const { heavy } = scales;
        shine = heavy === null ? 0 : Math.min(1, shine + dt / 1.2);
        stone.visible = mark.visible = heavy !== null;
        if (heavy !== null) {
          stone.position.copy(sacks[heavy].position);
          stone.position.y += lerp(0.12, 0.33, calm ? 1 : shine);
          stone.rotation.set(0.6, calm ? 0 : t * 0.7, 0);
          mark.position.copy(sacks[heavy].position);
          mark.position.y += 0.012;
        }
      },
    });
  }

  // ---------------------------------------------------------------- sixteen pieces of cable, and one break
  {
    const b = bench('cable');
    const cable = createCable();
    const unseen = plain('#000000', { visible: false });
    const g = b.group;
    const Y = 1.62;
    const x = (joint) => (joint - CABLE / 2) * PIECE; // joint 0 is where the current comes in
    box(g, 'wood', [3.5, 1.02, 0.04], [0, 1.72, 0.0], 2);
    for (const s of [-1, 1]) box(g, 'paint.dark', [3.56, 0.05, 0.07], [0, 1.72 + s * 0.51, 0.01]);
    const DARK = new Color('#1c1a19');
    const LIVE = new Color(2.2, 1.35, 0.25);
    const DEAD = new Color('#39424a');
    const pieces = Array.from({ length: CABLE }, (_, i) => {
      const m = plain(DARK.clone());
      const mesh = new Mesh(own(new CylinderGeometry(0.02, 0.02, PIECE, 16).rotateZ(Math.PI / 2)), m);
      mesh.position.set(x(i + 0.5), Y, 0.07);
      g.add(mesh);
      const lamp = plain(DARK.clone());
      const ball = new Mesh(own(new SphereGeometry(0.036, 20, 14)), lamp);
      ball.position.set(x(i + 0.5), Y + 0.42, 0.07);
      g.add(ball);
      rod(g, 'iron', 0.02, 0.05, [x(i + 0.5), Y + 0.47, 0.06]);
      return { m, lamp, tone: new Color(BOW[i % 7]).multiplyScalar(3) };
    });
    box(g, 'paint.dark', [CABLE * PIECE, 0.02, 0.02], [0, Y + 0.49, 0.05]);
    for (let j = 1; j < CABLE; j++) {
      put(g, new SphereGeometry(0.036, 24, 16), stuff('steel.brass', true), [x(j), Y, 0.075]);
      const around = new Mesh(own(new BoxGeometry(PIECE * 0.9, 0.3, 0.05)), unseen);
      around.position.set(x(j), Y - 0.03, 0.08);
      g.add(hit(b, around, `joint${j}`));
      sign(g, String(j), [0.13, 0.085], [x(j), Y - 0.1, 0.08], { ink: '#f3e6c4', size: 0.9 });
    }
    box(g, 'paint.yellow', [0.12, 0.2, 0.08], [x(0) - 0.04, Y, 0.05]);
    box(g, 'paint.sea', [0.12, 0.2, 0.08], [x(CABLE) + 0.04, Y, 0.05]);
    const probe = new Group(); // the little lamp that is held to the cable
    const bulb = plain(DARK.clone());
    const head = new Mesh(own(new SphereGeometry(0.05, 24, 16)), bulb);
    head.position.y = 0.2;
    probe.add(head);
    rod(probe, 'steel.steel', 0.007, 0.13, [0, 0.09, 0]);
    rod(probe, 'paint.red', 0.028, 0.05, [0, 0.14, 0]);
    g.add(probe);
    const cells = Array.from({ length: BATTERY }, (_, i) => {
      const m = plain(DARK.clone());
      const mesh = new Mesh(own(new BoxGeometry(0.09, 0.05, 0.03)), m);
      mesh.position.set(1.32 + (i - 1.5) * 0.105, Y - 0.27, 0.04);
      g.add(mesh);
      return m;
    });
    let since = 0;
    extend(b, {
      act(id) {
        if (id === 'again') { cable.reset(); click(b); b.news = 'A new battery, and the cable is broken in another place.'; return b.news; }
        const n = /^joint(\d+)$/.exec(id)?.[1];
        if (!n) return null;
        const joint = Number(n);
        const news = cable.test(joint);
        if (!news) return null;
        if (news !== 'known') { click(b, 2.2); note(b, cable.lit ? 660 : 220); }
        const shone = cable.lit ? `The lamp shines at ${joint}: the break is further on.` : `Dark at ${joint}: the break is before it.`;
        b.news = {
          known: `You know that already. The break is between ${cable.from - 1 || 'the start'} and ${cable.to === CABLE ? 'the end' : cable.to}.`,
          lit: shone, dark: shone, found: '', over: `${shone} But the battery of the lamp is empty now, and there are still ${cable.to - cable.from + 1} places left.`,
        }[news];
        return b.news;
      },
      get done() { return cable.done; },
      reset: () => { cable.reset(); since = 0; b.news = ''; },
      goal: 'The current comes from the left, and somewhere this cable is broken. Hold the lamp to a joint and see if it still gets there. The battery is good for four tries.',
      hint: 'One after the other takes too long. Where must you ask, so that half of the cable is out of the question at once?',
      solved: () => 'Found and mended, and all the lamps are on. Always ask in the middle: 16, 8, 4, 2, 1. A thousand pieces would need only ten tries.',
      rows: () => {
        if (cable.over) return [[{ id: 'again', label: 'New battery' }]];
        return [Array.from({ length: CABLE - 1 }, (_, i) => i + 1).map((j) => ({ id: `joint${j}`, label: String(j), say: `Hold the lamp to joint ${j}`, off: j < cable.from || j >= cable.to }))];
      },
      cheer: () => pieces.forEach((p, i) => powder.burst(world(b, x(i + 0.5), Y + 0.42, 0.1), BOW[i % 7], 5, { size: 0.22, lasts: 2, force: 0.8 })),
      update(dt, t, calm) {
        const ease = calm ? 1 : 1 - Math.exp(-dt * 7);
        since = cable.done ? since + dt : 0;
        const run = calm ? CABLE : since * 14; // the current runs through once it is mended
        pieces.forEach(({ m, lamp, tone }, i) => {
          const n = i + 1;
          const live = cable.done ? n < cable.from || run > n : n < cable.from;
          m.color.lerp(live ? LIVE : n > cable.to ? DEAD : DARK, ease);
          lamp.color.lerp(cable.done && run > n ? tone : DARK, ease);
        });
        probe.position.x = calm ? x(cable.at ?? 0.6) : damp(probe.position.x, x(cable.at ?? 0.6), 9, dt);
        probe.position.y = Y + (cable.at === null ? 0.08 : 0.02);
        probe.position.z = 0.1;
        bulb.color.lerp(cable.at !== null && cable.lit ? LIVE : DARK, ease);
        cells.forEach((m, i) => m.color.lerp(i < cable.battery ? CHARGED : DARK, ease));
      },
    });
    const CHARGED = new Color(0.25, 1.1, 0.35);
    probe.position.x = x(0.6);
  }

  let hinted = false;
  return {
    group,
    names: Object.keys(benches),
    /** How many have been solved. */
    get won() { return Object.values(benches).filter((b) => b.won).length; },
    /** Somebody at `me` can use this one, or null. */
    near(me) {
      return Object.keys(PLACES).find((name) => { const { at: [x, , z], side, hw } = PLACES[name]; return Math.abs(me.x - x) < hw && Math.abs(me.z - z - side * 0.85) < 0.7; }) ?? null;
    },
    label: (name) => LABELS[name],
    /** Puts the camera in front of it. */
    look(name, view) {
      hinted = false;
      const [from, to] = VIEW[name];
      view.from.copy(benches[name].group.localToWorld(at.set(...from)));
      view.to.copy(benches[name].group.localToWorld(at.set(...to)));
      return benches[name].done ? benches[name].solved() : benches[name].goal;
    },
    hits: (name) => benches[name].hits,
    /** What the page shows: { title, news, rows }. */
    view(name) {
      const b = benches[name];
      const tools = [{ id: 'hint', label: 'Hint', on: hinted }, { id: 'reset', label: 'Start again' }, { id: 'leave', label: 'Leave' }];
      return b.done
        ? { title: b.solved(), news: '', rows: [[{ id: 'reset', label: 'Play again' }, { id: 'leave', label: 'Done', strong: true }]] }
        : { title: b.goal, news: b.news, rows: together(b.rows(), tools), hint: hinted ? b.hint : '' };
    },
    /** Returns { says, won }: what to say, and true at the moment it is solved for the first time or again. */
    act(name, id) {
      const b = benches[name];
      if (id === 'reset') { b.reset(); return { says: b.goal, won: false }; }
      if (id === 'hint') { hinted = !hinted; return { says: hinted ? b.hint : '', won: false }; }
      if (b.done) return { says: '', won: false };
      const says = b.act(id) ?? '';
      if (!b.done) return { says, won: false };
      b.won = true;
      b.cheer();
      [392, 523, 659, 784].forEach((freq, i) => note(b, freq, 0.15 + i * 0.12, 0.14));
      return { says: b.solved(), won: true };
    },
    /** The next one that is not solved yet: where it is, or null. */
    hint() { const name = Object.keys(benches).find((n) => !benches[n].won); return name ? PLACES[name].at : null; },
    update(dt, t, { calm, me }) {
      for (const [name, b] of Object.entries(benches)) if (Math.hypot(me.x - PLACES[name].at[0], me.z - PLACES[name].at[2]) < 16) b.update(dt, t, calm);
    },
    dispose() { owned.forEach((x) => x.dispose()); },
  };
}
