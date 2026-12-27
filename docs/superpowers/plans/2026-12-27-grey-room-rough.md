# Grey Room (rough version) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable grey room: walk, free three colours by hand, bring them to the machine, pull the lever, and watch colour spread.

**Architecture:** Pure rules (`state.js`, `motion.js`) know nothing about the page or three.js and are tested with Node. The room, visitor and dog are three.js modules driven by one loop in `game.js`. Colour is hidden by a small shader patch, so the room is built in full colour from the start.

**Tech Stack:** Three.js, JavaScript modules, Vite, Oxlint, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-27-meetravani-design.md` (sections 7 and 9)

## Global Constraints

- Desktop first. Phones get a still page with "come back on a computer" and the CV link, and never download three.js.
- Playable with the keyboard alone. `prefers-reduced-motion` replaces the wave with a fade.
- The CV link goes to `https://mitrazahiri.github.io/` and is there from the first moment.
- No text in the world: only key caps. No sound, entrance or colour mixing in this version.
- Start under 10 MB. 60 fps on Mitra's laptop; quality drops by itself when frames are slow.
- No door or window to the outside.

## Review Focus

- Window loses focus while a key is held: the visitor stops.
- Lever pulled before all three colours are in: nothing lights.
- Tab returns after a long pause: the visitor does not jump through a wall.
- Crate pushed as far as it goes: the room can still be finished.
- WebGL is missing: a readable message and the CV link, not a blank page.

---

### Task 1: Rules

**Files:** Create `package.json`, `vite.config.js`, `.oxlintrc.json`, `src/state.js`, `src/motion.js`; Test `tests/state.test.js`, `tests/motion.test.js`

**Interfaces — Produces:**
- `COLORS = ['red', 'blue', 'yellow']`
- `createState() -> { free(color), pick(color), pour() -> string[], pull() -> boolean, hint() -> string|null, has(stage, color) -> boolean, count(stage) -> number, lit }`, stages `freed`, `carried`, `poured`
- `clampDt(seconds) -> number` (max 0.05)
- `move(pos, delta, radius, boxes, bounds) -> {x, z}`; a box is `{x, z, hw, hd}`
- `pushCrate(crate, pos, dirX, radius, step) -> number` (new crate x, kept in `crate.min..crate.max`)

- [ ] Write failing tests: a colour cannot be picked before it is freed or poured twice; `pull()` is false until three are poured; `hint()` goes colour, orb, machine, lever, null; `move` never enters a box or leaves the bounds, even with a huge delta after `clampDt`; the crate moves only when pushed from its side and stops at its limits
- [ ] `npm test` fails, implement, `npm test` passes, commit

### Task 2: Room, visitor and camera

**Files:** Create `index.html`, `src/style.css`, `src/main.js`, `src/game.js`, `src/input.js`, `src/room.js`, `src/visitor.js`, `src/pofi.js`, `src/wave.js`

**Interfaces — Produces:**
- `createInput(element) -> { axis() -> {x, z}, turn() -> number, action: {down, pressed}, endFrame(), dispose() }`; clears on `blur`
- `createWave() -> { patch(material), start(reduced), update(dt), done }`
- `createRoom(wave) -> { group, solids, boxes, crate, spots, update(dt, t), dispose() }`
- `createVisitor() -> { group, update(dt, speed), setColour(0..3) }`
- `createPofi() -> { group, update(dt, t, target, lookAt) }`
- `startGame(canvas, ui) -> { dispose() }`

- [ ] Red: hold the action to turn a valve. Blue: pull a chain three times. Yellow: push a crate along its rails by walking.
- [ ] Freed colours float; touching one carries it; reaching the machine pours it in; the lever starts the wave
- [ ] Pofi follows, and after 12 seconds without progress sits by the next thing to do
- [ ] `npm run lint` and `npm run build` pass, commit

### Task 3: Prove it in the browser

- [ ] Play the whole room with the keyboard only; no console errors
- [ ] Check each Review Focus line, phone size, reduced motion, frame time and download size
- [ ] Fix what fails, commit
