/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · CITY MAP VIEW
 * ==============================================================================
 * Hover/focus lifts a building and shows its card; the open building swings
 * its doors and lets you in, locked ones wobble and say "soon".
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { BUILDINGS } from '../data/mind.js';
import { renderCity } from './cityArt.js';
import { toast, replayClass, onActivate, reducedMotion } from '../ui.js';

/**
 * @param {HTMLElement} outlet
 * @param {{ progress: object, go: (path: string) => void }} ctx
 */
export function mountCity(outlet, { progress, go }) {
  const stateLabel = (id) =>
    progress.total(id) ? `${progress.solvedCount(id)} of ${progress.total(id)} thoughts found.` : '';

  const wrap = document.createElement('section');
  wrap.className = 'city-view';
  wrap.setAttribute('aria-labelledby', 'city-title');
  wrap.innerHTML = `
    <div class="city-intro">
      <h1 id="city-title" class="hand-title">A city inside my head</h1>
      <p>Every building here is one part of how I think. Start with the bright yellow one — that’s where my love for design lives.</p>
    </div>
    <div class="city-stage">
      ${renderCity(BUILDINGS, stateLabel, (id) => progress.isComplete(id))}
      <aside class="building-card" aria-hidden="true" hidden>
        <span class="building-card-part"></span>
        <strong class="building-card-name"></strong>
        <p class="building-card-blurb"></p>
        <span class="building-card-cta"></span>
      </aside>
    </div>`;
  outlet.appendChild(wrap);

  // On phones the map is wider than the screen: start centred on the city
  const stage = wrap.querySelector('.city-stage');
  stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;

  const card = wrap.querySelector('.building-card');
  const cardPart = card.querySelector('.building-card-part');
  const cardName = card.querySelector('.building-card-name');
  const cardBlurb = card.querySelector('.building-card-blurb');
  const cardCta = card.querySelector('.building-card-cta');
  const byId = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));
  const cleanups = [];
  let entering = false;
  let enterTimer = null;

  function showCard(id) {
    const b = byId[id];
    cardPart.textContent = b.part;
    cardName.textContent = b.name;
    cardBlurb.textContent = b.blurb;
    if (b.open) {
      const found = progress.solvedCount(id);
      const total = progress.total(id);
      cardCta.textContent = found === total ? `All ${total} thoughts found ✓ — visit again` : `Step inside · ${found}/${total} thoughts found`;
    } else {
      cardCta.textContent = 'Under construction';
    }
    card.classList.toggle('is-locked', !b.open);
    card.hidden = false;
  }

  function hideCard() {
    card.hidden = true;
  }

  function enter(el, id) {
    if (entering) return;
    entering = true;
    el.classList.add('is-entering');
    enterTimer = setTimeout(() => go(`building/${id}`), reducedMotion.matches ? 0 : 650);
  }

  wrap.querySelectorAll('.building').forEach((el) => {
    const id = el.dataset.id;
    const b = byId[id];
    const show = () => showCard(id);
    el.addEventListener('pointerenter', show);
    el.addEventListener('focus', show);
    el.addEventListener('pointerleave', hideCard);
    el.addEventListener('blur', hideCard);
    cleanups.push(() => {
      el.removeEventListener('pointerenter', show);
      el.removeEventListener('focus', show);
      el.removeEventListener('pointerleave', hideCard);
      el.removeEventListener('blur', hideCard);
    });

    cleanups.push(
      onActivate(el, () => {
        if (b.open) {
          enter(el, id);
        } else {
          replayClass(el, 'is-wobbling');
          toast(`${b.name} is still being built in my head — soon!`);
        }
      })
    );
  });

  return () => {
    clearTimeout(enterTimer);
    cleanups.forEach((fn) => fn());
    wrap.remove();
  };
}
