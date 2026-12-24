/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · THE CONTENTS OF MY MIND
 * ==============================================================================
 * ✎ Everything a visitor reads lives here. These are first drafts written in
 *   Mitra's voice — edit freely; no other file needs to change.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

/** Every building in the city is one part of how I think. */
export const BUILDINGS = [
  {
    id: 'sunlit-hall',
    sign: 'DESIGN', // the glowing blade sign by the door
    name: 'The Sunlit Hall',
    part: 'my love for design',
    open: true,
    blurb: 'The brightest room in my head. Open to the sea, full of light, and a little bit crooked until you fix it.',
  },
  {
    id: 'curiosity-tower',
    sign: 'WHY?', // the glowing blade sign by the door
    name: 'Curiosity Tower',
    part: 'the questions I can’t stop asking',
    open: false,
    blurb: 'A tall green tower of “but why?” — still under construction.',
  },
  {
    id: 'noise-studio',
    sign: 'PIXELS', // the glowing blade sign by the door
    name: 'The Noise Studio',
    part: 'how I make images',
    open: true,
    blurb: 'Named after the Photoshop filter, not the volume. Layers, light and a clone stamp — where my pictures get finished.',
  },
  {
    id: 'paper-house',
    sign: 'DRAFTS', // the glowing blade sign by the door
    name: 'Paper House',
    part: 'how I design posters & type',
    open: true,
    blurb: 'A print shop full of drafts. Letters, curves and ink — where a poster becomes something you can read from across the street.',
  },
  {
    id: 'memory-archive',
    sign: 'PLACES', // the glowing blade sign by the door
    name: 'Memory Archive',
    part: 'the places that made me',
    open: false,
    blurb: 'Shelves of colours, cities and people I carry with me. Coming soon.',
  },
  {
    id: 'night-workshop',
    sign: 'CODE', // the glowing blade sign by the door
    name: 'Night Workshop',
    part: 'how I build software',
    open: true,
    blurb: 'It’s always a little past midnight in here. Where my sketches get code, wires and tests.',
  },
  {
    id: 'quiet-garden',
    sign: 'REST', // the glowing blade sign by the door
    name: 'Quiet Garden',
    part: 'how I rest and care',
    open: false,
    blurb: 'A small green rooftop for slow days. Coming soon.',
  },
];

/** The thoughts hidden in The Sunlit Hall, one per puzzle. */
export const HALL_THOUGHTS = {
  horizon: {
    title: 'I see lines everywhere',
    text: 'A horizon that is a few pixels off keeps me awake at night. For me, design starts as a feeling that something is almost right — and the quiet joy of nudging it until it finally is.',
    note: '— that’s why the sea had to line up.',
    hint: 'The sea in the arches doesn’t line up. Walk to a side arch and slide its painted shutter until the horizons meet.',
  },
  glass: {
    title: 'Colour is a temperature',
    text: 'I choose colours the way you choose a seat by the window: by how the light feels on you. A palette isn’t decoration to me — it’s a mood you can hold in your hand.',
    note: '— look at the floor now.',
    hint: 'The round window above the sea is missing its glass. The pieces fell around the room — pick one up and carry it to the window.',
  },
  frame: {
    title: 'Every sketch wants to be real',
    text: 'I draw to think. Half of my ideas begin as one wobbly line on paper, and only make sense once they step out of the frame and into the world.',
    note: '— and now the stairs lead somewhere.',
    hint: 'That pencil sketch on the left wall belongs somewhere else in this room. Take it down and find its outline.',
  },
  grid: {
    title: 'Structure sets me free',
    text: 'People think grids are cages. To me they’re the quiet music under every layout. Once the grid is there, I can be as playful as I want — and nothing falls apart.',
    note: '— designers see the grid even when it’s invisible.',
    hint: 'Pick up the ruler on the desk. Designers see things others don’t — look up, down and around.',
  },
};

/** Order in which the hall's puzzles are hinted. */
export const HALL_PUZZLES = ['horizon', 'glass', 'frame', 'grid'];

/** Spoken by little Mitra inside the hall. */
export const HALL_LINES = {
  welcome:
    'Hi, I’m Mitra! This is the sunniest room in my head — where my love for design lives. But look closely… things here aren’t quite right yet.',
  progress: (found, total) => `${found} of ${total} thoughts found. Keep looking — the room still feels crooked.`,
  done: 'You fixed my favourite room. Thank you for looking so carefully — that’s exactly how I look at the world.',
};

/** The rooms up the yellow stairs, and what each one is for. */
export const PLACES = {
  plaza: ['The Living Room', 'a city inside my head'],
  street: ['The Long Room', 'walk toward the dreamer'],
  promenade: ['The Promenade', 'the heads are listening'],
  hall: ['The Sunlit Hall', 'my love for design'],
  bedroom: ['The Bedroom Loft', 'where ideas wait until morning'],
  lookout: ['The Lookout', 'up here I can see every head at once'],
  balcony: ['The Balcony', 'the view from the edge of my thoughts'],
};

/**
 * The tower, from the first landing to the top. Every floor shows one part of me.
 * `room` puts a door on that landing into one of the BUILDINGS above.
 */
export const FLOORS = [
  {
    id: 'hello',
    name: 'Hello, I’m Mitra',
    part: 'product designer & developer',
    text: 'I live in İzmir, Türkiye. I design the screen, build it, and connect it to the machine. Keep climbing: every floor is another part of me.',
  },
  {
    id: 'design',
    room: 'sunlit-hall',
    name: 'What I love',
    part: 'design',
    text: 'I can’t walk past something that is almost right. Lines, light, colour and structure are how I make sense of the world.',
  },
  {
    id: 'images',
    room: 'noise-studio',
    name: 'How I see',
    part: 'images, light & layers',
    text: 'I make pictures slowly, in layers, with the light fixed first and every trace of the work removed at the end.',
  },
  {
    id: 'posters',
    room: 'paper-house',
    name: 'How I speak',
    part: 'posters & type',
    text: 'A poster has about two seconds. Every letter, curve and colour has to earn its place.',
  },
  {
    id: 'code',
    room: 'night-workshop',
    name: 'How I build',
    part: 'software',
    text: 'Design tells me what should exist. Engineering is how I make it real: small honest steps, tested often, rewritten without fear.',
  },
  {
    id: 'projects',
    name: 'What I made',
    part: 'real projects',
    text: 'Three things that left my head and went out into the world. Walk up to a poster to open it.',
  },
  {
    id: 'growing',
    name: 'What’s still growing',
    part: 'rooms under construction',
    text: 'The questions I can’t stop asking, the places that made me, and how I rest and care. These rooms are still being built.',
  },
  {
    id: 'contact',
    name: 'All of me',
    part: 'you reached the top',
    text: 'That’s the whole picture. If something up here felt familiar, say hello.',
  },
];

/** Everything else the tower says. */
export const TOWER_TEXT = {
  foot: ['The first step', 'look up'],
  stairs: 'On the yellow stairs',
  startAnnounce: 'You are at the foot of a tower built from giant drawings of Mitra’s face. Yellow stairs wind up around it, past eight landings. Scroll, press W, or choose Climb in the Nearby list.',
  climb: (name) => `Climb to “${name}”`,
  descend: (name) => `Go down to “${name}”`,
  enter: (name) => `Step into ${name}`,
  leave: 'Back to the yellow stairs',
  openProject: (title) => `Open ${title}`,
  hello: 'Say hello',
  look: 'Step back and see the whole tower',
  floorOf: (i, total) => `Part ${i} of ${total}`,
  portrait: (i, total) => `Portrait of Mitra, ${i} of ${total} parts uncovered`,
};

/** The staircase of books out past the town's edge, behind the Sunlit Hall. */
export const DREAM_STAIR = {
  label: 'Look up at the staircase of books',
  detail: (found, total) => (found >= total ? 'the door at the top is open' : `${found} of ${total} flights built`),
  look: (found, total) =>
    found >= total
      ? 'Every book is in place. The staircase climbs all the way into the clouds, and the arch at the top opens onto a sunlit meadow — someone is already standing in the doorway.'
      : `A pile of giant books out past the edge of the town turns into a staircase that spirals toward a floating island. It is only partly built — every thought you find in the Sunlit Hall adds another flight. ${total - found} to go.`,
  grows: 'Out past the edge, another flight of books settles onto the staircase.',
  opens: 'Out past the edge, the staircase of books reaches the sky and the arch at the top fills with light.',
};

/** Shown when every thought in the hall has been found. */
export const HALL_MANIFESTO = {
  title: 'Why I design',
  paragraphs: [
    'I design because I can’t walk past something that is almost right. Lines, light, colour and structure are how I make sense of the world — and how I try to make it a little kinder to be in.',
    'I’m a designer who also builds: sketches, brands, interfaces, devices. But it always starts here, in this bright room by the sea, with the feeling that something could be better.',
  ],
  signoff: 'Mitra',
  next: 'Look out past the edge: the staircase of books is finished, and the door at the top is open. The next room in my head is on its way.',
};

/** The thoughts hidden in the Night Workshop, one per puzzle. */
export const WORKSHOP_THOUGHTS = {
  bug: {
    title: 'A bug is a clue, not a failure',
    text: 'I like debugging more than I should admit. A bug is the system telling me exactly where my picture of it was wrong. I chase it calmly, one guess at a time — and once it’s caught, I understand the whole thing better than before.',
    note: '— bugs never stay where you first see them.',
    hint: 'A glowing bug is crawling over the big screen. Bare hands won’t do — find the jar on the shelf by the door, then go after it.',
  },
  circuit: {
    title: 'Small parts, clear rules',
    text: 'Software is a city of tiny switches. Each one is simple on its own; the magic is in how they are wired together. I love designing those rules so the whole thing lights up exactly when it should — and never when it shouldn’t.',
    note: '— A and B, and not C.',
    hint: 'The board on the left wall is a little circuit. Follow the wires: the lamp needs A and B on, and C off. Flip the levers under it.',
  },
  sort: {
    title: 'Order is a kind of kindness',
    text: 'An algorithm is just a careful recipe for making a mess make sense. Compare two neighbours, swap if they’re wrong, repeat. When code, data or a team’s work is sorted out, everyone can climb it like a staircase.',
    note: '— one swap at a time.',
    hint: 'The numbered blocks on the right are out of order. Swap neighbours until they climb from 1 to 5, smallest first.',
  },
};

/** Order in which the workshop's puzzles are hinted. */
export const WORKSHOP_PUZZLES = ['bug', 'circuit', 'sort'];

/** Spoken by little Mitra inside the workshop. */
export const WORKSHOP_LINES = {
  welcome:
    'Welcome to the Night Workshop — it’s always a little past midnight in here. This is where my sketches get code, wires and tests. But the build is failing… help me ship it?',
  progress: (found, total) => `${found} of ${total} fixed. The tests are still red — keep going!`,
  done: 'All tests pass! Thank you — that green screen is my favourite colour in the whole city.',
};

/** What the workshop's big screen shows. */
export const WORKSHOP_SCREEN = {
  neon: '{ ship it }',
  failing: (left) => `${left} test${left === 1 ? '' : 's'} failing`,
  passing: 'all tests passed — ship it!',
};

/** Shown when every thought in the workshop has been found. */
export const WORKSHOP_MANIFESTO = {
  title: 'Why I build',
  paragraphs: [
    'Design tells me what should exist. Engineering is how I make it real. I write code the way I sketch: small honest steps, tested often, rewritten without fear.',
    'I’m happiest where the two meet — a designer who can open the hood, and an engineer who still cares how it feels to use. Night after night, that’s what this workshop is for.',
  ],
  signoff: 'Mitra',
};

/** The thoughts hidden in the Noise Studio, one per puzzle. */
export const STUDIO_THOUGHTS = {
  layers: {
    title: 'I think in layers',
    text: 'Photoshop taught me that nothing has to be decided all at once. Sky, sea, sun, words — each on its own layer, each free to move. Most design problems are really ordering problems: what comes forward, what steps back, and what quietly holds everything up.',
    note: '— the sun sets behind the sea, not on it.',
    hint: 'The postcard on the back wall is all sky — that layer is covering everything. Use the Layers panel beside it: the words on top, the sky at the very back, and the sun should sink behind the sea.',
  },
  tone: {
    title: 'Fix the light first',
    text: 'Before I touch a single detail, I fix the light. A photo that is too cold or too bright lies about the moment it came from. Temperature and exposure are how I make a picture honest — and only then do I let it be beautiful.',
    note: '— the reference was pinned there all along.',
    hint: 'The photo on the right wall came out cold and blown out. Turn the two knobs under it until it matches the little polaroid pinned beside it.',
  },
  stamp: {
    title: 'The best edit is invisible',
    text: 'Retouching isn’t about faking. It’s about taking away what distracts — a scratch, a speck, a stray cable — so the eye goes where it should. If anyone can see my edit, I’m not finished yet.',
    note: '— sample first, then stamp.',
    hint: 'The print on the left wall has a scratch across it. Take the clone stamp from the table by the door, press it on the clean sky to sample it, then stamp over the scratch.',
  },
};

/** Order in which the studio's puzzles are hinted. */
export const STUDIO_PUZZLES = ['layers', 'tone', 'stamp'];

/** Spoken by little Mitra inside the studio. */
export const STUDIO_LINES = {
  welcome:
    'Welcome to the Noise Studio — my graphics room. Everything in here is almost a finished picture: wrong layers, wrong light, a scratch. Help me get them out of draft?',
  progress: (found, total) => `${found} of ${total} fixed. The file still says unsaved changes…`,
  done: 'Exported! Every picture in here is finally finished. Thank you for having such a careful eye.',
};

/** The title bar above the studio's big artboard. */
export const STUDIO_SCREEN = {
  neon: 'Ctrl + Z',
  file: 'postcard.psd @ 100%',
  editing: (left) => `${left} edit${left === 1 ? '' : 's'} left`,
  saved: 'exported ✓',
  title: 'hello, sea', // the words on the postcard's top layer
  layers: { title: 'Words', sun: 'Sun', sea: 'Sea', sky: 'Sky' }, // names in the Layers panel
};

/** Shown when every thought in the studio has been found. */
export const STUDIO_MANIFESTO = {
  title: 'Why I make images',
  paragraphs: [
    'I started with Photoshop long before I knew what a design system was. Layers, masks and curves were my first lessons in patience: change one thing, look again, change it back.',
    'I still make pictures that way — slowly, in layers, with the light fixed first and every trace of the work removed at the end. A good image shouldn’t show its effort. It should just feel right.',
  ],
  signoff: 'Mitra',
};

/** The thoughts hidden in the Paper House, one per puzzle. */
export const PAPER_THOUGHTS = {
  kern: {
    title: 'Space is part of the letter',
    text: 'Type isn’t only black shapes — it’s the white between them. When two letters huddle and two drift apart, the whole word stutters. I nudge the gaps until they feel even to the eye, not the ruler, and suddenly the word reads like one breath.',
    note: '— even to the eye, not to the ruler.',
    hint: 'The headline on the back wall stutters: some letters huddle, some drift apart. Use the little spacing pins under it until every gap feels the same.',
  },
  anchors: {
    title: 'Fewer points, better curves',
    text: 'The pen tool taught me that a curve with ten anchor points always looks nervous. A good curve needs only the points that hold its shape — everything else is noise. Most of my design work is deleting things until only what matters is left.',
    note: '— the guide sketch was underneath all along.',
    hint: 'The wave on the right wall wobbles because it has too many anchor points. Delete the ones that sit off the faint guide sketch — keep the ones that hold the shape.',
  },
  ink: {
    title: 'Pretty isn’t enough — it has to be readable',
    text: 'A poster is a promise to someone across the street. If the words disappear into the paper, the promise is broken, however beautiful the colours are. I check contrast before I fall in love with a palette — 4.5 to 1 is my quiet minimum.',
    note: '— 4.5 : 1, at least.',
    hint: 'The yellow poster on the left wall was printed in ink you can barely read. Pick up an ink tin by the door and print it again until the contrast reads 4.5 : 1 or more.',
  },
};

/** Order in which the Paper House's puzzles are hinted. */
export const PAPER_PUZZLES = ['kern', 'anchors', 'ink'];

/** Spoken by little Mitra inside the Paper House. */
export const PAPER_LINES = {
  welcome:
    'Welcome to the Paper House — my print shop. Every poster in here is still a draft: a stuttering headline, a nervous curve, ink you can’t read. Help me get them approved for print?',
  progress: (found, total) => `${found} of ${total} approved. The printer is still waiting…`,
  done: 'Approved for print! Every poster in here finally reads from across the street. Thank you, sharp eye.',
};

/** What the Paper House's walls say. */
export const PAPER_SCREEN = {
  neon: 'Aa',
  file: 'poster_FINAL_final2.indd',
  editing: (left) => `${left} correction${left === 1 ? '' : 's'} left`,
  saved: 'approved for print ✓',
  headline: 'WAVES', // the word on the kerning poster
  subline: 'a summer type fair · by the sea',
  print: 'OPEN STUDIO', // the words on the screen-printed poster
  printSub: 'drafts · posters · tea',
  inks: { pink: 'pink', sky: 'sky blue', navy: 'navy' }, // the ink tins by the door
};

/** Shown when every thought in the Paper House has been found. */
export const PAPER_MANIFESTO = {
  title: 'Why I make posters',
  paragraphs: [
    'A poster has about two seconds. Someone walks past, glances, and either it speaks or it doesn’t. That pressure is why I love it: every letter, curve and colour has to earn its place.',
    'So I work like a printer: draft, proof, correct, proof again. Even gaps, few points, readable ink. When it’s finally right, nobody notices the work — they just read it.',
  ],
  signoff: 'Mitra',
};

/** The "Work & contact" card: real projects and how to reach me. */
export const WORK = {
  intro:
    'I’m Mitra, a product designer and developer in İzmir, Türkiye. I design the screen, build it, and connect it to the machine.',
  projects: [
    {
      title: 'Vending machine interface',
      text: 'A working prototype for Android vending machines at Elektral, on four screen sizes, talking to the machine controller over USB.',
      tools: 'Flutter · Android · case study',
      link: 'https://mitrazahiri.github.io/elektral/',
    },
    {
      title: 'OLED2C',
      text: 'A browser editor for small displays. Drop in an image and get C code for it, or paste the code and see the image again.',
      tools: 'JavaScript · open the tool',
      link: 'https://mitrazahiri.github.io/oled2c/',
    },
    {
      title: 'MeetRa',
      text: 'A mobile action-adventure game with old Persian legends: seven realms and 140 places. Playable prototype.',
      tools: 'Flutter · Flame · source code',
      link: 'https://github.com/MitraZahiri/MeetRa',
    },
  ],
  more: { label: 'See all my work', href: 'https://mitrazahiri.github.io/' },
  contactTitle: 'Say hello',
  contact: [
    { label: 'Email me', href: 'mailto:mitraazahiri@gmail.com' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/mitra-zahiri/' },
    { label: 'Read my CV', href: 'https://mitrazahiri.github.io/cv/' },
    { label: 'GitHub', href: 'https://github.com/MitraZahiri' },
  ],
};
