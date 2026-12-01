// Desa Malam — the night creatures: shadow wolves and bog imps that crawl
// out of the dark, hunt the villager, and chew through fences and towers.

import { CREATURE_BASE_HEALTH, CREATURE_SPEED, CREATURE_DAMAGE, CREATURE_ATTACK_RATE, WORLD_W, WORLD_H } from './config.js';
import { createRng, randFloat, randPick } from './random.js';
import { villageCenter } from './world.js';
import { playHit } from './audio.js';

const KINDS = [
  { kind: 'wolf', color: '#3a3348', eye: '#ff5a4e', scale: 1.15, healthMul: 1.3, speedMul: 1.1, damageMul: 1.2 },
  { kind: 'imp', color: '#4a5a2e', eye: '#ffd23e', scale: 0.8, healthMul: 0.7, speedMul: 1.35, damageMul: 0.8 },
  { kind: 'shade', color: '#2b2b3d', eye: '#9d7bff', scale: 1.0, healthMul: 1.0, speedMul: 1.0, damageMul: 1.0 },
];

/** Spawn the night's pack at the world's edges, scaled by the night number. */
export function spawnNightCreatures(night, seed) {
  const rng = createRng(seed * 7919 + night * 131);
  const count = 3 + night * 2;
  const creatures = [];
  for (let i = 0; i < count; i++) {
    const def = randPick(rng, KINDS);
    // Spawn on a random world edge, out of the torchlight.
    const edge = Math.floor(rng() * 4);
    let x;
    let y;
    if (edge === 0) { x = randFloat(rng, 40, WORLD_W - 40); y = 40; }
    else if (edge === 1) { x = randFloat(rng, 40, WORLD_W - 40); y = WORLD_H - 40; }
    else if (edge === 2) { x = 40; y = randFloat(rng, 40, WORLD_H - 40); }
    else { x = WORLD_W - 40; y = randFloat(rng, 40, WORLD_H - 40); }
    creatures.push({
      id: i,
      kind: def.kind,
      color: def.color,
      eye: def.eye,
      scale: def.scale,
      x, y,
      health: Math.round(CREATURE_BASE_HEALTH * def.healthMul * (1 + (night - 1) * 0.22)),
      maxHealth: Math.round(CREATURE_BASE_HEALTH * def.healthMul * (1 + (night - 1) * 0.22)),
      speed: CREATURE_SPEED * def.speedMul * randFloat(rng, 0.9, 1.15),
      damage: CREATURE_DAMAGE * def.damageMul,
      attackTimer: randFloat(rng, 0, CREATURE_ATTACK_RATE),
      phase: rng() * Math.PI * 2,
      flash: 0, // hit flash timer
      target: null, // 'player' or a building object
    });
  }
  return creatures;
}

/** The nearest thing a creature wants to bite: player, fence or tower. */
function pickTarget(creature, player, buildings) {
  let best = { kind: 'player', obj: player, dist: Math.hypot(player.x - creature.x, player.y - creature.y) };
  for (const b of buildings) {
    if (b.health <= 0) continue;
    const d = Math.hypot(b.x - creature.x, b.y - creature.y) - 26;
    if (d < best.dist) best = { kind: 'building', obj: b, dist: d };
  }
  // Creatures drift toward the village heart when nothing is close.
  const c = villageCenter();
  const heartDist = Math.hypot(c.x - creature.x, c.y - creature.y);
  if (heartDist < best.dist * 0.8) best = { kind: 'heart', obj: c, dist: heartDist };
  return best;
}

/**
 * Step every creature: stalk the nearest target, chew on it in range,
 * and fall when its health is gone. Returns how many were slain.
 */
export function updateCreatures(creatures, player, buildings, dt, onPlayerHit) {
  let slain = 0;
  for (const c of creatures) {
    if (c.health <= 0) continue;
    if (c.flash > 0) c.flash -= dt;
    const target = pickTarget(c, player, buildings);
    c.target = target.kind;
    const tx = target.obj.x;
    const ty = target.obj.y;
    const dist = Math.hypot(tx - c.x, ty - c.y);
    const reach = target.kind === 'player' ? 30 : target.kind === 'heart' ? 46 : 44;
    if (dist > reach) {
      c.x += ((tx - c.x) / dist) * c.speed * dt;
      c.y += ((ty - c.y) / dist) * c.speed * dt;
      c.phase += dt * 9;
    } else {
      c.attackTimer -= dt;
      if (c.attackTimer <= 0) {
        c.attackTimer = CREATURE_ATTACK_RATE;
        if (target.kind === 'player') {
          player.health = Math.max(0, player.health - c.damage);
          onPlayerHit();
        } else if (target.kind === 'building') {
          target.obj.health -= c.damage;
          playHit();
        }
      }
    }
  }
  // Sweep the dead out of the pack.
  for (let i = creatures.length - 1; i >= 0; i--) {
    if (creatures[i].health <= 0) {
      creatures.splice(i, 1);
      slain++;
    }
  }
  return slain;
}

/** Deal damage to one creature (tower arrows, axe swings). */
export function hurtCreature(creature, damage) {
  creature.health -= damage;
  creature.flash = 0.12;
}

/** The nearest living creature to a point, within a range. */
export function nearestCreature(creatures, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const c of creatures) {
    if (c.health <= 0) continue;
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestDist) {
      best = c;
      bestDist = d;
    }
  }
  return best;
}
