// Desa Malam — what the villager builds by day: wooden fences that hold
// the pack back, watch towers that loose arrows, and farms that grow wheat.

import { COSTS, TOWER_RANGE, TOWER_DAMAGE, TOWER_RATE, FENCE_HEALTH, FARM_GROW_TIME } from './config.js';
import { canAfford, spendCost } from './inventory.js';
import { cellIsFree, snapToGrid } from './world.js';
import { nearestCreature, hurtCreature } from './creatures.js';
import { playBuild, playPickup } from './audio.js';

/** Try to raise a building at the mouse position. Returns a status line. */
export function tryBuild(buildings, type, mouseWorld, inv, world) {
  const cost = COSTS[type];
  if (!cost) return 'Bangunan tidak dikenal.';
  const cell = snapToGrid(mouseWorld.x, mouseWorld.y);
  if (!cellIsFree(world, buildings, cell.x, cell.y)) return 'Tempat ini terhalang.';
  if (!canAfford(inv, cost)) return 'Bahan tidak cukup!';
  spendCost(inv, cost);
  const building = {
    type,
    x: cell.x,
    y: cell.y,
    health: type === 'fence' ? FENCE_HEALTH : type === 'tower' ? 120 : 60,
    maxHealth: type === 'fence' ? FENCE_HEALTH : type === 'tower' ? 120 : 60,
    shootTimer: 0,
    growTimer: 0,
    grown: false,
    arrows: [], // arrows this tower has in flight
  };
  buildings.push(building);
  playBuild();
  return type === 'fence' ? 'Pagar kayu dibangun!' : type === 'tower' ? 'Menara jaga dibangun!' : 'Ladang ditanam!';
}

/**
 * Step the buildings: towers loose arrows at the nearest creature, farms
 * ripen, and broken buildings crumble away.
 */
export function updateBuildings(buildings, creatures, dt, onArrow) {
  for (const b of buildings) {
    if (b.type === 'tower') {
      b.shootTimer -= dt;
      const target = nearestCreature(creatures, b.x, b.y, TOWER_RANGE);
      if (target && b.shootTimer <= 0) {
        b.shootTimer = TOWER_RATE;
        b.arrows.push({ x: b.x, y: b.y - 34, tx: target.x, ty: target.y, target, speed: 520 });
        onArrow();
      }
    }
    if (b.type === 'farm' && !b.grown) {
      b.growTimer += dt;
      if (b.growTimer >= FARM_GROW_TIME) b.grown = true;
    }
    // Fly the tower's arrows; a hit hurts the creature they chased.
    for (let i = b.arrows.length - 1; i >= 0; i--) {
      const a = b.arrows[i];
      const dx = a.tx - a.x;
      const dy = a.ty - a.y;
      const dist = Math.hypot(dx, dy);
      const step = a.speed * dt;
      if (dist <= step || a.target.health <= 0) {
        if (a.target.health > 0 && dist <= step + 12) hurtCreature(a.target, TOWER_DAMAGE);
        b.arrows.splice(i, 1);
      } else {
        a.x += (dx / dist) * step;
        a.y += (dy / dist) * step;
      }
    }
  }
  // Broken buildings crumble.
  for (let i = buildings.length - 1; i >= 0; i--) {
    if (buildings[i].health <= 0) buildings.splice(i, 1);
  }
}

/** Harvest a ripe farm by hand. Returns true when wheat was picked. */
export function harvestFarm(buildings, player, inv) {
  for (const b of buildings) {
    if (b.type === 'farm' && b.grown && Math.hypot(b.x - player.x, b.y - player.y) < 70) {
      b.grown = false;
      b.growTimer = 0;
      inv.wheat += 3;
      playPickup();
      return true;
    }
  }
  return false;
}

/** Count the buildings of one kind still standing. */
export function countBuildings(buildings, type) {
  return buildings.filter((b) => b.type === type).length;
}
