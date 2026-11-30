// Crafting: the recipes, whether the player can pay for them, and what
// each craft places in the world or hands to the player.
import { CONFIG } from './config.js';
import { addCampfire, addWall } from './world.js';

export function canAfford(player, recipe) {
  for (const [item, cost] of Object.entries(recipe)) {
    if (item === 'key' || item === 'label') continue;
    if ((player.inventory[item] ?? 0) < cost) return false;
  }
  return true;
}

export function payCost(player, recipe) {
  for (const [item, cost] of Object.entries(recipe)) {
    if (item === 'key' || item === 'label') continue;
    player.inventory[item] -= cost;
  }
}

// Craft by recipe name. Returns a short toast message, or null when the
// craft cannot happen (too poor, or the axe is already owned).
export function craft(player, world, name) {
  const recipe = CONFIG.recipes[name];
  if (!recipe) return null;
  if (name === 'axe' && player.hasAxe) return 'Axe already in hand';
  if (name === 'torch' && player.inventory.torch >= CONFIG.torch.maxCarried) {
    return 'Torch pouch is full';
  }
  if (!canAfford(player, recipe)) return 'Not enough materials';

  if (name === 'campfire') {
    payCost(player, recipe);
    const fx = player.x + Math.cos(player.facing) * 56;
    const fy = player.y + Math.sin(player.facing) * 56;
    addCampfire(world, fx, fy);
    return 'Campfire lit — the dark keeps its distance';
  }
  if (name === 'wall') {
    payCost(player, recipe);
    const wx = player.x + Math.cos(player.facing) * 52;
    const wy = player.y + Math.sin(player.facing) * 52;
    addWall(world, wx, wy, player.facing + Math.PI / 2);
    return 'Wood wall raised';
  }
  payCost(player, recipe);
  if (name === 'torch') {
    player.inventory.torch += 1;
    return 'Torch crafted';
  }
  if (name === 'axe') {
    player.hasAxe = true;
    return 'Axe crafted — chopping and fighting, twice as fast';
  }
  if (name === 'bandage') {
    player.health = Math.min(CONFIG.player.maxHealth, player.health + CONFIG.bandage.heal);
    return 'Bandage applied (+' + CONFIG.bandage.heal + ' health)';
  }
  return null;
}

export function toggleTorch(player) {
  if (player.torchLit) {
    player.torchLit = false;
    return 'Torch snuffed out';
  }
  if (player.inventory.torch <= 0) return 'No torches — craft one first (2)';
  player.inventory.torch -= 1;
  player.torchLit = true;
  player.torchTimeLeft = CONFIG.torch.burnSeconds;
  return 'Torch lit';
}

export function refuelFire(player, fire) {
  if (player.inventory.wood <= 0) return 'No wood to feed the fire';
  player.inventory.wood -= 1;
  fire.fuel = Math.min(CONFIG.campfire.fuelMax, fire.fuel + CONFIG.campfire.refuelWood);
  return 'Fed the fire (+wood)';
}
