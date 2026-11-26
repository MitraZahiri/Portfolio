/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD
 * ==============================================================================
 * A playable, hand-drawn city of book-buildings. Every building is one part of
 * how Mitra thinks; inside, Leila/Gorogoa-style click-and-drag puzzles reveal
 * the thoughts that live there.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { createRouter } from './world/router.js';

const outlet = document.getElementById('view');
const backBtn = document.getElementById('back-btn');

function placeholderView(view) {
  const p = document.createElement('p');
  p.className = 'view-placeholder';
  p.textContent = 'The city is being drawn…';
  view.appendChild(p);
}

const router = createRouter({ city: placeholderView }, outlet, (name) => {
  if (backBtn) backBtn.hidden = name === 'city';
});

if (backBtn) backBtn.addEventListener('click', () => router.go('city'));
