// Desa Malam — deterministic screenshot scenes: ?shot=start|play|night|end
// with an optional &seed=, so every screenshot is a real render of the
// game's own code in a fixed, readable state.

import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createInventory, addItem } from './inventory.js';
import { spawnNightCreatures } from './creatures.js';

/**
 * Build a state for one screenshot. The play scene is the cover: late
 * afternoon, a stocked inventory, fences, a tower and a farm already
 * standing, and the first creatures creeping in at the edge.
 */
export function shotState(shot, seed) {
  const world = createWorld(seed);
  const inv = createInventory();
  const player = createPlayer(world.center.x, world.center.y + 90);
  const buildings = [];
  const creatures = [];
  const base = {
    world, inv, player, buildings, creatures,
    phase: 'playing', time: 0, clock: 0.3, isNight: false,
    day: 1, night: 1, nightsSurvived: 0, slain: 0,
    message: '', buildChoice: null, mouseWorld: { x: 0, y: 0 },
    won: false, camera: { x: 0, y: 0 },
  };

  if (shot === 'start') {
    return { ...base, phase: 'title', clock: 0.08 };
  }

  if (shot === 'play') {
    // A lived-in village at dusk: gathered stock, built defences.
    addItem(inv, 'wood', 14);
    addItem(inv, 'stone', 9);
    addItem(inv, 'wheat', 6);
    addItem(inv, 'meal', 3);
    player.gathered = 11;
    player.health = 86;
    player.hunger = 72;
    const fenceSpots = [
      [world.center.x - 120, world.center.y + 60],
      [world.center.x - 80, world.center.y + 60],
      [world.center.x - 40, world.center.y + 60],
      [world.center.x + 40, world.center.y + 60],
      [world.center.x + 80, world.center.y + 60],
      [world.center.x + 120, world.center.y + 60],
    ];
    for (const [x, y] of fenceSpots) {
      buildings.push({ type: 'fence', x, y, health: 90, maxHealth: 90, shootTimer: 0, growTimer: 0, grown: false, arrows: [] });
    }
    buildings.push({ type: 'tower', x: world.center.x - 120, y: world.center.y - 60, health: 120, maxHealth: 120, shootTimer: 0, growTimer: 0, grown: false, arrows: [] });
    buildings.push({ type: 'farm', x: world.center.x + 120, y: world.center.y - 60, health: 60, maxHealth: 60, shootTimer: 0, growTimer: 0, grown: true, arrows: [] });
    // Two creatures already prowling in from the treeline.
    const pack = spawnNightCreatures(1, seed);
    creatures.push(pack[0], pack[1]);
    creatures[0].x = world.center.x - 260;
    creatures[0].y = world.center.y - 120;
    creatures[1].x = world.center.x + 300;
    creatures[1].y = world.center.y + 150;
    player.x = world.center.x + 10;
    player.y = world.center.y + 40;
    player.gatherTarget = world.nodes.find((n) => n.kind === 'tree' && n.amount > 0) ?? null;
    return { ...base, clock: 0.52, isNight: false, message: 'Senja tiba — malam pertama segera datang!', buildChoice: 'fence' };
  }

  if (shot === 'night') {
    // Deep night: the pack is at the fences and the tower is firing.
    addItem(inv, 'wood', 6);
    addItem(inv, 'stone', 3);
    addItem(inv, 'wheat', 2);
    addItem(inv, 'meal', 1);
    player.gathered = 18;
    player.health = 64;
    player.hunger = 48;
    player.x = world.center.x;
    player.y = world.center.y + 100;
    const fenceSpots = [
      [world.center.x - 160, world.center.y + 40],
      [world.center.x - 120, world.center.y + 40],
      [world.center.x - 80, world.center.y + 40],
      [world.center.x + 80, world.center.y + 40],
      [world.center.x + 120, world.center.y + 40],
      [world.center.x + 160, world.center.y + 40],
    ];
    for (const [x, y] of fenceSpots) {
      buildings.push({ type: 'fence', x, y, health: x < world.center.x ? 55 : 90, maxHealth: 90, shootTimer: 0, growTimer: 0, grown: false, arrows: [] });
    }
    const tower = { type: 'tower', x: world.center.x - 140, y: world.center.y - 80, health: 96, maxHealth: 120, shootTimer: 0, growTimer: 0, grown: false, arrows: [] };
    buildings.push(tower);
    const pack = spawnNightCreatures(2, seed);
    pack.forEach((c, i) => {
      c.x = world.center.x - 200 + i * 90;
      c.y = world.center.y + 90 + (i % 2) * 60;
      creatures.push(c);
    });
    tower.arrows.push({ x: tower.x, y: tower.y - 34, tx: creatures[0].x, ty: creatures[0].y, target: creatures[0], speed: 520 });
    return { ...base, clock: 0.75, isNight: true, night: 2, nightsSurvived: 1, slain: 3, message: 'Malam ke-2 — pertahankan desa sampai fajar!' };
  }

  if (shot === 'end') {
    // Dawn after a survived night: the village stands, the sun returns.
    addItem(inv, 'wood', 9);
    addItem(inv, 'stone', 5);
    addItem(inv, 'wheat', 4);
    addItem(inv, 'meal', 2);
    player.gathered = 24;
    player.health = 58;
    player.hunger = 41;
    buildings.push({ type: 'tower', x: world.center.x - 120, y: world.center.y - 60, health: 88, maxHealth: 120, shootTimer: 0, growTimer: 0, grown: false, arrows: [] });
    buildings.push({ type: 'farm', x: world.center.x + 120, y: world.center.y - 60, health: 60, maxHealth: 60, shootTimer: 0, growTimer: 0, grown: true, arrows: [] });
    return { ...base, phase: 'over', clock: 0.95, isNight: false, day: 2, night: 1, nightsSurvived: 1, slain: 7, won: true };
  }

  return base;
}

/** Read the shot and seed from the page URL, if any. */
export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? '1') || 1;
  return { shot, seed };
}
