// audio.js — tiny WebAudio bleeps, no assets, no network.
// A soft pluck when a word lands, a low thud when a letter sinks, a sharp
// ping for a grab, a swell for a tide change. Everything is guarded: if
// the browser has no AudioContext (or the player never interacted), the
// game is silent and nothing throws.

let ctx = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Silent is fine.
  }
}

export const sfx = {
  play: () => tone(520, 0.18, 'sine', 0.07),
  chain: () => { tone(520, 0.12, 'sine', 0.06); setTimeout(() => tone(780, 0.16, 'sine', 0.06), 70); },
  sink: () => tone(140, 0.25, 'triangle', 0.09),
  grab: () => tone(880, 0.15, 'square', 0.05),
  snap: () => tone(90, 0.4, 'sawtooth', 0.08),
  tide: () => { tone(330, 0.3, 'sine', 0.06); setTimeout(() => tone(440, 0.3, 'sine', 0.06), 150); },
};
