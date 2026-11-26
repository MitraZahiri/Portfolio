/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · CITY MAP VIEW
 * ==============================================================================
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { BUILDINGS } from '../data/mind.js';
import { renderCity } from './cityArt.js';

/**
 * @param {HTMLElement} outlet
 * @param {{ progress: ReturnType<import('../progress.js').createProgress> }} ctx
 */
export function mountCity(outlet, { progress }) {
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
    <div class="city-stage">${renderCity(BUILDINGS, stateLabel)}</div>`;
  outlet.appendChild(wrap);

  return () => wrap.remove();
}
