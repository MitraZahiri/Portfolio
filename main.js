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
import { createSound } from './world/audio.js';
import { announce } from './world/ui.js';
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
  onReset: () => {
    router.go('city');
    announce('Every thought is hidden again. The city is yours to explore from the start.');
  },
});

// --- Sea sounds & discovery chimes -------------------------------------------------
const sound = createSound();
const soundBtn = document.getElementById('sound-btn');

function toggleSound() {
  const on = sound.toggle();
  if (soundBtn) soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  announce(on ? 'Sea sounds on.' : 'Sea sounds off.');
  if (on) sound.phrase([0, 2, 4]);
}

if (soundBtn) soundBtn.addEventListener('click', toggleSound);
window.addEventListener('keydown', (e) => {
  if ((e.key === 'm' || e.key === 'M') && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (e.target.closest && e.target.closest('input, textarea, select, dialog')) return;
    toggleSound();
  }
});

progress.subscribe((event) => {
  if (event.type === 'solve') sound.phrase([0, 2, 4, 5]);
  if (event.type === 'complete') setTimeout(() => sound.phrase([0, 1, 2, 3, 4, 5, 4, 5]), 900);
});
