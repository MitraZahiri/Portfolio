/** The pictures in src/oled by their names, read from the C code that OLED2C wrote. */
import { drawDots, parse } from './oled.js';

const files = import.meta.glob('./oled/*.h', { query: '?raw', import: 'default', eager: true });
export const PICTURES = Object.fromEntries(Object.entries(files).map(([path, source]) => [path.match(/(\w+)\.h$/)[1], parse(source)]));

/** As large as it fits into a box, in the middle of it. */
export function showPicture(pen, name, x, y, w, h, ink, reading) {
  const picture = PICTURES[name];
  const scale = Math.min(w / picture.w, h / picture.h);
  drawDots(pen, picture, { x: x + (w - picture.w * scale) / 2, y: y + (h - picture.h * scale) / 2, scale, ink, reading });
}
