// Emberfall Isle — tuning constants. One job: every number the game balances on.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The island: grass inside GRASS_RADIUS, a sand ring, then open sea.
export const WORLD_RADIUS = 1500;
export const GRASS_RADIUS = 1240;

// A full day lasts DAY_SECONDS real seconds; the clock runs 00:00-24:00.
export const DAY_SECONDS = 150;
export const DAY_MINUTES = 1440;
export const DAWN_MIN = 300;   // 05:00 — night ends, wolves leave
export const DUSK_MIN = 1140;  // 19:00 — night begins
export const NIGHT_START = 1170;

// Player
export const PLAYER_SPEED = 205;
export const PLAYER_RADIUS = 18;
export const GATHER_RANGE = 86;
export const AXE_RANGE = 78;
export const AXE_DAMAGE = 1;
export const AXE_COOLDOWN = 0.38;

// Needs: hunger drains over HUNGER_SECONDS; at zero hunger, health drains.
export const HUNGER_SECONDS = 260;
export const STARVE_DPS = 2.2;
export const FIRE_HEAL_PER_SEC = 2.5;
export const FIRE_RADIUS = 250;
export const TORCH_RADIUS = 170;

// Gathering nodes
export const TREE_HITS = 3;
export const ROCK_HITS = 3;
export const BUSH_HITS = 2;

// Wolves
export const WOLF_HP = 3;
export const WOLF_SPEED = 132;
export const WOLF_BITE_DAMAGE = 9;
export const WOLF_BITE_COOLDOWN = 1.25;
export const WOLF_FEAR_RADIUS = 235; // wolves will not step inside a lit fire's glow

// Crafting costs
export const COST_CAMPFIRE = { wood: 5, stone: 3 };
export const COST_FENCE = { wood: 4 };
export const COST_TORCH = { wood: 2 };
export const COST_MEAL = { berry: 2 };

// Eating
export const BERRY_HUNGER = 26;
export const MEAL_HUNGER = 48;
export const MEAL_HEAL = 12;

// World counts (seeded placement)
export const TREE_COUNT = 74;
export const ROCK_COUNT = 30;
export const BUSH_COUNT = 26;
export const GRASS_TUFTS = 420;

// Win: survive until the dawn of day 6.
export const WIN_DAY = 6;
