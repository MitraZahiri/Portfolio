/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · INTERACTION SYSTEM
 * ==============================================================================
 * Anything in the world you can use registers here. Three equal ways in:
 *   - Point with the mouse and click (a prompt shows what will happen).
 *   - Look at it and press E (the closest thing in front of you).
 *   - The "Nearby" panel: an always-up-to-date list of buttons for every
 *     usable thing within reach — keyboard and screen-reader friendly.
 * Also tracks the one item the visitor is carrying.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';

const FRONT_CONE = Math.cos(THREE.MathUtils.degToRad(38));

/**
 * @typedef {object} Interactable
 * @property {string} id
 * @property {THREE.Object3D[]} objects  meshes that can be clicked
 * @property {THREE.Vector3 | (() => THREE.Vector3)} at  where it is (for reach & "in front")
 * @property {() => (string | null)} label  what using it does now; null = not usable now
 * @property {() => string} [detail]  extra line in the Nearby panel
 * @property {() => void} use
 * @property {number} [reach]  metres (default 4)
 * @property {number} [rank]  place in the Nearby panel; higher goes further down (default 0)
 * @property {boolean} [listOnly]  only offered in the Nearby panel, never by E/pointing
 * @property {(p: THREE.Vector3) => boolean} [zone]  only usable while the visitor stands here (e.g. inside a room)
 */

export function createInteractions(engine, player, { prompt, list, panel }) {
  const { camera, canvas } = engine;
  /** @type {Map<string, Interactable>} */
  const items = new Map();
  const raycaster = new THREE.Raycaster();
  raycaster.far = 40;
  const pointer = new THREE.Vector2();
  let pointerFresh = false;
  let hovered = null;
  let focus = null;
  let heldLabel = null;
  let lastPrompt = null;
  let lastListKey = '';
  let listTimer = 0;
  const cleanups = [];

  const posOf = (it) => (typeof it.at === 'function' ? it.at() : it.at);
  const reach = (it) => it.reach || 4;
  const distTo = (it) => {
    const p = posOf(it);
    return Math.hypot(p.x - player.position.x, p.z - player.position.z);
  };
  // Things inside a room are not offered through its walls
  const usable = (it) => (!it.zone || it.zone(player.position)) && Boolean(it.label());

  function register(it) {
    items.set(it.id, it);
    it.objects.forEach((o) => o.traverse((n) => (n.userData.interactId = it.id)));
    lastListKey = '';
    return () => items.delete(it.id);
  }

  function activate(it) {
    if (!it || !usable(it)) return;
    it.use();
    lastListKey = ''; // labels may have changed
    lastPrompt = null; // force the prompt to re-render, even to empty
    renderList();
  }

  // --- Pointing ------------------------------------------------------------------------
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    pointerFresh = true;
  };
  const onLeave = () => {
    hovered = null;
    pointerFresh = false;
  };
  const onClick = (e) => {
    if (e.button !== 0 || player.wasDrag()) return;
    onMove(e);
    pick();
    if (hovered && distTo(hovered) <= reach(hovered)) activate(hovered);
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  cleanups.push(() => {
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('click', onClick);
  });

  const onKey = (e) => {
    if (e.code !== 'KeyE' || e.repeat || document.querySelector('dialog[open]')) return;
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    let target = hovered && distTo(hovered) <= reach(hovered) && usable(hovered) ? hovered : focus;
    if (!target) {
      // Nothing straight ahead: fall back to the nearest usable thing within reach
      target = [...items.values()]
        .filter((it) => !it.listOnly && usable(it) && distTo(it) <= reach(it))
        .sort((a, b) => distTo(a) - distTo(b))[0];
    }
    activate(target);
  };
  window.addEventListener('keydown', onKey);
  cleanups.push(() => window.removeEventListener('keydown', onKey));

  const targets = [];
  function pick() {
    targets.length = 0;
    items.forEach((it) => it.objects.forEach((o) => o.visible && targets.push(o)));
    raycaster.setFromCamera(pointer, camera);
    // Skip things that can't be used right now (e.g. the item in your hand)
    const hit = raycaster.intersectObjects(targets, true).find((h) => {
      const it = h.object.visible && items.get(h.object.userData.interactId);
      return it && usable(it);
    });
    hovered = hit ? items.get(hit.object.userData.interactId) : null;
  }

  // --- "In front of you" focus -------------------------------------------------------
  const fwd = new THREE.Vector3();
  function findFocus() {
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    fwd.normalize();
    let best = null;
    let bestScore = Infinity;
    items.forEach((it) => {
      if (it.listOnly || !usable(it)) return;
      const p = posOf(it);
      const dx = p.x - player.position.x;
      const dz = p.z - player.position.z;
      const d = Math.hypot(dx, dz);
      if (d > reach(it)) return;
      const facing = d < 0.6 ? 1 : (dx * fwd.x + dz * fwd.z) / d;
      if (facing < FRONT_CONE) return;
      const score = d * (2 - facing);
      if (score < bestScore) {
        bestScore = score;
        best = it;
      }
    });
    return best;
  }

  // --- Nearby panel ----------------------------------------------------------------------
  function renderList() {
    const near = [...items.values()]
      .filter((it) => usable(it) && distTo(it) <= Math.max(reach(it), 8))
      .sort((a, b) => (a.rank || 0) - (b.rank || 0) || distTo(a) - distTo(b))
      .slice(0, 7);
    const key = near.map((it) => `${it.id}:${it.label()}`).join('|') + `#${heldLabel || ''}`;
    if (key === lastListKey) return;
    lastListKey = key;

    const focusedId = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.action : null;
    const nodes = near.map((it) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'action-btn';
      btn.dataset.action = it.id;
      btn.textContent = it.label();
      const extra = it.detail ? it.detail() : distTo(it) > reach(it) ? 'walk a little closer' : '';
      if (extra) {
        const small = document.createElement('small');
        small.textContent = extra;
        btn.appendChild(small);
      }
      btn.addEventListener('click', () => {
        if (distTo(it) > reach(it)) player.faceTowards(posOf(it).x, posOf(it).z);
        activate(it);
      });
      li.appendChild(btn);
      return li;
    });
    if (!nodes.length) {
      const li = document.createElement('li');
      li.className = 'is-empty';
      li.textContent = 'Nothing to touch right here — keep walking.';
      nodes.push(li);
    }
    if (heldLabel) {
      const li = document.createElement('li');
      li.className = 'held-chip';
      li.textContent = `In your hands: ${heldLabel}`;
      nodes.push(li);
    }
    list.replaceChildren(...nodes);
    if (focusedId) {
      const again = list.querySelector(`[data-action="${focusedId}"]`);
      if (again) again.focus({ preventScroll: true });
      else if (panel.contains(document.activeElement) || document.activeElement === document.body) panel.focus({ preventScroll: true });
    }
  }

  // --- Per frame ------------------------------------------------------------------------------
  function update(dt) {
    if (pointerFresh) pick();
    focus = findFocus();
    const target = hovered && usable(hovered) ? hovered : focus;
    let text = '';
    let far = false;
    if (target) {
      const label = target.label();
      if (label) {
        far = distTo(target) > reach(target);
        text = far ? `${label} — walk closer` : `${hovered && target === hovered ? 'Click' : 'E'} · ${label}`;
      }
    }
    canvas.classList.toggle('is-pointing', Boolean(hovered && hovered.label() && distTo(hovered) <= reach(hovered)));
    if (text !== lastPrompt) {
      lastPrompt = text;
      prompt.textContent = text;
      prompt.hidden = !text;
      prompt.classList.toggle('is-far', far);
    }
    listTimer -= dt;
    if (listTimer <= 0) {
      listTimer = 0.25;
      renderList();
    }
  }

  return {
    register,
    update,
    use: (id) => activate(items.get(id)),
    setHeld(label) {
      heldLabel = label;
      lastListKey = '';
    },
    refresh() {
      lastListKey = '';
      lastPrompt = null;
    },
    dispose: () => cleanups.forEach((fn) => fn()),
  };
}
