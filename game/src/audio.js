// Lantern Tide — every sound synthesised with WebAudio; no audio files.
// Browsers require a user gesture first, so the context wakes on first input.

let ctx = null;
let muted = false;
let ambience = null;

export function setMuted(v) { muted = v; if (ambience) ambience.gain.gain.value = v ? 0 : 0.05; }
export const isMuted = () => muted;

function ensure() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  startAmbience();
  return ctx;
}

function startAmbience() {
  // Filtered noise, slowly breathing: water lapping the pier posts.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; data[i] = last * 3; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = muted ? 0 : 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  src.start(); lfo.start();
  ambience = { gain };
}

function tone(freq, dur, { type = "sine", vol = 0.16, slide = 0, delay = 0 } = {}) {
  if (!ensure() || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, freq) {
  if (!ensure() || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  src.start();
}

const CUES = {
  cast: () => noiseBurst(0.35, 0.10, 900),
  plip: () => tone(620, 0.14, { slide: -320, vol: 0.12 }),
  nibble: () => tone(880, 0.07, { vol: 0.05 }),
  bite: () => { tone(1320, 0.16, { vol: 0.18 }); tone(1760, 0.2, { vol: 0.14, delay: 0.07 }); },
  hook: () => { noiseBurst(0.2, 0.16, 600); tone(392, 0.22, { type: "triangle", vol: 0.16 }); },
  reel: () => tone(1500 + Math.random() * 500, 0.03, { type: "square", vol: 0.025 }),
  run: () => tone(300, 0.4, { type: "sawtooth", vol: 0.06, slide: 260 }),
  snap: () => { noiseBurst(0.12, 0.22, 2400); tone(220, 0.35, { slide: -140, vol: 0.12 }); },
  splash: () => noiseBurst(0.3, 0.14, 700),
  land: () => { tone(523, 0.16, { type: "triangle" }); tone(784, 0.24, { type: "triangle", delay: 0.1 }); },
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) =>
    tone(f, 0.34, { type: "triangle", vol: 0.17, delay: i * 0.11 })),
  coin: () => { tone(1568, 0.09, { vol: 0.1 }); tone(2093, 0.18, { vol: 0.1, delay: 0.06 }); },
  deny: () => tone(196, 0.18, { type: "square", vol: 0.06 }),
  open: () => tone(440, 0.1, { type: "triangle", vol: 0.08, slide: 120 }),
};

export function playCues(events) {
  for (const name of events) if (CUES[name]) CUES[name]();
  events.length = 0;
}

export function wakeAudio() { ensure(); }
