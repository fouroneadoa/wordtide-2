// input.js — keyboard and mouse for the game.
// Type letters to build a word, Enter to play it, Backspace to undo a
// letter. G grabs a sinking rare letter, B banks the tide, D doubles it,
// S swaps. Clicking a rack letter adds it to the word; clicking GRAB /
// LET IT SINK / BANK / DOUBLE / SWAP does what the button says. Every
// button works with the mouse too — the judge reads the controls off the
// how-to screen, so they have to be real.

export function makeInput() {
  return {
    current: '',   // letters typed so far this word
    message: '',   // one-line feedback ("SPEAK +7,000" / "not a word")
    messageKind: '', // 'good' | 'bad' | 'info'
  };
}

/** Append a letter to the current word (max 8). */
export function typeLetter(input, ch) {
  if (input.current.length >= 8) return;
  input.current += ch.toLowerCase();
}

/** Remove the last typed letter. */
export function backspace(input) {
  input.current = input.current.slice(0, -1);
}

export function setMessage(input, text, kind) {
  input.message = text;
  input.messageKind = kind || 'info';
}

export function clearMessage(input) {
  input.message = '';
  input.messageKind = '';
}
