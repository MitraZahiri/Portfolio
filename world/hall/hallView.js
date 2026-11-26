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

import { BUILDINGS, HALL_PUZZLES, HALL_THOUGHTS, HALL_LINES, HALL_MANIFESTO } from '../data/mind.js';
import { renderHall } from './hallArt.js';
import { announce, onActivate, reducedMotion } from '../ui.js';
import { showThought } from '../thoughts.js';
import { mountHorizon } from './puzzles/horizon.js';
import { mountGlass } from './puzzles/glass.js';
import { mountFrame } from './puzzles/frame.js';
import { mountGrid } from './puzzles/grid.js';

const BUILDING_ID = 'sunlit-hall';

/** puzzleId → mount({ svg, solved, onSolved }) => cleanup. */
const PUZZLES = {
  horizon: mountHorizon,
  glass: mountGlass,
  frame: mountFrame,
  grid: mountGrid,
};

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
    <p class="swipe-hint" aria-hidden="true" hidden>← swipe to look around →</p>
    <div class="hall-dialogue">
      <button type="button" class="dialogue-face" aria-expanded="true" aria-controls="dialogue-text" title="Hide or show what Mitra says">
        <span aria-hidden="true">M</span><span class="sr-only">Mitra’s speech bubble</span>
      </button>
      <p class="dialogue-text" id="dialogue-text"></p>
      <button type="button" class="sticker-btn dialogue-hint">Hint</button>
    </div>`;
  outlet.appendChild(wrap);

  const cleanups = [];
  const svg = wrap.querySelector('.hall-svg');
  const scroller = wrap.querySelector('.hall-scroller');
  const dots = wrap.querySelector('.thought-dots');
  const dialogueText = wrap.querySelector('.dialogue-text');
  const hintBtn = wrap.querySelector('.dialogue-hint');
  const mitra = svg.querySelector('#mitra');

  // Centre the scene when it is wider than the screen (phones, portrait)
  scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  const swipeHint = wrap.querySelector('.swipe-hint');
  if (scroller.scrollWidth > scroller.clientWidth + 40) {
    swipeHint.hidden = false;
    const hideHint = () => {
      swipeHint.hidden = true;
      scroller.removeEventListener('scroll', hideHint);
    };
    // Listen only after the programmatic centring scroll has fired
    const armTimer = setTimeout(() => scroller.addEventListener('scroll', hideHint, { passive: true }), 400);
    cleanups.push(() => {
      clearTimeout(armTimer);
      scroller.removeEventListener('scroll', hideHint);
    });
  }

  // The speech bubble folds away so it never hides the room on small screens
  const dialogue = wrap.querySelector('.hall-dialogue');
  const faceBtn = wrap.querySelector('.dialogue-face');
  const toggleDialogue = () => {
    const open = faceBtn.getAttribute('aria-expanded') !== 'true';
    faceBtn.setAttribute('aria-expanded', String(open));
    dialogue.classList.toggle('is-collapsed', !open);
  };
  faceBtn.addEventListener('click', toggleDialogue);
  cleanups.push(() => faceBtn.removeEventListener('click', toggleDialogue));

  function say(text, speak = true) {
    dialogueText.textContent = text;
    if (dialogue.classList.contains('is-collapsed')) toggleDialogue();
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

  // A solved puzzle reveals its thought once its little animation has played
  let revealTimer = null;
  async function revealThought(id) {
    const index = HALL_PUZZLES.indexOf(id) + 1;
    const t = HALL_THOUGHTS[id];
    announce(`You found a thought: ${t.title}.`);
    await showThought({ eyebrow: `THOUGHT ${index} OF ${HALL_PUZZLES.length}`, title: t.title, text: t.text, note: t.note });
    if (!wrap.isConnected) return;
    if (progress.isComplete(BUILDING_ID)) {
      say(HALL_LINES.done);
      await showThought({
        eyebrow: 'THE SUNLIT HALL · COMPLETE',
        title: HALL_MANIFESTO.title,
        paragraphs: HALL_MANIFESTO.paragraphs,
        note: `— ${HALL_MANIFESTO.signoff}. ${HALL_MANIFESTO.next}`,
      });
    } else {
      say(HALL_LINES.progress(progress.solvedCount(BUILDING_ID), progress.total(BUILDING_ID)));
    }
  }
  cleanups.push(
    progress.subscribe((event) => {
      renderDots();
      if (event.type === 'solve' && event.building === BUILDING_ID) {
        clearTimeout(revealTimer);
        revealTimer = setTimeout(() => revealThought(event.puzzle), reducedMotion.matches ? 0 : 1100);
      }
    })
  );
  cleanups.push(() => clearTimeout(revealTimer));
  renderDots();
  say(progress.isComplete(BUILDING_ID) ? HALL_LINES.done : HALL_LINES.welcome, false);

  return () => {
    cleanups.forEach((fn) => fn());
    wrap.remove();
  };
}
