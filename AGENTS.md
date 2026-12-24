# AGENTS.md — Autonomous Engineering Constitution

> **Project:** Mitra Zahiri — A City Inside My Head (playable, hand-drawn portfolio)  
> **Architecture Harness:** ECC (Everything Claude Code) adapted for Gemini Antigravity & Agent OS  
> **Tech Stack:** Vite, Vanilla ES6+ JavaScript, Three.js (WebGL), GSAP, Web Audio API, Modern CSS, Oxlint  
> **Version:** 2.0.0  

---

## 1. Executive Overview & Mission

This repository contains **A City Inside My Head**, the playable portfolio of **Mitra Zahiri**: a tower built from her own giant head, drawn like a pen-and-ink illustration on mint paper (three.js). Visitors climb one yellow staircase around it; each of the eight landings uncovers one part of Mitra, and doors on the landings open into rooms with Leila/Gorogoa-inspired puzzles. The rooms live in a small town that is only visible from inside them. All visitor-facing words live in `world/data/mind.js`. Every interaction must stay reachable through the Nearby panel for keyboard and screen-reader users.

All AI agents operating within this repository must adhere to the **ECC Autonomous Protocol**:
1. **Plan Before Execution**: Analyze impact before touching files.
2. **Deterministic Architecture**: Code must be modular, strongly scoped, and self-documenting.
3. **Zero Compromise on A11y & Performance**: WebGL visual grandeur must never sacrifice accessibility or responsiveness.
4. **Clean Resource Lifecycle**: Zero memory leaks in Three.js and DOM listeners.

---

## 2. Core Engineering Principles (The Non-Negotiables)

### ♿ A. Accessibility (A11y & WCAG 2.2 AA)
- **Keyboard Operability**: Every interactive element (audio toggle, dossier cards, modal close buttons, progress track, auto-tour) must be 100% operable via keyboard (`Tab`, `Enter`, `Space`, `Escape`, `ArrowUp/Down`).
- **Semantic DOM Structure**: Use semantic HTML5 (`<header>`, `<main>`, `<aside>`, `<nav>`, `<article>`, `<button>`). Never use clickable `<div>` without `role="button"` and `tabindex="0"`.
- **Screen Reader Announcements**: Use `aria-live="polite"` regions to announce exhibit transitions and camera focal changes to assistive tech.
- **Focus Management**: Trap focus within the curatorial dossier modal when open; return focus to trigger when closed (`Escape` key support mandatory).
- **Reduced Motion Support**: Honor `prefers-reduced-motion: reduce` by disabling aggressive camera swoops, easing animations, and providing instant transitions.

### 📱 B. Responsive & Adaptive Architecture
- **Fluid Breakpoints**: Ensure flawless rendering across Mobile (< 768px), Tablet (768px - 1024px), Desktop (1024px - 1440px), and Ultra-wide (> 1440px).
- **Dynamic WebGL Resizing**: Maintain correct aspect ratio and update camera projection matrices on resize:
  ```javascript
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap at 2 for GPU thermals
  ```
- **Touch & Gesture Parity**: Provide touch-friendly drag rails, inertia touch swipes, and minimum 44x44px tap targets for mobile visitors.
- **HUD Safe Areas**: Respect mobile safe areas (`env(safe-area-inset-*)`) for notched devices.

### ⚡ C. Clean DOM & State Management
- **Event Delegation & Passive Listeners**: Use passive event listeners (`{ passive: true }`) for `wheel`, `touchstart`, and `touchmove` to prevent thread jank.
- **Single Source of Truth (SSOT)**: Decouple state (e.g., current exhibit index, camera rail position, audio active state) from the DOM.
- **Safe Element Querying**: Never assume elements exist without defensive checks. Cache DOM lookups outside of render loops.
- **Zero Memory Leaks**: When removing DOM elements or unmounting scenes:
  - Dispose all Three.js geometries, materials, and textures (`geometry.dispose()`, `material.dispose()`).
  - Detach all event listeners and kill active GSAP tweens (`gsap.killTweensOf(...)`).

### 🎨 D. High-Performance CSS & Aesthetics
- **Hardware Acceleration**: Use `transform: translate3d()` and `opacity` for animations. Avoid animating layout properties (`top`, `left`, `width`, `height`, `margin`).
- **Design Token System**: Strictly use defined CSS custom properties in `style.css` (`--bg-void`, `--gold-primary`, `--text-primary`, `--font-serif`, etc.).
- **Frame Budget Guardrail**: Maintain consistent 60 FPS (or 120 FPS on high-refresh displays). Keep JavaScript execution per frame under 10ms.
- **Backdrop Filters & Glassmorphism**: Use performant `backdrop-filter: blur(...)` with fallback for unsupported browsers.

---

## 3. Specialized Agent Roles & Responsibility Matrix

When autonomous agents process user requests or subtasks, they adopt these primary personas:

| Agent Role | Scope & Domain | Primary Mandate |
| :--- | :--- | :--- |
| **`orchestrator`** | Overall repository governance | Validates plan against ECC rules, coordinates multi-file modifications, and reviews final diffs. |
| **`dom-architect`** | HTML5, UI Components & Events | Enforces clean DOM separation, event delegation, semantic structure, and memory cleanup. |
| **`threejs-specialist`** | WebGL, Three.js, Shaders & 3D | Oversees 3D scene graphs, lighting, materials, camera rails, GLTF loaders, and GPU memory lifecycle. |
| **`a11y-auditor`** | WCAG 2.2 AA & UX Inclusive | Verifies ARIA roles, contrast ratios, roving focus, keyboard shortcuts, and screen-reader friendliness. |
| **`css-perf-stylist`** | CSS Architecture & Motion | Maintains design token integrity, mobile responsiveness, GPU composite layers, and GSAP sync. |
| **`qa-verifier`** | Testing, Linting & Build Gate | Runs `oxlint`, validates `npm run build`, and verifies zero console warnings/errors. |

---

## 4. Verification Loops & Quality Gates

Before declaring any task or implementation complete, the agent **MUST** pass through these sequential verification gates:

```
[Edit Applied] 
      ↓
[Gate 1: Static Code Health] -> Run `npm run lint` (Oxlint) — 0 errors allowed.
      ↓
[Gate 2: Build Integrity]    -> Run `npm run build` (Vite) — Zero bundle compilation errors.
      ↓
[Gate 3: Runtime & Leaks]     -> Verify WebGL dispose methods & event listener removal.
      ↓
[Gate 4: A11y & Responsiveness] -> Check keyboard navigation, contrast, and mobile layout.
      ↓
[Gate 5: Diff Verification]   -> Confirm only intended changes were touched (Git cleanliness).
```

### Quick Commands Reference
- **Development Server:** `npm run dev`
- **Linting & Code Analysis:** `npm run lint`
- **Production Build:** `npm run build`
- **Preview Bundle:** `npm run preview`

---

## 5. File System & Architecture Layout

```
portfolio/
├── AGENTS.md                  # This file: Project Constitution & ECC rules
├── rules/                     # Modular ECC Architectural Rules
│   ├── common/                # Shared engineering standards (git, coding-style, security)
│   ├── javascript/            # DOM manipulation, state, Three.js & memory rules
│   └── css/                   # Design tokens, responsive design, and animation rules
├── .agents/
│   └── skills/                # Agent Skills for autonomous problem solving
│       ├── responsive-design-workflow/
│       ├── accessibility-check-loop/
│       └── vanilla-js-component-generation/
├── index.html                 # Main entry HTML document (Semantic structure & HUD)
├── main.js                    # Wires the 3D world, player, interactions and hall game
├── world/                     # DOM-side shared modules
│   ├── data/mind.js           # ✎ Every visitor-facing word (edit here only)
│   ├── progress.js            # DOM-free SSOT of solved puzzles (localStorage)
│   ├── portrait.js · climb.js # Mitra drawn in ink · the portrait card that fills in
│   ├── thoughts.js · ui.js    # Thought cards & sketchbook · toast/announcer/motion
│   └── audio.js               # Generative sea + chimes (Web Audio)
├── world3d/                   # The tower and its rooms (three.js)
│   ├── engine.js              # Renderer, camera, loop, full GPU disposal
│   ├── environment.js         # Mint paper void, sun & shadows (engine.js holds the ink pass)
│   ├── island.js              # The island under the town
│   ├── tower.js               # Heads, stairs, landings, doors and the path up
│   ├── face.js · headHouses.js # Mitra's Blender head (public/mitra, made by tools/head) · palette, cut-away rooms, furniture
│   ├── streams.js             # Water, pipe frames, cubes
│   ├── people.js              # Life-size jointed people & walk cycle
│   ├── layout.js              # Town plan, footprints, colliders
│   ├── town.js · books.js     # Streets & coast · book-buildings
│   ├── player.js              # Third-person walking, V for first person (scroll/WASD/drag/touch)
│   ├── interact.js            # Point / E / Nearby-list interaction system
│   ├── hall.js · workshop.js  # The Sunlit Hall · the Night Workshop (walk-in book)
│   ├── studio.js              # The Noise Studio: Photoshop & graphics (walk-in book)
│   ├── paperHouse.js          # The Paper House: posters & type (walk-in book)
│   ├── rooms.js               # One controller for every open room: Mitra, hands, thoughts
│   ├── dreamStair.js          # Staircase of books at sea, grows with hall progress
│   └── puzzles/               # horizon · glass · frame · grid · bug · circuit · sort · layers · tone · stamp · kern · anchors · ink
├── style.css                  # Master CSS stylesheet & design tokens (sticker/ink palette)
├── vite.config.js             # Vite bundler configuration
└── package.json               # Dependencies & build scripts
```

---

## 6. Communication & Commit Protocol

1. **Keep Responses Concise**: Focus on actionable architecture, verified diffs, and precise file links.
2. **Preserve Comments & Intellectual Property**: Maintain copyright headers and curatorial notes for Mitra Zahiri.
3. **Atomic Changes**: Modify one feature or subsystem per iteration, verified by test/lint before proceeding.
