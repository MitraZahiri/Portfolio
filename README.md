# Mitra Zahiri — A City Inside My Head

[![Deploy to GitHub Pages](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml)
[![Live site](https://img.shields.io/badge/play-the%20city-ffc93c?style=flat&logo=githubpages&logoColor=1f1a2e)](https://mitrazahiri.github.io/Portfolio/)
[![Last commit](https://img.shields.io/github/last-commit/MitraZahiri/Portfolio?color=f2553c)](https://github.com/MitraZahiri/Portfolio/commits/main)
[![Commit activity](https://img.shields.io/github/commit-activity/m/MitraZahiri/Portfolio?color=2ec4b6)](https://github.com/MitraZahiri/Portfolio/graphs/commit-activity)
[![Repo size](https://img.shields.io/github/repo-size/MitraZahiri/Portfolio?color=7b6cf6)](https://github.com/MitraZahiri/Portfolio)

[![SVG](https://img.shields.io/badge/art-hand--drawn%20SVG-ffb13b?logo=svg&logoColor=white)](https://developer.mozilla.org/docs/Web/SVG)
[![GSAP](https://img.shields.io/badge/GSAP-3-88ce02?logo=greensock&logoColor=white)](https://gsap.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Web Audio API](https://img.shields.io/badge/Web%20Audio-generative%20sea-2ec4b6?logo=audiomack&logoColor=white)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-f7df1e?logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Oxlint](https://img.shields.io/badge/lint-oxlint-0ea5e9?logo=rust&logoColor=white)](https://oxc.rs/docs/guide/usage/linter)
[![WCAG 2.2 AA](https://img.shields.io/badge/a11y-WCAG%202.2%20AA-2e7d32?logo=accessibility&logoColor=white)](https://www.w3.org/TR/WCAG22/)
[![No image assets](https://img.shields.io/badge/image%20assets-0-f59ac0)](./world/draw.js)
[![License: Proprietary](https://img.shields.io/badge/license-proprietary-6e0f1c)](./LICENSE)

> This isn’t a portfolio of projects. It’s a map of how I think.
>
> A bright, hand-drawn city of book-shaped buildings — every building is one part of my mind.
> Step inside, play with the room, and the thoughts that live there come out.

**▶ Play:** [mitrazahiri.github.io/Portfolio](https://mitrazahiri.github.io/Portfolio/)

---

## 🏙️ The city

| Building | Part of my mind | Status |
| :--- | :--- | :--- |
| ☀️ **The Sunlit Hall** | my love for design | **open** — 4 puzzles, 4 thoughts |
| 🌿 Curiosity Tower | the questions I can’t stop asking | coming soon |
| 🔵 The Noise Studio | where ideas collide | coming soon |
| 🌸 Memory Archive | the places that made me | coming soon |
| 🔧 Night Workshop | the engineer who builds it | coming soon |
| 🌳 Quiet Garden | how I rest and care | coming soon |

## ☀️ The Sunlit Hall — how to play

A sunny hall open to the sea, inspired by the click-and-drag storytelling of games like *Leila* and *Gorogoa*: the story is told *through* the puzzles. Each one hides a thought about why I design.

1. **I see lines everywhere** — the sea in the side windows is out of line. Drag the views up or down until the horizon is one line.
2. **Colour is a temperature** — coloured glass lies on the floor. Fit each piece into the rose window and light pours across the room.
3. **Every sketch wants to be real** — carry the pencil sketch onto its outline on the far wall, and it steps out of the frame.
4. **Structure sets me free** — pick up the designer’s ruler to see the hidden grid, then find the marks on it.

Stuck? Click little Mitra (or **Hint**). Every thought you find is kept in the **sketchbook**, progress is saved in your browser, and a finished building gets a gold star on the map.

### Controls

| Input | Action |
| :--- | :--- |
| **Drag** (mouse, pen or touch) | Move pictures into other pictures |
| **Tab / Shift+Tab** | Move between things you can touch |
| **Enter / Space** | Pick an item up, then choose where it goes |
| **↑ / ↓** (on a window) | Move the sea up or down |
| **Esc** | Put an item down · close a card |
| **M** | Sea sounds on / off |

## ✎ Editing my thoughts

Every word a visitor reads lives in **[`world/data/mind.js`](./world/data/mind.js)** — buildings, the four thoughts, hints, little Mitra’s lines and the closing manifesto. They are first drafts: rewrite them in your own words; no other file needs to change.

## ♿ Accessibility

- Every puzzle works by keyboard and screen reader, not only by dragging: sliders for the windows, pick-then-place for glass and frame, buttons for the grid marks.
- Discoveries and hints are announced in a polite live region; cards are native `<dialog>`s (focus trap, Escape, focus return).
- `prefers-reduced-motion` turns animations into instant changes.
- 44 px touch targets, safe-area insets, and phone layouts that pan instead of shrinking.

## 🗂️ Project structure

```
portfolio/
├── index.html              # Top bar, dialogs, live region, SVG filters
├── main.js                 # Router, progress, sketchbook, sound
├── style.css               # Sticker/ink design tokens & components
└── world/
    ├── data/mind.js        # ✎ All visitor-facing words
    ├── progress.js         # Solved puzzles per building (localStorage)
    ├── router.js           # #/city · #/building/<id>, views unmount cleanly
    ├── draw.js             # Hand-drawn SVG primitives (book-buildings, people…)
    ├── ui.js               # Toast, announcer, activation helpers
    ├── thoughts.js         # Thought cards & sketchbook
    ├── audio.js            # Generative sea + chimes (no audio files)
    ├── city/               # City map art & view
    └── hall/               # Sunlit Hall art, view, pick-and-place engine
        └── puzzles/        # horizon · glass · frame · grid
```

```bash
npm install
npm run dev      # local dev server
npm run lint     # Oxlint quality gate
npm run build    # production bundle in dist/
```

---

## 🔒 Intellectual Property & Copyright Notice

**Copyright © 2026 Mitra Zahiri. All Rights Reserved.**

This repository is the personal creative portfolio of **Mitra Zahiri**. All illustrations, puzzles, writing, design systems and code are proprietary intellectual property. No individual or entity may clone, copy, redistribute, mirror, reproduce, or produce derivative works from this repository, in whole or in part, without prior written authorization from Mitra Zahiri.

## 👤 Creator

- **Mitra Zahiri** — [github.com/MitraZahiri](https://github.com/MitraZahiri)
