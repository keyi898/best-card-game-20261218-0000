// sound.js — every sound is synthesised with WebAudio at play time.
// No audio files, no network. The context starts on the first user gesture,
// as browsers require, and M toggles mute.

let audioCtx = null;
let muted = false;

export function initSoundOnGesture() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) audioCtx = new AC();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, startIn, duration, type, gainPeak, slideTo) {
  if (!audioCtx || muted) return;
  const t0 = audioCtx.currentTime + startIn;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

function noiseBurst(startIn, duration, gainPeak, filterFreq) {
  if (!audioCtx || muted) return;
  const t0 = audioCtx.currentTime + startIn;
  const length = Math.floor(audioCtx.sampleRate * duration);
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  const filter = audioCtx.createGain();
  const biquad = audioCtx.createBiquadFilter();
  biquad.type = 'bandpass';
  biquad.frequency.value = filterFreq;
  filter.gain.value = gainPeak;
  source.connect(biquad).connect(filter).connect(audioCtx.destination);
  source.start(t0);
}

// A soft papery snap, pitched a little higher for each card in the fan.
export function playCardSnap(index) {
  noiseBurst(0, 0.09, 0.25, 1800 + index * 350);
  tone(320 + index * 60, 0, 0.07, 'triangle', 0.06);
}

export function playSelect() { tone(660, 0, 0.08, 'sine', 0.08, 880); }
export function playDeselect() { tone(520, 0, 0.08, 'sine', 0.06, 380); }
export function playError() { tone(160, 0, 0.16, 'square', 0.05, 120); }

export function playClash(countered) {
  noiseBurst(0, 0.22, 0.5, 700);
  tone(140, 0, 0.3, 'sawtooth', 0.12, 60);
  if (countered) {
    tone(880, 0.05, 0.18, 'sine', 0.12);
    tone(1320, 0.13, 0.22, 'sine', 0.1);
  }
}

export function playHurt() { tone(220, 0, 0.25, 'sawtooth', 0.1, 110); }
export function playHeal() { tone(523, 0, 0.2, 'sine', 0.08); tone(784, 0.12, 0.25, 'sine', 0.08); }

export function playWinFanfare() {
  [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
    tone(f, i * 0.14, 0.35, 'triangle', 0.14));
  noiseBurst(0.1, 0.5, 0.12, 4000);
}

export function playLossDirge() {
  [392, 370, 349, 262].forEach((f, i) =>
    tone(f, i * 0.3, 0.45, 'sine', 0.12));
}
