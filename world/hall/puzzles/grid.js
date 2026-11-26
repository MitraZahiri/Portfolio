/**
 * ==============================================================================
 * PUZZLE · "Structure sets me free" — see the hidden grid
 * ==============================================================================
 * The ruler on the desk gives you a designer's eyes: it toggles a layout grid
 * over the whole room. Three marks only exist on that grid — find them all.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { announce, onActivate } from '../../ui.js';
import { GRID_MARKS } from '../hallArt.js';

export function mountGrid({ svg, solved, onSolved }) {
  const ruler = svg.querySelector('#ruler');
  const overlay = svg.querySelector('#grid-overlay');
  const marks = GRID_MARKS.map((m) => svg.querySelector(`#${m.id}`));
  const found = new Set(solved ? GRID_MARKS.map((m) => m.id) : []);
  const cleanups = [];
  let on = false;

  function syncMarks() {
    marks.forEach((el) => {
      const isFound = found.has(el.id);
      el.classList.toggle('is-found', isFound);
      if (on && !isFound) el.setAttribute('tabindex', '0');
      else el.removeAttribute('tabindex');
      el.setAttribute('aria-label', isFound ? 'A mark on the grid — found' : 'A hidden mark on the grid');
      if (isFound) el.setAttribute('aria-disabled', 'true');
    });
  }

  function setGrid(next) {
    on = next;
    svg.classList.toggle('is-grid-on', on);
    ruler.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) overlay.removeAttribute('aria-hidden');
    else overlay.setAttribute('aria-hidden', 'true');
    syncMarks();
  }

  cleanups.push(
    onActivate(ruler, () => {
      setGrid(!on);
      if (!on) {
        announce('The grid fades away.');
      } else if (found.size < marks.length) {
        announce(`You see the room like a designer: a grid appears, with ${marks.length - found.size} marks on it to find.`);
      } else {
        announce('The grid appears — every mark on it is found.');
      }
    })
  );

  marks.forEach((el) => {
    cleanups.push(
      onActivate(el, () => {
        if (!on || found.has(el.id)) return;
        found.add(el.id);
        syncMarks();
        if (found.size < marks.length) {
          announce(`A mark on the grid. ${marks.length - found.size} left.`);
          return;
        }
        announce('Every mark is found. The structure was there all along.');
        onSolved();
      })
    );
  });

  setGrid(false);
  return () => {
    cleanups.forEach((fn) => fn());
    svg.classList.remove('is-grid-on');
  };
}
