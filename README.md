# Meetravani

[![Deploy](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml)

**The inside of my mind, as a game.** An old factory that everyone left behind. It is mine now. Walk in, get the machines running, and bring it back to life.

**[Enter the factory →](https://mitrazahiri.github.io/Portfolio/)** (on a computer)

![Clouds of red, blue and yellow powder roll across a grey factory as a figure in a yellow coat pulls a lever](./docs/images/wave.jpg)

![The same room in colour: a red mixer with three gears, brick walls and green columns](./docs/images/factory.jpg)

## Where it is now

I am building this in the open, one small piece at a time.

- [x] The grey room, first rough version: three colours are stuck, one machine needs them
- [x] **The grey room as a real powder paint factory**: modelled and lit in Blender, and two people to walk in as
- [x] The whole factory from outside: scroll, the gate opens, and you are in
- [ ] Sound, and colours you can mix
- [ ] The card that lets you in
- [ ] More rooms: the workshop, the music room, the mirrors, the tapes, the attic, the basement
- [ ] The back garden, where someone small is waiting
- [ ] The ending, which is not really an end

## How to play

| | |
|---|---|
| Go in | turn the mouse wheel, or press the button |
| Walk | `W` `A` `S` `D` or the arrow keys |
| Look around | drag with the mouse |
| Use something | `E` beside it, or press the button that appears |

There are no instructions inside. If you stay lost for a while, watch the lamps.

## How it is made

Three.js, JavaScript, Vite and Blender. The factory is modelled by Python scripts that run inside Blender, and its light is worked out there once and stored, so the browser does not have to. The room is in full colour from the start; a small shader hides the colour until the wave from the machine reaches it.

```bash
npm install
npm run dev     # play it locally
npm test        # the rules of the room
npm run build
```

| File | What it holds |
|---|---|
| `src/arrival.js` | the factory from outside and the ride through the gate |
| `src/journey.js` | how far the wheel has brought you |
| `src/state.js` | the rules: stuck, freed, carried, poured, lit |
| `src/motion.js` | walking, walls and the crate |
| `src/room.js` | the room, the machine and the three stuck colours |
| `src/surface.js` | paint, rust, brick and cloth, lit by the stored light |
| `src/powder.js` | clouds of powder and the beams under the lamps |
| `src/wave.js` | how colour comes back |
| `src/visitor.js` | you |
| `src/game.js` | the loop that ties it together |
| `tools/blender/` | the factory, the two visitors and every texture |

To rebuild the models (Blender 5.3, Python with NumPy and Pillow):

```bash
python tools/blender/textures.py
blender -b --factory-startup -P tools/blender/factory.py                    # factory.blend, to open and change
blender -b --factory-startup -P tools/blender/factory.py -- bake around     # light and model for the game
blender -b --factory-startup -P tools/blender/outside.py -- bake            # the building and the yard
blender -b --factory-startup -P tools/blender/visitors.py -- woman preview export   # and again with: man
python tools/blender/pictures.py
```

The two `.glb` files of the visitors land in `tools/blender/out/`; copy them to `public/room/`.

The body under the clothes comes from [MakeHuman](https://static.makehumancommunity.org/) (CC0), read from the DA Rig add-on for Blender. The clothes, the factory and the textures are made here.

## Before this

My earlier portfolio, *A City Inside My Head*, is kept under the tag [`eski-sehir`](https://github.com/MitraZahiri/Portfolio/tree/eski-sehir).

---

The idea, story and direction are mine. I write the code together with Claude.

© 2026 Mitra Zahiri. See [LICENSE](./LICENSE).
