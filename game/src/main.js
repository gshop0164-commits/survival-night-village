// Desa Malam — the game itself: one canvas, one loop, one village.
// Day is for gathering and building; night is for holding the line until
// dawn. Survive the nights, keep fed, and the village stands.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, DAY_LENGTH, NIGHT_LENGTH, DUSK_LENGTH } from './config.js';
import { createWorld } from './world.js';
import { createInventory } from './inventory.js';
import { createInput, endFrame, wasPressed } from './input.js';
import { createPlayer, updatePlayer, playerIsDead } from './player.js';
import { spawnNightCreatures, updateCreatures } from './creatures.js';
import { tryBuild, updateBuildings, harvestFarm } from './buildings.js';
import { render } from './render.js';
import { shotState, readShotParams } from './shots.js';
import { ensureAudio, playNightfall, playDawn, playHit, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const statusEl = document.getElementById('status');

/** A fresh run: a new world, a new villager, an empty pack. */
function newRun(seed) {
  const world = createWorld(seed);
  return {
    world,
    inv: createInventory(),
    player: createPlayer(world.center.x, world.center.y + 90),
    buildings: [],
    creatures: [],
    phase: 'title',
    time: 0,
    clock: 0.06, // 0 is dawn, 1 is the next dawn
    isNight: false,
    day: 1,
    night: 1,
    nightsSurvived: 0,
    slain: 0,
    message: '',
    messageTimer: 0,
    buildChoice: null,
    mouseWorld: { x: 0, y: 0 },
    won: false,
    nightSpawned: false,
    seed,
  };
}

let state = newRun(1);
let shotMode = false;

/** Start a screenshot scene instead of the title screen. */
function startShotScene() {
  const { shot, seed } = readShotParams();
  if (!shot) return false;
  state = shotState(shot, seed);
  state.seed = seed;
  shotMode = true;
  return true;
}

/** The camera follows the player, clamped to the world. */
function updateCamera() {
  const targetX = state.player.x - VIEW_W / 2;
  const targetY = state.player.y - VIEW_H / 2;
  state.camera = {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, targetX)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, targetY)),
  };
}

/** Convert the mouse position from screen space to world space. */
function updateMouseWorld() {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  state.mouseWorld = {
    x: state.camera.x + input.mouse.x * scaleX,
    y: state.camera.y + input.mouse.y * scaleY,
  };
}

/** Advance the day-night clock and fire dawn, dusk and nightfall. */
function updateClock(dt) {
  const fullCycle = DAY_LENGTH + NIGHT_LENGTH;
  const prevClock = state.clock;
  state.clock += dt / fullCycle;
  if (state.clock >= 1) {
    state.clock -= 1;
    state.day += 1;
    state.night += 1;
    state.nightsSurvived += 1;
    state.nightSpawned = false;
    state.isNight = false;
    state.message = `Fajar hari ke-${state.day} — desa bertahan!`;
    state.messageTimer = 4;
    playDawn();
    return;
  }
  const dayEnd = DAY_LENGTH / fullCycle;
  const duskStart = dayEnd - DUSK_LENGTH / fullCycle;
  if (!state.isNight && prevClock < duskStart && state.clock >= duskStart) {
    state.message = 'Senja tiba — malam segera datang. Bersiaplah!';
    state.messageTimer = 4;
  }
  if (!state.isNight && prevClock < dayEnd && state.clock >= dayEnd) {
    state.isNight = true;
    state.message = `Malam ke-${state.night} — pertahankan desa sampai fajar!`;
    state.messageTimer = 4;
    playNightfall();
    if (!state.nightSpawned) {
      state.nightSpawned = true;
      const pack = spawnNightCreatures(state.night, state.seed);
      state.creatures.push(...pack);
    }
  }
}

/** One frame of play: clock, player, buildings, creatures, death. */
function updatePlaying(dt) {
  updateClock(dt);
  updatePlayer(state.player, input, state.world, state.inv, dt, state.isNight);

  // Build keys pick a building; clicking the world raises it.
  if (wasPressed(input, '1')) state.buildChoice = state.buildChoice === 'fence' ? null : 'fence';
  if (wasPressed(input, '2')) state.buildChoice = state.buildChoice === 'tower' ? null : 'tower';
  if (wasPressed(input, '3')) state.buildChoice = state.buildChoice === 'farm' ? null : 'farm';
  if (wasPressed(input, 'm')) {
    const muted = toggleMute();
    state.message = muted ? 'Suara dimatikan.' : 'Suara dinyalakan.';
    state.messageTimer = 2;
  }
  if (state.buildChoice && input.mouse.clicked) {
    const type = state.buildChoice;
    state.message = tryBuild(state.buildings, type, state.mouseWorld, state.inv, state.world);
    state.messageTimer = 3;
  }
  // E near a ripe farm harvests it.
  if (wasPressed(input, 'e')) {
    if (harvestFarm(state.buildings, state.player, state.inv)) {
      state.message = 'Panen gandum! +3 gandum.';
      state.messageTimer = 2;
    }
  }

  updateBuildings(state.buildings, state.creatures, dt, () => {});
  state.slain += updateCreatures(state.creatures, state.player, state.buildings, dt, () => playHit());

  if (state.messageTimer > 0) {
    state.messageTimer -= dt;
    if (state.messageTimer <= 0) state.message = '';
  }

  if (playerIsDead(state.player)) {
    state.phase = 'over';
    state.won = false;
  }
}

/** The main loop: read input, step the state, draw, clear the frame. */
function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last ?? now)) / 1000 || 0.016);
  frame.last = now;
  state.time += dt;
  updateCamera();
  updateMouseWorld();

  if (state.phase === 'title') {
    if (wasPressed(input, 'enter') || wasPressed(input, ' ') || input.mouse.clicked) {
      ensureAudio();
      state.phase = 'playing';
      state.message = 'Siang hari — kumpulkan kayu, batu, dan gandum!';
      state.messageTimer = 4;
    }
  } else if (state.phase === 'playing') {
    updatePlaying(dt);
  } else if (state.phase === 'over') {
    if (wasPressed(input, 'r')) {
      state = newRun(state.seed);
      state.phase = 'playing';
    }
  }

  render(ctx, state, state.camera);
  statusEl.textContent = state.phase === 'playing'
    ? `Hari ${state.day}, ${state.isNight ? `malam ke-${state.night}` : 'siang hari'}. Sehat ${Math.ceil(state.player.health)}, lapar ${Math.ceil(state.player.hunger)}.`
    : state.phase === 'title'
      ? 'Desa Malam: tekan Enter untuk mulai.'
      : 'Permainan selesai. Tekan R untuk bermain lagi.';
  endFrame(input);
  requestAnimationFrame(frame);
}

// A screenshot scene renders its frozen frame; the live game runs the loop.
if (startShotScene()) {
  updateCamera();
  render(ctx, state, state.camera);
} else {
  requestAnimationFrame(frame);
}
