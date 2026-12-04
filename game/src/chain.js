// chain.js — the chain: validation, scoring, and the snap.
// A word after the first must share at least one letter with the word
// before it. The link letter is the first letter the two words share.
// ROLL = (sum of letter values) x (word length) x (chain mult) x (tide
// mult). The chain mult starts at x1 and grows +1 per linked word, so a
// long chain is where the money is — and a snap (link letter sinks, or an
// adrift letter drags) drops it back to x1. That is the priced decision
// at the core of the game: every word is a roll, and the chain is the bet.

import { wordBaseValue } from './words.js';
import { CHAIN_MAX } from './config.js';

/** First letter the two words share (lowercase), or null. */
export function linkLetter(prev, next) {
  for (const ch of next.toLowerCase()) {
    if (prev.toLowerCase().includes(ch)) return ch;
  }
  return null;
}

/**
 * Score one played word.
 * Returns { base, len, chain, tide, roll, link } where roll is the points
 * and link is the shared letter (null for the first word of a chain).
 * The roll is rounded to a whole number: a score with decimals is not a
 * score a player can read.
 */
export function scoreWord(word, prevWord, chainMult, tideMult) {
  const base = wordBaseValue(word);
  const len = word.length;
  const link = prevWord ? linkLetter(prevWord, word) : null;
  const roll = Math.round(base * len * chainMult * tideMult);
  return { base, len, chain: chainMult, tide: tideMult, roll, link };
}

/**
 * A chain: the ordered list of played words with their scores.
 * { words: [{ word, roll, link, base, len, chain, tide }], mult }
 */
export function makeChain() {
  return { words: [], mult: 1 };
}

/** Play a word onto the chain. Returns its score record, or null if the
 *  word does not link (and the chain is non-empty). The chain mult grows
 *  +1 per linked word up to CHAIN_MAX: without the cap the late words
 *  would be worth 40x the early ones and the whole game would be decided
 *  by the last tide. */
export function playWord(chain, word, tideMult) {
  const prev = chain.words.length ? chain.words[chain.words.length - 1].word : null;
  if (prev && !linkLetter(prev, word)) return null;
  const rec = scoreWord(word, prev, chain.mult, tideMult);
  chain.words.push({ word, ...rec });
  chain.mult = Math.min(chain.mult + 1, CHAIN_MAX);
  return rec;
}

/** Snap the chain back to x1 (link letter sank, or an adrift drag).
 *  Returns the reason string for the screen. */
export function snapChain(chain, reason) {
  const was = chain.mult;
  chain.mult = 1;
  return { was, reason };
}

/** Total of a chain's rolls. */
export function chainTotal(chain) {
  return chain.words.reduce((s, w) => s + w.roll, 0);
}
