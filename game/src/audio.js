// All sound is synthesized with WebAudio — no audio files, no network. A tiny
// oscillator/noise kit plays the shots, booms and pickups, and a quiet bass sequencer
// keeps time while you play. The context is created on the first user gesture (the
// browser's rule), so every call before that is a silent no-op. M mutes everything.

export function createAudio() {
  const audio = {
    context: null,
    master: null,
    muted: false,
    musicTimer: 0,
    musicStep: 0,
  };
  return audio;
}

/** Create (or resume) the context. Call from a user gesture. Safe to call often. */
export function unlockAudio(audio) {
  try {
    if (!audio.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio.context = new Context();
      audio.master = audio.context.createGain();
      audio.master.gain.value = 0.5;
      audio.master.connect(audio.context.destination);
    }
    if (audio.context.state === 'suspended') void audio.context.resume();
  } catch {
    // No audio on this machine: the game stays silent and keeps playing.
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}

function tone(audio, { type = 'square', from = 440, to = null, seconds = 0.1, volume = 0.2, when = 0 }) {
  if (!audio.context || audio.muted) return;
  const now = audio.context.currentTime + when;
  const osc = audio.context.createOscillator();
  const gain = audio.context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, now);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function noise(audio, { seconds = 0.2, volume = 0.3, lowpass = 1200 }) {
  if (!audio.context || audio.muted) return;
  const now = audio.context.currentTime;
  const length = Math.max(1, Math.floor(audio.context.sampleRate * seconds));
  const buffer = audio.context.createBuffer(1, length, audio.context.sampleRate);
  const data = buffer.getChannelData(0);
  // Deterministic white noise (mulberry32, fixed seed): the game never calls
  // Math.random anywhere, so a seeded run is bit-for-bit reproducible.
  let state = 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < length; i += 1) data[i] = (next() * 2 - 1) * (1 - i / length);
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  const filter = audio.context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = audio.context.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  source.start(now);
}

export function playShoot(audio) {
  tone(audio, { type: 'square', from: 920, to: 320, seconds: 0.07, volume: 0.08 });
}

export function playEnemyShoot(audio) {
  tone(audio, { type: 'sawtooth', from: 300, to: 140, seconds: 0.12, volume: 0.06 });
}

export function playExplosion(audio, big = false) {
  noise(audio, { seconds: big ? 0.45 : 0.22, volume: big ? 0.35 : 0.2, lowpass: big ? 900 : 1600 });
  tone(audio, { type: 'sine', from: big ? 160 : 220, to: 40, seconds: big ? 0.4 : 0.22, volume: 0.28 });
}

export function playShard(audio) {
  tone(audio, { type: 'sine', from: 1180, to: 1760, seconds: 0.09, volume: 0.12 });
}

export function playNova(audio) {
  tone(audio, { type: 'sawtooth', from: 120, to: 1400, seconds: 0.5, volume: 0.16 });
  noise(audio, { seconds: 0.5, volume: 0.22, lowpass: 2400 });
}

export function playHit(audio) {
  tone(audio, { type: 'sawtooth', from: 200, to: 60, seconds: 0.3, volume: 0.25 });
  noise(audio, { seconds: 0.25, volume: 0.2, lowpass: 800 });
}

export function playWaveClear(audio) {
  [523, 659, 784, 1047].forEach((freq, i) => tone(audio, { type: 'triangle', from: freq, seconds: 0.14, volume: 0.14, when: i * 0.09 }));
}

export function playGameOver(audio) {
  [392, 311, 233, 175].forEach((freq, i) => tone(audio, { type: 'triangle', from: freq, seconds: 0.3, volume: 0.16, when: i * 0.18 }));
}

/** One quiet bass step per call; call on the beat from the game loop while playing. */
export function musicStep(audio, beat) {
  if (!audio.context || audio.muted) return;
  const bassline = [55, 0, 55, 65.4, 55, 0, 82.4, 73.4];
  const freq = bassline[audio.musicStep % bassline.length];
  audio.musicStep += 1;
  if (freq > 0) tone(audio, { type: 'triangle', from: freq, seconds: beat * 0.9, volume: 0.07 });
}
