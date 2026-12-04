// gen-words.mjs — generate the WORDTIDE v2 dictionary in this session.
// Source: google-10000-english 20k frequency list (first 3,000 by frequency),
// 3-8 letters, alpha only; degenerate entries removed (all-identical letters,
// Roman numerals); plus sea/tide words the game needs. Output: words-data.js
// with WORDS_TEXT (space-separated, frequency order). Run: node gen-words.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const RAW = readFileSync('/tmp/google-20k.txt', 'utf8').split('\n').map((s) => s.trim());

// The frequency list's top is dominated by 1-2 letter function words (of, to,
// a, in, ...): the first 3,000 lines yield only ~2,400 words of 3-8 letters.
// Take the first 4,000 lines so the dictionary lands near 3,000 words.

const ROMAN = new Set([
  'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x',
  'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi', 'xvii', 'xviii', 'xix', 'xx',
]);

const SEA = [
  'tide', 'tides', 'buoy', 'buoys', 'anchor', 'sail', 'sails', 'sailed',
  'sailor', 'ocean', 'wave', 'waves', 'surf', 'sand', 'beach', 'shore',
  'coast', 'coral', 'shell', 'shells', 'pearl', 'pearls', 'shark', 'whale',
  'crab', 'crabs', 'seal', 'seals', 'storm', 'storms', 'wind', 'fog',
  'mist', 'moon', 'ebb', 'flow', 'flood', 'drift', 'rope', 'ropes',
  'knot', 'knots', 'dock', 'pier', 'boat', 'boats', 'ship', 'ships',
  'raft', 'rafts', 'oar', 'net', 'hook', 'deep', 'salt', 'foam',
  'gull', 'clam', 'kelp', 'reef', 'reefs', 'lagoon', 'harbor', 'island',
  'isle', 'cape', 'bay', 'cove', 'cliff', 'swell', 'squall', 'gale',
  'abyss', 'inlet', 'jetty', 'quay', 'quays', 'ale', 'plug', 'plugs',
  'babe', 'carton', 'crate', 'cabin', 'lantern', 'compass', 'rudder',
];

function ok(w) {
  if (w.length < 3 || w.length > 8) return false;
  if (!/^[a-z]+$/.test(w)) return false;
  if (/^(.)\1+$/.test(w)) return false; // all-identical letters (iii, aaa)
  if (ROMAN.has(w)) return false;
  return true;
}

const seen = new Set();
const out = [];
for (const w of RAW.slice(0, 4000)) {
  const lw = w.toLowerCase();
  if (!ok(lw) || seen.has(lw)) continue;
  seen.add(lw);
  out.push(lw);
}
const base = out.length;
for (const w of SEA) {
  if (!ok(w) || seen.has(w)) continue;
  seen.add(w);
  out.push(w);
}

const header = `// WORDTIDE dictionary data: ${out.length} common English words (3-8 letters).
// Source: first20hours/google-10000-english frequency list (first 4,000 by frequency)
// plus ${out.length - base} tide/sea words the game needs.
// Degenerate entries removed: all-identical letters (iii) and Roman numerals.
// Generated in-session by gen-words.mjs; the lookup logic lives in words.js.
export const WORDS_TEXT = '${out.join(' ')}';
`;

writeFileSync('game/src/words-data.js', header);
console.log(`base=${base} sea_added=${out.length - base} total=${out.length}`);
console.log(`first 12: ${out.slice(0, 12).join(' ')}`);
console.log(`sea added: ${out.slice(base).join(' ')}`);
