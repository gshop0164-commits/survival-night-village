// Desa Malam — the village world: where the trees, stones and wild wheat
// grow, where the village heart sits, and which nodes are still standing.

import { WORLD_W, WORLD_H, TILE } from './config.js';
import { createRng, randFloat, randInt } from './random.js';

/** The village heart: a well and a hearth the player defends. */
export function villageCenter() {
  return { x: WORLD_W / 2, y: WORLD_H / 2 };
}

/**
 * Grow a fresh world from a seed. Every node carries its kind, position,
 * remaining amount and a sway phase so trees rustle on their own.
 */
export function createWorld(seed) {
  const rng = createRng(seed);
  const center = villageCenter();
  const nodes = [];

  function farFromCenter(x, y, minDist) {
    const dx = x - center.x;
    const dy = y - center.y;
    return Math.hypot(dx, dy) >= minDist;
  }

  function scatter(kind, count, minDist, amount) {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 12) {
      tries++;
      const x = randFloat(rng, 60, WORLD_W - 60);
      const y = randFloat(rng, 60, WORLD_H - 60);
      if (!farFromCenter(x, y, minDist)) continue;
      nodes.push({
        kind,
        x,
        y,
        amount,
        maxAmount: amount,
        phase: rng() * Math.PI * 2,
        size: randFloat(rng, 0.85, 1.25),
      });
      placed++;
    }
  }

  scatter('tree', 46, 190, 3);
  scatter('rock', 26, 170, 2);
  scatter('wheat', 30, 150, 2);

  // A ring of berry bushes near the village for a quick first meal.
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + rng() * 0.5;
    const dist = randInt(rng, 200, 260);
    nodes.push({
      kind: 'berry',
      x: center.x + Math.cos(angle) * dist,
      y: center.y + Math.sin(angle) * dist,
      amount: 2,
      maxAmount: 2,
      phase: rng() * Math.PI * 2,
      size: 1,
    });
  }

  return { seed, nodes, center, time: 0 };
}

/** Nodes of one kind still holding something to gather. */
export function nodesOfKind(world, kind) {
  return world.nodes.filter((n) => n.kind === kind && n.amount > 0);
}

/** The nearest living node to a point, within a range, or null. */
export function nearestNode(world, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const node of world.nodes) {
    if (node.amount <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) {
      best = node;
      bestDist = d;
    }
  }
  return best;
}

/** Snap a world position to the build grid. */
export function snapToGrid(x, y) {
  return {
    x: Math.round(x / TILE) * TILE,
    y: Math.round(y / TILE) * TILE,
  };
}

/** True when a grid cell is free of nodes, buildings and the village heart. */
export function cellIsFree(world, buildings, x, y) {
  const c = villageCenter();
  if (Math.hypot(x - c.x, y - c.y) < TILE * 1.6) return false;
  for (const node of world.nodes) {
    if (node.amount > 0 && Math.hypot(node.x - x, node.y - y) < TILE * 0.9) return false;
  }
  for (const b of buildings) {
    if (Math.hypot(b.x - x, b.y - y) < TILE * 0.9) return false;
  }
  return x >= TILE && x <= WORLD_W - TILE && y >= TILE && y <= WORLD_H - TILE;
}
