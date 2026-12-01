// Desa Malam — the player's small inventory: wood, stone, wheat and meals.
// Everything gathered, spent on building, or eaten lives here.

export function createInventory() {
  return { wood: 0, stone: 0, wheat: 0, meal: 0 };
}

/** Add a gathered item. Berries become meals straight away. */
export function addItem(inv, kind, count = 1) {
  if (kind === 'berry') inv.meal += count;
  else if (kind in inv) inv[kind] += count;
  return inv;
}

/** True when the inventory holds at least the given cost. */
export function canAfford(inv, cost) {
  return Object.entries(cost).every(([kind, n]) => (inv[kind] ?? 0) >= n);
}

/** Spend a cost. Returns false and spends nothing when unaffordable. */
export function spendCost(inv, cost) {
  if (!canAfford(inv, cost)) return false;
  for (const [kind, n] of Object.entries(cost)) inv[kind] -= n;
  return true;
}

/** The four slots the HUD shows, in display order. */
export function inventorySlots(inv) {
  return [
    { key: 'wood', label: 'Kayu', count: inv.wood, color: '#b07a3e' },
    { key: 'stone', label: 'Batu', count: inv.stone, color: '#9aa3ad' },
    { key: 'wheat', label: 'Gandum', count: inv.wheat, color: '#e8c34a' },
    { key: 'meal', label: 'Makanan', count: inv.meal, color: '#e2703a' },
  ];
}
