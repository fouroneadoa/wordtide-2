// words.js — the dictionary lookup and the letter values.
// The word list itself lives in words-data.js (generated in-session from
// the google-10000-english frequency list + tide/sea words). This file is
// the logic: membership, base values, rarity, draw weights, and the
// "best word you missed" search the receipt uses.

// Words are 3-8 letters. Letter values: vowels 10, common consonants
// 10-20, rare J/Q/X/Z 250-300 — a rare letter is worth a whole word, so
// letting one sink (or go adrift) really costs.
import { WORDS_TEXT } from './words-data.js';

export const WORDS = WORDS_TEXT.split(' ');
export const WORD_COUNT = WORDS.length;
const SET = new Set(WORDS);

export function isWord(w) {
  return typeof w === 'string' && w.length >= 3 && w.length <= 8 && SET.has(w.toLowerCase());
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
export const RARE = new Set(['j', 'q', 'x', 'z']);

export const LETTER_VALUES = {
  a: 10, b: 15, c: 20, d: 15, e: 10, f: 15, g: 15, h: 10, i: 10, j: 250,
  k: 20, l: 10, m: 15, n: 10, o: 10, p: 20, q: 300, r: 10, s: 10, t: 10,
  u: 10, v: 20, w: 15, x: 250, y: 15, z: 250,
};

export function letterValue(ch) {
  return LETTER_VALUES[ch.toLowerCase()] ?? 10;
}
export function wordBaseValue(word) {
  let total = 0;
  for (const ch of word.toLowerCase()) total += letterValue(ch);
  return total;
}
export function isVowel(ch) { return VOWELS.has(ch.toLowerCase()); }
export function isRare(ch) { return RARE.has(ch.toLowerCase()); }

/** Draw weights for the rack: vowels wash in often, rare letters rarely. */
export function drawWeight(ch) {
  if (isRare(ch)) return 2;
  if (isVowel(ch)) return 9;
  return 5;
}

/**
 * Best word you missed: the highest-value dictionary word that can be
 * built from the given rack letters (each letter used at most as often as
 * it appears on the rack), 3-8 letters, that was NOT played before.
 * Value = base value x length (the same shape as a roll, before the chain
 * and tide multipliers). Returns { word, value } or null.
 * Abbreviations (qty, etc) are skipped: the missed word should be a word
 * a player recognises, not a dictionary artefact.
 */
const ABBREV = new Set(['qty', 'etc', 'vs', 'mr', 'mrs', 'dr', 'st', 'ft']);
export function bestMissedWord(rackLetters, playedSet) {
  const counts = {};
  for (const ch of rackLetters) counts[ch] = (counts[ch] ?? 0) + 1;
  let best = null;
  for (const word of WORDS) {
    if (playedSet.has(word)) continue;
    if (ABBREV.has(word)) continue;
    if (word.length < 3 || word.length > 8) continue;
    const need = {};
    let ok = true;
    for (const ch of word) {
      need[ch] = (need[ch] ?? 0) + 1;
      if (need[ch] > (counts[ch] ?? 0)) { ok = false; break; }
    }
    if (!ok) continue;
    const value = wordBaseValue(word) * word.length;
    if (!best || value > best.value) best = { word, value };
  }
  return best;
}
