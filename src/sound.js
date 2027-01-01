const FILES = ['bark-1', 'bark-2', 'bark-3', 'whine', 'pant', 'chug', 'clunk', 'thunk', 'blow', 'bell'];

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
  const ended = new AbortController();
  let master;
  let place;
  let wall;
  let on = true;
  const voices = {};
  const drones = {};
  let echo;
  let listener = null; // for the oscilloscope
  let hush = null; // a second of noise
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
      listener = new AnalyserNode(ctx, { fftSize: 2048 });
      master.connect(listener);
      // The basement answers. Its walls are made of noise that dies away
      const long = Math.floor(ctx.sampleRate * 1.5);
      const walls = new AudioBuffer({ length: long, numberOfChannels: 2, sampleRate: ctx.sampleRate });
      for (const c of [0, 1]) { const d = walls.getChannelData(c); for (let i = 0; i < long; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / long) ** 4; }
      echo = new GainNode(ctx, { gain: 0 });
      place.connect(echo).connect(new ConvolverNode(ctx, { buffer: walls })).connect(master);
      // A phone lets a page sound only from a touch, and stops it after a call or another app
      const wake = () => { if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
      for (const type of ['pointerup', 'keydown']) addEventListener(type, wake, { signal: ended.signal });
      wake();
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
    /** Something iron that is struck once, at a place. */
    strike(name, at, volume = 1, rate = 1) {
      if (!voices[name]) return;
      const source = new AudioBufferSourceNode(ctx, { buffer: voices[name], playbackRate: rate * (0.97 + Math.random() * 0.06) });
      const where = new PannerNode(ctx, { positionX: at.x, positionY: at.y, positionZ: at.z, refDistance: 2.5, rolloffFactor: 0.8 });
      source.connect(new GainNode(ctx, { gain: volume })).connect(where).connect(master);
      where.connect(echo);
      source.start();
    },
    /** One small voice without a file: `freq` glides to `to`, in Hz. type 'noise' is a breath around freq. when: seconds from now. */
    tone(at, { type = 'sine', freq, to = freq, lasts = 0.3, volume = 0.2, when = 0, soft = 0.004 }) {
      if (!ctx) return;
      const now = ctx.currentTime + when;
      const gain = new GainNode(ctx, { gain: 0 });
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + soft);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + lasts);
      const where = new PannerNode(ctx, { positionX: at.x, positionY: at.y, positionZ: at.z, refDistance: 3, rolloffFactor: 0.6 });
      gain.connect(where).connect(master);
      where.connect(echo);
      let source;
      if (type === 'noise') {
        if (!hush) {
          hush = new AudioBuffer({ length: ctx.sampleRate, sampleRate: ctx.sampleRate });
          const n = hush.getChannelData(0);
          for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
        }
        source = new AudioBufferSourceNode(ctx, { buffer: hush, loop: true });
        source.connect(new BiquadFilterNode(ctx, { type: 'bandpass', frequency: freq, Q: 0.9 })).connect(gain);
      } else {
        source = new OscillatorNode(ctx, { type, frequency: freq });
        source.frequency.setValueAtTime(freq, now);
        source.frequency.exponentialRampToValueAtTime(to, now + lasts);
        source.connect(gain);
      }
      source.start(now);
      source.stop(now + lasts + 0.05);
      source.onended = () => where.disconnect();
    },
    /** What can be heard right now, as a curve; false if there is no sound yet. */
    wave(into) { if (!listener) return false; listener.getFloatTimeDomainData(into); return true; },
    /** A sound that goes on: 'hum', 'whirr', 'hiss', 'winch' or 'belt'. volume 0 is silence; pitch in Hz. */
    drone(name, at, volume, pitch) {
      if (!ctx || (!drones[name] && !volume)) return;
      const d = drones[name] ??= (() => {
        const gain = new GainNode(ctx, { gain: 0 });
        const where = new PannerNode(ctx, { positionX: at.x, positionY: at.y, positionZ: at.z, refDistance: 2.5, rolloffFactor: 0.7 });
        const filter = new BiquadFilterNode(ctx, name === 'hiss' ? { type: 'bandpass', Q: 0.7 } : { type: 'lowpass', Q: 1 });
        filter.connect(gain).connect(where).connect(master);
        if (name === 'hiss') {
          const noise = new AudioBuffer({ length: ctx.sampleRate * 2, sampleRate: ctx.sampleRate });
          const n = noise.getChannelData(0);
          for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
          const source = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
          source.connect(filter);
          source.start();
          return { gain, tones: [], filter, where };
        }
        const tones = [1, 2.006, 3.01].map((k) => { const o = new OscillatorNode(ctx, { type: name === 'hum' ? 'sawtooth' : 'triangle' }); o.connect(new GainNode(ctx, { gain: 0.4 / k })).connect(filter); o.start(); return [o, k]; });
        return { gain, tones, filter, where };
      })();
      set(d.gain, 'gain', volume);
      set(d.filter, 'frequency', name === 'hiss' ? pitch : pitch * 4);
      for (const [o, k] of d.tones) set(o, 'frequency', pitch * k);
      set(d.where, 'positionX', at.x); set(d.where, 'positionY', at.y); set(d.where, 'positionZ', at.z);
    },
    /** 0 in the open air, 1 in the basement. */
    set cave(value) { if (ctx) set(echo, 'gain', value * 0.32); },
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
    dispose() { ended.abort(); ctx?.close(); },
  };
}
