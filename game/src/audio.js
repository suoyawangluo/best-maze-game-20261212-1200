// Procedural sound: every effect is a few oscillators, no audio files.
// The context is created on the first user gesture, as browsers require.
let context = null;
let enabled = true;

export function setSoundEnabled(value) {
  enabled = value;
}

export function soundEnabled() {
  return enabled;
}

function ensureContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) context = new AC();
  }
  if (context && context.state === "suspended") context.resume();
  return context;
}

function tone(freq, seconds, type, volume, delay) {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(volume || 0.12, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export function playStep() { tone(180 + Math.random() * 40, 0.05, "triangle", 0.03); }
export function playGem() { tone(880, 0.12, "sine", 0.12); tone(1320, 0.16, "sine", 0.10, 0.07); }
export function playKey() { tone(660, 0.14, "triangle", 0.14); tone(990, 0.22, "triangle", 0.14, 0.10); }
export function playGate() { tone(140, 0.4, "sawtooth", 0.08); tone(210, 0.45, "sawtooth", 0.06, 0.08); }
export function playHurt() { tone(220, 0.25, "square", 0.10); tone(155, 0.35, "square", 0.09, 0.09); }
export function playFlare() { tone(520, 0.3, "sine", 0.08); tone(1040, 0.35, "sine", 0.05, 0.05); }
export function playChalk() { tone(1400, 0.05, "triangle", 0.05); }
export function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, "triangle", 0.13, i * 0.13));
}
