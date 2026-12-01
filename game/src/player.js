// Desa Malam — the villager: movement, gathering, eating and survival.
// The player walks the world by day, chops and picks by hand, and must keep
// fed while the night creatures close in.

import {
  PLAYER_SPEED, PLAYER_RADIUS, GATHER_RANGE, GATHER_TIME,
  HUNGER_DRAIN, HUNGER_EAT_GAIN, HEALTH_EAT_GAIN, STARVE_DAMAGE,
  START_HEALTH, START_HUNGER, WORLD_W, WORLD_H,
} from './config.js';
import { nearestNode } from './world.js';
import { addItem } from './inventory.js';
import { moveDirection, wasPressed } from './input.js';
import { playPickup, playEat } from './audio.js';

/** A fresh villager standing by the village well. */
export function createPlayer(x, y) {
  return {
    x, y,
    radius: PLAYER_RADIUS,
    health: START_HEALTH,
    hunger: START_HUNGER,
    facing: 1, // 1 faces right, -1 faces left
    walkPhase: 0,
    moving: false,
    gatherTarget: null,
    gatherProgress: 0,
    gathered: 0, // total nodes harvested
    swing: 0, // axe swing animation timer
  };
}

/** What a gathered node yields, by kind. */
export function yieldOf(kind) {
  if (kind === 'tree') return { item: 'wood', count: 2 };
  if (kind === 'rock') return { item: 'stone', count: 2 };
  if (kind === 'wheat') return { item: 'wheat', count: 2 };
  if (kind === 'berry') return { item: 'berry', count: 1 };
  return { item: 'wood', count: 1 };
}

/**
 * Step the player one frame: walk, work on the nearest node, eat on Q,
 * drain hunger, and starve when the belly is empty.
 */
export function updatePlayer(player, input, world, inv, dt, isNight) {
  const dir = moveDirection(input);
  player.moving = dir.x !== 0 || dir.y !== 0;
  if (player.moving) {
    player.x += dir.x * PLAYER_SPEED * dt;
    player.y += dir.y * PLAYER_SPEED * dt;
    player.x = Math.max(24, Math.min(WORLD_W - 24, player.x));
    player.y = Math.max(24, Math.min(WORLD_H - 24, player.y));
    if (dir.x !== 0) player.facing = dir.x > 0 ? 1 : -1;
    player.walkPhase += dt * 11;
    player.gatherTarget = null;
    player.gatherProgress = 0;
  }
  if (player.swing > 0) player.swing -= dt;

  // Eating: Q spends one meal for hunger and a little health.
  if (wasPressed(input, 'q') && inv.meal > 0 && player.hunger < 100) {
    inv.meal -= 1;
    player.hunger = Math.min(100, player.hunger + HUNGER_EAT_GAIN);
    player.health = Math.min(100, player.health + HEALTH_EAT_GAIN);
    playEat();
  }

  // Gathering: hold E, or click, near a node to work it down.
  const wantGather = input.keys.has('e') || input.mouse.clicked;
  const target = nearestNode(world, player.x, player.y, GATHER_RANGE);
  if (wantGather && target) {
    if (player.gatherTarget !== target) {
      player.gatherTarget = target;
      player.gatherProgress = 0;
    }
    player.gatherProgress += dt;
    player.swing = 0.22;
    if (player.gatherProgress >= GATHER_TIME) {
      const { item, count } = yieldOf(target.kind);
      target.amount -= 1;
      addItem(inv, item, count);
      player.gathered += 1;
      playPickup();
      player.gatherProgress = 0;
      if (target.amount <= 0) player.gatherTarget = null;
    }
  } else {
    player.gatherTarget = null;
    player.gatherProgress = 0;
  }

  // Hunger drains faster at night; an empty belly eats health.
  player.hunger = Math.max(0, player.hunger - HUNGER_DRAIN * (isNight ? 1.35 : 1) * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - STARVE_DAMAGE * dt);
  }
  return player;
}

/** True when the villager has fallen. */
export function playerIsDead(player) {
  return player.health <= 0;
}
