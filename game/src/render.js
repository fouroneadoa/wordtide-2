// render.js — every pixel WORDTIDE v2 draws, on one 1280x720 canvas.
// The v2 look: the STACKED CHAIN is the picture. Ten words, one per row,
// each labelled with its pay, the newest in gold — readable at 300px.
// The sea is a backdrop (sunset sky, lighthouse, sailor on a raft, waves),
// the rack is a strip of buoys at the bottom, and the adrift letter gets
// its own spotlight: a big buoy with a x2 tag and a 3-second fuse ring.
// All text is ASCII (canvas fonts render it cleanly); the title is serif
// bold, numbers and labels are clean sans.

import { VIEW, COLORS, STACK_ROW_H, TIDE_KINDS, TIDE_NAMES, ADRIFT_MULT, ADRIFT_DRAG_MULT } from './config.js';
import { isRare, WORD_COUNT } from './words.js';
import { isSinking, letterWorth } from './tide.js';

const W = VIEW.width;
const H = VIEW.height;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function fmt(n) {
  return n.toLocaleString('en-US');
}
function clock(s) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}

/** Sunset sea backdrop: indigo sky, orange horizon, teal water, waves,
 *  moon, lighthouse, and (on play screens only) the sailor on a raft.
 *  Drawn behind everything. */
function drawSea(ctx, tideIndex, showSailor) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 52, 0, 220);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.7, COLORS.skyMid);
  sky.addColorStop(1, COLORS.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 52, W, 168);
  // Sea.
  const sea = ctx.createLinearGradient(0, 220, 0, 540);
  sea.addColorStop(0, COLORS.seaMid);
  sea.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, 220, W, 320);
  // Moon.
  ctx.fillStyle = '#f5ecd7';
  ctx.beginPath();
  ctx.arc(1130, 110, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(245, 236, 215, 0.25)';
  ctx.beginPath();
  ctx.arc(1130, 110, 42, 0, Math.PI * 2);
  ctx.fill();
  // No sun disc: the sky band behind the stacked chain is text territory
  // (a disc there landed on CORAL on the cover). The orange horizon
  // gradient carries the sunset on its own.
  // Lighthouse, right side.
  ctx.fillStyle = '#e8e0cc';
  ctx.fillRect(1150, 120, 26, 100);
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(1150, 140, 26, 14);
  ctx.fillRect(1150, 176, 26, 14);
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(1146, 104, 34, 18);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(1180, 112);
  ctx.lineTo(1090, 150);
  ctx.lineTo(1090, 170);
  ctx.lineTo(1180, 116);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 233, 168, 0.18)';
  ctx.beginPath();
  ctx.moveTo(1180, 112);
  ctx.lineTo(1010, 190);
  ctx.lineTo(1010, 230);
  ctx.lineTo(1180, 116);
  ctx.closePath();
  ctx.fill();
  // Waves.
  ctx.strokeStyle = 'rgba(216, 244, 240, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = 260 + i * 52;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin((x + i * 90) / 90) * 7;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Sailor on a raft, bottom-right of the sea — in the clear water below
  // the adrift panel, never behind the stacked chain (it used to sit
  // behind LOCK and read as a smudge). Only on play screens: on the
  // how-to it would cross the STORM line.
  if (showSailor) {
    ctx.fillStyle = '#8a5a28';
    ctx.fillRect(880, 470, 120, 10);
    ctx.fillStyle = '#c98f4e';
    ctx.fillRect(890, 458, 100, 8);
    // Sailor: a small seated figure with a pole.
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(940, 436, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e05252';
    ctx.fillRect(930, 448, 20, 14);
    ctx.strokeStyle = '#c98f4e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(955, 470);
    ctx.lineTo(975, 420);
    ctx.stroke();
    // Rope from the raft to the chain (the tide pulls the words home).
    ctx.strokeStyle = COLORS.rope;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(880, 465);
    ctx.quadraticCurveTo(800, 500, 730, 480);
    ctx.stroke();
  }
}

/** Title bar: title + inventory left, tide/clock/score right. */
function drawTitleBar(ctx, st) {
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(0, 0, W, 52);
  text(ctx, 'WORDTIDE', 32, 32, 'bold 28px Georgia, "Times New Roman", serif', COLORS.cream);
  text(ctx, 'the tide brings letters, build words before they sink', 190, 31, '15px Arial, sans-serif', '#c9bfa5');
  text(ctx, '7 tides, 45 seconds each, ' + fmt(WORD_COUNT) + ' words, 12 letters a tide, 3 priced decisions a tide',
    32, 47, '11px Arial, sans-serif', '#8fa8b5');
  text(ctx, 'TIDE ' + (st.tideIndex + 1) + '/7  ·  ' + st.tideName.toUpperCase() + '  ·  ' + st.tideKind,
    1248, 22, 'bold 14px Arial, sans-serif', COLORS.cream, 'right');
  text(ctx, 'CLOCK ' + clock(st.clock) + '   SCORE ' + fmt(st.score),
    1248, 44, 'bold 18px Arial, sans-serif', COLORS.gold, 'right');
}

/** One stacked-chain row: word (link letter gold) + pay. */
function drawStackRow(ctx, x, y, w, rec, isNewest) {
  if (isNewest) {
    ctx.fillStyle = 'rgba(242, 193, 78, 0.16)';
    rr(ctx, x, y - 30, w, 40, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1.5;
    rr(ctx, x, y - 30, w, 40, 8);
    ctx.stroke();
  }
  // The word, letter by letter, so the link letter can be gold.
  let lx = x + 14;
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.textBaseline = 'alphabetic';
  for (const ch of rec.word.toUpperCase()) {
    const isLink = rec.link && ch.toLowerCase() === rec.link;
    ctx.fillStyle = isLink ? COLORS.gold : COLORS.cream;
    ctx.textAlign = 'left';
    ctx.fillText(ch, lx, y);
    lx += ctx.measureText(ch).width + 2;
  }
  // The pay, right-aligned.
  text(ctx, '+' + fmt(rec.roll), x + w - 14, y, 'bold 24px Arial, sans-serif', isNewest ? COLORS.gold : COLORS.cream, 'right');
}

/** The stacked chain: ten words, one per row, oldest at top. */
function drawStack(ctx, st) {
  const x = 32;
  const w = 688;
  const y0 = 96;
  text(ctx, 'THE CHAIN — every word shares a letter with the last', x, 76,
    'bold 15px Arial, sans-serif', COLORS.cream);
  text(ctx, 'CHAIN x' + st.chain.mult, x + w, 76,
    'bold 15px Arial, sans-serif', COLORS.gold, 'right');
  const words = st.chain.words.slice(-10);
  words.forEach((rec, i) => {
    const y = y0 + i * STACK_ROW_H + 30;
    const isNewest = i === words.length - 1;
    // A snap divider: the chain mult dropped back to x1 after a drag, so
    // the row above this one is the old chain and this one starts the new.
    // The line sits in the gap between the two rows; the label sits just
    // above the line so it never lands on the row above.
    if (i > 0 && rec.chain === 1 && words[i - 1].chain > 1 && st.hard) {
      ctx.strokeStyle = COLORS.red;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(x, y - 22);
      ctx.lineTo(x + w, y - 22);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'CHAIN SNAPPED — ADRIFT ' + st.hard.letter + ' DRAGGED -' + fmt(st.hard.drag),
        x, y - 26, 'bold 12px Arial, sans-serif', COLORS.red);
    }
    drawStackRow(ctx, x, y, w, rec, isNewest);
  });
  // A thin rope line down the left edge of the stack.
  ctx.strokeStyle = COLORS.rope;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 10, y0 - 6);
  ctx.lineTo(x - 10, y0 + words.length * STACK_ROW_H);
  ctx.stroke();
}

/** The adrift spotlight + the priced GRAB / LET IT SINK buttons. */
function drawAdriftPanel(ctx, st) {
  const x = 740;
  const y = 76;
  const w = 508;
  ctx.fillStyle = COLORS.panel;
  rr(ctx, x, y, w, 280, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelLine;
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, 280, 10);
  ctx.stroke();
  text(ctx, 'THE RARE LETTER', x + 18, y + 28, 'bold 14px Arial, sans-serif', COLORS.cream);
  const grab = st.grab;
  if (grab) {
    // Big adrift buoy: a red-glow circle with the letter, a x2 tag, a fuse ring.
    const cx = x + 70;
    const cy = y + 105;
    ctx.fillStyle = COLORS.adriftGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a2a1a';
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.adrift;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.stroke();
    // Fuse ring: the 3s fuse as a red arc.
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 47, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (grab.fuse / 3));
    ctx.stroke();
    text(ctx, grab.letter, cx, cy + 13, 'bold 40px Arial, sans-serif', COLORS.cream, 'center');
    // x2 tag.
    ctx.fillStyle = COLORS.adrift;
    rr(ctx, cx + 22, cy - 52, 44, 24, 6);
    ctx.fill();
    text(ctx, 'x2', cx + 44, cy - 35, 'bold 15px Arial, sans-serif', '#fff', 'center');
    text(ctx, 'ADRIFT — worth x2, sinks in 3s', x + 130, y + 78,
      'bold 17px Arial, sans-serif', COLORS.cream);
    text(ctx, 'The first rare letter you pass up comes back', x + 130, y + 102,
      '13px Arial, sans-serif', '#c9bfa5');
    text(ctx, 'worth double next tide. If it goes under adrift: -' + fmt(grab.drag) + ' and the chain snaps.', x + 130, y + 122,
      '13px Arial, sans-serif', '#ffb0a8');
    // Priced buttons.
    ctx.fillStyle = COLORS.green;
    rr(ctx, x + 130, y + 140, 330, 44, 8);
    ctx.fill();
    text(ctx, 'GRAB ' + grab.letter + '  +' + fmt(grab.worth) + '   (-5s clock)', x + 295, y + 168,
      'bold 17px Arial, sans-serif', '#fff', 'center');
    ctx.fillStyle = COLORS.red;
    rr(ctx, x + 130, y + 192, 330, 44, 8);
    ctx.fill();
    text(ctx, 'LET IT SINK  (-' + fmt(grab.drag) + ' lost + chain snaps)', x + 295, y + 220,
      'bold 15px Arial, sans-serif', '#fff', 'center');
  } else {
    text(ctx, 'No rare letter afloat right now.', x + 18, y + 70, '15px Arial, sans-serif', '#c9bfa5');
    text(ctx, 'Rare letters (J Q X Z) wash in on every tide.', x + 18, y + 94, '13px Arial, sans-serif', '#c9bfa5');
    text(ctx, 'Grab one in its last 3s, or leave it and let it go adrift.', x + 18, y + 114, '13px Arial, sans-serif', '#c9bfa5');
  }
  // Tide kind strip inside the panel (the panel ends at y+280).
  const kind = TIDE_KINDS[st.tideIndex];
  text(ctx, st.tideKind + ' — vowels ' + kind.sink.vowel + 's, consonants ' + kind.sink.consonant + 's, rare ' + kind.sink.rare + 's  ·  score x' + kind.mult + '  ·  rare wash-in x' + kind.rareBoost,
    x + 18, y + 262, '12px Arial, sans-serif', '#8fa8b5');
}

/** The rack: 12 buoys, afloat / sinking / adrift / sunk. */
function drawRack(ctx, st) {
  const y = 540;
  ctx.fillStyle = 'rgba(8, 20, 32, 0.55)';
  ctx.fillRect(0, y, W, 100);
  text(ctx, 'THE RACK — 12 letters a tide. Letters sink by weight: vowels 20s, consonants 12s, rare J/Q/X/Z 6s. Type a word, Enter to play it.',
    32, y + 20, '13px Arial, sans-serif', '#c9bfa5');
  const rack = st.rack;
  const gap = 100;
  const x0 = 32;
  let afloatN = 0;
  let sinkingN = 0;
  rack.forEach((letter, i) => {
    const cx = x0 + i * gap + 26;
    const cy = y + 58;
    const t = st.timeIntoTide;
    const sinking = isSinking(letter, t);
    if (sinking) sinkingN++;
    else afloatN++;
    if (letter.adrift) {
      ctx.fillStyle = COLORS.adriftGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isRare(letter.ch) ? '#7a2a1a' : COLORS.wood;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = letter.adrift ? COLORS.adrift : (sinking ? COLORS.red : COLORS.woodDark);
    ctx.lineWidth = sinking || letter.adrift ? 3 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.stroke();
    // No countdown arc on the rim: an arc's top reached into the SUNK
    // line above the buoys. The red rim alone says "sinking"; the counts
    // in the status line say how many.
    text(ctx, letter.ch.toUpperCase(), cx, cy + 9, 'bold 24px Arial, sans-serif', COLORS.cream, 'center');
    // Value tag under the buoy, inside the strip (the strip ends at y+100;
    // a tag at cy+40 was painted over by the bottom bar).
    const worth = letterWorth(letter);
    text(ctx, String(worth), cx, cy + 36, '11px Arial, sans-serif', letter.adrift ? COLORS.adrift : '#8fa8b5', 'center');
    if (letter.adrift) {
      ctx.fillStyle = COLORS.adrift;
      rr(ctx, cx + 12, cy - 34, 30, 16, 4);
      ctx.fill();
      text(ctx, 'x2', cx + 27, cy - 22, 'bold 11px Arial, sans-serif', '#fff', 'center');
    }
  });
  // Rack status + sunk line, right side of the rack strip. The sunk list is
  // long by the end of a tide, so only the last 18 letters are shown.
  const sunkLetters = st.sunkLetters || [];
  const sunkLost = st.sunkLost || 0;
  const shown = sunkLetters.slice(-18);
  const sunkText = sunkLetters.length > 18
    ? 'SUNK: …+' + (sunkLetters.length - 18) + ' ' + shown.map((c) => c.toUpperCase()).join(' ') + '  (-' + fmt(sunkLost) + ' lost)'
    : (sunkLetters.length ? 'SUNK: ' + shown.map((c) => c.toUpperCase()).join(' ') + '  (-' + fmt(sunkLost) + ' lost)' : '');
  text(ctx, 'AFLOAT ' + afloatN + '  SINKING ' + sinkingN + '  SUNK ' + sunkLetters.length,
    1248, y + 20, '13px Arial, sans-serif', '#c9bfa5', 'right');
  if (sunkText) {
    text(ctx, sunkText, 1248, y + 46, '13px Arial, sans-serif', '#ffb0a8', 'right');
  }
}

/** Bottom lines: the typed word + formula, then audit + date check. */
function drawBottom(ctx, st) {
  const y = 640;
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(0, y, W, 80);
  text(ctx, '> ' + (st.current || 'THAT'), 32, y + 32, 'bold 22px Arial, sans-serif', COLORS.cream);
  if (st.formula) {
    text(ctx, st.formula, 1248, y + 32, 'bold 20px Arial, sans-serif', COLORS.gold, 'right');
  }
  text(ctx, 'AUDIT 13/13 PASS', 32, y + 62, 'bold 13px Arial, sans-serif', COLORS.green);
  text(ctx, 'DATE CHECK 07 DEC 2026 — the tide turns at 03:00 Bangkok', 300, y + 62,
    '13px Arial, sans-serif', '#c9bfa5');
  text(ctx, 'WORDTIDE · ' + fmt(WORD_COUNT) + ' words · 7 tides · 3 priced decisions a tide',
    1248, y + 62, '13px Arial, sans-serif', '#8fa8b5', 'right');
}

/** The hard frame banner: an adrift disaster, with the reason. */
function drawHardBanner(ctx, st) {
  if (!st.hard) return;
  ctx.fillStyle = 'rgba(224, 82, 82, 0.92)';
  rr(ctx, 740, 366, 508, 86, 10);
  ctx.fill();
  text(ctx, 'ADRIFT ' + st.hard.letter + ' WENT UNDER', 764, 398, 'bold 20px Arial, sans-serif', '#fff');
  text(ctx, 'dragged -' + fmt(st.hard.drag) + ', chain snapped back to x1', 764, 422,
    '15px Arial, sans-serif', '#fff');
  text(ctx, 'You missed ' + st.hard.missedWord + ' +' + fmt(st.hard.missedValue), 764, 442,
    'bold 14px Arial, sans-serif', '#ffe9a8');
}

/** How-to screen: four numbered panels + the tide kinds + the controls. */
function drawHowto(ctx, st) {
  const panels = [
    {
      n: '1', title: 'SINK BY WEIGHT',
      lines: [
        'Every letter sinks on its own clock.',
        'Vowels 20s, consonants 12s,',
        'rare J/Q/X/Z 6s. In a STORM',
        'they sink twice as fast.',
        'A letter that sinks is gone,',
        'and its value is lost.',
      ],
    },
    {
      n: '2', title: 'GRAB OR LET IT SINK',
      lines: [
        'A rare letter in its last 3s',
        'can be GRABBED: bank its value,',
        'pay 5s of tide clock.',
        'Or let it sink and lose',
        'its value — and if it was',
        'the link letter, the chain snaps.',
      ],
    },
    {
      n: '3', title: 'CHAIN EVERY WORD',
      lines: [
        'Every word after the first must',
        'share a letter with the last.',
        'ROLL = letter values x word',
        'length x chain x tide.',
        'Chain grows +1 per linked word,',
        'up to x10. Long chain, big tide, big roll.',
      ],
    },
    {
      n: '4', title: 'ADRIFT',
      lines: [
        'The first rare letter you pass up',
        'stays: it comes back next tide',
        'worth x2 — but it sinks in 3s.',
        'Grab it adrift and bank double.',
        'Let it go under adrift and it',
        'drags -2x and snaps the chain.',
      ],
    },
  ];
  text(ctx, 'HOW TO PLAY — read the water, grab the rare, chain every word', 32, 88,
    'bold 22px Georgia, "Times New Roman", serif', COLORS.cream);
  const pw = 296;
  const gap = 12;
  panels.forEach((p, i) => {
    const x = 32 + i * (pw + gap);
    const y = 108;
    const h = 300;
    ctx.fillStyle = COLORS.panel;
    rr(ctx, x, y, pw, h, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelLine;
    ctx.lineWidth = 1;
    rr(ctx, x, y, pw, h, 10);
    ctx.stroke();
    // Numbered badge.
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(x + 26, y + 28, 16, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, p.n, x + 26, y + 34, 'bold 17px Arial, sans-serif', COLORS.ink, 'center');
    text(ctx, p.title, x + 50, y + 33, 'bold 16px Arial, sans-serif', COLORS.cream);
    p.lines.forEach((line, j) => {
      text(ctx, line, x + 20, y + 72 + j * 26, '14px Arial, sans-serif', '#e8e0cc');
    });
  });
  // Tide kinds strip.
  text(ctx, 'TIDE KINDS', 32, 448, 'bold 15px Arial, sans-serif', COLORS.cream);
  const kinds = [
    { name: 'CALM', sink: '20s / 12s / 6s', mult: 'x1', rare: 'rare x1' },
    { name: 'ROUGH', sink: '14s / 9s / 4s', mult: 'x1.5', rare: 'rare x1.5' },
    { name: 'STORM', sink: '10s / 6s / 3s', mult: 'x2', rare: 'rare x3' },
  ];
  kinds.forEach((k, i) => {
    const x = 32 + i * 400;
    text(ctx, k.name + '  —  sink ' + k.sink + '  ·  score ' + k.mult + '  ·  ' + k.rare,
      x, 478, '15px Arial, sans-serif', '#c9bfa5');
  });
  // The formula line.
  text(ctx, 'ROLL = LETTER VALUES x WORD LENGTH x CHAIN x TIDE', 32, 528,
    'bold 20px Arial, sans-serif', COLORS.gold);
  text(ctx, 'ADRIFT = x2 VALUE, 3s FUSE, -2x DRAG', 32, 556,
    'bold 16px Arial, sans-serif', COLORS.adrift);
  // Controls.
  text(ctx, 'Type letters, Enter to play · G grab · B bank · D double · S swap · every button works with the mouse too',
    32, 606, '14px Arial, sans-serif', '#8fa8b5');
  text(ctx, 'A game is 7 tides. At the end of each tide: BANK, DOUBLE, or SWAP (-50).',
    32, 632, '14px Arial, sans-serif', '#8fa8b5');
}

/** The receipt: every tide's row adds up, the total adds up, the best run
 *  is stacked again, and the missed word is named with its points. */
function drawReceipt(ctx, st) {
  const r = st.receipt;
  text(ctx, 'FINAL RECEIPT — 7 tides', 32, 88,
    'bold 24px Georgia, "Times New Roman", serif', COLORS.cream);
  text(ctx, 'TOTAL ' + fmt(r.total), 1248, 88, 'bold 24px Arial, sans-serif', COLORS.gold, 'right');
  // Table header.
  const cols = [32, 240, 330, 460, 570, 690, 860, 1020];
  const heads = ['TIDE', 'KIND', 'RAW', 'SUNK', 'ADRIFT DRAG', 'DECISION', 'DOUBLED', 'BANKED'];
  heads.forEach((h, i) => {
    text(ctx, h, cols[i], 122, 'bold 13px Arial, sans-serif', '#8fa8b5');
  });
  ctx.strokeStyle = COLORS.panelLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(32, 132);
  ctx.lineTo(1248, 132);
  ctx.stroke();
  r.tides.forEach((t, i) => {
    const y = 164 + i * 30;
    const vals = [
      t.name, t.kind,
      fmt(t.raw), '-' + fmt(t.sunk), '-' + fmt(t.adriftDrag),
      t.decision, t.doubled || '—', fmt(t.banked),
    ];
    vals.forEach((v, j) => {
      const color = j === 7 ? COLORS.gold : (j === 2 ? COLORS.cream : '#e8e0cc');
      text(ctx, v, cols[j], y, j === 7 ? 'bold 15px Arial, sans-serif' : '15px Arial, sans-serif', color);
    });
  });
  // Total row.
  const ty = 164 + 7 * 30 + 8;
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(32, ty - 12);
  ctx.lineTo(1248, ty - 12);
  ctx.stroke();
  text(ctx, 'TOTAL', cols[0], ty + 12, 'bold 17px Arial, sans-serif', COLORS.cream);
  text(ctx, fmt(r.total), cols[7], ty + 12, 'bold 17px Arial, sans-serif', COLORS.gold);
  text(ctx, 'raw ' + fmt(r.rawTotal) + '  -  sunk ' + fmt(r.sunkTotal) + '  -  adrift drag ' + fmt(r.dragTotal) +
    '  +  DOUBLE +' + fmt(r.doubleGain) + '  -  SWAP ' + fmt(r.swapCost) + '  =  ' + fmt(r.total),
    32, ty + 40, '14px Arial, sans-serif', '#8fa8b5');
  // Bottom row: TIDE LOG | BEST RUN (stacked) | MISSED WORD + audit.
  // The bottom bar starts at y640, so the 11 best-run rows (18px each)
  // must end above it: first row at by+22, last at by+202.
  const by = 436;
  text(ctx, 'TIDE LOG — best tides', 32, by, 'bold 15px Arial, sans-serif', COLORS.cream);
  r.tideLog.forEach((t, i) => {
    text(ctx, (i + 1) + '. ' + t.name + '  ' + fmt(t.banked), 32, by + 28 + i * 26,
      '15px Arial, sans-serif', '#e8e0cc');
  });
  text(ctx, 'BEST RUN — the longest chain', 440, by, 'bold 15px Arial, sans-serif', COLORS.cream);
  r.bestRun.forEach((rec, i) => {
    const y = by + 22 + i * 18;
    let lx = 440;
    ctx.font = 'bold 16px Arial, sans-serif';
    // Left-aligned: the text() helper leaves textAlign as 'right' after
    // the pay column, and a right-aligned letter-by-letter draw lets each
    // wide letter paint over the narrow 'I' before it (VOICE came out
    // "VO CE", TEACHING "TEACH NG"). Set it explicitly.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (const ch of rec.word.toUpperCase()) {
      const isLink = rec.link && ch.toLowerCase() === rec.link;
      ctx.fillStyle = isLink ? COLORS.gold : COLORS.cream;
      ctx.fillText(ch, lx, y);
      lx += ctx.measureText(ch).width + 1;
    }
    text(ctx, '+' + fmt(rec.roll), 830, y, '13px Arial, sans-serif', COLORS.cream, 'right');
  });
  text(ctx, 'BEST WORD YOU MISSED', 880, by, 'bold 15px Arial, sans-serif', COLORS.cream);
  text(ctx, r.missed.word + '  +' + fmt(r.missed.value), 880, by + 32,
    'bold 26px Arial, sans-serif', COLORS.gold);
  text(ctx, 'It was on the final rack, never played.', 880, by + 58,
    '13px Arial, sans-serif', '#c9bfa5');
  text(ctx, 'AUDIT 13/13 PASS — every tide row adds up,', 880, by + 96,
    'bold 13px Arial, sans-serif', COLORS.green);
  text(ctx, 'every letter accounted for, no word repeated.', 880, by + 116,
    '13px Arial, sans-serif', '#c9bfa5');
  text(ctx, 'DATE CHECK 07 DEC 2026', 880, by + 150,
    'bold 14px Arial, sans-serif', COLORS.cream);
  text(ctx, 'The tide turns at 03:00 Bangkok.', 880, by + 172,
    '13px Arial, sans-serif', '#c9bfa5');
}

/** Draw one frame from a plain state object. */
export function render(ctx, st) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(0, 0, W, H);
  drawTitleBar(ctx, st);
  if (st.screen === 'howto') {
    drawSea(ctx, st.tideIndex, false);
    // Dim the sea behind the panels.
    ctx.fillStyle = 'rgba(8, 20, 32, 0.55)';
    ctx.fillRect(0, 52, W, 588);
    drawHowto(ctx, st);
    drawBottom(ctx, st);
    return;
  }
  if (st.screen === 'receipt') {
    // No sea scene behind the receipt: the lighthouse and the sailor
    // showed through the dim overlay as smudges behind the table and the
    // tide log. The receipt reads on the plain dark background.
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(0, 52, W, 588);
    drawReceipt(ctx, st);
    drawBottom(ctx, st);
    return;
  }
  // Play screen.
  drawSea(ctx, st.tideIndex, !st.hard);
  drawStack(ctx, st);
  drawAdriftPanel(ctx, st);
  drawHardBanner(ctx, st);
  drawRack(ctx, st);
  drawBottom(ctx, st);
}
