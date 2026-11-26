/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE SUNLIT HALL (view)
 * ==============================================================================
 * Mounts the hall scene, the thought HUD and little Mitra's dialogue box, and
 * wires each puzzle module to the progress store.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { BUILDINGS, HALL_PUZZLES, HALL_THOUGHTS, HALL_LINES } from '../data/mind.js';
import { renderHall } from './hallArt.js';
import { announce, onActivate } from '../ui.js';

const BUILDING_ID = 'sunlit-hall';

/** puzzleId → mount({ svg, solved, onSolved }) => cleanup. Filled per puzzle. */
const PUZZLES = {};

/**
 * @param {HTMLElement} outlet
 * @param {{ progress: object, go: (path: string) => void }} ctx
 * @param {string} buildingId
 */
export function mountHall(outlet, ctx, buildingId) {
  const building = BUILDINGS.find((b) => b.id === buildingId);
  if (!building || !building.open || buildingId !== BUILDING_ID) {
    ctx.go('city');
    return undefined;
  }
  const { progress } = ctx;

  const wrap = document.createElement('section');
  wrap.className = 'hall-view';
  wrap.setAttribute('aria-labelledby', 'hall-title');
  wrap.innerHTML = `
    <div class="hall-hud">
      <div class="hall-chip">
        <h1 id="hall-title">${building.name}</h1>
        <span>${building.part}</span>
      </div>
      <ol class="thought-dots" aria-label="Thoughts found in this room"></ol>
    </div>
    <div class="hall-scroller">${renderHall()}</div>
    <div class="hall-dialogue">
      <span class="dialogue-face" aria-hidden="true">M</span>
      <p class="dialogue-text"></p>
      <button type="button" class="sticker-btn dialogue-hint">Hint</button>
    </div>`;
  outlet.appendChild(wrap);

  const svg = wrap.querySelector('.hall-svg');
  const scroller = wrap.querySelector('.hall-scroller');
  const dots = wrap.querySelector('.thought-dots');
  const dialogueText = wrap.querySelector('.dialogue-text');
  const hintBtn = wrap.querySelector('.dialogue-hint');
  const mitra = svg.querySelector('#mitra');
  const cleanups = [];

  // Centre the scene when it is wider than the screen (phones, portrait)
  scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;

  function say(text, speak = true) {
    dialogueText.textContent = text;
    if (speak) announce(`Mitra says: ${text}`);
  }

  function renderDots() {
    dots.replaceChildren(
      ...HALL_PUZZLES.map((id) => {
        const li = document.createElement('li');
        const found = progress.isSolved(BUILDING_ID, id);
        li.className = found ? 'is-found' : '';
        li.textContent = found ? HALL_THOUGHTS[id].title : 'Not found yet';
        return li;
      })
    );
  }

  function nextHint() {
    const open = HALL_PUZZLES.find((id) => !progress.isSolved(BUILDING_ID, id));
    if (!open) return HALL_LINES.done;
    return HALL_THOUGHTS[open].hint;
  }

  const giveHint = () => say(nextHint());
  cleanups.push(onActivate(mitra, giveHint));
  hintBtn.addEventListener('click', giveHint);
  cleanups.push(() => hintBtn.removeEventListener('click', giveHint));

  // Puzzles
  Object.entries(PUZZLES).forEach(([id, mount]) => {
    const cleanup = mount({
      svg,
      solved: progress.isSolved(BUILDING_ID, id),
      onSolved: () => progress.solve(BUILDING_ID, id),
    });
    if (cleanup) cleanups.push(cleanup);
  });

  cleanups.push(progress.subscribe(renderDots));
  renderDots();
  say(progress.isComplete(BUILDING_ID) ? HALL_LINES.done : HALL_LINES.welcome, false);

  return () => {
    cleanups.forEach((fn) => fn());
    wrap.remove();
  };
}
