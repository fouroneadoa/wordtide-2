// tide.js — the rack, the sinking clock, and ADRIFT.
// A tide deals 12 letters. Every letter sinks on its own clock (vowels
// slowest, rare letters fastest; faster in ROUGH, fastest in STORM). A
// letter in its last 3 seconds is "sinking" and a rare one can be GRABBED
// (bank its value, cost 5s of clock). At the end of a tide, any rare
// letter still afloat goes ADRIFT for the next tide: worth x2, sinks in 3s.
// Let an adrift letter sink and it drags -2x its value out of the tide
// score AND snaps the chain. Adrift is the v2 depth layer: a leftover that
// persists, grows, then punishes.

import { TIDE_KINDS, RACK_SIZE, GRAB_WINDOW, ADRIFT_MULT, ADRIFT_SINK_SECONDS, ADRIFT_DRAG_MULT } from './config.js';
import { isRare, isVowel, letterValue, drawWeight } from './words.js';
import { weightedPick } from './random.js';

export const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');

/** Sink time for a letter in a tide kind (seconds). */
export function sinkSeconds(kind, ch) {
  const s = kind.sink;
  if (isRare(ch)) return s.rare;
  if (isVowel(ch)) return s.vowel;
  return s.consonant;
}

/** Deal one letter: rare letters wash in more often in rougher tides. */
export function dealLetter(rng, kind) {
  const boost = kind.rareBoost;
  return weightedPick(rng, LETTERS, (ch) => (isRare(ch) ? drawWeight(ch) * boost : drawWeight(ch)));
}

/** A rack letter: { ch, sunkAt, adrift } — sunkAt is seconds into the tide. */
export function makeRack(rng, kind, adriftCarry) {
  const rack = [];
  // Adrift carry-over first: rare letters left afloat last tide, worth x2,
  // sinking in 3s. They keep their letter.
  for (const ch of adriftCarry) {
    rack.push({ ch, sunkAt: ADRIFT_SINK_SECONDS, adrift: true });
  }
  while (rack.length < RACK_SIZE) {
    const ch = dealLetter(rng, kind);
    rack.push({ ch, sunkAt: sinkSeconds(kind, ch), adrift: false });
  }
  return rack;
}

/** Letters still afloat at time t (seconds into the tide). */
export function afloat(rack, t) {
  return rack.filter((l) => t < l.sunkAt);
}
/** Letters that have sunk by time t. */
export function sunkBy(rack, t) {
  return rack.filter((l) => t >= l.sunkAt);
}
/** A letter is "sinking" (grabbable) in its last GRAB_WINDOW seconds. */
export function isSinking(letter, t) {
  return t < letter.sunkAt && letter.sunkAt - t <= GRAB_WINDOW;
}

/**
 * What a letter is worth when grabbed or when it sinks.
 * Adrift letters are worth x2 (that is the whole point of leaving them).
 */
export function letterWorth(letter) {
  return letterValue(letter.ch) * (letter.adrift ? ADRIFT_MULT : 1);
}

/**
 * The adrift drag: what an adrift letter costs when it sinks while adrift.
 * -2x its (already doubled) value, and the chain snaps (handled in chain.js).
 */
export function adriftDrag(letter) {
  return letterValue(letter.ch) * ADRIFT_MULT * ADRIFT_DRAG_MULT;
}

/** The first rare letter that sank this tide (and was not grabbed) — it
 *  goes adrift next tide: it comes back worth x2, sinking in 3s. Only the
 *  first one: one live adrift decision per tide, not a pile. */
export function adriftPool(rack, sunkLetters) {
  const first = sunkLetters.find((l) => isRare(l.ch));
  return first ? [first.ch] : [];
}
