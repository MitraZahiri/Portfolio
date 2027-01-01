import { thisDevice } from './device.js';
import { knob } from './stick.js';

const $ = (id) => document.getElementById(id);

/** A finger is the first thing this machine is used with. */
const TOUCH = thisDevice().touch;
document.documentElement.classList.toggle('touch', TOUCH);
if (TOUCH) {
  $('how').textContent = 'Walk with your left thumb on the left side of the screen. Drag on the right side to look around. '
    + 'A button appears beside a thing that can be used: tap it, or hold it. Run and Duck are switches. '
    + 'The seven colours of the rainbow are hidden in this room, and the machine in the middle needs them all.';
}

const RAINBOW = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'];
const ui = {
  action: $('action'), walkKeys: $('walk-keys'), moreKeys: $('more-keys'), thumbs: $('thumbs'), status: $('status'), enter: $('enter'),
  /** A colour was found: its place in the little bow fills. */
  found(name) { $('found').children[RAINBOW.indexOf(name)].className = name; },
  /** All seven are in: the real rainbow takes over. */
  lit() { $('found').classList.add('gone'); },
  /** A door that does not open yet says so, for a moment. */
  locked() {
    ui.note('Not open yet');
  },
  /** Somebody calls: time for the speakers. */
  call(sound) {
    const button = $('sound');
    $('call').hidden = button.hidden = false;
    setTimeout(() => $('call').classList.add('gone'), 9000);
    button.addEventListener('click', () => {
      sound.on = !sound.on;
      button.setAttribute('aria-pressed', sound.on);
      button.textContent = sound.on ? 'Sound on' : 'Sound off';
      $('world').focus({ preventScroll: true });
    });
  },
  /** The bag with Pofi's toys. where(toy): 'cage', 'bag', or somewhere on its way. ready: Pofi is there to play. */
  bag(where, ready) {
    const bag = $('bag');
    bag.hidden = false;
    bag.classList.toggle('ready', ready);
    for (const b of bag.querySelectorAll('button')) {
      const { toy } = b.dataset;
      b.dataset.at = ['cage', 'bag'].includes(where(toy)) ? where(toy) : 'out';
      b.disabled = !ready || where(toy) !== 'bag';
      b.setAttribute('aria-label', where(toy) === 'cage' ? `The ${toy}: not found yet` : `Throw the ${toy}`);
    }
  },
  /** pick(toy) is called for a click on it, or for the keys 1 to 4. */
  onToy(pick, signal) {
    const buttons = [...$('bag').querySelectorAll('button')];
    for (const b of buttons) b.addEventListener('click', () => { pick(b.dataset.toy); $('world').focus({ preventScroll: true }); }, { signal });
    addEventListener('keydown', (e) => {
      const b = /^(Digit|Numpad)[1-4]$/.test(e.code) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && buttons[e.code.at(-1) - 1];
      if (b && !b.disabled) pick(b.dataset.toy);
    }, { signal });
  },
  /** The palette. brush: { colour, size } is what the next stroke is drawn with. */
  easel({ brush, undo }, done, signal, shared) {
    const all = [...$('palette').querySelectorAll('button[name]')];
    const mark = () => { for (const b of all) b.setAttribute('aria-pressed', brush[b.name] === b.value); };
    for (const b of all) b.addEventListener('click', () => { brush[b.name] = b.value; mark(); $('world').focus({ preventScroll: true }); }, { signal });
    mark();
    $('undo').addEventListener('click', () => { undo(); $('world').focus({ preventScroll: true }); }, { signal });
    $('done').addEventListener('click', () => done(false), { signal });
    $('share').addEventListener('click', () => done(true), { signal });
    $('share').hidden = $('share-note').hidden = !shared;
    if (shared) $('done').textContent = 'Only for me';
    $('done').classList.toggle('strong', !shared);
    addEventListener('keydown', (e) => {
      if ($('palette').hidden) return;
      if (e.code === 'Escape') done(false);
      if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undo(); }
    }, { signal });
  },
  /** At the cloth there is only the palette. */
  paint(on) {
    $('palette').hidden = !on;
    document.body.classList.toggle('painting', on);
  },
  /** The door's question. done(poet) is called with the answer, or with null. */
  quiz(done, signal) {
    for (const b of $('quiz').querySelectorAll('button')) b.addEventListener('click', () => done(b.value || null), { signal });
    addEventListener('keydown', (e) => { if (!$('quiz').hidden && e.code === 'Escape') done(null); }, { signal });
  },
  ask(on) {
    if ($('quiz').hidden === !on) return;
    $('quiz').hidden = !on;
    document.body.classList.toggle('asking', on);
    if (on) $('quiz').querySelector('button').focus({ preventScroll: true });
  },
  get asking() { return !$('quiz').hidden || !$('puzzle').hidden; },
  /** act(id) is called for every button of a puzzle; Escape leaves it. */
  onPuzzle(act, signal) {
    $('puzzle').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act(b.dataset.id); }, { signal });
    addEventListener('keydown', (e) => { if (!$('puzzle').hidden && e.code === 'Escape') act('leave'); }, { signal });
  },
  /** The puzzle as it is now, or null: nobody is at one. */
  puzzle(view) {
    const box = $('puzzle');
    const fresh = box.hidden;
    if (!view && fresh) return;
    const had = box.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    box.hidden = !view;
    document.body.classList.toggle('asking', Boolean(view));
    if (!view) { $('puzzle-rows').replaceChildren(); return; }
    $('puzzle-title').textContent = view.title;
    for (const [id, text] of [['puzzle-news', view.news], ['puzzle-hint', view.hint]]) { $(id).textContent = text ?? ''; $(id).hidden = !text; }
    $('puzzle-rows').replaceChildren(...view.rows.map((row) => {
      const line = document.createElement('div');
      line.append(...row.map(({ id, label, say, mark, on, off, strong }) => {
        const b = document.createElement('button');
        Object.assign(b, { type: 'button', className: `word${strong ? ' strong' : ''}`, textContent: label, disabled: Boolean(off) });
        b.dataset.id = id;
        if (mark) b.dataset.mark = mark;
        if (say) b.setAttribute('aria-label', say);
        if (on !== undefined) b.setAttribute('aria-pressed', Boolean(on));
        return b;
      }));
      return line;
    }));
    if (!fresh && had === null) return; // the mouse is on the things themselves
    const free = [...box.querySelectorAll('button:enabled')];
    (free.find((b) => b.dataset.id === had) ?? free.find((b) => b.classList.contains('strong')) ?? free[0]).focus({ preventScroll: true });
  },
  /** News that everybody should see, for a moment. */
  tell(text) {
    clearTimeout(ui.telling);
    $('news').textContent = text;
    $('news').hidden = false;
    ui.telling = setTimeout(() => { $('news').hidden = true; }, 7000);
  },
  /** A few words under the E, for a moment. */
  note(text) {
    clearTimeout(ui.waiting);
    if (!text) { delete ui.action.dataset.note; return; }
    ui.action.dataset.note = text;
    ui.waiting = setTimeout(() => delete ui.action.dataset.note, 2400);
  },
  /** Where the code in the pictures comes from: only for whoever looked closely. */
  secret(on) { $('secret').hidden = !on; },
  /** The bark as a picture. way: in turns, 0 is straight ahead; null hides it. */
  hear(way, far = 0) {
    $('hear').hidden = way === null;
    if (way === null) return;
    $('hear').style.setProperty('--way', `${way}turn`);
    $('hear').style.setProperty('--near', Math.max(0.6, Math.min(1, 1.2 - far / 80)));
  },
  /** The stick is where the thumb is; without a thumb it waits in its corner. */
  stick(thumb) {
    const { style } = $('stick');
    if (thumb) $('stick').hidden = false; // also for a finger on the screen of a laptop
    $('stick').classList.toggle('held', Boolean(thumb));
    const at = thumb ? knob(thumb.dx, thumb.dy) : { x: 0, y: 0 };
    style.setProperty('--x', `${at.x}px`);
    style.setProperty('--y', `${at.y}px`);
    style.left = thumb ? `${thumb.x}px` : '';
    style.top = thumb ? `${thumb.y}px` : '';
  },
  /** Run and Duck are switches, so the thumb is free to look around. flip(name) returns whether it is on now. */
  onThumbs(flip, signal) {
    for (const b of ui.thumbs.querySelectorAll('button')) b.addEventListener('click', () => b.setAttribute('aria-pressed', flip(b.value)), { signal });
  },
  /** The eyes shut for a moment. */
  blink(shut) { $('dark').classList.toggle('shut', shut); },
  /** While the factory is shown there is nothing to press. */
  watch(on) { for (const x of TOUCH ? [ui.thumbs, $('stick')] : [ui.walkKeys, ui.moreKeys]) x.hidden = on; if (on) ui.action.hidden = true; },
  /** The picture is gone, and does not come back by itself. */
  lost() {
    showStill(TOUCH ? 'Your phone needed its memory for something else. On a computer this does not happen.' : 'The picture is gone.');
    $('again').hidden = false;
  },
  /** The factory can be seen now. */
  outside() {
    $('better').hidden = !TOUCH;
    if (TOUCH) addEventListener('pointerup', (e) => { if (!e.target.closest?.('a, #full')) sideways(); }, { once: true });
    $('veil').classList.add('gone');
    ui.enter.hidden = false;
  },
};

function showStill(text) {
  $('world').hidden = true;
  ui.walkKeys.hidden = ui.moreKeys.hidden = ui.thumbs.hidden = $('stick').hidden = $('found').hidden = true;
  ui.action.hidden = true;
  $('better').hidden = $('news').hidden = $('veil').hidden = $('enter').hidden = $('call').hidden = $('sound').hidden = $('hear').hidden = $('bag').hidden = $('palette').hidden = $('quiz').hidden = $('puzzle').hidden = $('secret').hidden = true;
  $('still').hidden = false;
  $('still-text').textContent = text;
}

/**
 * A phone is better held sideways and without the bars of the browser. Android does both, once it is asked from a touch.
 * An iPhone does not let a page do that: there only a page opened from the home screen has no bars.
 */
const CAN_FILL = Boolean(document.documentElement.requestFullscreen && screen.orientation?.lock);
const filled = () => Boolean(document.fullscreenElement) || navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
async function sideways() {
  if (!CAN_FILL) return;
  try {
    if (!filled()) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock('landscape');
  } catch { /* it works with the bars, and upright, as well */ }
}
if (TOUCH) {
  const offer = () => { $('full').hidden = filled(); };
  const tip = (on) => { $('tip').hidden = !on; if (on) $('tip-done').focus(); };
  offer();
  document.addEventListener('fullscreenchange', offer);
  $('full').addEventListener('click', () => (CAN_FILL ? sideways() : tip($('tip').hidden)));
  $('tip-done').addEventListener('click', () => tip(false));
}

$('again').addEventListener('click', () => location.reload());

try {
  const { startGame } = await import('./game.js');
  await startGame($('world'), ui);
  $('enter').hidden = $('veil').hidden = $('better').hidden = true;
  $('found').hidden = false;
  ui.watch(false);
  $('world').inert = false;
  $('world').focus({ preventScroll: true });
} catch (error) {
  console.error(error);
  showStill(TOUCH ? 'This phone could not draw the factory. Come back on a computer.' : 'This browser could not draw the room. Try another one.');
}
