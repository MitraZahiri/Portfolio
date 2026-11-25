/**
 * ==============================================================================
 * MITRA ZAHIRI — DIGITAL MUSEUM · PUZZLE STATE (Single Source of Truth)
 * ==============================================================================
 * Tracks which hidden fragments the visitor has found behind the paintings and
 * which have been placed on the assembly board. Persisted to localStorage so a
 * returning visitor can continue the hunt. DOM-free; consumers subscribe.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

const STORAGE_KEY = 'mz-museum-puzzle-v1';

/**
 * @param {string[]} pieceIds Ordered piece ids; index === correct board slot.
 */
export function createPuzzleState(pieceIds) {
  const validIds = new Set(pieceIds);
  const listeners = new Set();

  const sanitize = (list) =>
    Array.isArray(list) ? [...new Set(list.filter((id) => validIds.has(id)))] : [];

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const collected = sanitize(parsed && parsed.collected);
      // A piece can only be placed once it has been collected
      const placed = sanitize(parsed && parsed.placed).filter((id) => collected.includes(id));
      return { collected, placed };
    } catch {
      return { collected: [], placed: [] };
    }
  }

  let state = load();

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage may be unavailable (private mode / quota) — progress stays in memory
    }
  }

  function emit(event) {
    listeners.forEach((fn) => fn(event, state));
  }

  return {
    total: pieceIds.length,
    pieceIds: [...pieceIds],

    isCollected: (id) => state.collected.includes(id),
    isPlaced: (id) => state.placed.includes(id),
    slotOf: (id) => pieceIds.indexOf(id),
    get collectedCount() {
      return state.collected.length;
    },
    get placedCount() {
      return state.placed.length;
    },
    isComplete: () => state.placed.length === pieceIds.length,

    collect(id) {
      if (!validIds.has(id) || state.collected.includes(id)) return false;
      state = { ...state, collected: [...state.collected, id] };
      persist();
      emit({ type: 'collect', id });
      return true;
    },

    /** Places a piece in a slot; returns true only when the slot is correct. */
    place(id, slotIndex) {
      if (!state.collected.includes(id) || state.placed.includes(id)) return false;
      if (pieceIds.indexOf(id) !== slotIndex) {
        emit({ type: 'misplace', id, slotIndex });
        return false;
      }
      state = { ...state, placed: [...state.placed, id] };
      persist();
      emit({ type: 'place', id, slotIndex });
      if (state.placed.length === pieceIds.length) emit({ type: 'complete' });
      return true;
    },

    reset() {
      state = { collected: [], placed: [] };
      persist();
      emit({ type: 'reset' });
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
