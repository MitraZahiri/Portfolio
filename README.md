# Meetravani

[![Deploy](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/MitraZahiri/Portfolio/actions/workflows/deploy.yml)

**The inside of my mind, as a game.** An old factory that everyone left behind. It is mine now. Walk in, get the machines running, and bring it back to life.

**[Enter the factory →](https://mitrazahiri.github.io/Portfolio/)** (on a computer)

![The whole factory in colour, seen from the front: an old brick works with a clock, three chimneys, a low wing on the left and a rainbow over the roof](./docs/images/outside.jpg)

![Clouds of red, blue and yellow powder roll across a grey factory as a figure in a yellow coat pulls a lever](./docs/images/wave.jpg)

![The same room in colour: seven glass tubes full of powder, and a rainbow standing over the red mixer](./docs/images/rainbow.jpg)

![Gold and lapis medallions on old brick, stacks of big oil paint tubes, drums full of brushes, and sketches on the floor](./docs/images/traces.jpg)

![Stepping stones between the hedges with a moon, a fish, a tulip and a snail painted on them](./docs/images/stones.jpg)

![A see-through dog made of coloured light stands in an old cage between high hedges, beside somebody in a yellow coat](./docs/images/maze.jpg)

![A small black dog with a white chest walking ahead of a figure in a yellow coat through a green walled garden](./docs/images/pofi.jpg)

![A dark basement full of machines: a tower white with frost, a tank marked N2, three dials with their needles in the green, and a small dog that brings the light](./docs/images/basement.jpg)

![An old computer throws a head made of glowing code on the basement wall, with a rainbow where the thoughts are](./docs/images/computer.jpg)

![A high grey hall with a red, a yellow and a blue funnel over a conveyor belt; the front of a rainbow stands across the floor, and behind it everything has its colour back](./docs/images/works.jpg)

![The factory in the evening, seen from the front: the windows and the name MEETRAVANI are lit](./docs/images/evening.jpg)

## Where it is now

I am building this in the open, one small piece at a time.

- [x] The grey room, first rough version: three colours are stuck, one machine needs them
- [x] **The grey room as a real powder paint factory**: modelled and lit in Blender, and two people to walk in as
- [x] The whole factory from outside: scroll, the gate opens, and you are in
- [x] All seven colours of the rainbow, each in a harder place, and legs that can run and duck
- [x] The colour leaves the room: it paints the whole factory, and the rainbow stands over the roof
- [x] The back garden, where Pofi is waiting: walk out of the gate, listen, and find them
- [x] A yard and a garden that grow: grass and leaves in the wind, trees, ivy, flower beds and a real sky
- [x] The garden is a maze now: the voice leads the way, and what the other cages hold is a small secret
- [x] The basement, down from the garden: a nitrogen plant that gives the whole factory its electricity
- [x] Pofi leads the way out of the maze, the plant is a harder riddle, and a lift goes up into the works
- [x] The works: red, yellow and blue fall into jars on a belt, and you mix the colour that is wanted
- [x] Traces of me: illumination on the walls, oil paint, watercolours and sketches on the floor, painted stones in the maze, and a computer that says hello world
- [ ] More sound
- [ ] The card that lets you in
- [ ] More rooms: the workshop, the music room, the mirrors, the tapes, the attic. Their doors are already there, still locked
- [ ] The ending, which is not really an end

## How to play

| | |
|---|---|
| Go in | turn the mouse wheel, or press the button |
| Walk | `W` `A` `S` `D` or the arrow keys |
| Run | hold `Shift` |
| Duck | hold `C` or the space bar; out of a run it becomes a slide |
| Look around | drag with the mouse |
| Use something | `E` beside it, or press the button that appears |

Seven colours are hidden in the hall. Some are behind low pipes, one runs away, one is behind a shutter that does not wait, and one is guarded by steam.

When all seven are in the machine, pull the lever. The gate opens. Walk out the way you came in, and the colour goes out over the whole factory.

Then turn your speakers up. Somebody is calling from a maze behind the factory: every step on the right way makes the voice louder and faster, every wrong turn makes it slower. Not every cage holds who you are looking for, but none of them is empty. With the sound off, an arrow shows where the bark comes from.

Whoever you find there leads you out again, to a small iron door in the garden wall: follow, and you will be waited for. Behind it a stair goes down to a nitrogen plant that has stood still for years. Push the flywheel until the compressor runs by itself, bring four needles into the green (every valve turns its neighbours too), let the cold fill the glass, and open the turbine slowly. Then there is one big switch, and a right moment for it.

With the electricity a lift wakes up. It goes to the hall where the colours were once made. A sign shows the one that is wanted, a jar comes along the belt, and red, yellow and blue are in your hands. Every right jar gives a piece of the hall its colour back.

Look around on the way. Somebody paints here: there is old gold and lapis on the brick, tubes of oil paint are stacked where the sacks once were, and some stones between the hedges have pictures on them. The computer in the basement says hello in every language it knows, and then it dreams.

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
| `src/arrival.js` | the factory from outside, the ride through the gate and the rainbow over the roof |
| `src/journey.js` | how far the wheel has brought you |
| `src/state.js` | the rules: stuck, freed, carried, poured, lit |
| `src/layout.js` | what stands where, as plain numbers, so the tests can walk through the room too |
| `src/motion.js` | walking, ducking, walls and the cart |
| `src/tricks.js` | what will not wait: the shutter, the steam and the colour that runs away |
| `src/room.js` | the room, the machine and the seven colours |
| `src/surface.js` | paint, rust, brick and cloth, lit by the stored light |
| `src/powder.js` | clouds of powder and the beams under the lamps |
| `src/wave.js` | how colour comes back |
| `src/garden.js`, `src/garden.json` | the back garden, its hedges, its five covered cages and the plan of it |
| `src/maze.js` | how far it is on foot between the hedges, for the voice and for the light that runs ahead |
| `src/spirit.js` | what the other cages hold |
| `src/plants.js` | grass, leaves, flowers and trees, and the wind in them |
| `src/plant.js` | the rules of the nitrogen plant: air, valves, cold, turbine, electricity |
| `src/cellar.js`, `src/cellar.json` | the basement with its machines and dials, and the plan of it |
| `src/hello.js` | what the computer in the basement types, and whose head it has in its mind |
| `src/lift.js` | the lift between the basement and the works |
| `src/mixing.js` | the rules of the belt: which colours make which, and what is wanted |
| `src/works.js`, `src/works.json` | the hall where colours are mixed, and the plan of it |
| `src/pofi.js` | Pofi: the fur, and how a small dog moves |
| `src/lead.js` | how Pofi stays beside you, always a little ahead |
| `src/guide.js` | how Pofi shows a way, and waits |
| `src/sound.js` | the bark, where it comes from, how near it is, and the machines |
| `src/visitor.js` | you |
| `src/game.js` | the loop that ties it together |
| `tools/blender/` | the factory, the garden, the basement with its lift, the works, Pofi, the two visitors and every texture |
| `tools/maze.mjs` | draws the maze into the plan of the garden |
| `tools/plants/` | paints the plants, the sky and the far trees, and cuts them out |
| `tools/traces/` | paints the illumination, the sketches and the pictures on the stones, and puts them in one picture |
| `tools/sounds.py` | makes Pofi's voice and the sounds of the machines out of pulses and noise |

To rebuild the models (Blender 5.3, Python with NumPy and Pillow):

```bash
python tools/blender/textures.py
blender -b --factory-startup -P tools/blender/factory.py                    # factory.blend, to open and change
blender -b --factory-startup -P tools/blender/factory.py -- bake around     # light and model for the game
blender -b --factory-startup -P tools/blender/outside.py -- bake            # the building and the yard
node tools/maze.mjs                                                         # only for another maze
blender -b --factory-startup -P tools/blender/garden.py -- bake             # the back garden
blender -b --factory-startup -P tools/blender/cellar.py -- bake             # the basement and the lift
blender -b --factory-startup -P tools/blender/works.py -- bake              # the works
blender -b --factory-startup -P tools/blender/ground.py                     # where grass grows, and its light
blender -b --factory-startup -P tools/blender/pofi.py                       # Pofi
blender -b --factory-startup -P tools/blender/visitors.py -- woman preview export   # and again with: man
python tools/blender/pictures.py
python tools/sounds.py                                                      # the bark and the machines (needs ffmpeg)
```

The two `.glb` files of the visitors land in `tools/blender/out/`; copy them to `public/room/`.

The pictures of plants, sky, bark and stone are painted on my own computer with [FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) (Apache 2.0) through ComfyUI. `tools/plants/paint.py` asks for them, and `tools/plants/atlas.py` (needs SciPy) turns them into what the game loads. The illumination, the sketches and the painted stones are made the same way, with `tools/traces/paint.py` and `tools/traces/atlas.py`; the medallions are one painted wedge, mirrored all the way round.

The body under the clothes comes from [MakeHuman](https://static.makehumancommunity.org/) (CC0), read from the DA Rig add-on for Blender. The clothes, the factory and the textures are made here.

---

The idea, story and direction are mine. I write the code together with Claude.

© 2026 Mitra Zahiri. See [LICENSE](./LICENSE).
