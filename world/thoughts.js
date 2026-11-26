/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THOUGHT CARDS & SKETCHBOOK
 * ==============================================================================
 * Native <dialog> cards (focus trap, Escape and focus return come for free).
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

const thoughtDialog = document.getElementById('thought-dialog');
const thoughtEyebrow = document.getElementById('thought-eyebrow');
const thoughtTitle = document.getElementById('thought-title');
const thoughtText = document.getElementById('thought-text');
const thoughtNote = document.getElementById('thought-note');
const sketchbookDialog = document.getElementById('sketchbook-dialog');
const sketchbookBody = document.getElementById('sketchbook-body');
const sketchbookBtn = document.getElementById('sketchbook-btn');
const sketchbookCount = document.getElementById('sketchbook-count');

/**
 * Shows one thought card and resolves when the visitor closes it.
 * @param {{ eyebrow: string, title: string, text?: string, paragraphs?: string[], note?: string }} card
 */
export function showThought({ eyebrow, title, text = '', paragraphs = null, note = '' }) {
  return new Promise((resolve) => {
    if (!thoughtDialog) {
      resolve();
      return;
    }
    thoughtEyebrow.textContent = eyebrow;
    thoughtTitle.textContent = title;
    if (paragraphs) {
      thoughtText.replaceChildren(
        ...paragraphs.flatMap((p, i) => {
          const nodes = [];
          if (i > 0) nodes.push(document.createElement('br'), document.createElement('br'));
          nodes.push(document.createTextNode(p));
          return nodes;
        })
      );
    } else {
      thoughtText.textContent = text;
    }
    thoughtNote.textContent = note;
    if (thoughtDialog.open) thoughtDialog.close();
    thoughtDialog.addEventListener('close', () => resolve(), { once: true });
    thoughtDialog.showModal();
  });
}

/**
 * @param {{ progress: object, buildings: object[], thoughts: Record<string, Record<string, {title: string, text: string}>>, order: Record<string, string[]> }} options
 */
export function mountSketchbook({ progress, buildings, thoughts, order }) {
  function renderCount() {
    if (sketchbookCount) sketchbookCount.textContent = String(progress.totalSolved());
  }

  function renderBody() {
    sketchbookBody.replaceChildren(
      ...buildings.map((b) => {
        const section = document.createElement('section');
        section.className = 'sketchbook-section';
        const h = document.createElement('h3');
        h.textContent = b.name;
        const part = document.createElement('span');
        part.className = 'sketchbook-part';
        part.textContent = b.part;
        h.appendChild(part);
        section.appendChild(h);

        if (!b.open || !order[b.id]) {
          const p = document.createElement('p');
          p.className = 'sketchbook-locked';
          p.textContent = 'This room is still being built — come back soon.';
          section.appendChild(p);
          return section;
        }

        const list = document.createElement('ul');
        list.className = 'sketchbook-list';
        order[b.id].forEach((id) => {
          const li = document.createElement('li');
          if (progress.isSolved(b.id, id)) {
            const t = document.createElement('strong');
            t.textContent = thoughts[b.id][id].title;
            const p = document.createElement('p');
            p.textContent = thoughts[b.id][id].text;
            li.append(t, p);
          } else {
            li.className = 'is-hidden';
            li.textContent = '??? — a thought still hidden in this room';
          }
          list.appendChild(li);
        });
        section.appendChild(list);
        return section;
      })
    );
  }

  function open() {
    renderBody();
    sketchbookDialog.showModal();
  }

  if (sketchbookBtn) sketchbookBtn.addEventListener('click', open);
  progress.subscribe(renderCount);
  renderCount();
  return { open };
}
