/**
 * Pictures that are made of code. The files in src/oled came out of OLED2C, my own tool
 * (https://mitrazahiri.github.io/oled2c/), just as an Arduino would take them: C arrays with one bit
 * for every dot. Here they are read back. Knows nothing about the page or three.js.
 */

/** From the text of a .h file to its bytes. */
export function parse(source) {
  const [, w, h] = source.match(/Size: (\d+) x (\d+)/).map(Number);
  const bytes = Uint8Array.from(source.slice(source.indexOf('{', source.indexOf('PROGMEM ')) + 1).match(/0x[0-9a-f]{2}/gi), Number);
  if (bytes.length !== Math.ceil(w / 8) * h) throw new Error(`${bytes.length} bytes are no ${w} x ${h} picture`);
  return { w, h, bytes };
}

/** The same bytes can be read in more than one way, and only one of them is the picture. */
export const READINGS = {
  right: { name: 'Adafruit GFX', bit: (x, y, row) => [y * row + (x >> 3), 7 - (x & 7)] },
  mirrored: { name: 'XBM', bit: (x, y, row) => [y * row + (x >> 3), x & 7] },
  pages: { name: 'SSD1306 pages', bit: (x, y, row) => [(y >> 3) * row * 8 + x, y & 7] },
  slanted: { name: 'one byte too wide', bit: (x, y, row) => [y * (row + 1) + (x >> 3), 7 - (x & 7)] },
};

/** One 0 or 1 for every dot. Where the bytes end it begins again, as a screen does. */
export function dots({ w, h, bytes }, reading = 'right') {
  const { bit } = READINGS[reading];
  const row = Math.ceil(w / 8);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [i, k] = bit(x, y, row);
      out[y * w + x] = (bytes[i % bytes.length] >> k) & 1;
    }
  }
  return out;
}

/** Draws it with little squares of light. pen: a 2D canvas; scale: how large one dot is there. */
export function drawDots(pen, picture, { x = 0, y = 0, scale = 1, ink = '#bfe9ff', reading = 'right' } = {}) {
  const on = dots(picture, reading);
  const { w, h } = picture;
  const size = scale > 2 ? scale * 0.86 : scale;
  pen.fillStyle = ink;
  for (let i = 0; i < on.length; i++) if (on[i]) pen.fillRect(x + (i % w) * scale, y + Math.floor(i / w) * scale, size, size);
  return { w: w * scale, h: h * scale };
}

/** The bytes as they stand in the file, in rows that are `wide` letters long. */
export function code({ bytes }, wide) {
  const each = Math.max(1, Math.floor(wide / 5));
  const rows = [];
  for (let i = 0; i < bytes.length; i += each) rows.push([...bytes.subarray(i, i + each)].map((b) => `0x${b.toString(16).padStart(2, '0')},`).join(''));
  return rows;
}
