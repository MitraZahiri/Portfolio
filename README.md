# Mitra Zahiri — A City Inside My Head

[![Deploy to GitHub Pages](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml)
[![Live site](https://img.shields.io/badge/climb-the%20tower-ffc93c?style=flat&logo=githubpages&logoColor=1f1a2e)](https://mitrazahiri.github.io/Portfolio/)
[![Last commit](https://img.shields.io/github/last-commit/MitraZahiri/Portfolio?color=f2553c)](https://github.com/MitraZahiri/Portfolio/commits/main)
[![Commit activity](https://img.shields.io/github/commit-activity/m/MitraZahiri/Portfolio?color=2ec4b6)](https://github.com/MitraZahiri/Portfolio/graphs/commit-activity)
[![Repo size](https://img.shields.io/github/repo-size/MitraZahiri/Portfolio?color=7b6cf6)](https://github.com/MitraZahiri/Portfolio)

[![Three.js](https://img.shields.io/badge/Three.js-r186-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![WebGL](https://img.shields.io/badge/WebGL-2.0-990000?logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![Third person](https://img.shields.io/badge/view-third%20person-ffc93c)](./world3d/player.js)
[![GSAP](https://img.shields.io/badge/GSAP-3-88ce02?logo=greensock&logoColor=white)](https://gsap.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Web Audio API](https://img.shields.io/badge/Web%20Audio-generative%20sea-2ec4b6?logo=audiomack&logoColor=white)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-f7df1e?logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Oxlint](https://img.shields.io/badge/lint-oxlint-0ea5e9?logo=rust&logoColor=white)](https://oxc.rs/docs/guide/usage/linter)
[![WCAG 2.2 AA](https://img.shields.io/badge/a11y-WCAG%202.2%20AA-2e7d32?logo=accessibility&logoColor=white)](https://www.w3.org/TR/WCAG22/)
[![Rooms open](https://img.shields.io/badge/rooms%20open-4%20of%207-2ec4b6)](./world/data/mind.js)
[![Night Workshop](https://img.shields.io/badge/night%20workshop-tests%20passing-1f9d55)](./world3d/workshop.js)
[![Noise Studio](https://img.shields.io/badge/noise%20studio-postcard.psd%20exported-31a8ff)](./world3d/studio.js)
[![Paper House](https://img.shields.io/badge/paper%20house-approved%20for%20print-9b8cf7)](./world3d/paperHouse.js)
[![Staircase of books](https://img.shields.io/badge/staircase-72%20books-c8321f)](./world3d/dreamStair.js)
[![No image assets](https://img.shields.io/badge/image%20assets-0-f59ac0)](./world3d/textures.js)
[![License: Proprietary](https://img.shields.io/badge/license-proprietary-6e0f1c)](./LICENSE)

> This isn’t a portfolio of projects. It’s a climb through how I think.
>
> A tower built out of my own giant, ink-drawn head, with rooms cut into it and one yellow staircase winding up around the outside.
> Every floor uncovers one more part of me; the doors lead into rooms where my thoughts come out through play.

**▶ Climb:** [mitrazahiri.github.io/Portfolio](https://mitrazahiri.github.io/Portfolio/) · straight to a landing: [`?at=3`](https://mitrazahiri.github.io/Portfolio/?at=3) or [`?at=top`](https://mitrazahiri.github.io/Portfolio/?at=top) · into a room: [`?at=hall`](https://mitrazahiri.github.io/Portfolio/?at=hall), [`?at=workshop`](https://mitrazahiri.github.io/Portfolio/?at=workshop), [`?at=studio`](https://mitrazahiri.github.io/Portfolio/?at=studio), [`?at=paper`](https://mitrazahiri.github.io/Portfolio/?at=paper)

---

## 🪜 The tower

The first thing you see is the whole tower; **Start climbing** puts you on its first step. A portrait in the corner is blank at first and fills in by one slice on every floor, so you only see all of me at the top.

| Floor | Part of me | What’s there |
| :--- | :--- | :--- |
| 1 | **Hello, I’m Mitra** | who I am |
| 2 | **What I love** — design | door to ☀️ the Sunlit Hall, 4 puzzles |
| 3 | **How I see** — images, light & layers | door to 🎨 the Noise Studio, 3 puzzles |
| 4 | **How I speak** — posters & type | door to 📰 the Paper House, 3 puzzles |
| 5 | **How I build** — software | door to 🔧 the Night Workshop, 3 puzzles |
| 6 | **What I made** | posters that open my real projects |
| 7 | **What’s still growing** | rooms still being built |
| 8 | **All of me** | the finished portrait, and how to say hello |

The heads are a real 3D model of me, made in Blender: an anatomical base head (MakeHuman, CC0) fitted to 478 points measured on my portrait, with skin made from the portrait, modelled eyes, lashes and long hair (`world3d/face.js`, and `tools/head/` for how it is made). They are lit like flesh while everything around them stays ink. The little portrait in the corner is still drawn in code (`world/portrait.js`).

## 🖋️ The look

Everything is drawn like a pen-and-ink illustration on mint paper: each frame is traced with ink contours and the deepest shadows are stippled. Pink walls have thick orange cut edges, floors are orange-and-black chequers, stairs and pipe frames are yellow, small yellow people stand at the windows, water pours from an eye into a pool and orange cubes drift off the side.

**You see yourself.** The camera follows behind you and leans toward the faces as you pass; press **V** to see through your own eyes instead.

## 📚 The staircase of books

Behind the arches of the Sunlit Hall, a crooked pile of giant books turns into a staircase that spirals up into the clouds toward a floating island with a stone arch. Most of it is only **sketched in pencil** at first — every thought you find in the hall builds another flight of real books. Find all four and the arch at the top opens onto a sunlit meadow, with someone already standing in the doorway. In the hall, **Look up at the staircase of books** describes it.

## ☀️ The Sunlit Hall — how to play

Inspired by the story-through-puzzles feeling of *Leila* and *Gorogoa*, but in a room you can walk around. Each puzzle hides a thought about why I design.

1. **I see lines everywhere** — painted shutters close the arches and their horizons don’t line up. Slide the side ones until the three horizons meet; the shutters lift onto the real sea.
2. **Colour is a temperature** — pick up the red, yellow and blue glass lying around and fit each into its shape in the rose window. Coloured light pours across the floor.
3. **Every sketch wants to be real** — take the pencil sketch off the wall and hang it on its outline opposite. A real staircase climbs toward Curiosity Tower.
4. **Structure sets me free** — look through the designer’s ruler to see a layout grid over the room, then touch the three marks hidden on it.

## 🔧 The Night Workshop — how to play

Step inside and it is always a little past midnight: a starry ceiling, fairy lights, a big screen of code with a red **3 tests failing** bar, and little Mitra in her night-shift hoodie. Each puzzle fixes one test; fix all three and the screen turns green.

1. **A bug is a clue, not a failure** — a glowing bug crawls over the screen. Bare hands are too slow: take the jar from the shelf by the door, then follow the bug from the screen to the circuit board to the desk, and trap it.
2. **Small parts, clear rules** — a logic board on the left wall: *A AND B, AND NOT C* lights the lamp. Flip the three levers; every wire glows when current runs through it.
3. **Order is a kind of kindness** — five numbered blocks on the right-hand table are out of order. Swap neighbours (a bubble sort by hand) until they climb from 1 to 5.

## 🎨 The Noise Studio — how to play

Named after the Photoshop filter, not the volume. Step into a bright graphics studio: a floor of grey-and-white transparency checks, a giant mouse cursor hanging from the ceiling, a **Ctrl + Z** neon sign, and a `postcard.psd` artboard whose title bar counts **3 edits left**. Fix all three and the file is exported.

1. **I think in layers** — the postcard is all sky, because the sky layer sits on top of everything. Move layers up in the Layers panel beside it: words in front, sky at the back, and the sun sinking *behind* the sea.
2. **Fix the light first** — a harbour photo on the right wall came out cold and blown out. Turn the temperature and exposure knobs under it until it matches the polaroid pinned beside it.
3. **The best edit is invisible** — a print on the left wall has a scratch across its sky. Take the clone stamp from the table by the door, press it on clean sky to sample it (the Alt-click), then stamp over the scratch.

## 📰 The Paper House — how to play

A little print shop: a green cutting-mat floor, cream dot-grid walls, paper planes under the skylight and an **Aa** neon. The headline poster’s title bar reads `poster_FINAL_final2.indd` and counts **3 corrections left**. Fix all three and it’s approved for print.

1. **Space is part of the letter** — the headline *WAVES* stutters: some letters huddle, some drift apart. Each pink pin under a gap steps its spacing tight → even → loose; make every gap even.
2. **Fewer points, better curves** — a pen-tool wave on the right wall wobbles because it was traced with too many anchor points. Delete the ones off the faint guide sketch; the ones on it hold the shape and refuse to go.
3. **Pretty isn’t enough — it has to be readable** — the yellow poster on the press was printed in pale ink. Carry an ink tin from the table by the door to the press and print again; the proof tag shows the real WCAG contrast ratio, and only **4.5 : 1** or more is approved.

Stuck? Talk to little Mitra (or press **Hint**). Every thought you find goes into the **sketchbook**, and progress is saved in your browser.

### Controls

| Input | Action |
| :--- | :--- |
| **Scroll** · **W / S** · **↑ / ↓** | Climb / go down (walk, inside a room) |
| **Drag** | Look around (the cursor stays free — no pointer lock) |
| **A / D** · **← / →** | Side-step · turn |
| **Shift** | Jog |
| **Click** or **E** | Use what you’re pointing at / facing |
| **Tab** → **Nearby** list | Every usable thing around you, as buttons |
| **Esc** | Close a card |
| **M** | Ambient sound on / off |
| **V** | See yourself / your own eyes |
| Touch | Swipe to turn and walk, or hold the ▲ ▼ pad |

## 💼 Work & contact

In a hurry? **Work & contact** in the top bar is always there: selected projects, CV, email and LinkedIn, without solving anything.

## ✎ Editing my thoughts

Every word a visitor reads lives in **[`world/data/mind.js`](./world/data/mind.js)** — the tower’s floors, buildings and their signs, each room’s thoughts, hints, little Mitra’s lines, the workshop’s screen, the studio’s artboard, the print shop’s posters and every manifesto. They are drafts: rewrite them in your own words; no other file needs to change.

## ♿ Accessibility

- Nothing requires precise mouse aiming: the **Nearby** panel lists every usable thing within reach as a button, and **E** uses whatever you face.
- Places, discoveries and hints are announced in a polite live region; cards are native `<dialog>`s (focus trap, Escape, focus return).
- `prefers-reduced-motion` turns off head bob, animations and fluttering; puzzles resolve instantly.
- Touch walk pad, 44 px targets and safe-area aware HUD on phones.

## 🗂️ Project structure

```
portfolio/
├── index.html              # HUD, Nearby panel, dialogs, live region
├── main.js                 # Wires the world, player, interactions, hall game
├── style.css               # Sticker/ink HUD design tokens & components
├── world/                  # DOM-side, shared
│   ├── data/mind.js        # ✎ All visitor-facing words
│   ├── progress.js         # Solved puzzles per building (localStorage)
│   ├── portrait.js         # Mitra, drawn in ink from her portrait's proportions
│   ├── climb.js            # The portrait card that fills in floor by floor
│   ├── thoughts.js         # Thought cards & sketchbook
│   ├── work.js             # Work & contact card
│   ├── audio.js            # Generative ambient sound + chimes (no audio files)
│   └── ui.js               # Toast, announcer, reduced-motion
└── world3d/                # The tower and its rooms (three.js)
    ├── engine.js           # Renderer, camera, loop, disposal
    ├── engine.js           # (also) the ink pass: contours + stipple
    ├── environment.js      # Mint paper void, sun & shadows
    ├── island.js           # The island under the town
    ├── tower.js            # The tower: heads, stairs, landings, doors, the path up
    ├── face.js             # Mitra's giant head: the Blender model, its skin and hair
    ├── headHouses.js       # Palette, cut-away rooms & furniture
    ├── streams.js          # Water, pipe frames, cubes
    ├── people.js           # Life-size jointed people & their gait
    ├── textures.js         # Procedural materials (zero image files)
    ├── layout.js           # Plan of the town that holds the rooms
    ├── town.js · books.js  # Streets & coast · book-buildings
    ├── player.js           # Third-person walking (V: first person), collision
    ├── interact.js         # Point / E / Nearby interaction system
    ├── hall.js             # The Sunlit Hall, inside and out
    ├── workshop.js         # The Night Workshop interior (walk-in book)
    ├── studio.js           # The Noise Studio interior (walk-in book)
    ├── paperHouse.js       # The Paper House print shop (walk-in book)
    ├── rooms.js            # One controller for every open room: Mitra, hands, thoughts
    ├── dreamStair.js       # The staircase of books that grows with progress
    └── puzzles/            # hall: horizon · glass · frame · grid — workshop: bug · circuit · sort — studio: layers · tone · stamp — paper house: kern · anchors · ink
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

This repository is the personal creative portfolio of **Mitra Zahiri**. All illustrations, 3D scenes, puzzles, writing, design systems and code are proprietary intellectual property. No individual or entity may clone, copy, redistribute, mirror, reproduce, or produce derivative works from this repository, in whole or in part, without prior written authorization from Mitra Zahiri.

## 👤 Creator

- **Mitra Zahiri** — [github.com/MitraZahiri](https://github.com/MitraZahiri)
