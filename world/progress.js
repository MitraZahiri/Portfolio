/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · PROGRESS STORE (Single Source of Truth)
 * ==============================================================================
 * Which puzzles are solved in which building. DOM-free, persisted to
 * localStorage, observable via subscribe().
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

const STORAGE_KEY = 'mz-mind-city-v1';

export function createProgress(validPuzzles) {
  const listeners = new Set();

  function sanitize(raw) {
    const solved = {};
    Object.entries(validPuzzles).forEach(([building, ids]) => {
      const list = raw && raw.solved && Array.isArray(raw.solved[building]) ? raw.solved[building] : [];
      solved[building] = ids.filter((id) => list.includes(id));
    });
    return { solved };
  }

  function load() {
    try {
      return sanitize(JSON.parse(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      return sanitize(null);
    }
  }

  let state = load();

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Private mode or full storage: progress lives in memory for this visit
    }
  }

  function emit(event) {
    listeners.forEach((fn) => fn(event));
  }

  const api = {
    isSolved: (building, puzzle) => (state.solved[building] || []).includes(puzzle),
    solvedCount: (building) => (state.solved[building] || []).length,
    total: (building) => (validPuzzles[building] || []).length,
    isComplete: (building) => api.solvedCount(building) === api.total(building) && api.total(building) > 0,
    totalSolved: () => Object.values(state.solved).reduce((n, list) => n + list.length, 0),

    solve(building, puzzle) {
      if (!validPuzzles[building] || !validPuzzles[building].includes(puzzle)) return false;
      if (api.isSolved(building, puzzle)) return false;
      state = { solved: { ...state.solved, [building]: [...state.solved[building], puzzle] } };
      persist();
      emit({ type: 'solve', building, puzzle });
      if (api.isComplete(building)) emit({ type: 'complete', building });
      return true;
    },

    reset(building) {
      state = { solved: { ...state.solved, [building]: [] } };
      persist();
      emit({ type: 'reset', building });
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  return api;
}
