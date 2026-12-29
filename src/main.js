const $ = (id) => document.getElementById(id);

const RAINBOW = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'];
const ui = {
  action: $('action'), walkKeys: $('walk-keys'), moreKeys: $('more-keys'), status: $('status'), enter: $('enter'),
  /** A colour was found: its place in the little bow fills. */
  found(name) { $('found').children[RAINBOW.indexOf(name)].className = name; },
  /** All seven are in: the real rainbow takes over. */
  lit() { $('found').classList.add('gone'); },
  /** A door that does not open yet says so, for a moment. */
  locked() {
    const { action } = ui;
    clearTimeout(ui.waiting);
    action.dataset.note = 'Not open yet';
    ui.waiting = setTimeout(() => delete action.dataset.note, 1800);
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
  /** The bark as a picture. way: in turns, 0 is straight ahead; null hides it. */
  hear(way, far = 0) {
    $('hear').hidden = way === null;
    if (way === null) return;
    $('hear').style.setProperty('--way', `${way}turn`);
    $('hear').style.setProperty('--near', Math.max(0.6, Math.min(1, 1.2 - far / 80)));
  },
  /** The eyes shut for a moment. */
  blink(shut) { $('dark').classList.toggle('shut', shut); },
  /** While the factory is shown there is nothing to press. */
  watch(on) { for (const x of [ui.walkKeys, ui.moreKeys]) x.hidden = on; if (on) ui.action.hidden = true; },
  /** The factory can be seen now. */
  outside() {
    $('veil').classList.add('gone');
    ui.enter.hidden = false;
  },
};

function showStill(text) {
  $('world').hidden = true;
  ui.walkKeys.hidden = ui.moreKeys.hidden = $('found').hidden = true;
  ui.action.hidden = true;
  $('who').hidden = $('veil').hidden = $('enter').hidden = $('call').hidden = $('sound').hidden = $('hear').hidden = true;
  $('still').hidden = false;
  $('still-text').textContent = text;
}

/** Asked inside, in front of the room. */
function askWho() {
  const page = $('who');
  page.hidden = false;
  $('enter').hidden = $('veil').hidden = true;
  page.querySelector('h2').focus();
  return new Promise((answer) => {
    page.addEventListener('click', (e) => {
      const chosen = e.target.closest('button');
      if (!chosen || page.dataset.chosen) return;
      page.dataset.chosen = chosen.value;
      chosen.classList.add('chosen');
      page.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      $('opening').hidden = false;
      answer(chosen.value);
    });
  });
}

// A phone has no mouse at all. It never downloads the 3D part.
if (matchMedia('(any-pointer: fine)').matches) {
  try {
    const { startGame } = await import('./game.js');
    await startGame($('world'), ui, askWho);
    $('who').hidden = true;
    ui.walkKeys.hidden = ui.moreKeys.hidden = $('found').hidden = false;
    $('world').inert = false;
    $('world').focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    showStill('This browser could not draw the room. Try another one.');
  }
} else {
  showStill('Come back on a computer.');
}
