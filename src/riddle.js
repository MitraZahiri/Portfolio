/**
 * The riddle of the great hall. One line of calligraphy was turned into code and cut in three; every
 * computer has a piece, and reads its bytes in a wrong way. When all three read them right, the line
 * is whole on the screen over the door, and the door asks one question: who wrote it? The same line
 * hangs framed in the hall. Nothing can be lost, and nobody has to know Persian.
 * Knows nothing about the page or three.js.
 */
const WAYS = ['mirrored', 'pages', 'slanted', 'right'];
export const PIECES = ['python', 'js', 'cpp']; // from left to right, as they hang over the door
export const POETS = ['hafez', 'saadi', 'rumi'];
const ANSWER = 'rumi';
const BEGIN = { python: 2, js: 1, cpp: 0 }; // so many wrong ones are over already

export function createRiddle() {
  const at = { ...BEGIN };
  const reads = (piece) => WAYS[at[piece]];
  let open = false;
  return {
    get open() { return open; },
    /** All three pieces can be read. */
    get whole() { return PIECES.every((p) => reads(p) === 'right'); },
    get right() { return PIECES.filter((p) => reads(p) === 'right').length; },
    /** How this computer reads its bytes now. */
    reading: reads,
    /** The next way to read them. A right one stays. Returns 'wrong', 'right', 'whole', or null if there is nothing to do. */
    turn(piece) {
      if (!(piece in at) || reads(piece) === 'right') return null;
      at[piece] += 1;
      return reads(piece) !== 'right' ? 'wrong' : this.whole ? 'whole' : 'right';
    },
    /** Who wrote it? True opens the door. A wrong answer costs nothing. */
    answer(poet) {
      if (!this.whole) return false;
      open ||= poet === ANSWER;
      return poet === ANSWER;
    },
    /** What needs somebody: a computer, 'door', or null. */
    hint() { return open ? null : PIECES.find((p) => reads(p) !== 'right') ?? 'door'; },
  };
}
