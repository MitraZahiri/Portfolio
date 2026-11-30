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
    sign: 'IDEAS', // the glowing blade sign by the door
    name: 'The Noise Studio',
    part: 'where ideas collide',
    open: false,
    blurb: 'Loud, messy and full of half-finished thoughts. Coming soon.',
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

/** The staircase of books out at sea, behind the Sunlit Hall. */
export const DREAM_STAIR = {
  label: 'Look up at the staircase of books',
  detail: (found, total) => (found >= total ? 'the door at the top is open' : `${found} of ${total} flights built`),
  look: (found, total) =>
    found >= total
      ? 'Every book is in place. The staircase climbs all the way into the clouds, and the arch at the top opens onto a sunlit meadow — someone is already standing in the doorway.'
      : `A pile of giant books out at sea turns into a staircase that spirals toward a floating island. It is only partly built — every thought you find in the Sunlit Hall adds another flight. ${total - found} to go.`,
  grows: 'Out at sea, another flight of books settles onto the staircase.',
  opens: 'Out at sea, the staircase of books reaches the clouds and the arch at the top fills with light.',
};

/** Shown when every thought in the hall has been found. */
export const HALL_MANIFESTO = {
  title: 'Why I design',
  paragraphs: [
    'I design because I can’t walk past something that is almost right. Lines, light, colour and structure are how I make sense of the world — and how I try to make it a little kinder to be in.',
    'I’m a designer who also builds: sketches, brands, interfaces, devices. But it always starts here, in this bright room by the sea, with the feeling that something could be better.',
  ],
  signoff: 'Mitra',
  next: 'Look out to sea: the staircase of books is finished, and the door at the top is open. The next room in my head is on its way.',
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
