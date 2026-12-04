// shots.js — the four staged frames, built from the sim's real numbers
// (sim.mjs, seed 11). Nothing here is invented: every word, roll, rack
// letter, sunk count and total is the sim's output, so the cover, the hard
// frame and the receipt all agree with each other.
//   cover  — tide 7 at t=2 (clock 00:43): the adrift J is sinking, GRAB
//            +500 vs LET IT SINK -1,000 + chain snaps. The live decision.
//   hard   — tide 7 at t=38 (clock 00:07): the adrift J went under, the
//            chain snapped, the new chain restarts at x1. The consequence.
//   howto  — the rules, in four panels, with the tide kinds and the formula.
//   receipt— the final receipt: every tide row adds up, the total adds up.

function word(word, roll, link, chain) {
  return { word, roll, link, chain, base: 0, len: word.length, tide: 2 };
}

const COVER_CHAIN = [
  word('ocean', 4500, 'o', 10),
  word('anchor', 6300, 'a', 10),
  word('coral', 4500, 'c', 10),
  word('lagoon', 5850, 'l', 10),
  word('along', 5500, 'a', 10),
  word('start', 5000, 'a', 10),
  word('wave', 4400, 'a', 10),
  word('sale', 3200, 'a', 10),
  word('lock', 4800, 'l', 10),
  word('dock', 5200, 'o', 10),
];

const HARD_CHAIN = [
  word('start', 5000, 'a', 10),
  word('wave', 4400, 'a', 10),
  word('sale', 3200, 'a', 10),
  word('lock', 4800, 'l', 10),
  word('dock', 5200, 'o', 10),
  word('knot', 400, 'k', 1),
  word('net', 360, 'n', 2),
  word('wet', 630, 'e', 3),
  word('tower', 2200, 't', 4),
  word('reef', 1800, 'r', 5),
];

const BEST_RUN = [
  word('jack', 12000, 'c', 7),
  word('voice', 3500, 'c', 8),
  word('spain', 3000, 'i', 9),
  word('speak', 3500, 's', 10),
  word('teaching', 11400, 'e', 10),
  word('agree', 4125, 'a', 10),
  word('asian', 3750, 'a', 10),
  word('sand', 2700, 's', 10),
  word('readers', 7875, 'a', 10),
  word('came', 3300, 'a', 10),
  word('cheap', 5250, 'c', 10),
];

export function getShot(name) {
  if (name === 'cover') {
    return {
      screen: 'play',
      tideIndex: 6, tideName: 'Storm Tide', tideKind: 'STORM',
      clock: 43, score: 215105, timeIntoTide: 2,
      chain: { words: COVER_CHAIN, mult: 10 },
      rack: [
        { ch: 'j', sunkAt: 3, adrift: true },
        { ch: 'f', sunkAt: 6, adrift: false },
        { ch: 'v', sunkAt: 6, adrift: false },
        { ch: 'd', sunkAt: 6, adrift: false },
        { ch: 'd', sunkAt: 6, adrift: false },
        { ch: 'b', sunkAt: 6, adrift: false },
        { ch: 'v', sunkAt: 6, adrift: false },
        { ch: 't', sunkAt: 6, adrift: false },
        { ch: 'a', sunkAt: 10, adrift: false },
        { ch: 'j', sunkAt: 3, adrift: false },
        { ch: 'a', sunkAt: 10, adrift: false },
        { ch: 'f', sunkAt: 6, adrift: false },
      ],
      sunkLetters: [], sunkLost: 0,
      grab: { letter: 'J', worth: 500, drag: 1000, fuse: 1 },
      hard: null,
      current: 'THAT',
      formula: 'DOCK 65 x 4 x 10 x 2 = 5,200',
    };
  }
  if (name === 'hard') {
    return {
      screen: 'play',
      tideIndex: 6, tideName: 'Storm Tide', tideKind: 'STORM',
      clock: 7, score: 215835, timeIntoTide: 38,
      chain: { words: HARD_CHAIN, mult: 6 },
      rack: [
        { ch: 'g', sunkAt: 42, adrift: false },
        { ch: 'c', sunkAt: 40, adrift: false },
        { ch: 'a', sunkAt: 44, adrift: false },
        { ch: 'h', sunkAt: 41, adrift: false },
        { ch: 'o', sunkAt: 43, adrift: false },
        { ch: 'g', sunkAt: 40, adrift: false },
        { ch: 'p', sunkAt: 41, adrift: false },
        { ch: 'i', sunkAt: 43, adrift: false },
        { ch: 'n', sunkAt: 42, adrift: false },
        { ch: 'b', sunkAt: 40, adrift: false },
        { ch: 'l', sunkAt: 41, adrift: false },
        { ch: 'i', sunkAt: 43, adrift: false },
      ],
      sunkLetters: ['j', 'f', 'v', 'd', 'd', 'b', 'v', 't', 'f', 'j', 'l', 'x', 'a', 'a', 'm', 'w', 'u', 'f', 'c', 'a', 'a', 'a', 'a', 'j', 'k', 't', 'q', 'i', 'e', 'a', 'q', 'j', 'w', 'l', 'h', 'p', 'j', 'u', 'z', 'q', 's', 'q', 'q', 'l', 'k', 'h', 'z', 'b', 'd', 'f', 's', 'k', 'u', 'w', 'd', 'n', 'x', 'v', 'e', 'w', 'i', 'e', 'd', 'j', 'a'],
      sunkLost: 4660,
      grab: null,
      hard: { letter: 'J', drag: 1000, missedWord: 'RECIPE', missedValue: 480 },
      current: 'THAT',
      formula: 'REEF 45 x 4 x 5 x 2 = 1,800',
    };
  }
  if (name === 'howto') {
    return {
      screen: 'howto',
      tideIndex: 0, tideName: 'First Light', tideKind: 'CALM',
      clock: 45, score: 0, timeIntoTide: 0,
      chain: { words: [], mult: 1 },
      rack: [],
      sunkLetters: [], sunkLost: 0,
      grab: null, hard: null,
      current: '',
      formula: '',
    };
  }
  if (name === 'receipt') {
    return {
      screen: 'receipt',
      tideIndex: 6, tideName: 'Storm Tide', tideKind: 'STORM',
      clock: 0, score: 214680, timeIntoTide: 45,
      chain: { words: HARD_CHAIN, mult: 6 },
      rack: [],
      sunkLetters: [], sunkLost: 0,
      grab: null, hard: null,
      current: '',
      formula: '49 words · chain 174,725',
      receipt: {
        tides: [
          { name: 'First Light', kind: 'CALM', raw: 2430, sunk: 1145, adriftDrag: 0, decision: 'BANK', doubled: null, banked: 1285 },
          { name: 'The Swell', kind: 'CALM', raw: 28905, sunk: 880, adriftDrag: 0, decision: 'BANK', doubled: null, banked: 28025 },
          { name: 'Crosscurrent', kind: 'ROUGH', raw: 33650, sunk: 1915, adriftDrag: 0, decision: 'DOUBLE', doubled: 'won', banked: 63470 },
          { name: 'The Surge', kind: 'ROUGH', raw: 42350, sunk: 1530, adriftDrag: 0, decision: 'BANK', doubled: null, banked: 40820 },
          { name: 'Whitecaps', kind: 'ROUGH', raw: 35900, sunk: 2325, adriftDrag: 0, decision: 'SWAP', doubled: null, banked: 33525 },
          { name: 'The Flood', kind: 'STORM', raw: 28600, sunk: 4610, adriftDrag: 0, decision: 'DOUBLE', doubled: 'won', banked: 47980 },
          { name: 'Storm Tide', kind: 'STORM', raw: 5390, sunk: 4815, adriftDrag: 1000, decision: 'BANK', doubled: null, banked: -425 },
        ],
        total: 214680,
        rawTotal: 177225,
        sunkTotal: 17220,
        dragTotal: 1000,
        doubleGain: 55725,
        swapCost: 50,
        tideLog: [
          { name: 'Crosscurrent', banked: 63470 },
          { name: 'The Flood', banked: 47980 },
          { name: 'The Surge', banked: 40820 },
          { name: 'Whitecaps', banked: 33525 },
          { name: 'The Swell', banked: 28025 },
        ],
        bestRun: BEST_RUN,
        missed: { word: 'RECIPE', value: 480 },
      },
    };
  }
  return null;
}
