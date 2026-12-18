// Synthesised sound only: wing-buzz, wax chimes and a low hornet drone.
// No audio files, nothing fetched. Starts on first user gesture.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  pick() { tone(660, 0.07, 'triangle', 0.05); },
  play() { tone(180, 0.16, 'sawtooth', 0.025, 320); tone(880, 0.12, 'triangle', 0.05, null, 0.05); },
  trick() { [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.06, null, i * 0.06)); },
  hit() { tone(140, 0.14, 'square', 0.05, 70); },
  face() { tone(98, 0.3, 'sawtooth', 0.07, 55); tone(392, 0.2, 'triangle', 0.05, null, 0.04); },
  heal() { tone(587, 0.18, 'sine', 0.06, 880); },
  combo() { [784, 988, 1175].forEach((f, i) => tone(f, 0.13, 'sine', 0.06, null, i * 0.05)); },
  enemy() { tone(110, 0.35, 'sawtooth', 0.035, 165); },
  error() { tone(196, 0.12, 'square', 0.04, 147); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.07, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.06, null, i * 0.16)); },
};
