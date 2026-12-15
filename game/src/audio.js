// Twin Lanterns — tiny synthesized sound kit (WebAudio, no files).
// A soft plucked-string feel: found = warm two-note chime, wrong = low thud,
// hint = glassy ping, level complete = a little pentatonic lantern melody.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type, gain) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime + at;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain || 0.16, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const Sound = {
  unlock() { ensure(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  found(streak) {
    const base = 523.25 * Math.pow(2, Math.min(streak, 8) / 12);
    tone(base, 0, 0.34, 'triangle', 0.18);
    tone(base * 1.5, 0.07, 0.4, 'sine', 0.14);
  },
  wrong() {
    tone(146.83, 0, 0.22, 'sine', 0.2);
    tone(110, 0.02, 0.26, 'triangle', 0.12);
  },
  hint() { tone(1318.5, 0, 0.5, 'sine', 0.1); tone(1975.5, 0.09, 0.45, 'sine', 0.07); },
  click() { tone(880, 0, 0.08, 'triangle', 0.06); },
  complete() {
    [523.25, 587.33, 659.25, 783.99, 880, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.55, 'triangle', 0.15));
  },
};
