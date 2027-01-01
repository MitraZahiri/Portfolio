/** What this machine can do, so that a phone gets a game it can carry. */

/**
 * coarse: the main pointer is a finger. A laptop with a touch screen still has its mouse first.
 * memory: in gigabytes, where the browser tells it (an iPhone does not).
 */
export function profile({ coarse = false, dpr = 1, memory = 8, cores = 8 } = {}) {
  if (!coarse) return { touch: false, small: false, sharp: Math.min(dpr, 1.75), least: 0.75, lush: 1, sharpness: 8, shadow: 1024, patience: 90 };
  const weak = memory <= 3 || cores <= 4;
  return {
    touch: true,
    small: true, // pictures of half the size: a quarter of the memory
    sharp: Math.min(dpr, weak ? 1.1 : 1.5), // pixels drawn for each pixel of the page, to begin with
    least: weak ? 0.75 : 0.9, // never coarser than this
    lush: weak ? 0.4 : 0.6, // how much grass
    sharpness: 2, // of floors seen from the side
    shadow: 512,
    patience: 40, // frames to look at before the picture gets simpler
  };
}

export const thisDevice = () => profile({
  coarse: matchMedia('(pointer: coarse)').matches, dpr: devicePixelRatio, memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency,
});

/** The words for a key, for somebody who has none. */
export const forFingers = (text) => text
  .replace(/\bHold E\b/g, 'Hold the button')
  .replace(/\bPress E quickly\b/g, 'Tap quickly')
  .replace(/\bPress E\b/g, 'Tap')
  .replace(/\bPress its number\b/g, 'Tap its picture')
  .replace(/\bPress 1 to 4\b/g, 'Tap its picture');
