/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · GENERATIVE SEA & CHIMES
 * ==============================================================================
 * Zero audio files: the sea is filtered noise swelling on a slow LFO, the
 * discoveries are soft pentatonic marimba-like chimes. Off by default; the
 * context is created on the first explicit toggle (autoplay policies).
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function createSound() {
  let ctx = null;
  let master = null;
  let seaGain = null;
  let on = false;

  function build() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Two seconds of looping brown-ish noise
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;

    seaGain = ctx.createGain();
    seaGain.gain.value = 0.5;

    // Waves: a slow LFO swells the sea in and out
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.35;
    lfo.connect(lfoDepth);
    lfoDepth.connect(seaGain.gain);

    noise.connect(filter);
    filter.connect(seaGain);
    seaGain.connect(master);
    noise.start();
    lfo.start();
    return true;
  }

  function setOn(next) {
    if (next && !ctx && !build()) return false;
    on = next;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(on ? 0.22 : 0, now, 0.4);
    if (on && ctx.state === 'suspended') ctx.resume();
    return on;
  }

  /** A soft chime; `step` walks up the pentatonic scale. */
  function chime(step = 0, delay = 0) {
    if (!on || !ctx) return;
    const t = ctx.currentTime + delay;
    const freq = PENTATONIC[((step % PENTATONIC.length) + PENTATONIC.length) % PENTATONIC.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.5, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + 1.3);
  }

  /** A soft footstep on sun-warm stone: a short, low thud of filtered noise. */
  let stepBuffer = null;
  let foot = 0;
  function footstep(strength = 1) {
    if (!on || !ctx) return;
    if (!stepBuffer) {
      const length = Math.floor(ctx.sampleRate * 0.12);
      stepBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = stepBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
    }
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = stepBuffer;
    // Left and right feet land a little differently
    foot = 1 - foot;
    src.playbackRate.value = 0.85 + foot * 0.12 + Math.random() * 0.08;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520 + Math.random() * 160;
    const gain = ctx.createGain();
    gain.gain.value = 0.55 * Math.max(0.4, strength);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  /** A little rising phrase for big moments. */
  function phrase(steps) {
    steps.forEach((s, i) => chime(s, i * 0.13));
  }

  return {
    toggle: () => setOn(!on),
    isOn: () => on,
    chime,
    phrase,
    footstep,
  };
}
