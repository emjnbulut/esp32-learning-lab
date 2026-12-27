// Quiet synthesised sounds: parts clicking into the board, a finished step, the buzzer of the circuit. No audio files.
import { setting, setSetting } from './ui.mjs';

let ctx = null, tone = null;
export const soundOn = () => setting('sound', true);
export function toggleSound() { setSetting('sound', !soundOn()); if (!soundOn()) buzzer(0); return soundOn(); }
function audio() {
  if (!soundOn()) return null;
  if (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;   // opening the sound card takes a moment: not before the first click
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { return null; }
  return ctx;
}
// Browsers allow sound only after a click or a key press: create the context then
export const unlock = () => { audio(); };

function burst({ f = 1800, q = 1, ms = 30, gain = 0.12, at = 0 }) {
  const a = audio(); if (!a) return; const t = a.currentTime + at, n = Math.ceil(a.sampleRate * ms / 1000), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const src = a.createBufferSource(), filter = a.createBiquadFilter(), g = a.createGain(); src.buffer = buf; filter.type = 'bandpass'; filter.frequency.value = f; filter.Q.value = q; g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination); src.start(t);
}
function note(f, ms, at = 0, gain = 0.05) {
  const a = audio(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + ms / 1000); o.connect(g).connect(a.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
}
export const play = {
  part: () => { burst({ f: 900, q: 0.8, ms: 45, gain: 0.3 }); burst({ f: 3200, q: 2, ms: 14, gain: 0.12, at: 0.012 }); },
  wire: () => { burst({ f: 2400, q: 1.4, ms: 22, gain: 0.2 }); },
  usb: () => { burst({ f: 500, q: 0.8, ms: 70, gain: 0.35 }); burst({ f: 1700, q: 2, ms: 20, gain: 0.14, at: 0.05 }); },
  key: () => { burst({ f: 3600, q: 1.2, ms: 9, gain: 0.05 }); },
  good: () => { note(660, 130); note(990, 210, 0.09); },
  wrong: () => { note(220, 150, 0, 0.05); },
  done: () => { [523, 659, 784, 1047].forEach((f, i) => note(f, 260, i * 0.09)); }
};
// The buzzer in the circuit: a soft square wave at the frequency the sketch asked for
export function buzzer(f) {
  const a = f > 0 ? audio() : ctx; if (!a) return;
  if (!(f > 0)) { if (tone) { tone.g.gain.setTargetAtTime(0, a.currentTime, 0.008); const old = tone; tone = null; setTimeout(() => old.o.stop(), 80); } return; }
  if (!tone) { const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter(); o.type = 'square'; lp.type = 'lowpass'; lp.frequency.value = 5200; g.gain.value = 0; o.connect(lp).connect(g).connect(a.destination); o.start(); g.gain.setTargetAtTime(0.035, a.currentTime, 0.006); tone = { o, g }; }
  tone.o.frequency.setTargetAtTime(Math.min(12000, f), a.currentTime, 0.002);
}
