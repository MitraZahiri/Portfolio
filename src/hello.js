/**
 * What the computer in the basement has in its head: first the words everybody
 * starts with, in every language it knows, and then somebody's head made of them.
 * Draws on a canvas and knows nothing about three.js.
 */
export const HELLO = [
  ['python', 'print("hello, world")', 'hello, world'],
  ['javascript', 'console.log("merhaba dünya")', 'merhaba dünya'],
  ['c', 'printf("salam donya\\n");', 'salam donya'],
  ['html', '<h1>سلام دنیا</h1>', 'سلام دنیا'],
  ['sql', "SELECT 'hola mundo';", 'hola mundo'],
  ['rust', 'println!("bonjour le monde");', 'bonjour le monde'],
  ['bash', 'echo "ciao mondo"', 'ciao mondo'],
  ['blender', 'mind.location = ("everywhere")', 'こんにちは世界'],
];
const TYPE = 0.045; // seconds for one letter
const HOLD = 1.1; // seconds an answer stays before the next line
const HEAD = 9; // seconds the head is shown
const LINES = 9;
const EACH = 3.4; // seconds for every picture that is made of code
export const SHOWN = [['me', '#ffdf8a'], ['ship', '#8fd0ff'], ['face3', '#ff9d8a']];

/** Where every line begins, in seconds, and how long one round takes. */
export function schedule(lines = HELLO) {
  let at = 0;
  const starts = lines.map(([, code]) => { const from = at; at += code.length * TYPE + HOLD; return from; });
  return { starts, typed: at, dreamt: at + HEAD, round: at + HEAD + SHOWN.length * EACH };
}
const PLAN = schedule();

/** What stands on the screen after t seconds: lines of text, or how far the head has come (0 to 1). */
export function screenAt(t) {
  const now = t % PLAN.round;
  if (now >= PLAN.dreamt) return { head: 0, lines: [], since: now - PLAN.dreamt, picture: Math.floor((now - PLAN.dreamt) / EACH) };
  if (now >= PLAN.typed) return { head: Math.min(1, (now - PLAN.typed) / 2.6), lines: [], since: now - PLAN.typed };
  const lines = [];
  for (const [i, [name, code, answer]] of HELLO.entries()) {
    const past = now - PLAN.starts[i];
    if (past < 0) break;
    const n = Math.min(code.length, Math.floor(past / TYPE));
    lines.push({ name, text: code.slice(0, n), said: false });
    if (n === code.length && past > code.length * TYPE + 0.25) lines.push({ text: answer, said: true });
  }
  return { head: 0, lines: lines.slice(-LINES), since: 0 };
}

const CODE = 'hello world { mind } if (dream) build(); merhaba dünya while (alive) paint(); salam donya for (idea of night) keep(idea); ';

/** The outline of a head seen from the side: nobody's in particular; from 0 to 1. */
function outline(pen, w, h) {
  const p = (x, y) => [x * w, y * h];
  pen.beginPath();
  pen.moveTo(...p(0.36, 0.99));
  pen.bezierCurveTo(...p(0.4, 0.88), ...p(0.4, 0.82), ...p(0.36, 0.74)); // the neck
  pen.bezierCurveTo(...p(0.27, 0.62), ...p(0.25, 0.42), ...p(0.32, 0.28)); // the back of the head
  pen.bezierCurveTo(...p(0.38, 0.13), ...p(0.58, 0.1), ...p(0.66, 0.22)); // the top
  pen.bezierCurveTo(...p(0.69, 0.28), ...p(0.69, 0.36), ...p(0.69, 0.4)); // the forehead
  pen.lineTo(...p(0.735, 0.525)); // the nose
  pen.quadraticCurveTo(...p(0.735, 0.56), ...p(0.69, 0.56));
  pen.quadraticCurveTo(...p(0.725, 0.595), ...p(0.69, 0.62)); // lips
  pen.quadraticCurveTo(...p(0.715, 0.645), ...p(0.685, 0.67));
  pen.bezierCurveTo(...p(0.7, 0.76), ...p(0.64, 0.79), ...p(0.56, 0.765)); // chin and jaw
  pen.bezierCurveTo(...p(0.545, 0.85), ...p(0.57, 0.92), ...p(0.63, 0.99));
  pen.closePath();
}

const RAINBOW = ['#ff5a4a', '#ff9a3d', '#ffe04a', '#58ff9a', '#4ab8ff', '#7a6bff', '#d06bff'];

/** Draws one moment. calm: everything at once, nothing moves. show: draws one of the pictures. */
export function drawScreen(pen, w, h, t, calm = false, show = null) {
  const now = calm ? { head: 1, lines: [], since: 5 } : screenAt(t);
  pen.fillStyle = '#04120a';
  pen.fillRect(0, 0, w, h);
  pen.textBaseline = 'top';
  pen.textAlign = 'left';
  if (now.picture !== undefined) {
    show?.(pen, SHOWN[now.picture][0], 0, h * 0.03, w, h * 0.94, SHOWN[now.picture][1]);
    return;
  }
  if (!now.head) {
    const size = h / 15;
    pen.font = `600 ${size}px ui-monospace, Consolas, monospace`;
    now.lines.forEach((line, i) => {
      const y = h * 0.07 + i * size * 1.42;
      pen.fillStyle = line.said ? '#e8ffd9' : '#58ff9a';
      pen.fillText(line.said ? `  ${line.text}` : `> ${line.text}`, w * 0.06, y, w * 0.9);
      if (i === now.lines.length - 1 && !line.said) pen.fillRect(w * 0.06 + Math.min(w * 0.9, pen.measureText(`> ${line.text}`).width) + 3, y, size * 0.5, size * 0.9);
    });
    return;
  }
  outline(pen, w, h);
  pen.lineWidth = h / 65;
  pen.strokeStyle = '#8dffbd';
  pen.stroke();
  pen.fill(); // takes the inner half of the line away
  // The head: rows of code that only show inside it, and the seven colours where the thoughts are
  pen.save();
  outline(pen, w, h);
  pen.clip();
  const size = h / 27;
  pen.font = `700 ${size}px ui-monospace, Consolas, monospace`;
  const step = pen.measureText('m').width;
  const across = Math.ceil(w / step);
  const move = Math.floor(now.since * 5);
  for (let row = 0; row < 27 * now.head; row++) {
    for (let k = 0; k < across; k++) {
      const [x, y] = [k * step, row * size];
      const far = Math.hypot((x / w - 0.48) * 1.25, y / h - 0.36);
      const wave = Math.floor((far * 22 - (calm ? 0 : now.since * 2.2)) % 7 + 7) % 7;
      pen.fillStyle = far < 0.2 ? RAINBOW[wave] : '#2fae63';
      pen.fillText(CODE[(k + row * 31 + (row % 2 ? move : 0)) % CODE.length], x, y);
    }
  }
  pen.restore();
  if (now.head < 1) return;
  // The eyes are shut: this is somebody dreaming
  pen.lineCap = 'round';
  for (const [ink, wide] of [['#04120a', h / 26], ['#8dffbd', h / 80]]) {
    pen.strokeStyle = ink;
    pen.lineWidth = wide;
    pen.beginPath();
    pen.arc(0.628 * w, 0.42 * h, 0.036 * w, 0.15 * Math.PI, 0.85 * Math.PI);
    pen.stroke();
  }
}
