/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · PICK & PLACE ENGINE
 * ==============================================================================
 * The Leila/Gorogoa-style "drag one picture into another" interaction, with
 * input parity:
 *   - Pointer (mouse, pen, touch): drag an item onto its target.
 *   - Click / tap / keyboard: select an item (Enter/Space), then activate a
 *     highlighted target. Escape cancels the selection.
 * Positions are in SVG viewBox units; motion honours prefers-reduced-motion.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import gsap from 'gsap';
import { reducedMotion, announce, onActivate } from '../ui.js';

const DRAG_THRESHOLD = 6; // viewBox units

/** Client (screen) coordinates → SVG viewBox coordinates. */
export function toSvgPoint(svg, clientX, clientY) {
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

/** Tween a plain {x, y, ...} state object, or jump instantly under reduced motion. */
export function tweenState(state, to, { duration = 0.5, ease = 'back.out(1.6)', apply, onComplete } = {}) {
  gsap.killTweensOf(state);
  if (reducedMotion.matches) {
    Object.assign(state, to);
    if (apply) apply();
    if (onComplete) onComplete();
    return;
  }
  gsap.to(state, { ...to, duration, ease, onUpdate: apply, onComplete });
}

/**
 * @param {{
 *   svg: SVGSVGElement,
 *   items: { id: string, el: SVGGElement, home: { x: number, y: number }, name: string }[],
 *   targets: { id: string, el: SVGGElement, x: number, y: number, name: string, accepts: (itemId: string) => boolean }[],
 *   tolerance?: number,
 *   placedScale?: number,
 *   onPlace: (itemId: string, targetId: string) => void,
 *   onMiss?: (itemId: string, targetId: string | null) => void,
 * }} options
 */
export function createPickPlace({ svg, items, targets, tolerance = 70, placedScale = 1, onPlace, onMiss }) {
  const cleanups = [];
  const state = new Map();
  let selected = null;
  let drag = null;
  let suppressClick = false;

  items.forEach((item) => {
    const s = { x: item.home.x, y: item.home.y, scale: 1, placed: false };
    state.set(item.id, s);
  });

  const apply = (item) => {
    const s = state.get(item.id);
    item.el.setAttribute('transform', `translate(${s.x} ${s.y}) scale(${s.scale})`);
  };

  function setTargetsActive(active) {
    targets.forEach((t) => {
      const filled = t.el.classList.contains('is-filled');
      const on = active && !filled;
      t.el.classList.toggle('is-target', on);
      if (on) {
        t.el.setAttribute('tabindex', '0');
        t.el.setAttribute('role', 'button');
        t.el.setAttribute('aria-label', `Place it here: ${t.name}`);
      } else {
        t.el.removeAttribute('tabindex');
      }
    });
  }

  function select(id) {
    items.forEach((item) => {
      item.el.classList.toggle('is-selected', item.id === id);
      if (!state.get(item.id).placed) item.el.setAttribute('aria-pressed', item.id === id ? 'true' : 'false');
    });
    selected = id;
    setTargetsActive(Boolean(id));
    if (id) {
      const item = items.find((i) => i.id === id);
      announce(`${item.name} picked up. Choose where it belongs, or press Escape.`);
    }
  }

  function goHome(item) {
    const s = state.get(item.id);
    tweenState(s, { x: item.home.x, y: item.home.y, scale: 1 }, { apply: () => apply(item), duration: 0.45 });
  }

  function place(item, target, { instant = false } = {}) {
    const s = state.get(item.id);
    s.placed = true;
    item.el.classList.add('is-placed');
    item.el.classList.remove('is-selected');
    item.el.removeAttribute('tabindex');
    item.el.removeAttribute('aria-pressed');
    item.el.setAttribute('aria-disabled', 'true');
    target.el.classList.add('is-filled');
    const to = { x: target.x, y: target.y, scale: placedScale };
    if (instant) {
      Object.assign(s, to);
      apply(item);
    } else {
      tweenState(s, to, { apply: () => apply(item), duration: 0.4 });
    }
    if (selected === item.id) select(null);
    else setTargetsActive(Boolean(selected));
  }

  function attempt(item, target) {
    if (target && target.accepts(item.id) && !target.el.classList.contains('is-filled')) {
      place(item, target);
      onPlace(item.id, target.id);
      return true;
    }
    goHome(item);
    if (onMiss) onMiss(item.id, target ? target.id : null);
    return false;
  }

  function nearestTarget(x, y) {
    let best = null;
    let bestD = tolerance;
    targets.forEach((t) => {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d < bestD) {
        best = t;
        bestD = d;
      }
    });
    return best;
  }

  // --- Pointer drag -------------------------------------------------------------
  function onPointerDown(e, item) {
    if (e.button !== 0 || state.get(item.id).placed) return;
    const p = toSvgPoint(svg, e.clientX, e.clientY);
    const s = state.get(item.id);
    gsap.killTweensOf(s);
    // Raise above the scene *before* capturing: re-parenting later drops the capture
    if (item.el.nextSibling) item.el.parentNode.appendChild(item.el);
    drag = { item, startX: p.x, startY: p.y, offX: p.x - s.x, offY: p.y - s.y, moved: false, pointerId: e.pointerId };
    item.el.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const p = toSvgPoint(svg, e.clientX, e.clientY);
    if (!drag.moved && Math.hypot(p.x - drag.startX, p.y - drag.startY) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.item.el.classList.add('is-dragging');
      select(null);
    }
    const s = state.get(drag.item.id);
    s.x = p.x - drag.offX;
    s.y = p.y - drag.offY;
    s.scale = 1.08;
    apply(drag.item);
    const near = nearestTarget(s.x, s.y);
    targets.forEach((t) => t.el.classList.toggle('is-hover', t === near));
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const { item, moved } = drag;
    if (item.el.hasPointerCapture(e.pointerId)) item.el.releasePointerCapture(e.pointerId);
    item.el.classList.remove('is-dragging');
    targets.forEach((t) => t.el.classList.remove('is-hover'));
    drag = null;
    if (!moved) return; // a tap: the click handler selects it
    suppressClick = true;
    setTimeout(() => {
      suppressClick = false;
    }, 0);
    const s = state.get(item.id);
    attempt(item, nearestTarget(s.x, s.y));
  }

  items.forEach((item) => {
    const down = (e) => onPointerDown(e, item);
    item.el.addEventListener('pointerdown', down);
    item.el.addEventListener('pointermove', onPointerMove);
    item.el.addEventListener('pointerup', onPointerUp);
    item.el.addEventListener('pointercancel', onPointerUp);
    cleanups.push(() => {
      item.el.removeEventListener('pointerdown', down);
      item.el.removeEventListener('pointermove', onPointerMove);
      item.el.removeEventListener('pointerup', onPointerUp);
      item.el.removeEventListener('pointercancel', onPointerUp);
      gsap.killTweensOf(state.get(item.id));
    });
    cleanups.push(
      onActivate(item.el, () => {
        if (suppressClick || state.get(item.id).placed) return;
        select(selected === item.id ? null : item.id);
      })
    );
  });

  targets.forEach((target) => {
    cleanups.push(
      onActivate(target.el, () => {
        if (suppressClick || !selected) return;
        const item = items.find((i) => i.id === selected);
        attempt(item, target);
      })
    );
  });

  const onKey = (e) => {
    if (e.key === 'Escape' && selected) {
      select(null);
      announce('Put it back down.');
    }
  };
  svg.addEventListener('keydown', onKey);
  cleanups.push(() => svg.removeEventListener('keydown', onKey));

  return {
    /** Restore a previously solved arrangement without animation. */
    placeInstantly(itemId, targetId) {
      const item = items.find((i) => i.id === itemId);
      const target = targets.find((t) => t.id === targetId);
      if (item && target) place(item, target, { instant: true });
    },
    destroy() {
      cleanups.forEach((fn) => fn());
    },
  };
}
