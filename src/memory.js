/**
 * What visitors drew on the cloth, and nothing else about them. It is kept in their own browser, so
 * that it hangs here again when they come back, beside what others shared (service.js brings that).
 * Knows nothing about the page or three.js.
 */
const KEY = 'meetravani.drawings';
const MOST = 12; // drawings
const FINE = 1000; // places are kept as whole numbers from 0 to this

/** [colour, size, x, y, x, y, ...] for every stroke; points that lie on each other are left out. */
export function pack(strokes) {
  return strokes.map(({ colour, size, points }) => {
    const flat = [];
    points.forEach(([x, y], i) => {
      const [a, b] = [Math.round(x * FINE), Math.round(y * FINE)];
      if (!i || i === points.length - 1 || Math.hypot(a - flat.at(-2), b - flat.at(-1)) >= 3) flat.push(a, b);
    });
    return [colour, Math.round(size * FINE), ...flat];
  });
}

/** Back again. Whatever is no drawing is left out: nobody knows what was done to the storage. */
export function unpack(drawing) {
  if (!Array.isArray(drawing)) return [];
  return drawing.filter((s) => Array.isArray(s) && /^#[0-9a-f]{6}$/i.test(s[0]) && s.length >= 4 && s.length % 2 === 0 && s.slice(1).every((n) => Number.isFinite(n) && Math.abs(n) <= FINE * 2))
    .map(([colour, size, ...flat]) => ({ colour, size: size / FINE, points: Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / FINE, flat[i * 2 + 1] / FINE]) }));
}

/** storage: where to keep it, like localStorage; it may be missing, or full. shared: what others drew, packed. */
export function createMemory(storage, shared = []) {
  let kept = [];
  try {
    const found = JSON.parse(storage?.getItem(KEY) ?? '[]');
    if (Array.isArray(found)) kept = found.filter((d) => unpack(d).length).slice(0, MOST);
  } catch { /* it cannot be read: begin again */ }
  const others = shared.filter((d) => unpack(d).length);
  return {
    /** For the places on the cloth: the visitor's last one first, then what others drew, other ones every round. */
    places(count, round) {
      const mine = new Set(kept.map((d) => JSON.stringify(d)));
      const strange = others.filter((d) => !mine.has(JSON.stringify(d)));
      const rest = [...strange, ...kept.slice(1)];
      const first = kept.slice(0, 1);
      const room = Math.min(count - first.length, rest.length);
      const from = rest.length > room ? round * room : 0;
      return [...first, ...Array.from({ length: room }, (_, i) => rest[(from + i) % rest.length])].map(unpack);
    },
    /** The visitor's own, the newest first. */
    get drawings() { return kept.map(unpack); },
    /** Returns true if it is still there next time. */
    keep(strokes) {
      if (!strokes.length) return false;
      kept = [pack(strokes), ...kept].slice(0, MOST);
      for (let n = kept.length; n > 0; n--) {
        try {
          if (!storage) return false;
          storage.setItem(KEY, JSON.stringify(kept.slice(0, n))); // if it is full, the oldest ones go
          return true;
        } catch { /* one less */ }
      }
      return false;
    },
  };
}
