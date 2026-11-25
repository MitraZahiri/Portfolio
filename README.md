# Mitra Zahiri — Digital Museum (3D Virtual Portfolio)

[![Deploy to GitHub Pages](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml)
[![Live Museum](https://img.shields.io/badge/live-museum-d4af37?style=flat&logo=githubpages&logoColor=white)](https://mitrazahiri.github.io/Portfolio/)
[![Last commit](https://img.shields.io/github/last-commit/MitraZahiri/Portfolio?color=d4af37)](https://github.com/MitraZahiri/Portfolio/commits/main)
[![Commit activity](https://img.shields.io/github/commit-activity/m/MitraZahiri/Portfolio?color=d4af37)](https://github.com/MitraZahiri/Portfolio/graphs/commit-activity)
[![Repo size](https://img.shields.io/github/repo-size/MitraZahiri/Portfolio?color=6e0f1c)](https://github.com/MitraZahiri/Portfolio)

[![Three.js](https://img.shields.io/badge/Three.js-r186-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![WebGL](https://img.shields.io/badge/WebGL-2.0-990000?logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![GSAP](https://img.shields.io/badge/GSAP-3-88ce02?logo=greensock&logoColor=white)](https://gsap.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Web Audio API](https://img.shields.io/badge/Web%20Audio-generative-ff6f61?logo=audiomack&logoColor=white)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-f7df1e?logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Oxlint](https://img.shields.io/badge/lint-oxlint-0ea5e9?logo=rust&logoColor=white)](https://oxc.rs/docs/guide/usage/linter)
[![WCAG 2.2 AA](https://img.shields.io/badge/a11y-WCAG%202.2%20AA-2e7d32?logo=accessibility&logoColor=white)](https://www.w3.org/TR/WCAG22/)
[![License: Proprietary](https://img.shields.io/badge/license-proprietary-6e0f1c)](./LICENSE)

> A playable 3D museum and interactive portfolio showcasing the creative technology and design archive of **Mitra Zahiri**.
> Walk Louvre-inspired gallery halls at night, look behind the paintings, and assemble the hidden canvas.
> Inspired by the architectural minimalism and dark atmosphere of **Sébastien Lempens**.
> Engineered with WebGL, Three.js, GSAP, and the Web Audio API.

**▶ Visit the museum:** [mitrazahiri.github.io/Portfolio](https://mitrazahiri.github.io/Portfolio/)

---

## 🧩 The Curator's Puzzle

The museum is also a game. **Behind every painting hides a fragment of the curator.**

1. **Explore.** Stroll from the plaza between the glass pyramids, up the grand steps, through the rotunda and down the Grande Galerie.
2. **Notice the glint.** A gold sparkle on a frame means that painting still hides something.
3. **Look behind it.** Stand in front of the work and press **E**, tap the prompt, or open its dossier and choose *Look behind the painting*. The canvas swings open on its hinge and the fragment rises out.
4. **Collect all six.** Each fragment carries one trait (*Wonder, Curiosity, Empathy, Precision, Heritage, Impact*), shown in the HUD inventory.
5. **Assemble.** Press **P** (or *Assemble*) to open the board. Drag each jigsaw fragment into place, or select it and then a slot.
6. **Discover who made the museum.** The completed canvas reveals the curator's signature, and the veiled *Untitled (Self-Portrait)* in the rotunda is signed.

Progress is saved in the browser (`localStorage`), so visitors can come back and finish the hunt.

> **Changing the hidden artwork.** Edit `REVEAL_CONFIG` in [`game/revealArt.js`](./game/revealArt.js). Set `imageUrl` to any 3:2 image placed in `public/` (for example a portrait or illustration), or change the signature and lines drawn on the generated canvas.

---

## 🏛️ Architectural & Atmospheric Features

- **Louvre-Inspired Grande Galerie**: Damask-red walls, stone pilasters with gilded capitals, a ribbed vault with a long skylight lantern, and an end wall that closes the vista.
- **Salon-Hung Paintings**: Six procedurally painted "old master" styles (landscape, portrait, seascape, still life, geometric, nocturne) hung in stacked salon rows with gilded frames, with no image assets.
- **Sculpture & Velvet Ropes**: Lathe-turned marble busts on pedestals and brass stanchions carrying sagging velvet ropes.
- **Glass Pyramids on the Plaza**: Lattice-wire glass pyramids set in mirrored reflecting pools.
- **Dark Minimalism**: Deep void atmosphere (`#06070a`) with exponential fog (`THREE.FogExp2`).
- **Reflective Obsidian Floor**: Mirror-like polished floor reflecting the spotlight cones, plinths and artworks.
- **Visitor Gaze**: The camera eases to face the nearest work, so each painting and its secret are framed.
- **Raycaster & GSAP Curatorial Dossier**: Hover highlights a work; clicking glides to it and pins its dossier.
- **Generative Ambient Soundscape**: Web Audio drones plus discovery chimes, with zero external audio assets.

---

## 🎮 Navigation & Controls

| Control | Action |
| :--- | :--- |
| **Mouse Wheel / Trackpad** | Glide forward & backward through the halls |
| **Click & Drag / Touch Swipe** | Stroll with momentum |
| **Arrow Up / Down or W / S** | Step along the camera rail |
| **Click Artwork** | Glide to the work and pin its dossier |
| **E** | Look behind the painting in front of you |
| **P** | Open the puzzle assembly board |
| **Esc** | Close the dossier / deselect a fragment / close the board |
| **Bottom Stepper** | Jump straight to a wing |
| **Right Progress Rail** | Click or drag to scrub anywhere in the gallery |
| **Space / Auto-Tour** | Automated guided glide across all wings |
| **M / Sound Button** | Toggle the generative ambient soundscape |

---

## ♿ Accessibility

- Every game action works by keyboard, pointer and touch. Fragments can be dragged, or selected and placed with the keyboard.
- The puzzle board is a modal dialog with a focus trap and Escape support, and focus returns to the control that opened it.
- Discoveries and placements are announced through a polite `aria-live` region.
- `prefers-reduced-motion` turns the swinging paintings and spinning fragments into instant reveals.
- Tap targets are at least 44 px, and HUD elements respect mobile safe areas.

---

## 🗂️ Project Structure

```
portfolio/
├── index.html            # Semantic HUD, dossier, puzzle board & live regions
├── main.js               # Scene, camera rail, exhibits, interaction & render loop
├── style.css             # Design tokens, HUD, dossier, puzzle UI & breakpoints
├── game/
│   ├── louvreHall.js     # Gallery shell, salon paintings, busts, ropes, pyramids
│   ├── puzzleState.js    # Single source of truth for fragments (+ localStorage)
│   ├── revealArt.js      # Hidden canvas renderer & jigsaw cutter (REVEAL_CONFIG)
│   ├── puzzleUI.js       # HUD fragment inventory
│   └── puzzleBoard.js    # Accessible drag-and-drop assembly board
└── .github/workflows/    # Lint → build → GitHub Pages deployment
```

### Development

```bash
npm install
npm run dev      # Local dev server
npm run lint     # Oxlint quality gate
npm run build    # Production bundle in dist/
```

---

## 🔒 Intellectual Property & Copyright Notice

**Copyright © 2026 Mitra Zahiri. All Rights Reserved.**

This repository is the personal creative portfolio and official showcase of **Mitra Zahiri**. All design systems, 3D architectural scenes, shaders, brand assets, and creative works presented here are proprietary intellectual property.

- **Strictly Proprietary**: No individual or entity may clone, copy, redistribute, mirror, reproduce, or produce derivative works from this repository, in whole or in part, without prior written authorization from Mitra Zahiri.
- **Official Showcase Only**: Published strictly for portfolio review, curatorial exhibition, and professional evaluation.

---

## 👤 Curator & Creator

- **Mitra Zahiri**: [github.com/MitraZahiri](https://github.com/MitraZahiri)
- **Portfolio Repository**: [github.com/MitraZahiri/Portfolio](https://github.com/MitraZahiri/Portfolio)
