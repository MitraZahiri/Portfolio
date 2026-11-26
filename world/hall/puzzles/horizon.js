/**
 * ==============================================================================
 * PUZZLE · "I see lines everywhere" — align the horizon
 * ==============================================================================
 * The sea in the left and right arches is out of line with the middle one.
 * Drag each view up/down (or focus it and use ↑/↓) until the three horizons
 * become one line. Views are ARIA sliders.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { toSvgPoint, tweenState } from '../interact.js';
import { announce } from '../../ui.js';
import { HORIZON_Y } from '../hallArt.js';

const START_OFFSETS = { 'view-left': -96, 'view-right': 74 };
const LIMIT = 150;
const SNAP = 10;
const STEP = 8;

export function mountHorizon({ svg, solved, onSolved }) {
  const views = Object.keys(START_OFFSETS).map((id) => {
    const el = svg.querySelector(`#${id}`);
    return { id, el, content: el.querySelector('.view-content'), state: { dy: solved ? 0 : START_OFFSETS[id] } };
  });
  const cleanups = [];
  let done = solved;
  let drag = null;

  const sideName = (id) => (id === 'view-left' ? 'Left' : 'Right');

  function apply(view) {
    view.content.setAttribute('transform', `translate(0 ${view.state.dy.toFixed(1)})`);
    const v = Math.round(view.state.dy);
    view.el.setAttribute('aria-valuenow', String(v));
    view.el.setAttribute(
      'aria-valuetext',
      Math.abs(v) <= SNAP ? 'lined up with the middle window' : v < 0 ? `${-v} too high` : `${v} too low`
    );
  }

  function lock() {
    views.forEach((v) => {
      v.el.removeAttribute('tabindex');
      v.el.setAttribute('aria-disabled', 'true');
      v.el.classList.add('is-aligned');
    });
  }

  function flashGuide() {
    const guide = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    guide.setAttribute('x1', '340');
    guide.setAttribute('x2', '1260');
    guide.setAttribute('y1', String(HORIZON_Y));
    guide.setAttribute('y2', String(HORIZON_Y));
    guide.setAttribute('class', 'horizon-guide');
    svg.appendChild(guide);
    setTimeout(() => guide.remove(), 1800);
  }

  function check(view) {
    if (done) return;
    if (Math.abs(view.state.dy) <= SNAP && view.state.dy !== 0) {
      tweenState(view.state, { dy: 0 }, { apply: () => apply(view), duration: 0.25, ease: 'power2.out' });
      announce(`${sideName(view.id)} view lines up.`);
    }
    if (views.every((v) => Math.abs(v.state.dy) <= SNAP)) {
      done = true;
      views.forEach((v) => {
        v.state.dy = 0;
        apply(v);
      });
      lock();
      flashGuide();
      onSolved();
    }
  }

  views.forEach((view) => {
    view.el.classList.add('horizon-view');
    view.el.setAttribute('role', 'slider');
    view.el.setAttribute('aria-orientation', 'vertical');
    view.el.setAttribute('aria-label', `${sideName(view.id)} window: move the sea up or down`);
    view.el.setAttribute('aria-valuemin', String(-LIMIT));
    view.el.setAttribute('aria-valuemax', String(LIMIT));
    if (!done) view.el.setAttribute('tabindex', '0');
    apply(view);

    const down = (e) => {
      if (done || e.button !== 0) return;
      const p = toSvgPoint(svg, e.clientX, e.clientY);
      drag = { view, startY: p.y, startDy: view.state.dy, pointerId: e.pointerId };
      view.el.setPointerCapture(e.pointerId);
      view.el.classList.add('is-dragging');
    };
    const move = (e) => {
      if (!drag || drag.view !== view || e.pointerId !== drag.pointerId) return;
      const p = toSvgPoint(svg, e.clientX, e.clientY);
      view.state.dy = Math.max(-LIMIT, Math.min(LIMIT, drag.startDy + (p.y - drag.startY)));
      apply(view);
    };
    const up = (e) => {
      if (!drag || drag.view !== view) return;
      if (view.el.hasPointerCapture(e.pointerId)) view.el.releasePointerCapture(e.pointerId);
      view.el.classList.remove('is-dragging');
      drag = null;
      check(view);
    };
    const key = (e) => {
      if (done) return;
      const delta = { ArrowUp: -STEP, ArrowDown: STEP, PageUp: -STEP * 4, PageDown: STEP * 4 }[e.key];
      if (delta === undefined) return;
      e.preventDefault();
      view.state.dy = Math.max(-LIMIT, Math.min(LIMIT, view.state.dy + delta));
      apply(view);
      check(view);
    };

    view.el.addEventListener('pointerdown', down);
    view.el.addEventListener('pointermove', move);
    view.el.addEventListener('pointerup', up);
    view.el.addEventListener('pointercancel', up);
    view.el.addEventListener('keydown', key);
    cleanups.push(() => {
      view.el.removeEventListener('pointerdown', down);
      view.el.removeEventListener('pointermove', move);
      view.el.removeEventListener('pointerup', up);
      view.el.removeEventListener('pointercancel', up);
      view.el.removeEventListener('keydown', key);
    });
  });

  if (done) lock();
  return () => cleanups.forEach((fn) => fn());
}
