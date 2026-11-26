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
import { createProgress } from './world/progress.js';
import { BUILDINGS, HALL_PUZZLES, HALL_THOUGHTS } from './world/data/mind.js';
import { mountSketchbook } from './world/thoughts.js';
import { mountCity } from './world/city/cityView.js';
import { mountHall } from './world/hall/hallView.js';

const outlet = document.getElementById('view');
const backBtn = document.getElementById('back-btn');

const progress = createProgress({ 'sunlit-hall': HALL_PUZZLES });
const ctx = {
  progress,
  go: (path) => router.go(path),
};

const router = createRouter(
  {
    city: (view) => mountCity(view, ctx),
    building: (view, id) => mountHall(view, ctx, id),
  },
  outlet,
  (name) => {
    document.body.dataset.view = name;
    if (backBtn) backBtn.hidden = name === 'city';
  }
);

if (backBtn) backBtn.addEventListener('click', () => router.go('city'));

mountSketchbook({
  progress,
  buildings: BUILDINGS,
  thoughts: { 'sunlit-hall': HALL_THOUGHTS },
  order: { 'sunlit-hall': HALL_PUZZLES },
});
