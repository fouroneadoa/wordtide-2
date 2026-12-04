// decisions.js — the three priced decisions at the end of every tide.
// BANK takes the tide safe. DOUBLE doubles the tide — but the doubled tide
// is lost if the NEXT tide scores under 100, so it is a bet on the next
// tide, not a free multiplier. SWAP pays 50 to trade 3 sunk letters for 3
// fresh ones. The price is printed on the button and really charged: the
// receipt shows every decision and its cost.

import { DECISIONS, DOUBLE_FLOOR } from './config.js';

/**
 * Apply an end-of-tide decision to a tide record.
 * tide: { raw, sunk, adriftDrag, decision, banked, doubled }.
 * nextTideRaw is the next tide's raw score (needed for DOUBLE).
 * Returns the tide record with banked filled in.
 */
export function applyDecision(tide, nextTideRaw) {
  const d = tide.decision;
  let banked = tide.raw - tide.sunk - tide.adriftDrag;
  if (d === 'SWAP') banked += DECISIONS.SWAP.price; // -50
  if (d === 'DOUBLE') {
    if (nextTideRaw !== null && nextTideRaw < DOUBLE_FLOOR) {
      tide.doubled = 'lost';
      banked = 0; // the doubled tide is lost entirely
    } else {
      tide.doubled = 'won';
      banked = banked * 2;
    }
  } else {
    tide.doubled = null;
  }
  tide.banked = banked;
  return tide;
}

/** The three decision labels, for the buttons. */
export function decisionLabels() {
  return [
    { key: 'BANK', ...DECISIONS.BANK },
    { key: 'DOUBLE', ...DECISIONS.DOUBLE },
    { key: 'SWAP', ...DECISIONS.SWAP },
  ];
}
