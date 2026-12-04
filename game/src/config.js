// config.js — every tuned number in WORDTIDE v2, in one place.
// Written fresh for v2 from the v2 brief. The numbers that define the game
// (sink times, tide kinds, letter values, prices) are the v1.5 numbers,
// kept exactly so v2 is the same game with two new layers on top: the
// STACKED CHAIN (the chain is a vertical stack, one word a row) and ADRIFT
// (a rare letter left afloat is worth x2 next tide, sinks in 3s, and drags
// -2x plus snaps the chain if it goes under adrift).

/** Canvas size for the game and for every screenshot. 1280x720: the extra
 *  height over v1.5's 1280x480 is what buys the stacked chain ten rows of
 *  44px — at 300px wide a word is ~23px across, readable at a glance. */
export const VIEW = { width: 1280, height: 720 };

/** Fixed seed for the staged screenshots. */
export const SHOT_SEED = 11;

/** A game is 7 tides of 45 seconds each. */
export const TIDE_COUNT = 7;
export const TIDE_SECONDS = 45;

/** Letters on the rack at any moment. */
export const RACK_SIZE = 12;

/** Words must be 3-8 letters (the dictionary's own range). */
export const MIN_WORD = 3;
export const MAX_WORD = 8;

/**
 * The three real tide kinds. Each one changes the sink clock AND the score
 * multiplier AND how often rare letters wash in — the kind is a mechanic,
 * not a label. Tides 1-2 are CALM, 3-5 ROUGH, 6-7 STORM.
 */
export const TIDE_KINDS = [
  { name: 'CALM',  sink: { vowel: 20, consonant: 12, rare: 6 }, mult: 1,   rareBoost: 1 },
  { name: 'CALM',  sink: { vowel: 20, consonant: 12, rare: 6 }, mult: 1,   rareBoost: 1 },
  { name: 'ROUGH', sink: { vowel: 14, consonant: 9,  rare: 4 }, mult: 1.5, rareBoost: 1.5 },
  { name: 'ROUGH', sink: { vowel: 14, consonant: 9,  rare: 4 }, mult: 1.5, rareBoost: 1.5 },
  { name: 'ROUGH', sink: { vowel: 14, consonant: 9,  rare: 4 }, mult: 1.5, rareBoost: 1.5 },
  { name: 'STORM', sink: { vowel: 10, consonant: 6,  rare: 3 }, mult: 2,   rareBoost: 3 },
  { name: 'STORM', sink: { vowel: 10, consonant: 6,  rare: 3 }, mult: 2,   rareBoost: 3 },
];

/** Tide names for the TIDE LOG — each tide is a place on the shore. */
export const TIDE_NAMES = [
  'First Light', 'The Swell', 'Crosscurrent', 'The Surge',
  'Whitecaps', 'The Flood', 'Storm Tide',
];

/**
 * The three priced decisions at the end of every tide. The price is printed
 * on the button and really charged.
 */
export const DECISIONS = {
  BANK:   { label: 'BANK',   price: 0,   note: 'Take the tide safe' },
  DOUBLE: { label: 'DOUBLE', price: 0,   note: 'Double this tide — lose it if next tide is under 100' },
  SWAP:   { label: 'SWAP',   price: -50, note: 'Trade 3 sunk letters for 3 fresh ones' },
};

/** Grabbing a sinking rare letter costs 5 seconds of tide clock. */
export const GRAB_CLOCK_COST = 5;
/** A rare letter counts as "sinking" (grabbable) in its last 3 seconds. */
export const GRAB_WINDOW = 3;

/** A doubled tide is lost when the next tide scores under this. */
export const DOUBLE_FLOOR = 100;

/**
 * ADRIFT — the v2 depth layer. The FIRST rare letter (J/Q/X/Z) you PASS
 * UP in a tide — one that sinks without being grabbed — stays: it comes
 * back on next tide's rack worth ADRIFT_MULT times its value, but it
 * sinks in ADRIFT_SINK_SECONDS. Grab it while adrift and you bank the
 * multiplied value. Let it sink while adrift and it drags ADRIFT_DRAG_MULT
 * times its (already doubled) value out of the tide score AND snaps the
 * chain (back to x1). A leftover that persists, grows, then punishes — a
 * priced decision on one rare letter, every tide. One chance only: an
 * adrift letter that sinks is gone, it does not go adrift again.
 */
export const ADRIFT_MULT = 2;
export const ADRIFT_SINK_SECONDS = 3;
export const ADRIFT_DRAG_MULT = 2;

/** The chain mult grows +1 per linked word and caps here. */
export const CHAIN_MAX = 10;

/** How many rows of the chain the cover stack shows (the whole chain). */
export const STACK_ROWS = 10;
/** Height of one stacked-chain row, in px. */
export const STACK_ROW_H = 44;

/** Colours: a storm dusk sea — deep indigo sky, burnt-orange horizon,
 *  teal water, warm wood for the buoys, gold for the score. Adrift glows
 *  dark red; the newest chain row is gold. */
export const COLORS = {
  skyTop: '#1b1440',
  skyMid: '#3a2a63',
  horizon: '#e07b39',
  seaDeep: '#0a3a44',
  seaMid: '#0f5a66',
  seaLight: '#1899a8',
  foam: '#d8f4f0',
  wood: '#c98f4e',
  woodDark: '#8a5a28',
  rope: '#a97a45',
  cream: '#f5ecd7',
  ink: '#101827',
  gold: '#f2c14e',
  green: '#3fae6a',
  red: '#e05252',
  pink: '#ff7fa5',
  adrift: '#ff3b30',
  adriftGlow: 'rgba(255, 59, 48, 0.35)',
  panel: 'rgba(8, 20, 32, 0.82)',
  panelLine: '#2e5a6b',
};
