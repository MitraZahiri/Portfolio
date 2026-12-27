const $ = (id) => document.getElementById(id);

const ui = { action: $('action'), walkKeys: $('walk-keys'), status: $('status') };

function showStill(text) {
  $('world').hidden = true;
  ui.walkKeys.hidden = true;
  ui.action.hidden = true;
  $('still').hidden = false;
  $('still-text').textContent = text;
}

// A phone has no mouse at all. It never downloads the 3D part.
if (matchMedia('(any-pointer: fine)').matches) {
  try {
    const { startGame } = await import('./game.js');
    startGame($('world'), ui);
  } catch (error) {
    console.error(error);
    showStill('This browser could not draw the room. Try another one.');
  }
} else {
  showStill('Come back on a computer.');
}
