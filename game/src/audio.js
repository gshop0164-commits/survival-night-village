// Desa Malam — tiny synthesised sounds, made with the Web Audio API.
// No audio files: every chirp, chop and thud is an oscillator, so the game
// loads nothing over the network and stays silent until the player acts.

let ctx = null;
let muted = false;

/** Create the audio context on the first user gesture. */
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ctx = new AudioContext();
  } catch {
    ctx = null;
  }
}

/** Toggle sound on and off. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Play one short tone: frequency slide, shape and length describe it. */
function blip(freqFrom, freqTo, duration, type, gainValue) {
  if (!ctx || muted) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + duration);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Sound is garnish: a failed blip never stops the game.
  }
}

/** A bright pop when something is gathered. */
export function playPickup() {
  blip(620, 940, 0.12, 'sine', 0.12);
}

/** A wooden knock when a building goes up. */
export function playBuild() {
  blip(180, 120, 0.16, 'triangle', 0.18);
  setTimeout(() => blip(240, 160, 0.12, 'triangle', 0.12), 70);
}

/** A dull thud when the player or a fence is hit. */
export function playHit() {
  blip(140, 70, 0.18, 'sawtooth', 0.14);
}

/** A soft chime when a meal is eaten. */
export function playEat() {
  blip(520, 780, 0.14, 'sine', 0.1);
}

/** A low warning drone when night falls. */
export function playNightfall() {
  blip(220, 90, 0.9, 'sawtooth', 0.1);
}

/** A rising dawn arpeggio when the village survives the night. */
export function playDawn() {
  blip(392, 392, 0.14, 'sine', 0.1);
  setTimeout(() => blip(494, 494, 0.14, 'sine', 0.1), 120);
  setTimeout(() => blip(587, 587, 0.22, 'sine', 0.1), 240);
}
