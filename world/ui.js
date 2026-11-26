/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · SHARED UI (toast, live region, motion)
 * ==============================================================================
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

const toastEl = document.getElementById('toast');
const announcer = document.getElementById('announcer');
let toastTimer = null;

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Polite screen-reader announcement (re-announces identical text). */
export function announce(message) {
  if (!announcer) return;
  announcer.textContent = '';
  requestAnimationFrame(() => {
    announcer.textContent = message;
  });
}

/** Visual toast; pass `speak` to also announce it. */
export function toast(message, { speak = true, ms = 3200 } = {}) {
  if (toastEl) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), ms);
  }
  if (speak) announce(message);
}

/** Restart a one-shot CSS animation class on an element. */
export function replayClass(el, cls) {
  el.classList.remove(cls);
  requestAnimationFrame(() => el.classList.add(cls));
}

/** Activate on click, Enter or Space (for role="button" SVG groups). */
export function onActivate(el, handler) {
  const click = (e) => handler(e);
  const key = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handler(e);
    }
  };
  el.addEventListener('click', click);
  el.addEventListener('keydown', key);
  return () => {
    el.removeEventListener('click', click);
    el.removeEventListener('keydown', key);
  };
}
