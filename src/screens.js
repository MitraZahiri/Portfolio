import { READINGS } from './oled.js';

/** The three computers in the great hall. Each holds a piece of a picture made of code; once it reads it right, it knows one small program and shows pictures. */
const INK = ['#ff5a4a', '#ff9a3d', '#ffe04a', '#58e08a', '#4ab8ff', '#7a6bff', '#d06bff'];
export const PROGRAMS = {
  python: { name: 'rainbow.py', ink: '#8fd0ff', code: ['for colour in rainbow:', '    cloth.paint(colour)', '', 'print("yours now")'], says: 'The Python program runs: seven colours, one after the other.' },
  js: { name: 'pofi.js', ink: '#ffd257', code: ['const { pofi } = heart;', '', 'await pofi.call("come!");', 'console.log(pofi.voice);'], says: 'The JavaScript program runs. It says: woof!' },
  cpp: { name: 'night.cpp', ink: '#8be39a', code: ['for (int i = 0; i < 7; i++)', '  sky.hang(new Star);', '', 'std::cout << "look up";'], says: 'The C++ program runs: look up, it hangs stars under the roof.' },
};
const TYPE = 0.05; // seconds for one letter

/** A piece of the riddle: the picture as this computer reads it now, and how. show: draws a picture into a box. */
export function drawPiece(pen, w, h, { what, name, reading, t, show }) {
  const right = reading === 'right';
  const { ink } = PROGRAMS[what];
  const size = h / 15;
  pen.fillStyle = '#07110f';
  pen.fillRect(0, 0, w, h);
  pen.font = `600 ${size}px Consolas, ui-monospace, monospace`;
  pen.textBaseline = 'top';
  pen.fillStyle = '#6f8f86';
  pen.fillText(`${name}.h  64 x 64`, w * 0.05, h * 0.04);
  pen.strokeStyle = right ? '#8be39a' : '#ff7a5c';
  pen.lineWidth = 3;
  pen.strokeRect(w * 0.05, h * 0.15, h * 0.7, h * 0.7);
  show(pen, name, w * 0.05 + 4, h * 0.15 + 4, h * 0.7 - 8, h * 0.7 - 8, right ? '#ffe4a0' : ink, reading);
  const x = w * 0.05 + h * 0.74;
  pen.fillStyle = '#6f8f86';
  pen.fillText('read as', x, h * 0.2, w * 0.95 - x);
  pen.fillStyle = right ? '#8be39a' : '#ff9a7c';
  pen.fillText(READINGS[reading].name, x, h * 0.29, w * 0.97 - x);
  pen.fillStyle = '#e8f3ec';
  if (right) pen.fillText('that is it', x, h * 0.44, w * 0.97 - x);
  else if (t % 1.4 < 0.95) pen.fillText('[ E ] other way', x, h * 0.44, w * 0.97 - x);
  pen.fillStyle = '#4d655e';
  pen.fillText('0x00, 0x3c, 0x7e, 0xff,', w * 0.05, h * 0.9, w * 0.9);
}

/** ran: seconds since E was pressed, or null while it has never run. t: seconds, for the typing. */
export function drawProgram(pen, w, h, what, t, ran) {
  const { name, ink, code } = PROGRAMS[what];
  const size = h / 13;
  pen.fillStyle = '#07110f';
  pen.fillRect(0, 0, w, h);
  pen.font = `600 ${size}px Consolas, ui-monospace, monospace`;
  pen.textBaseline = 'top';
  pen.fillStyle = '#6f8f86';
  pen.fillText(name, w * 0.05, h * 0.05);
  const all = code.join('\n').length;
  let left = ran === null ? Math.floor((t % (all * TYPE + 4)) / TYPE) : all;
  code.forEach((line, i) => {
    pen.fillStyle = ink;
    const text = line.slice(0, Math.max(0, left));
    pen.fillText(text, w * 0.05, h * 0.18 + i * size * 1.3);
    if (left >= 0 && left <= line.length && t % 0.9 < 0.5) pen.fillRect(w * 0.05 + pen.measureText(text).width + 2, h * 0.18 + i * size * 1.3, size * 0.5, size);
    left -= line.length + 1;
  });
  const y = h * 0.62;
  if (ran === null) {
    pen.fillStyle = '#e8f3ec';
    if (t % 1.4 < 0.95) pen.fillText('[ E ]  run', w * 0.05, y + size * 1.6);
    return;
  }
  if (what === 'python') {
    INK.forEach((c, i) => { pen.fillStyle = c; pen.fillRect(w * 0.05 + i * w * 0.128, y, w * 0.12 * Math.min(1, Math.max(0, ran * 4 - i)), h * 0.2); });
    pen.fillStyle = '#e8f3ec';
    if (ran > 2) pen.fillText('yours now', w * 0.05, y + h * 0.24);
  } else if (what === 'js') {
    pen.fillStyle = '#e8f3ec';
    pen.fillText(ran < 0.7 ? '...' : 'Woof!', w * 0.05, y);
    if (ran > 0.7) for (let i = 0; i < Math.min(5, ran * 3); i++) paw(pen, w * (0.12 + i * 0.18), y + h * (i % 2 ? 0.2 : 0.26), h * 0.045);
  } else {
    pen.fillStyle = '#ffeeb0';
    for (let i = 0; i < Math.min(7, ran * 4); i++) star(pen, w * (0.11 + i * 0.125), y + h * (0.06 + 0.05 * Math.sin(i * 2.1)), h * 0.05 * (1 + 0.2 * Math.sin(t * 3 + i)));
    pen.fillStyle = '#e8f3ec';
    if (ran > 2) pen.fillText('look up', w * 0.05, y + h * 0.24);
  }
}

function star(pen, x, y, r) {
  pen.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2; const q = i % 2 ? r * 0.45 : r; pen.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  pen.fill();
}
function paw(pen, x, y, r) {
  for (const [a, b, q] of [[0, 0.5, 1], [-1.1, -0.6, 0.45], [-0.4, -1.1, 0.45], [0.4, -1.1, 0.45], [1.1, -0.6, 0.45]]) { pen.beginPath(); pen.arc(x + a * r, y + b * r, r * q, 0, 7); pen.fill(); }
}
