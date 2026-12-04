// main.js — WORDTIDE v2: the live game, and the staged screenshots.
// The live game runs the same logic the sim proves (config.js, words.js,
// tide.js, chain.js, decisions.js): 7 tides of 45s, a replenished rack of
// 12 letters, a chain that grows +1 per linked word up to x10, three
// priced decisions at the end of every tide, and ADRIFT — the first rare
// letter you pass up comes back next tide worth x2, sinking in 3s.
// With ?shot=cover|hard|howto|receipt the page draws one staged frame
// from shots.js and signals READY (that is how the screenshots are made).

import { VIEW, TIDE_COUNT, TIDE_KINDS, TIDE_NAMES, TIDE_SECONDS, GRAB_CLOCK_COST, DOUBLE_FLOOR } from './config.js';
import { isWord, isRare, letterValue, bestMissedWord, WORD_COUNT } from './words.js';
import { makeRng } from './random.js';
import { makeRack, dealLetter, sinkSeconds, letterWorth, adriftDrag, adriftPool } from './tide.js';
import { makeChain, playWord, snapChain } from './chain.js';
import { applyDecision } from './decisions.js';
import { makeInput, typeLetter, backspace, setMessage, clearMessage } from './input.js';
import { sfx } from './audio.js';
import { render } from './render.js';
import { getShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  const state = getShot(shotName);
  if (state) {
    render(ctx, state);
    document.title = 'READY';
  } else {
    document.title = 'NO-SHOT';
  }
  // No game loop for a staged frame.
} else {
  startGame();
}

function startGame() {
  const rng = makeRng((Date.now() % 2147483647) || 7);
  const input = makeInput();
  const chain = makeChain();
  const played = new Set();
  const tides = [];
  let carry = [];
  let tideIndex = 0;
  let rack = [];
  let tideStart = performance.now();
  let clockLeft = TIDE_SECONDS;
  let raw = 0;
  let sunk = 0;
  let drag = 0;
  const sunkLetters = [];
  let poolCandidate = null;
  let awaitingDecision = false;
  let screen = 'play';
  let receipt = null;
  let missed = null;
  let lastSecond = -1;

  function freshDeal(t) {
    const ch = dealLetter(rng, TIDE_KINDS[tideIndex]);
    return { ch, sunkAt: t + sinkSeconds(TIDE_KINDS[tideIndex], ch), adrift: false };
  }

  function startTide() {
    const kind = TIDE_KINDS[tideIndex];
    rack = makeRack(rng, kind, carry);
    tideStart = performance.now();
    clockLeft = TIDE_SECONDS;
    raw = 0;
    sunk = 0;
    drag = 0;
    sunkLetters.length = 0;
    poolCandidate = null;
    awaitingDecision = false;
    lastSecond = -1;
    clearMessage(input);
  }

  function elapsed() {
    return (performance.now() - tideStart) / 1000;
  }

  function sinkStep() {
    const t = elapsed();
    for (let i = 0; i < rack.length; i++) {
      if (rack[i].sunkAt <= t) {
        const letter = rack[i];
        if (letter.adrift) {
          const d = adriftDrag(letter);
          drag += d;
          snapChain(chain, letter.ch.toUpperCase() + ' went under adrift');
          setMessage(input, 'ADRIFT ' + letter.ch.toUpperCase() + ' went under: -' + d + ', chain snapped', 'bad');
          sfx.snap();
        } else {
          sunk += letterValue(letter.ch);
          sunkLetters.push(letter.ch);
          if (!poolCandidate && isRare(letter.ch)) poolCandidate = letter.ch;
          sfx.sink();
        }
        rack[i] = freshDeal(t);
      }
    }
  }

  function bankedTotal() {
    return tides.reduce((s, t) => s + t.banked, 0);
  }

  function currentScore() {
    return bankedTotal() + raw - sunk - drag;
  }

  function adriftLetter() {
    return rack.find((l) => l.adrift) || null;
  }

  function grabAdrift() {
    const letter = adriftLetter();
    if (!letter) return;
    const worth = letterWorth(letter);
    raw += worth;
    clockLeft = Math.max(0, clockLeft - GRAB_CLOCK_COST);
    tideStart -= GRAB_CLOCK_COST * 1000; // the clock really loses 5s
    setMessage(input, 'GRABBED ' + letter.ch.toUpperCase() + ' +' + worth + ' (-5s clock)', 'good');
    sfx.grab();
    rack[rack.indexOf(letter)] = freshDeal(elapsed());
  }

  function playCurrent() {
    const word = input.current.trim().toLowerCase();
    if (!word) return;
    if (!isWord(word)) {
      setMessage(input, word.toUpperCase() + ' is not in the ' + WORD_COUNT + ' words', 'bad');
      return;
    }
    if (played.has(word)) {
      setMessage(input, word.toUpperCase() + ' was already played', 'bad');
      return;
    }
    const rec = playWord(chain, word, TIDE_KINDS[tideIndex].mult);
    if (!rec) {
      const prev = chain.words[chain.words.length - 1].word;
      setMessage(input, word.toUpperCase() + ' shares no letter with ' + prev.toUpperCase() + ' — chain broken', 'bad');
      return;
    }
    played.add(word);
    raw += rec.roll;
    setMessage(input, word.toUpperCase() + ' +' + rec.roll + '  (' + rec.base + ' x ' + rec.len + ' x ' + rec.chain + ' x ' + rec.tide + ')', 'good');
    sfx.chain();
    input.current = '';
  }

  function endTide() {
    // Settle the previous tide's pending DOUBLE with this tide's raw:
    // a doubled tide is lost if the NEXT tide scores under 100.
    const prev = tides[tides.length - 1];
    if (prev && prev.doubled === 'pending') {
      const won = raw >= DOUBLE_FLOOR;
      prev.doubled = won ? 'won' : 'lost';
      prev.banked = won ? prev.banked * 2 : 0;
    }
    const kind = TIDE_KINDS[tideIndex];
    const tide = {
      name: TIDE_NAMES[tideIndex], kind: kind.name, raw, sunk,
      adriftDrag: drag, decision: 'BANK', doubled: null, banked: 0,
    };
    tides.push(tide);
    awaitingDecision = true;
    setMessage(input, 'Tide over — BANK (B), DOUBLE (D), or SWAP (S, -50)', 'info');
    sfx.tide();
  }

  function decide(key) {
    const tide = tides[tides.length - 1];
    tide.decision = key;
    if (key === 'DOUBLE' && tideIndex + 1 < TIDE_COUNT) {
      // Decided when the next tide ends (see endTide).
      tide.doubled = 'pending';
      tide.banked = tide.raw - tide.sunk - tide.adriftDrag;
    } else {
      // BANK, SWAP, or DOUBLE on the last tide (decided by its own raw).
      applyDecision(tide, tide.raw);
    }
    carry = poolCandidate ? [poolCandidate] : [];
    tideIndex++;
    if (tideIndex >= TIDE_COUNT) {
      finishGame();
    } else {
      startTide();
    }
  }

  function finishGame() {
    // Any pending DOUBLE was already settled by the last tide's endTide.
    const finalRack = rack.map((l) => l.ch);
    missed = bestMissedWord(finalRack, played);
    const bestRun = (() => {
      let best = null;
      for (let i = 0; i + 11 <= chain.words.length; i++) {
        const win = chain.words.slice(i, i + 11);
        const total = win.reduce((s, w) => s + w.roll, 0);
        if (!best || total > best.total) best = { total, win };
      }
      return best ? best.win : chain.words.slice(-11);
    })();
    const tideLog = [...tides].sort((a, b) => b.banked - a.banked).slice(0, 5)
      .map((t) => ({ name: t.name, banked: t.banked }));
    const rawTotal = tides.reduce((s, t) => s + t.raw, 0);
    const sunkTotal = tides.reduce((s, t) => s + t.sunk, 0);
    const dragTotal = tides.reduce((s, t) => s + t.adriftDrag, 0);
    const doubleGain = tides.filter((t) => t.doubled === 'won')
      .reduce((s, t) => s + (t.banked - (t.raw - t.sunk - t.adriftDrag)), 0);
    const swapCost = tides.filter((t) => t.decision === 'SWAP').length * 50;
    receipt = {
      tides, total: bankedTotal(), rawTotal, sunkTotal, dragTotal,
      doubleGain, swapCost, tideLog, bestRun,
      missed: missed || { word: '—', value: 0 },
    };
    screen = 'receipt';
  }

  function buildState() {
    const kind = TIDE_KINDS[Math.min(tideIndex, TIDE_COUNT - 1)];
    const grab = adriftLetter();
    const newest = chain.words[chain.words.length - 1];
    return {
      screen,
      tideIndex: Math.min(tideIndex, TIDE_COUNT - 1),
      tideName: TIDE_NAMES[Math.min(tideIndex, TIDE_COUNT - 1)],
      tideKind: kind.name,
      clock: Math.max(0, Math.ceil(clockLeft)),
      score: currentScore(),
      timeIntoTide: elapsed(),
      chain: { words: chain.words.slice(-10), mult: chain.mult },
      rack,
      sunkLetters: [...sunkLetters],
      sunkLost: sunk,
      grab: grab ? { letter: grab.ch.toUpperCase(), worth: letterWorth(grab), drag: adriftDrag(grab), fuse: Math.max(0, grab.sunkAt - elapsed()) } : null,
      hard: null,
      current: input.current.toUpperCase(),
      formula: newest ? newest.word.toUpperCase() + ' ' + newest.base + ' x ' + newest.len + ' x ' + newest.chain + ' x ' + newest.tide + ' = ' + newest.roll.toLocaleString('en-US') : '',
      receipt,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (screen === 'receipt') return;
    if (e.key === 'h' || e.key === 'H') {
      screen = screen === 'howto' ? 'play' : 'howto';
      return;
    }
    if (screen === 'howto') return;
    if (awaitingDecision) {
      if (e.key === 'b' || e.key === 'B') decide('BANK');
      else if (e.key === 'd' || e.key === 'D') decide('DOUBLE');
      else if (e.key === 's' || e.key === 'S') decide('SWAP');
      return;
    }
    if (e.key === 'Enter') playCurrent();
    else if (e.key === 'Backspace') backspace(input);
    else if (e.key === 'g' || e.key === 'G') grabAdrift();
    else if (/^[a-zA-Z]$/.test(e.key)) typeLetter(input, e.key);
  });

  canvas.addEventListener('click', (e) => {
    if (screen !== 'play' || awaitingDecision) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (VIEW.width / rect.width);
    const y = (e.clientY - rect.top) * (VIEW.height / rect.height);
    // Rack buoys: click one to type its letter.
    if (y > 540 && y < 640) {
      const i = Math.floor((x - 32) / 100);
      if (i >= 0 && i < rack.length) {
        typeLetter(input, rack[i].ch);
        return;
      }
    }
    // Adrift buttons: GRAB (y 216-260) / LET IT SINK (y 268-312) in the
    // right panel (x 870-1200).
    const grab = adriftLetter();
    if (grab && x > 870 && x < 1200) {
      if (y > 216 && y < 260) { grabAdrift(); return; }
      if (y > 268 && y < 312) {
        setMessage(input, 'You let ' + grab.ch.toUpperCase() + ' sink — it will come back adrift', 'info');
        return;
      }
    }
  });

  startTide();

  function frame() {
    if (screen === 'play' && !awaitingDecision) {
      const t = elapsed();
      const sec = Math.floor(t);
      if (sec !== lastSecond) {
        lastSecond = sec;
        clockLeft = TIDE_SECONDS - t;
        sinkStep();
        if (clockLeft <= 0) endTide();
      }
    }
    // The how-to screen shares the title bar; the receipt is static.
    if (screen === 'howto') {
      render(ctx, {
        screen: 'howto', tideIndex: 0, tideName: 'First Light', tideKind: 'CALM',
        clock: 45, score: bankedTotal(), timeIntoTide: 0,
        chain: { words: [], mult: 1 }, rack: [], sunkLetters: [], sunkLost: 0,
        grab: null, hard: null, current: '', formula: '',
      });
    } else {
      render(ctx, buildState());
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
