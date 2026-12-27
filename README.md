# Meetravani

[![Deploy](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml)

**The inside of my mind, as a game.** An old factory that everyone left behind. It is mine now. Walk in, get the machines running, and bring it back to life.

**[Enter the factory →](https://mitrazahiri.github.io/Portfolio/)** (on a computer)

![A figure in a yellow coat and red scarf pulls a lever, and colour spreads across a grey factory room](./docs/images/wave.jpg)

## Where it is now

I am building this in the open, one small piece at a time.

- [x] **The grey room**, first rough version: three colours are stuck, one machine needs them
- [ ] The grey room, old and real: models made in Blender, sound, colours you can mix
- [ ] The entrance, and the card that lets you in
- [ ] More rooms: the workshop, the music room, the mirrors, the tapes, the attic, the basement
- [ ] The back garden, where someone small is waiting
- [ ] The ending, which is not really an end

## How to play

| | |
|---|---|
| Walk | `W` `A` `S` `D` or the arrow keys |
| Look around | drag with the mouse |
| Use something | `E` beside it, or press the button that appears |

There are no instructions inside. If you stay lost for a while, watch the lamps.

## How it is made

Three.js, JavaScript and Vite, with Blender for what comes next. The room is built in full colour from the start; a small shader hides the colour until the wave from the machine reaches it. In this version every surface is drawn by code, so there are no image files to download.

```bash
npm install
npm run dev     # play it locally
npm test        # the rules of the room
npm run build
```

| File | What it holds |
|---|---|
| `src/state.js` | the rules: stuck, freed, carried, poured, lit |
| `src/motion.js` | walking, walls and the crate |
| `src/room.js` | the room, the machine and the three stuck colours |
| `src/wave.js` | how colour comes back |
| `src/visitor.js` | you |
| `src/game.js` | the loop that ties it together |

## Before this

My earlier portfolio, *A City Inside My Head*, is kept under the tag [`eski-sehir`](https://github.com/MitraZahiri/Portfolio/tree/eski-sehir).

---

The idea, story and direction are mine. I write the code together with Claude.

© 2026 Mitra Zahiri. See [LICENSE](./LICENSE).
