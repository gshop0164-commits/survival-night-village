// Desa Malam — shared tuning constants for the whole game.
// One place holds every number a designer would tweak: world size, clock,
// costs, creature strength and the player's needs.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WORLD_W = 1760;
export const WORLD_H = 1200;
export const TILE = 40;

export const DAY_LENGTH = 50; // seconds of daylight
export const NIGHT_LENGTH = 38; // seconds of darkness
export const DUSK_LENGTH = 6; // seconds of dusk warning before night

export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 16;
export const GATHER_RANGE = 78;
export const GATHER_TIME = 0.55; // seconds of work per node

export const HUNGER_DRAIN = 0.55; // hunger points lost per second
export const HUNGER_EAT_GAIN = 34; // hunger restored by one wheat meal
export const HEALTH_EAT_GAIN = 6; // health restored by one wheat meal
export const STARVE_DAMAGE = 2.2; // health lost per second at zero hunger

export const COSTS = {
  fence: { wood: 4 },
  tower: { wood: 8, stone: 4 },
  farm: { wood: 3, stone: 2 },
};
export const TOWER_RANGE = 210;
export const TOWER_DAMAGE = 26;
export const TOWER_RATE = 0.9; // seconds between shots
export const FENCE_HEALTH = 90;
export const FARM_GROW_TIME = 22; // seconds until a farm yields wheat

export const CREATURE_BASE_HEALTH = 34;
export const CREATURE_SPEED = 62;
export const CREATURE_DAMAGE = 7;
export const CREATURE_ATTACK_RATE = 1.1;

export const START_HEALTH = 100;
export const START_HUNGER = 100;
