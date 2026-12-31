# Two lines, a door, and pictures made of code

**Why.** The hall had one line in the way, a cloth full of somebody else's drawings, dark lower walls, and nothing to
solve. The basement walls had no illumination and no colour.

**Decided**
- Two lines, the visitor walks between them. The calligraphy hangs at the end of that way, with a label under it.
- Gold and lapis bands and medallions along the hall and the basement, as in the first room. They never lose their colour.
- The cloth is blank linen with one framed piece. What a visitor draws is kept, and comes back on the second line, which has four
  places. `src/memory.js` is the only file that knows where it is kept: now in the visitor's own browser.
- The framed photograph and the painted stones are shown as real output of OLED2C (`src/oled/*.h`), read by the game.
  A close look shows the bytes, and only then a link to the tool.
- The riddle: a line by Rumi in three pieces. Each computer reads its piece wrongly (mirrored, in pages, one byte too wide),
  as real displays do. `E` tries the next way; a right one stays. Then the door asks who wrote it.
- Behind the door: a small room with the pictures made of code.

**Approaches for the riddle.** A quiz alone (nothing to do with the hall), a number lock (a code to look up), or the pieces of
code and one question. The last one was taken: it is what the pictures are made of, and the answer hangs in the hall.

**Left out.** The row of painted stones on the wall, and the cloth full of drawings.

**Open.** Drawings that all visitors can see need a service that keeps them, and somebody who looks at them first.
