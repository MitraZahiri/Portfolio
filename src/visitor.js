import { AnimationMixer, DirectionalLight, DoubleSide, Group, HemisphereLight, LoopOnce, Mesh, PlaneGeometry, ShadowMaterial, Vector3 } from 'three';
import { indoors } from './layout.js';
import { LAMPS } from './room.js';
import { createWorn } from './wave.js';

const STRIDE = 1.38; // metres walked in one second of the walking clip
const RUN = 4.5; // the same for running
const SNEAK = 1.0; // and for walking ducked
const SUN = new Vector3(-0.7, 0.8, 0.5).normalize(); // out in the yard
const CLOTHES = { 'canvas.red': 'red', 'canvas.blue': 'blue', 'canvas.yellow': 'yellow' };

/** The person who walks in, dressed and animated in tools/blender/visitors.py. */
export function createVisitor(model, surfaces, sharp = 1024) {
  const group = new Group();
  const stage = new Group(); // the light and the shadow that go along with the visitor
  const owned = [];
  const worn = { red: createWorn(), blue: createWorn(), yellow: createWorn() };
  const goals = new Set();

  model.scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const { name } = mesh.material;
    mesh.material.dispose();
    mesh.material = surfaces.make(name, 'live', worn[CLOTHES[name]]);
    mesh.material.side = DoubleSide; // cloth has two sides
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    owned.push(mesh.geometry);
  });
  group.add(model.scene);

  const mixer = new AnimationMixer(model.scene);
  const clips = Object.fromEntries(model.animations.map((clip) => {
    const action = mixer.clipAction(clip);
    action.play();
    action.setEffectiveWeight(clip.name === 'idle' ? 1 : 0);
    return [clip.name, action];
  }));
  clips.tug.setLoop(LoopOnce);
  let tugging = 0;
  let daylight = 1;

  const sky = new HemisphereLight('#c9d8ea', '#6a5a4a', 0.5);
  const lamp = new DirectionalLight('#ffdcae', 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(sharp, sharp);
  Object.assign(lamp.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 9 });
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.03;
  lamp.shadow.radius = 4;
  const floor = new Mesh(new PlaneGeometry(5, 5).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.55 }));
  floor.position.y = 0.022;
  floor.receiveShadow = true;
  owned.push(floor.geometry, floor.material);
  stage.add(sky, lamp, lamp.target, floor);
  const from = new Vector3(0, 1, 0);
  const pull = new Vector3();
  let cellar = null; // { lamps, slope } while down there

  /** Lit by whichever lamps are close. */
  function light(ease) {
    const { x, z } = group.position;
    let total = 0;
    pull.set(0, 0, 0);
    for (const l of cellar?.lamps ?? LAMPS) {
      const dx = l.x - x;
      const dz = l.z - z;
      const d2 = dx * dx + dz * dz + l.y * l.y;
      const w = (l.power * l.y) / (d2 * Math.sqrt(d2)) * 10;
      total += w;
      pull.x += dx * w;
      pull.y += l.y * w;
      pull.z += dz * w;
    }
    pull.normalize();
    pull.y = Math.max(pull.y, 0.75);
    const out = !cellar && !indoors(group.position);
    if (out) pull.copy(SUN);
    from.lerp(pull, ease).normalize();
    lamp.intensity += ((out ? 2.7 * daylight : (cellar ? 0.12 : 1) + total * 3.8) - lamp.intensity) * ease;
    sky.intensity += ((out ? 0.12 + 0.88 * daylight : (cellar ? 0.1 : 0.25) + total * 0.35) - sky.intensity) * ease;
    lamp.target.position.set(x, group.position.y + 0.8, z);
    lamp.position.copy(lamp.target.position).addScaledVector(from, 5);
    floor.position.x = x;
    floor.position.z = z;
    floor.position.y = group.position.y + (out ? 0.05 : 0.022); // over the bumps of the garden
    floor.visible = !cellar?.slope; // no flat shadow on the steps
  }

  return {
    group,
    stage,
    /** Which lamps there are down in the basement; null above. */
    set cellar(value) { cellar = value; },
    /** How much of the sun is left, 1 to 0. */
    set daylight(value) { daylight = value; },
    /** The poured colour becomes something the visitor wears. */
    wear(name) { if (worn[name]) goals.add(name); },
    /** One pull with both hands. */
    tug() { tugging = clips.tug.getClip().duration; clips.tug.reset().play(); },
    /** doing: null, 'valve' or 'push'. low: ducking */
    update(dt, speed, doing, low = false) {
      tugging = Math.max(0, tugging - dt);
      const walking = Math.min(speed / 0.9, 1);
      const busy = tugging > 0.12 ? 'tug' : doing;
      const goal = { idle: 0, walk: 0, valve: 0, tug: 0, push: 0, run: 0, duck: 0, sneak: 0 };
      if (busy) goal[busy] = 1;
      else if (low) { goal.sneak = Math.min(speed / 0.5, 1); goal.duck = 1 - goal.sneak; } else {
        goal.run = Math.min(1, Math.max(0, (speed - 2.6) / 1.2));
        goal.walk = walking * (1 - goal.run);
        goal.idle = 1 - walking;
      }
      const ease = 1 - Math.exp(-dt * 11);
      let sum = 0;
      for (const [name, action] of Object.entries(clips)) {
        action.weight += (goal[name] - action.weight) * ease;
        sum += action.weight;
      }
      if (sum > 0) for (const action of Object.values(clips)) action.setEffectiveWeight(action.weight / sum);
      clips.walk.timeScale = Math.max(0.6, speed / STRIDE);
      clips.run.timeScale = Math.max(0.7, speed / RUN);
      clips.sneak.timeScale = Math.max(0.3, Math.min(speed, 2.4) / SNEAK);
      clips.push.timeScale = Math.max(0, speed / 0.95);
      mixer.update(dt);
      for (const name of goals) worn[name].worn.value += (1 - worn[name].worn.value) * (1 - Math.exp(-dt * 1.8));
      light(1 - Math.exp(-dt * 6));
    },
    dispose() {
      mixer.stopAllAction();
      lamp.shadow.map?.dispose();
      owned.forEach((x) => x.dispose());
    },
  };
}
