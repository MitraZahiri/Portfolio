import { CapsuleGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { open } from './lead.js';
import { createBag, landing, TOYS } from './play.js';

const FLIGHT = 0.62; // seconds in the air
const PATIENCE = 14; // seconds until a toy that nobody can get to is back in the bag
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Pofi's four toys. Each lies in a cage at first, then in the visitor's bag, and then it flies. */
export function createToys(environment, sound) {
  const owned = [];
  const own = (x) => { owned.push(x); return x; };
  const solid = (color, roughness = 0.6) => own(new MeshStandardMaterial({ color, roughness, envMap: environment, envMapIntensity: 1.1 }));
  const put = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(own(geometry), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const BUILD = {
    ball(g) {
      put(g, new SphereGeometry(0.075, 32, 20), solid('#b3170f', 0.62));
      put(g, new CylinderGeometry(0.0762, 0.0762, 0.026, 40, 1, true), solid('#e9dcc0', 0.7)).rotation.x = Math.PI / 2;
    },
    bone(g) {
      const chalk = solid('#e8dcc2', 0.75);
      put(g, new CapsuleGeometry(0.024, 0.17, 6, 16).rotateZ(Math.PI / 2), chalk);
      for (const x of [-0.1, 0.1]) for (const z of [-0.026, 0.026]) put(g, new SphereGeometry(0.035, 18, 14), chalk, x, 0, z);
    },
    rope(g) {
      for (const [k, colour] of [[0, '#2468c8'], [Math.PI, '#e9e0cc']]) {
        const strand = Array.from({ length: 40 }, (_, i) => new Vector3((i / 39 - 0.5) * 0.25, Math.cos(i * 0.62 + k) * 0.014, Math.sin(i * 0.62 + k) * 0.014));
        put(g, new TubeGeometry(new CatmullRomCurve3(strand), 90, 0.0155, 8), solid(colour, 0.95));
      }
      for (const x of [-0.11, 0.11]) {
        put(g, new TorusGeometry(0.024, 0.02, 10, 20).rotateY(Math.PI / 2), solid('#e9e0cc', 0.95), x);
        for (let i = 0; i < 7; i++) put(g, new CapsuleGeometry(0.005, 0.05, 3, 6).rotateZ(Math.PI / 2 + (i - 3) * 0.13), solid(i % 2 ? '#2468c8' : '#e9e0cc', 0.95), x * 1.45, (i - 3) * 0.006, Math.sin(i * 2) * 0.016);
      }
    },
    duck(g) {
      const yellow = solid('#f2b90f', 0.35);
      const body = put(g, new SphereGeometry(0.07, 28, 18), yellow, 0, -0.01, 0);
      body.scale.set(0.95, 0.75, 1.2);
      put(g, new SphereGeometry(0.046, 24, 16), yellow, 0, 0.065, 0.045);
      put(g, new ConeGeometry(0.03, 0.06, 16).rotateX(-1), yellow, 0, 0.015, -0.085);
      put(g, new SphereGeometry(0.022, 16, 10), solid('#e0530d', 0.4), 0, 0.058, 0.093).scale.set(1, 0.42, 1);
      const eye = own(new MeshBasicMaterial({ color: '#0b0a0a' }));
      for (const s of [-1, 1]) put(g, new SphereGeometry(0.0075, 10, 8), eye, s * 0.027, 0.078, 0.078);
    },
  };
  const models = Object.fromEntries(TOYS.map((name) => { const g = new Group(); BUILD[name](g); return [name, g]; }));
  const group = new Group();
  const bag = createBag();
  const from = new Vector3();
  const to = new Vector3();
  let since = 0;
  let turn = 0;

  /** The noise it makes. */
  const speak = (name, at, volume = 0.3) => {
    if (name === 'duck') { sound.tone(at, { type: 'square', freq: 900, to: 1500, lasts: 0.11, volume: volume * 0.4 }); sound.tone(at, { type: 'square', freq: 1300, to: 760, lasts: 0.16, volume: volume * 0.35, when: 0.13 }); } else if (name === 'ball') sound.tone(at, { freq: 190, to: 90, lasts: 0.13, volume });
    else sound.tone(at, { type: 'triangle', freq: name === 'bone' ? 520 : 150, to: name === 'bone' ? 400 : 90, lasts: 0.07, volume });
  };

  return {
    group, models, bag, speak,

    /** Thrown by whoever stands at `me` and looks along `heading`. False if there is no room or nothing to throw. */
    throw(name, me, heading, boxes, bounds, ground) {
      if (bag.where(name) !== 'bag' || bag.out) return false;
      const spot = landing(me, heading, boxes, bounds, ground);
      if (!spot) return false;
      bag.throw(name);
      const model = models[name];
      group.add(model);
      model.visible = true;
      model.scale.setScalar(1);
      from.set(me.x + Math.sin(heading) * 0.35, me.y + 1.35, me.z + Math.cos(heading) * 0.35);
      to.set(spot.x, me.y + 0.075, spot.z);
      since = 0;
      turn = heading;
      return true;
    },

    /** Returns { lead, news }: where Pofi wants to run, and 'grab', 'back' or 'lost' in the frame in which that happens. */
    update(dt, me, pofi, boxes, bounds) {
      const name = bag.out;
      if (!name) return { lead: null, news: null };
      const model = models[name];
      const at = pofi.group.position;
      since += dt;
      let news = null;
      const where = bag.where(name);
      if (where === 'air' || where === 'ground') {
        // One throw, and two small hops at the end of it
        const k = Math.min(1, since / FLIGHT);
        const hop = since > FLIGHT ? since - FLIGHT : 0;
        const bounce = name === 'ball' ? 0.34 : 0.12;
        const up = hop < 0.32 ? Math.sin((hop / 0.32) * Math.PI) * bounce : hop < 0.52 ? Math.sin(((hop - 0.32) / 0.2) * Math.PI) * bounce * 0.35 : 0;
        model.position.lerpVectors(from, to, k);
        model.position.y += Math.sin(k * Math.PI) * 0.65 + up;
        const spin = Math.min(since, FLIGHT + 0.4);
        model.rotation.set(name === 'ball' ? spin * 9 : k < 1 ? spin * 10.13 : Math.PI * 2, turn, 0);
        if (k === 1 && bag.land(name)) speak(name, model.position);
      }
      if (bag.where(name) === 'ground' && near(at, to) < 0.36 && Math.abs(at.y - to.y) < 0.6) {
        bag.grab(name);
        pofi.hold(model);
        speak(name, at, 0.2);
        news = 'grab';
      }
      if (bag.where(name) === 'mouth' && near(at, me) < 1.15 && since > 1) news = 'back';
      else if (since > PATIENCE) news = 'lost';
      if (news === 'back' || news === 'lost') {
        pofi.hold(null);
        bag.give(name);
        model.removeFromParent();
      }
      // To the toy, and then right up to the visitor's feet. Without a free way: beside the visitor, as always
      let goal = null;
      if (bag.where(name) === 'mouth') { const k = 0.75 / Math.max(near(at, me), 0.75); goal = { x: me.x + (at.x - me.x) * k, z: me.z + (at.z - me.z) * k }; } else if (bag.where(name) !== 'bag' && since > 0.18) goal = to;
      return { news, name, lead: goal && open(at, goal, boxes, bounds, 0.12) ? { x: goal.x, z: goal.z, last: true, fetch: true } : null };
    },
    dispose() { owned.forEach((x) => x.dispose()); },
  };
}
