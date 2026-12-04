// sim.mjs — the WORDTIDE v2 simulator: a full 7-tide playthrough by the
// REAL game logic (config.js, words.js, tide.js, chain.js, decisions.js),
// seed 11, a scripted word list, and scripted ADRIFT actions. The rack is
// replenished: when a letter sinks, a fresh letter washes in at once, so
// the rack always holds 12 letters and the game stays alive to the end of
// every tide. It prints every number the screenshots and the receipt must
// show, and asserts the invariants: every word is in the dictionary, every
// word links to the previous one, no word repeats, every tide row adds up,
// the total adds up, the dictionary count matches the title, and the best
// missed word is a real dictionary word playable from the final rack.
// Run twice; the output must be byte-identical.
// Usage: node sim.mjs
import { TIDE_COUNT, TIDE_KINDS, TIDE_NAMES, TIDE_SECONDS, ADRIFT_SINK_SECONDS } from './game/src/config.js';
import { WORD_COUNT, isWord, letterValue, isRare, bestMissedWord } from './game/src/words.js';
import { makeRng } from './game/src/random.js';
import { makeRack, dealLetter, sinkSeconds, letterWorth, adriftDrag, adriftPool } from './game/src/tide.js';
import { makeChain, playWord, snapChain, chainTotal } from './game/src/chain.js';
import { applyDecision } from './game/src/decisions.js';

const SEED = 11;

// Scripted words, per tide. Each word must be in the dictionary, share a
// letter with the previous word (the chain runs across tides), and never
// repeat. Tide 7 is the adrift disaster: the chain snaps at its start.
const SCRIPT = [
  ['tide', 'tides', 'flood', 'rope'],                                        // 1 CALM
  ['age', 'ahead', 'use', 'home', 'rock', 'jack', 'voice', 'spain', 'speak'], // 2 CALM
  ['teaching', 'agree', 'asian', 'sand', 'readers', 'came'],                  // 3 ROUGH
  ['cheap', 'goes', 'pics', 'vice', 'spirit', 'vote', 'move', 'film', 'lack', 'babe', 'guide'], // 4 ROUGH
  ['plug', 'light', 'storm', 'moon', 'ocean', 'anchor', 'coral', 'lagoon'],   // 5 ROUGH
  ['along', 'start', 'wave', 'sale', 'lock', 'dock'],                         // 6 STORM
  ['knot', 'net', 'wet', 'tower', 'reef'],                                    // 7 STORM
];

// End-of-tide decisions, per tide (null = BANK).
const DECISIONS = [null, null, 'DOUBLE', null, 'SWAP', 'DOUBLE', null];

// ADRIFT plan, per tide (1-based): what happens to the adrift letter on
// this tide's rack (the first rare letter passed up last tide, back worth
// x2, sinking in 3s). Default is 'grab' (bank x2). Tide 7 is the disaster:
// let it sink (drag -2x + chain snap).
const ADRIFT_PLAN = { 7: 'sink' };

function assert(cond, msg) {
  if (!cond) {
    console.error('ASSERT FAILED: ' + msg);
    process.exit(1);
  }
}

/** A fresh letter washing in at time t (sinks t + its sink clock later). */
function dealFresh(rng, kind, t) {
  const ch = dealLetter(rng, kind);
  return { ch, sunkAt: t + sinkSeconds(kind, ch), adrift: false };
}

const rng = makeRng(SEED);
const chain = makeChain();
const played = new Set();
let carry = [];          // adrift letters carried into this tide (at most 1)
let adriftGrabbed = 0;
let adriftDragged = 0;
let adriftGrabValue = 0;
let adriftDragValue = 0;
const tides = [];
let score = 0;
const log = [];

for (let ti = 0; ti < TIDE_COUNT; ti++) {
  const kind = TIDE_KINDS[ti];
  const rack = makeRack(rng, kind, carry);
  const words = SCRIPT[ti];
  const plan = ADRIFT_PLAN[ti + 1] || 'grab';
  const wordTimes = words.map((_, i) => Math.round((i + 1) * TIDE_SECONDS / (words.length + 1)));

  let raw = 0;
  let sunk = 0;
  let dragThisTide = 0;
  const sunkLetters = [];      // letters that sank this tide (cumulative)
  let poolCandidate = null;    // first rare that sinks this tide
  let sunkAt2 = 0, sunkAt38 = 0, sunkAt41 = 0;
  let rackAt2 = null, rackAt38 = null, rackAt41 = null;
  let sunkLettersAt2 = [], sunkLettersAt38 = [], sunkLettersAt41 = [];
  const adriftLetters = rack.filter((l) => l.adrift).map((l) => ({ ch: l.ch, worth: letterWorth(l), drag: adriftDrag(l) }));

  for (let t = 1; t <= TIDE_SECONDS; t++) {
    // Adrift grab at t=1 (before the 3s fuse runs out).
    if (t === 1 && plan === 'grab') {
      for (let i = 0; i < rack.length; i++) {
        if (rack[i].adrift) {
          const worth = letterWorth(rack[i]);
          raw += worth;
          adriftGrabbed++;
          adriftGrabValue += worth;
          log.push(`tide ${ti + 1}: GRABBED adrift ${rack[i].ch.toUpperCase()} +${worth}`);
          rack[i] = dealFresh(rng, kind, t);
        }
      }
    }
    // Sink processing: every letter whose clock ran out sinks and is
    // replaced at once by a fresh letter.
    for (let i = 0; i < rack.length; i++) {
      if (rack[i].sunkAt <= t) {
        const letter = rack[i];
        if (letter.adrift) {
          // Sinks adrift: drag + chain snap (one chance only).
          const drag = adriftDrag(letter);
          dragThisTide += drag;
          adriftDragged++;
          adriftDragValue += drag;
          snapChain(chain, `${letter.ch.toUpperCase()} went under adrift`);
          log.push(`tide ${ti + 1}: adrift ${letter.ch.toUpperCase()} went under, drag -${drag}, chain snapped`);
        } else {
          sunk += letterValue(letter.ch);
          sunkLetters.push(letter.ch);
          if (!poolCandidate && isRare(letter.ch)) poolCandidate = letter.ch;
        }
        rack[i] = dealFresh(rng, kind, t);
      }
    }
    // Play the words scheduled at this second.
    wordTimes.forEach((wt, wi) => {
      if (wt !== t) return;
      const word = words[wi];
      assert(isWord(word), `tide ${ti + 1}: "${word}" is not in the dictionary`);
      assert(!played.has(word), `tide ${ti + 1}: "${word}" was already played`);
      const rec = playWord(chain, word, kind.mult);
      assert(rec, `tide ${ti + 1}: "${word}" does not link to the previous word`);
      assert(rec.link || chain.words.length === 1, `tide ${ti + 1}: "${word}" has no link letter`);
      played.add(word);
      raw += rec.roll;
    });
    // Snapshots for the staged frames.
    if (t === 2) { rackAt2 = rack.map((l) => ({ ...l })); sunkAt2 = sunk; sunkLettersAt2 = [...sunkLetters]; }
    if (t === 38) { rackAt38 = rack.map((l) => ({ ...l })); sunkAt38 = sunk; sunkLettersAt38 = [...sunkLetters]; }
    if (t === 41) { rackAt41 = rack.map((l) => ({ ...l })); sunkAt41 = sunk; sunkLettersAt41 = [...sunkLetters]; }
  }

  const tide = {
    name: TIDE_NAMES[ti],
    kind: kind.name,
    raw,
    sunk,
    sunkAt2,
    sunkAt38,
    sunkAt41,
    adriftDrag: dragThisTide,
    decision: DECISIONS[ti] || 'BANK',
    doubled: null,
    banked: 0,
    rack: rack.map((l) => ({ ch: l.ch, sunkAt: l.sunkAt, adrift: l.adrift })),
    rackAt2,
    rackAt38,
    rackAt41,
    sunkLetters,
    sunkLettersAt2,
    sunkLettersAt38,
    sunkLettersAt41,
    adriftLetters,
    chainAfter: chain.words.length,
    chainMultAfter: chain.mult,
  };
  tides.push(tide);

  // Next tide's adrift carry: the first rare letter passed up this tide.
  carry = poolCandidate ? [poolCandidate] : [];
  log.push(`tide ${ti + 1} (${kind.name}): raw ${raw}, sunk -${sunk}, drag -${dragThisTide}, chain x${chain.mult} after, adrift next: [${carry.join(', ')}]`);
}

// Apply DOUBLE with the next tide's raw.
for (let ti = 0; ti < TIDE_COUNT; ti++) {
  const nextRaw = ti + 1 < TIDE_COUNT ? tides[ti + 1].raw : tides[ti].raw;
  applyDecision(tides[ti], nextRaw);
  score += tides[ti].banked;
}

// Best word you missed, from the final tide's end rack (the letters the
// player had in the final tide).
const finalRack = tides[TIDE_COUNT - 1].rack.map((l) => l.ch);
const missed = bestMissedWord(finalRack, played);
assert(missed, 'no missed word found on the final rack');
assert(isWord(missed.word), `missed word "${missed.word}" is not in the dictionary`);
assert(!played.has(missed.word), `missed word "${missed.word}" was played`);

// Invariants.
assert(WORD_COUNT === 3164, `dictionary count ${WORD_COUNT} != 3164 (title number)`);
const rawTotal = tides.reduce((s, t) => s + t.raw, 0);
const sunkTotal = tides.reduce((s, t) => s + t.sunk, 0);
const dragTotal = tides.reduce((s, t) => s + t.adriftDrag, 0);
const bankedTotal = tides.reduce((s, t) => s + t.banked, 0);
assert(bankedTotal === score, 'banked total != running score');
for (const t of tides) {
  let expect = t.raw - t.sunk - t.adriftDrag;
  if (t.decision === 'SWAP') expect += -50;
  if (t.decision === 'DOUBLE') expect = t.doubled === 'won' ? expect * 2 : 0;
  assert(t.banked === expect, `tide ${t.name}: banked ${t.banked} != ${expect}`);
}
assert(adriftGrabbed >= 1, 'no adrift letter was grabbed');
assert(adriftDragged >= 1, 'no adrift letter dragged');

console.log('WORDTIDE v2 sim (seed 11)');
console.log('dictionary: ' + WORD_COUNT + ' words');
console.log('words played: ' + played.size);
console.log('chain total: ' + chainTotal(chain));
console.log('adrift grabbed: ' + adriftGrabbed + ' (+' + adriftGrabValue + ')');
console.log('adrift dragged: ' + adriftDragged + ' (-' + adriftDragValue + ')');
console.log('raw ' + rawTotal + ' - sunk ' + sunkTotal + ' - drag ' + dragTotal + ' = banked ' + bankedTotal);
const doubleGain = tides.filter((t) => t.doubled === 'won').reduce((s, t) => s + (t.banked - (t.raw - t.sunk - t.adriftDrag)), 0);
const swapCost = tides.filter((t) => t.decision === 'SWAP').length * 50;
console.log('DOUBLE gain: +' + doubleGain + '  SWAP cost: -' + swapCost + '  check: ' + (rawTotal - sunkTotal - dragTotal + doubleGain - swapCost) + ' == ' + bankedTotal);
console.log('BEST WORD YOU MISSED: ' + missed.word.toUpperCase() + ' +' + missed.value);
console.log('--- tide log ---');
for (const t of tides) {
  console.log(`${t.name} (${t.kind}): raw ${t.raw} sunk -${t.sunk} drag -${t.adriftDrag} ${t.decision}${t.doubled ? ' ' + t.doubled : ''} -> banked ${t.banked}`);
}
console.log('--- events ---');
for (const line of log) console.log(line);
console.log('--- staged data (for shots.js) ---');
const banked16 = tides.slice(0, 6).reduce((s, t) => s + t.banked, 0);
const t7 = tides[6];
console.log('cover score (banked 1-6 - tide7 sunk@2s): ' + (banked16 - t7.sunkAt2));
console.log('cover chain last 10 (tide 7 @ t=2, before tide-7 words): ' + JSON.stringify(chain.words.slice(0, 44).slice(-10).map((w) => ({ word: w.word, roll: w.roll, link: w.link, chain: w.chain }))));
console.log('cover adrift (tide 7): ' + JSON.stringify(t7.adriftLetters));
console.log('cover rack @ t=2: ' + JSON.stringify(t7.rackAt2));
console.log('cover sunk@2s: ' + t7.sunkAt2 + ' letters: ' + JSON.stringify(t7.sunkLettersAt2));
console.log('hard score (banked 1-6 + tide7 raw - tide7 sunk@38s): ' + (banked16 + t7.raw - t7.sunkAt38));
console.log('hard chain last 10 (tide 7 @ t=38): ' + JSON.stringify(chain.words.slice(-10).map((w) => ({ word: w.word, roll: w.roll, link: w.link, chain: w.chain }))));
console.log('hard rack @ t=38: ' + JSON.stringify(t7.rackAt38));
console.log('hard sunk@38s: ' + t7.sunkAt38 + ' letters: ' + JSON.stringify(t7.sunkLettersAt38));
console.log('hard tide 6 rack @ t=41: ' + JSON.stringify(tides[5].rackAt41));
console.log('tide 7 formula (newest word): ' + JSON.stringify(chain.words[chain.words.length - 1]));
console.log('best run (11-word window with the highest total rolls): ' + (() => {
  let best = null;
  for (let i = 0; i + 11 <= chain.words.length; i++) {
    const win = chain.words.slice(i, i + 11);
    const total = win.reduce((s, w) => s + w.roll, 0);
    if (!best || total > best.total) best = { total, win };
  }
  return JSON.stringify(best.win.map((w) => ({ word: w.word, roll: w.roll, link: w.link }))) + ' total ' + best.total;
})());
console.log('final rack: ' + JSON.stringify(finalRack));
console.log('OK');
