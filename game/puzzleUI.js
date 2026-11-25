/**
 * ==============================================================================
 * MITRA ZAHIRI — DIGITAL MUSEUM · PUZZLE INTERFACE (HUD inventory & board)
 * ==============================================================================
 * DOM layer for the fragment hunt. Reads/writes only through the puzzle state
 * store; never touches Three.js.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import { cutPieceCanvas } from './revealArt.js';

/**
 * Fragment inventory shown in the HUD.
 * @param {{ puzzle: ReturnType<import('./puzzleState.js').createPuzzleState>,
 *           pieces: { id: string, fragment: string, title: string }[] }} options
 */
export function mountPuzzleHud({ puzzle, pieces }) {
  const root = document.getElementById('puzzle-hud');
  if (!root) return { setArtwork() {}, root: null };

  const list = root.querySelector('#puzzle-hud-slots');
  const count = root.querySelector('#puzzle-hud-count');
  const openBtn = root.querySelector('#puzzle-open-btn');
  let artwork = null;

  const items = pieces.map(() => {
    const li = document.createElement('li');
    li.className = 'puzzle-hud-slot';
    const label = document.createElement('span');
    label.className = 'sr-only';
    const art = document.createElement('span');
    art.className = 'puzzle-hud-art';
    art.setAttribute('aria-hidden', 'true');
    li.append(art, label);
    list.appendChild(li);
    return { li, label, art };
  });

  function render(event) {
    pieces.forEach((piece, index) => {
      const { li, label, art } = items[index];
      const found = puzzle.isCollected(piece.id);
      li.classList.toggle('is-found', found);
      li.classList.toggle('is-placed', puzzle.isPlaced(piece.id));
      li.title = found ? piece.fragment : 'Undiscovered fragment';
      label.textContent = found ? `${piece.fragment} — found` : 'Not yet found';

      if (found && artwork && !art.firstChild) {
        art.appendChild(cutPieceCanvas(artwork, index, 72));
      } else if (!found && art.firstChild) {
        art.replaceChildren();
      }

      if (event && event.type === 'collect' && event.id === piece.id) {
        li.classList.remove('just-found');
        // Restart the CSS pop animation on the freshly found slot
        requestAnimationFrame(() => li.classList.add('just-found'));
      }
    });

    if (count) count.textContent = `${puzzle.collectedCount} / ${puzzle.total}`;
    const complete = puzzle.isComplete();
    root.classList.toggle('is-complete', complete);
    if (openBtn) {
      openBtn.textContent = complete ? 'VIEW CANVAS' : 'ASSEMBLE';
      openBtn.classList.toggle('is-ready', puzzle.collectedCount === puzzle.total && !complete);
    }
  }

  puzzle.subscribe(render);
  render();

  return {
    root,
    render,
    setArtwork(canvas) {
      artwork = canvas;
      render();
    },
  };
}
