/**
 * ==============================================================================
 * MITRA ZAHIRI — DIGITAL MUSEUM · PUZZLE ASSEMBLY BOARD (Modal Dialog)
 * ==============================================================================
 * The visitor rebuilds the curator's hidden canvas from the fragments found
 * behind the paintings.
 *
 * Input parity (WCAG 2.2 AA):
 * - Pointer: drag a fragment onto a slot (mouse, pen & touch via Pointer Events).
 * - Click / tap / keyboard: select a fragment (Enter/Space), then a slot.
 * - Escape deselects, then closes. Focus is trapped and returned to the opener.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { cutPieceCanvas, cutCellCanvas } from './revealArt.js';

const TRAY_ORDER = [3, 0, 5, 1, 4, 2]; // Fragments are never offered in solution order
const DRAG_THRESHOLD = 6;

/**
 * @param {{ puzzle: object,
 *           pieces: { id: string, fragment: string, title: string }[],
 *           artworkReady: Promise<HTMLCanvasElement>,
 *           announce: (msg: string) => void,
 *           onPlace?: (index: number) => void,
 *           onReset?: () => void }} options
 */
export function mountPuzzleBoard({ puzzle, pieces, artworkReady, announce, onPlace, onReset }) {
  const root = document.getElementById('puzzle-board');
  if (!root) return { open() {}, close() {}, isOpen: () => false };

  const panel = root.querySelector('.puzzle-board-panel');
  const grid = root.querySelector('#puzzle-grid');
  const tray = root.querySelector('#puzzle-tray');
  const trayWrap = root.querySelector('.puzzle-tray-wrap');
  const hint = root.querySelector('#puzzle-board-hint');
  const completePanel = root.querySelector('#puzzle-complete');
  const closeBtn = root.querySelector('#puzzle-close-btn');
  const resetBtn = root.querySelector('#puzzle-reset-btn');
  const backdrop = root.querySelector('.puzzle-board-backdrop');

  let artwork = null;
  let open = false;
  let opener = null;
  let selectedId = null;
  let drag = null;
  let suppressClick = false;
  let resetArmed = false;
  let resetTimer = null;

  const pieceIndex = (id) => pieces.findIndex((p) => p.id === id);

  // --- Board slots ------------------------------------------------------------
  const slots = pieces.map((_, index) => {
    const slot = document.createElement('button');
    slot.type = 'button';
    slot.className = 'puzzle-slot';
    slot.dataset.slot = String(index);
    slot.addEventListener('click', () => {
      if (suppressClick) return; // Click synthesised by the end of a drag
      if (selectedId) tryPlace(selectedId, index);
    });
    slot.addEventListener('animationend', () => slot.classList.remove('is-wrong'));
    grid.appendChild(slot);
    return slot;
  });

  // --- Tray fragments ---------------------------------------------------------
  const trayButtons = new Map();
  TRAY_ORDER.filter((i) => i < pieces.length).forEach((index) => {
    const piece = pieces[index];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'puzzle-piece';
    btn.dataset.piece = piece.id;
    btn.addEventListener('pointerdown', (e) => startDrag(e, piece.id, btn));
    btn.addEventListener('click', () => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      select(selectedId === piece.id ? null : piece.id);
    });
    tray.appendChild(btn);
    trayButtons.set(piece.id, btn);
  });

  function select(id) {
    selectedId = id;
    if (id) announce(`${pieces[pieceIndex(id)].fragment} selected. Choose a slot on the board.`);
    render();
  }

  function tryPlace(id, slotIndex) {
    const piece = pieces[pieceIndex(id)];
    if (puzzle.place(id, slotIndex)) {
      selectedId = null;
      if (onPlace) onPlace(slotIndex);
      announce(
        puzzle.isComplete()
          ? 'The final fragment clicks into place. The hidden canvas is complete.'
          : `${piece.fragment} fits. ${puzzle.placedCount} of ${puzzle.total} placed.`
      );
      render();
      focusNext();
    } else {
      const slot = slots[slotIndex];
      slot.classList.remove('is-wrong');
      requestAnimationFrame(() => slot.classList.add('is-wrong'));
      announce(`${piece.fragment} does not belong in slot ${slotIndex + 1}. Try another place.`);
    }
  }

  function focusNext() {
    if (!open) return;
    if (puzzle.isComplete()) {
      const cta = completePanel.querySelector('a[href], button');
      (cta || closeBtn).focus();
      return;
    }
    const nextBtn = [...trayButtons.values()].find((b) => !b.disabled && !b.hidden);
    (nextBtn || closeBtn).focus();
  }

  // --- Pointer drag & drop ----------------------------------------------------
  function startDrag(e, id, btn) {
    if (e.button !== 0 || btn.disabled) return;
    drag = { id, btn, startX: e.clientX, startY: e.clientY, ghost: null, pointerId: e.pointerId };
    btn.setPointerCapture(e.pointerId);
    btn.addEventListener('pointermove', onDragMove);
    btn.addEventListener('pointerup', endDrag);
    btn.addEventListener('pointercancel', cancelDrag);
  }

  function onDragMove(e) {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < DRAG_THRESHOLD) return;
      const rect = drag.btn.getBoundingClientRect();
      const ghost = document.createElement('div');
      ghost.className = 'puzzle-piece-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.width = `${rect.width}px`;
      ghost.style.height = `${rect.height}px`;
      const src = drag.btn.querySelector('canvas');
      if (src) {
        const copy = document.createElement('canvas');
        copy.width = src.width;
        copy.height = src.height;
        copy.getContext('2d').drawImage(src, 0, 0);
        ghost.appendChild(copy);
      }
      drag.offsetX = drag.startX - rect.left;
      drag.offsetY = drag.startY - rect.top;
      document.body.appendChild(ghost);
      drag.ghost = ghost;
      drag.btn.classList.add('is-dragging');
      selectedId = drag.id;
      render();
    }

    drag.ghost.style.transform = `translate3d(${e.clientX - drag.offsetX}px, ${e.clientY - drag.offsetY}px, 0)`;
    const over = document.elementFromPoint(e.clientX, e.clientY);
    const overSlot = over && over.closest('.puzzle-slot');
    slots.forEach((s) => s.classList.toggle('is-hover', s === overSlot));
  }

  function teardownDrag() {
    if (!drag) return;
    const { btn, pointerId, ghost } = drag;
    btn.removeEventListener('pointermove', onDragMove);
    btn.removeEventListener('pointerup', endDrag);
    btn.removeEventListener('pointercancel', cancelDrag);
    if (btn.hasPointerCapture(pointerId)) btn.releasePointerCapture(pointerId);
    btn.classList.remove('is-dragging');
    if (ghost) ghost.remove();
    slots.forEach((s) => s.classList.remove('is-hover'));
    drag = null;
  }

  function endDrag(e) {
    if (!drag) return;
    const wasDragging = Boolean(drag.ghost);
    const id = drag.id;
    teardownDrag();
    if (!wasDragging) return; // A plain click is handled by the click listener
    suppressClick = true;
    setTimeout(() => {
      suppressClick = false;
    }, 0);
    const over = document.elementFromPoint(e.clientX, e.clientY);
    const slot = over && over.closest('.puzzle-slot');
    if (slot && grid.contains(slot)) tryPlace(id, Number(slot.dataset.slot));
    else render();
  }

  function cancelDrag() {
    teardownDrag();
    render();
  }

  // --- Rendering --------------------------------------------------------------
  function render() {
    const complete = puzzle.isComplete();

    slots.forEach((slot, index) => {
      const piece = pieces[index];
      const placed = puzzle.isPlaced(piece.id);
      slot.classList.toggle('is-filled', placed);
      slot.classList.toggle('is-target', Boolean(selectedId) && !placed);
      slot.setAttribute('aria-label', placed ? `Slot ${index + 1}: ${piece.fragment}` : `Slot ${index + 1}, empty`);
      slot.setAttribute('aria-disabled', placed ? 'true' : 'false');
      if (placed && artwork && !slot.firstChild) slot.appendChild(cutCellCanvas(artwork, index, 200));
      if (!placed && slot.firstChild) slot.replaceChildren();
    });

    trayButtons.forEach((btn, id) => {
      const index = pieceIndex(id);
      const piece = pieces[index];
      const collected = puzzle.isCollected(id);
      btn.hidden = puzzle.isPlaced(id);
      btn.disabled = !collected;
      btn.classList.toggle('is-locked', !collected);
      btn.classList.toggle('is-selected', selectedId === id);
      btn.setAttribute('aria-pressed', selectedId === id ? 'true' : 'false');
      btn.setAttribute(
        'aria-label',
        collected ? `Fragment: ${piece.fragment}` : `Locked fragment, hidden behind ${piece.title}`
      );
      btn.title = collected ? piece.fragment : `Hidden behind ${piece.title}`;

      if (collected && artwork && !btn.querySelector('canvas')) {
        btn.replaceChildren(cutPieceCanvas(artwork, index, 150));
      } else if (!collected && !btn.querySelector('.puzzle-piece-lock')) {
        const lock = document.createElement('span');
        lock.className = 'puzzle-piece-lock';
        lock.setAttribute('aria-hidden', 'true');
        lock.textContent = '?';
        const where = document.createElement('span');
        where.className = 'puzzle-piece-where';
        where.setAttribute('aria-hidden', 'true');
        where.textContent = piece.title;
        btn.replaceChildren(lock, where);
      }
    });

    const remaining = puzzle.total - puzzle.collectedCount;
    if (hint) {
      if (complete) hint.textContent = 'The hidden canvas is whole again.';
      else if (remaining > 0)
        hint.textContent = `Drag a fragment onto its place, or select it and then choose a slot. ${remaining} fragment${
          remaining === 1 ? ' is' : 's are'
        } still hidden behind the paintings.`;
      else hint.textContent = 'All fragments found. Drag each onto its place, or select it and then choose a slot.';
    }

    grid.classList.toggle('is-complete', complete);
    panel.classList.toggle('is-complete', complete);
    trayWrap.hidden = complete;
    completePanel.hidden = !complete;
  }

  // --- Dialog lifecycle & focus trap -------------------------------------------
  function focusables() {
    return [...panel.querySelectorAll('button:not([disabled]), a[href]')].filter(
      (el) => !el.closest('[hidden]') && el.offsetParent !== null
    );
  }

  function onKeydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (selectedId) select(null);
      else close();
    } else if (e.key === 'Tab') {
      const items = focusables();
      if (items.length) {
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    // Keep museum shortcuts (Space, arrows, M, E) from firing behind the dialog
    e.stopPropagation();
  }

  async function openBoard() {
    if (open) return;
    opener = document.activeElement;
    if (!artwork) artwork = await artworkReady;
    open = true;
    root.hidden = false;
    document.body.classList.add('puzzle-open');
    render();
    focusNext();
  }

  function close() {
    if (!open) return;
    open = false;
    selectedId = null;
    teardownDrag();
    disarmReset();
    root.hidden = true;
    document.body.classList.remove('puzzle-open');
    if (opener && typeof opener.focus === 'function') opener.focus();
  }

  function disarmReset() {
    resetArmed = false;
    clearTimeout(resetTimer);
    if (resetBtn) resetBtn.textContent = 'Start the hunt again';
  }

  root.addEventListener('keydown', onKeydown);
  closeBtn.addEventListener('click', close);
  if (backdrop) backdrop.addEventListener('click', close);
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = 'Click again to hide every fragment';
        resetTimer = setTimeout(disarmReset, 3500);
        return;
      }
      disarmReset();
      puzzle.reset();
      if (onReset) onReset();
      announce('The fragments have been hidden behind the paintings again.');
      close();
    });
  }

  puzzle.subscribe((event) => {
    if (event.type === 'reset') {
      slots.forEach((s) => s.replaceChildren());
      trayButtons.forEach((b) => b.replaceChildren());
    }
    if (open) render();
  });
  artworkReady.then((canvas) => {
    artwork = canvas;
    if (open) render();
  });

  return { open: openBoard, close, isOpen: () => open };
}
