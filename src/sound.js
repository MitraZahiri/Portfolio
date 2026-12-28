const FILES = ['bark-1', 'bark-2', 'bark-3', 'whine', 'pant'];

/** Which way something is: 0 straight ahead, a quarter to the right, minus a quarter to the left (in turns). */
export function bearing(me, yaw, there) {
  const angle = Math.atan2(there.x - me.x, -(there.z - me.z)) + yaw;
  return Math.atan2(Math.sin(angle), Math.cos(angle)) / (Math.PI * 2);
}

/**
 * The game of hot and cold: the nearer, the louder and the quicker.
 * far: metres to Pofi. gap: seconds of silence after a bark.
 */
export function warmth(far) {
  const d = Math.max(0, far - 1.2);
  return { gap: Math.min(3.4, 0.07 + 0.105 * d ** 0.92), volume: 0.1 + 0.9 * Math.exp(-d / 13) };
}

/** Pofi's voice, coming from where Pofi is, so that two ears can find it. Nothing is loaded before start(). */
export function createSound() {
  let ctx = null;
  let master;
  let place;
  let wall;
  let on = true;
  const voices = {};
  const set = (thing, name, value) => {
    if (thing[name]) thing[name].setTargetAtTime(value, ctx.currentTime, 0.04);
  };

  return {
    async start() {
      if (ctx) return;
      ctx = new AudioContext();
      master = new GainNode(ctx, { gain: on ? 1 : 0 });
      place = new PannerNode(ctx, { panningModel: 'HRTF', rolloffFactor: 0 });
      wall = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 16000 });
      wall.connect(place).connect(master).connect(ctx.destination);
      ctx.resume();
      await Promise.all(FILES.map(async (name) => {
        const file = await fetch(`${import.meta.env.BASE_URL}sound/${name}.mp3`);
        voices[name] = await ctx.decodeAudioData(await file.arrayBuffer());
      }));
    },
    /** Returns how long it lasts, in seconds. */
    play(name, volume = 1) {
      if (!voices[name]) return 0;
      const source = new AudioBufferSourceNode(ctx, { buffer: voices[name], playbackRate: 0.96 + Math.random() * 0.08 });
      source.connect(new GainNode(ctx, { gain: volume })).connect(wall);
      source.start();
      return voices[name].duration;
    },
    /** from: where Pofi is. ears and ahead: where the listener is and looks. muffled: 0 to 1, a wall between them. */
    hear(from, ears, ahead, muffled) {
      if (!ctx) return;
      set(place, 'positionX', from.x);
      set(place, 'positionY', from.y);
      set(place, 'positionZ', from.z);
      set(wall, 'frequency', 16000 * (900 / 16000) ** muffled);
      const l = ctx.listener;
      if (l.positionX) {
        set(l, 'positionX', ears.x); set(l, 'positionY', ears.y); set(l, 'positionZ', ears.z);
        set(l, 'forwardX', ahead.x); set(l, 'forwardY', ahead.y); set(l, 'forwardZ', ahead.z);
      } else {
        l.setPosition(ears.x, ears.y, ears.z);
        l.setOrientation(ahead.x, ahead.y, ahead.z, 0, 1, 0);
      }
    },
    set on(value) { on = value; if (ctx) { set(master, 'gain', on ? 1 : 0); ctx.resume(); } },
    get on() { return on; },
    /** False if the browser, or the visitor, keeps it quiet. */
    get heard() { return on && ctx?.state === 'running' && Boolean(voices['bark-1']); },
    dispose() { ctx?.close(); },
  };
}
