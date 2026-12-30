/** What the four things in the great hall play together: one round of 48 steps in 6/8. No recordings, only numbers. */
export const STEP = 0.19; // seconds
export const ROUND = 48;
export const PLAYERS = ['gramophone', 'setar', 'daf', 'tombak'];
const [D, E, F, G, A, B, C] = [293.7, 320, 349.2, 392, 440, 466.2, 523.3]; // the second one lies between two keys of a piano
const TUNE = [
  G, 0, A, G, 0, F, E, 0, F, D, 0, 0,
  D, 0, E, F, 0, G, F, 0, E, D, 0, 0,
  A, 0, B, C, 0, B, A, 0, G, A, 0, 0,
  G, 0, F, E, 0, F, E, D, 0, D, 0, 0,
];
const LOW = [[D / 2, A / 2], [D / 2, A / 2], [C / 4, G / 2], [D / 2, A / 2], [F / 2, C / 2], [G / 2, D], [C / 4, G / 2], [D / 2, A / 2]];

/** The tones that `who` plays at this step, as sound.tone() wants them. */
export function play(who, step) {
  const s = ((step % ROUND) + ROUND) % ROUND;
  if (who === 'setar') {
    const freq = TUNE[s];
    if (!freq) return [];
    const long = TUNE[(s + 1) % ROUND] ? 0.5 : 0.9;
    return [{ type: 'triangle', freq, lasts: long, volume: 0.2 }, { type: 'sawtooth', freq: freq * 2.003, lasts: long * 0.4, volume: 0.035 }, { type: 'triangle', freq: D / 2, lasts: 0.35, volume: s % 3 ? 0 : 0.05 }].filter((n) => n.volume);
  }
  if (who === 'gramophone') {
    if (s % 6) return [];
    const [root, fifth] = LOW[s / 6];
    return [root, fifth, root * 2].map((freq, i) => ({ type: 'triangle', freq, lasts: 1.5, volume: 0.075 - i * 0.015, soft: 0.12 })).concat({ type: 'noise', freq: 4200, lasts: 1.1, volume: 0.006, soft: 0.3 });
  }
  const beat = s % 6;
  if (who === 'daf') {
    const jingle = { type: 'noise', freq: 6500, lasts: 0.14, volume: beat % 3 ? 0.03 : 0.055 };
    if (beat === 0) return [{ freq: 105, to: 62, lasts: 0.4, volume: 0.42 }, { type: 'noise', freq: 420, lasts: 0.09, volume: 0.14 }, jingle];
    return beat === 3 || (s % 12 === 11) ? [{ type: 'noise', freq: 1900, lasts: 0.09, volume: 0.16 }, jingle] : beat === 4 ? [jingle] : [];
  }
  if (who === 'tombak') {
    if (beat === 0 || s % 24 === 20) return [{ freq: 165, to: 88, lasts: 0.3, volume: 0.32 }];
    if (beat === 2 || beat === 5) return [{ type: 'noise', freq: 3200, lasts: 0.05, volume: 0.12 }, { freq: 420, to: 300, lasts: 0.05, volume: 0.08 }];
    return beat === 3 ? [{ freq: 235, to: 150, lasts: 0.16, volume: 0.17 }] : [];
  }
  return [];
}
