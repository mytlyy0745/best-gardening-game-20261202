// ============================================================================
// Verdant Vale — audio.js
// Pure WebAudio, no external files, no network, no assets. ES module, no imports.
//
// AUDIO-README — how main.js should use this module:
//   import { initAudio, startMusic, stopMusic, toggleMute, isMuted,
//            playPlant, playWater, playHarvest, playCoin, playError,
//            playDayEnd, playSeasonChange, setMusicEnabled, setSeason }
//     from './audio.js';
//
//   1. Call initAudio() once on the FIRST user gesture, e.g.:
//        window.addEventListener('pointerdown', () => { initAudio(); startMusic(); }, { once: true });
//        window.addEventListener('keydown',     () => { initAudio(); startMusic(); }, { once: true });
//      initAudio() is safe to call repeatedly; browsers block AudioContext
//      creation/resume until a gesture, so calling it earlier is a harmless no-op.
//   2. Call startMusic() after initAudio() (it no-ops before init). Call
//      stopMusic() on pause / game-over screens if desired.
//   3. Call the SFX functions from game actions: playPlant() on planting a
//      seed, playWater() on watering, playHarvest() on harvesting a crop,
//      playCoin() when coins are awarded, playError() on an invalid action,
//      playDayEnd() when the day ends, playSeasonChange() when the season flips.
//   4. Call setSeason(0..3) (0 Spring, 1 Summer, 2 Autumn, 3 Winter) whenever
//      the season changes; the music root note and tempo shift with it.
//   5. Wire a mute button to toggleMute() (returns the new muted state) and
//      read isMuted() to draw the button icon. setMusicEnabled(false) stops
//      the music but leaves SFX on; setMusicEnabled(true) restarts it.
//   6. Every function is safe before initAudio() and never throws: a missing
//      AudioContext or an autoplay block just makes it a silent no-op.
//
// Music: an original pentatonic melody (~70 BPM, quiet master gain ~0.15),
// soft sine/triangle pads + a plucked triangle lead, looped by a lookahead
// scheduler. Nothing here copies any commercial tune.
// SFX: all synthesized, all under 0.6 s.
// ============================================================================

// ---- internal state ---------------------------------------------------------
let ctx = null;          // AudioContext, created lazily in initAudio()
let masterGain = null;   // overall output (~0.15)
let musicGain = null;    // music bus
let sfxGain = null;      // SFX bus
let noiseBuf = null;     // shared white-noise buffer for the water sprinkle
let muted = false;
let musicEnabled = true;
let musicTimer = null;   // scheduler interval id
let nextNoteTime = 0;    // scheduler clock (AudioContext time)
let step = 0;            // current 8th-note step in the loop
let seasonIndex = 0;     // 0 Spring, 1 Summer, 2 Autumn, 3 Winter

// Per-season character: root MIDI note + tempo. Same melody, new colour.
const SEASONS = [
  { name: 'Spring', root: 60, bpm: 72 }, // C4 — bright, fresh
  { name: 'Summer', root: 62, bpm: 76 }, // D4 — warm, lively
  { name: 'Autumn', root: 57, bpm: 66 }, // A3 — mellow, golden
  { name: 'Winter', root: 53, bpm: 60 }, // F3 — soft, hushed
];

// Pentatonic scale degrees (semitones above the root).
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

// Original 32-step melody, as scale-degree indices into PENTA.
// null = rest. Two gentle phrases (call / answer) that loop cleanly.
const MELODY = [
  4, null, 2, 3, 5, null, 4, 2,
  3, null, 2, 1, 2, null, 0, null,
  4, null, 5, 6, 5, null, 4, 3,
  2, null, 1, 2, 0, null, null, null,
];

// Pad chords (scale-degree triads) — one per bar, 4 bars per loop.
const CHORDS = [
  [0, 2, 4],   // I
  [3, 5, 7],   // IV-ish
  [1, 3, 5],   // ii-ish
  [2, 4, 6],   // iii-ish
];

// ---- helpers ----------------------------------------------------------------
function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function degreeToFreq(degree) {
  const season = SEASONS[seasonIndex] || SEASONS[0];
  const oct = Math.floor(degree / 5);
  const idx = ((degree % 5) + 5) % 5;
  return midiToFreq(season.root + PENTA[idx] + oct * 12);
}

function eighthSeconds() {
  const season = SEASONS[seasonIndex] || SEASONS[0];
  return 60 / season.bpm / 2;
}

function getNoiseBuffer() {
  if (noiseBuf) return noiseBuf;
  const len = Math.floor(ctx.sampleRate * 0.5);
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

// One enveloped oscillator note. `dest` defaults to the music bus.
function tone(freq, dur, type, vol, when, dest, slideTo) {
  const t = when || ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(dest || musicGain);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// Short filtered-noise burst (water sprinkle). `dest` defaults to the SFX bus.
function noiseBurst(dur, vol, filterFreq, when, dest) {
  const t = when || ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer();
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(200, filterFreq * 0.45), t + dur);
  filter.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(dest || sfxGain);
  src.start(t);
  src.stop(t + dur + 0.05);
}

function ready() {
  return !!ctx && ctx.state === 'running';
}

// ---- public API: lifecycle ---------------------------------------------------
export function initAudio() {
  try {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.15;
    masterGain.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.6; // music sits under SFX
    musicGain.connect(masterGain);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 1.0;
    sfxGain.connect(masterGain);
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (musicEnabled && !musicTimer) startMusic();
  } catch (e) { /* audio unavailable: stay silent, never throw */ }
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  try {
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.15, ctx.currentTime, 0.02);
    }
  } catch (e) { /* ignore */ }
  return muted;
}

export function setMusicEnabled(on) {
  musicEnabled = !!on;
  if (!ctx) return;
  if (musicEnabled) startMusic();
  else stopMusic();
}

export function setSeason(index) {
  const i = Math.floor(Number(index));
  seasonIndex = Number.isFinite(i) ? Math.max(0, Math.min(3, i)) : 0;
}

// ---- music scheduler ---------------------------------------------------------
function scheduleStep(stepIndex, t) {
  const barPos = stepIndex % 8;
  // Pad chord at the start of each bar (every 8 steps).
  if (barPos === 0) {
    const chord = CHORDS[Math.floor(stepIndex / 8) % CHORDS.length];
    const dur = eighthSeconds() * 8;
    for (const d of chord) {
      tone(degreeToFreq(d) / 2, dur, 'sine', 0.045, t, musicGain);
      tone(degreeToFreq(d) / 2, dur, 'triangle', 0.02, t, musicGain);
    }
  }
  // Plucked lead note.
  const deg = MELODY[stepIndex % MELODY.length];
  if (deg !== null && deg !== undefined) {
    tone(degreeToFreq(deg), eighthSeconds() * 1.6, 'triangle', 0.11, t, musicGain);
    tone(degreeToFreq(deg) * 2, eighthSeconds() * 0.8, 'sine', 0.03, t, musicGain);
  }
}

function schedulerTick() {
  try {
    if (!ready() || !musicEnabled) return;
    const ahead = ctx.currentTime + 0.25;
    while (nextNoteTime < ahead) {
      scheduleStep(step, nextNoteTime);
      nextNoteTime += eighthSeconds();
      step = (step + 1) % MELODY.length;
    }
  } catch (e) { /* ignore */ }
}

export function startMusic() {
  try {
    if (!ctx || musicTimer) return;
    musicEnabled = true;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    nextNoteTime = ctx.currentTime + 0.08;
    step = 0;
    musicTimer = setInterval(schedulerTick, 90);
  } catch (e) { /* ignore */ }
}

export function stopMusic() {
  try {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  } catch (e) { /* ignore */ }
}

// ---- SFX (all < 0.6 s) -------------------------------------------------------
export function playPlant() {
  try {
    if (!ready()) return;
    const t = ctx.currentTime;
    tone(140, 0.12, 'sine', 0.5, t, sfxGain, 70);        // soft thud
    tone(660, 0.16, 'sine', 0.16, t + 0.09, sfxGain, 990); // sprout chirp
  } catch (e) { /* ignore */ }
}

export function playWater() {
  try {
    if (!ready()) return;
    noiseBurst(0.4, 0.28, 3200, ctx.currentTime, sfxGain); // sprinkle
    tone(520, 0.1, 'sine', 0.07, ctx.currentTime + 0.28, sfxGain, 780);
  } catch (e) { /* ignore */ }
}

export function playHarvest() {
  try {
    if (!ready()) return;
    const t = ctx.currentTime;
    tone(523.25, 0.14, 'triangle', 0.3, t, sfxGain);       // C5
    tone(783.99, 0.2, 'triangle', 0.3, t + 0.09, sfxGain); // G5 — happy pop
  } catch (e) { /* ignore */ }
}

export function playCoin() {
  try {
    if (!ready()) return;
    const t = ctx.currentTime;
    tone(987.77, 0.1, 'sine', 0.25, t, sfxGain);           // B5
    tone(1318.51, 0.28, 'sine', 0.25, t + 0.07, sfxGain);  // E6 — bright ding
  } catch (e) { /* ignore */ }
}

export function playError() {
  try {
    if (!ready()) return;
    tone(110, 0.28, 'sawtooth', 0.12, ctx.currentTime, sfxGain, 82); // low dull buzz
  } catch (e) { /* ignore */ }
}

export function playDayEnd() {
  try {
    if (!ready()) return;
    const t = ctx.currentTime;
    tone(523.25, 0.18, 'sine', 0.22, t, sfxGain);
    tone(659.25, 0.18, 'sine', 0.22, t + 0.14, sfxGain);
    tone(783.99, 0.32, 'sine', 0.22, t + 0.28, sfxGain);
  } catch (e) { /* ignore */ }
}

export function playSeasonChange() {
  try {
    if (!ready()) return;
    const t = ctx.currentTime;
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, t + i * 0.07, sfxGain));
  } catch (e) { /* ignore */ }
}
