// All sound is generated in WebAudio: granite clacks, brush hiss, the low rumble of a stone on
// pebble, and a small chime when an end is counted. No audio files, nothing over the network.
let ctx = null;
let rumble = null;
let hiss = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function loopedNoise(filterType, freq, gainValue) {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(2);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
  return { gain, target: gainValue };
}

export function stoneRumble(speed, sweeping) {
  if (!ctx) return;
  if (!rumble) rumble = loopedNoise('lowpass', 220, 0.16);
  if (!hiss) hiss = loopedNoise('bandpass', 2600, 0.10);
  const t = ctx.currentTime;
  rumble.gain.gain.setTargetAtTime(Math.min(0.16, speed / 2400), t, 0.08);
  hiss.gain.gain.setTargetAtTime(sweeping ? 0.10 : 0, t, 0.05);
}

export function clack(power) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1500 + power * 900, t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.05 + power * 0.30, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.12);
}

export function releaseWhoosh() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(0.5);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(500, t);
  filter.frequency.exponentialRampToValueAtTime(1800, t + 0.3);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(0.12, t + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(t);
}

export function endChime(points, good) {
  if (!ctx) return;
  const notes = good ? [523, 659, 784, 1047] : [392, 330, 262];
  notes.slice(0, Math.max(2, Math.min(4, points + 1))).forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.14, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.65);
  });
}
