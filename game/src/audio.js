// Synthesized sound effects (WebAudio, no audio files). Created lazily on
// the first user gesture so browsers allow it; safe to call before that
// (calls become no-ops until the context exists).
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, lowpass, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  jump() {
    tone(280, 0.16, 'sine', 0.22, 620);
  },
  doubleJump() {
    tone(360, 0.14, 'sine', 0.2, 760);
  },
  slide() {
    noise(0.18, 0.12, 900);
  },
  corn() {
    tone(880, 0.09, 'triangle', 0.22);
    tone(1320, 0.12, 'triangle', 0.18, null, 0.07);
  },
  feather() {
    [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.12, 'triangle', 0.18, null, i * 0.06));
  },
  heart() {
    tone(520, 0.12, 'sine', 0.22);
    tone(780, 0.18, 'sine', 0.22, null, 0.1);
  },
  hurt() {
    tone(220, 0.25, 'sawtooth', 0.25, 70);
    noise(0.2, 0.2, 500);
  },
  stumble() {
    noise(0.15, 0.15, 700);
    tone(180, 0.15, 'square', 0.12, 90);
  },
  knife() {
    noise(0.12, 0.14, 4000);
    tone(1800, 0.1, 'sine', 0.08, 900);
  },
  gobble() {
    // A turkey gobble: three quick descending clucks.
    [520, 430, 340].forEach((f, i) => {
      tone(f, 0.09, 'square', 0.14, f * 0.7, i * 0.09);
      tone(f * 1.5, 0.07, 'triangle', 0.1, f, i * 0.09 + 0.02);
    });
  },
  caught() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'sawtooth', 0.2, f * 0.9, i * 0.22));
    noise(0.5, 0.12, 400, 0.1);
  },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.22, null, i * 0.12));
    [784, 1047].forEach((f, i) => tone(f, 0.5, 'sine', 0.14, null, 0.62 + i * 0.1));
  },
  click() {
    tone(700, 0.06, 'triangle', 0.15);
  },
};
