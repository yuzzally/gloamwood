// GLOAMWOOD tuning constants: world size, day cycle, costs, combat numbers.
export const WORLD_W = 2600;
export const WORLD_H = 1800;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const DAY_LENGTH = 100; // real seconds for one full day/night cycle
export const NIGHT_START = 0.45; // timeOfDay at which dusk falls and wolves come
export const NIGHT_END = 0.95; // timeOfDay at which dawn breaks

export const PLAYER_SPEED = 230;
export const PLAYER_RADIUS = 16;
export const INTERACT_RANGE = 190; // how close the player must stand to gather

export const CHOP_INTERVAL = 0.65; // seconds per wood, bare hands
export const CHOP_INTERVAL_AXE = 0.38; // seconds per wood, with an axe
export const MINE_INTERVAL = 0.7; // seconds per stone
export const PICK_INTERVAL = 0.4; // seconds per berry

export const TREE_WOOD = 4; // wood a pine yields before it falls
export const ROCK_STONE = 4; // stone a boulder yields before it is spent
export const BUSH_BERRIES = 3; // berries on one bush

export const HUNGER_DRAIN = 0.42; // hunger lost per second
export const BERRY_FOOD = 26; // hunger restored by one berry
export const STARVE_DAMAGE = 5; // health lost per second while starving
export const REGEN_RATE = 0.6; // health regained per second while well fed

export const AXE_DAMAGE = 15;
export const AXE_RANGE = 115;
export const FIST_DAMAGE = 5;
export const SWING_TIME = 0.25;
export const SWING_COOLDOWN = 0.45;

export const WOLF_HP = 30;
export const WOLF_SPEED = 120;
export const WOLF_BITE = 6;
export const WOLF_BITE_COOLDOWN = 1.4;
export const WOLF_ATTACK_RANGE = 42;
export const WOLF_PACK = 3; // wolves that arrive each night

export const CAMPFIRE_LIGHT = 230; // light radius of a campfire at night
export const PLAYER_LIGHT = 170; // faint light carried by the player

export const COSTS = {
  campfire: { wood: 5, stone: 3 },
  wall: { wood: 2 },
  axe: { wood: 3, stone: 2 },
};
