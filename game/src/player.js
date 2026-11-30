// The forager: walking, vitals, and everything they carry.
import { CONFIG } from './config.js';
import { clamp } from './random.js';

export function createPlayer(x, y) {
  return {
    x, y,
    radius: CONFIG.player.radius,
    facing: -Math.PI / 2,
    moving: false,
    health: CONFIG.player.maxHealth,
    hunger: CONFIG.player.maxHunger,
    warmth: CONFIG.player.maxWarmth,
    inventory: { wood: 0, stone: 0, berry: 0, meat: 0, cooked: 0, torch: 0 },
    hasAxe: false,
    torchLit: false,
    torchTimeLeft: 0,
    swingTimer: 0,
    swingActive: false,
    gatherTimer: 0,
    gatherTarget: null,
    cookTimer: 0,
    hurtFlash: 0,
    dead: false,
    steps: 0,
  };
}

export function movePlayer(player, dx, dy, dt, world) {
  if (player.dead) return;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) {
    player.moving = false;
    return;
  }
  player.moving = true;
  const speed = player.hasAxe ? CONFIG.player.axeSpeed : CONFIG.player.walkSpeed;
  const nx = player.x + (dx / len) * speed * dt;
  const ny = player.y + (dy / len) * speed * dt;
  player.facing = Math.atan2(dy, dx);
  player.x = clamp(nx, 30, CONFIG.worldWidth - 30);
  player.y = clamp(ny, 30, CONFIG.worldHeight - 30);
  player.steps += speed * dt;
}

export function drainVitals(player, dt, isNight, nearFire) {
  if (player.dead) return;
  const drain = isNight ? CONFIG.player.hungerDrainNight : CONFIG.player.hungerDrainPerSec;
  player.hunger = clamp(player.hunger - drain * dt, 0, CONFIG.player.maxHunger);

  if (isNight && !nearFire && !player.torchLit) {
    player.warmth = clamp(player.warmth - CONFIG.player.warmthDrainNightPerSec * dt, 0, CONFIG.player.maxWarmth);
  } else if (!isNight || nearFire) {
    player.warmth = clamp(player.warmth + CONFIG.player.warmthRegenDayPerSec * dt, 0, CONFIG.player.maxWarmth);
  }

  if (player.hunger <= 0) {
    player.health -= CONFIG.player.starveDamagePerSec * dt;
  } else if (player.warmth <= 0) {
    player.health -= CONFIG.player.freezeDamagePerSec * dt;
  } else if (player.hunger > CONFIG.player.regenHungerAbove && player.health < CONFIG.player.maxHealth) {
    player.health = clamp(player.health + CONFIG.player.healthRegenPerSec * dt, 0, CONFIG.player.maxHealth);
  }
  if (player.health <= 0) {
    player.health = 0;
    player.dead = true;
  }
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.swingTimer > 0) player.swingTimer -= dt;
  // gatherTimer is deliberately NOT counted down here: only the main loop
  // may cross it past zero, inside the gather block, or the hit never fires.
  if (player.torchLit) {
    player.torchTimeLeft -= dt;
    if (player.torchTimeLeft <= 0) {
      player.torchLit = false;
      player.torchTimeLeft = 0;
    }
  }
}

export function hurtPlayer(player, amount) {
  if (player.dead) return;
  player.health = clamp(player.health - amount, 0, CONFIG.player.maxHealth);
  player.hurtFlash = 0.35;
  if (player.health <= 0) player.dead = true;
}

export function eatBerry(player) {
  if (player.inventory.berry <= 0 || player.dead) return false;
  player.inventory.berry -= 1;
  player.hunger = clamp(player.hunger + CONFIG.berry.hunger, 0, CONFIG.player.maxHunger);
  return true;
}

export function eatMeat(player, cooked) {
  const key = cooked ? 'cooked' : 'meat';
  if (player.inventory[key] <= 0 || player.dead) return false;
  player.inventory[key] -= 1;
  const gain = cooked ? CONFIG.cookedMeat.hunger : CONFIG.meat.hunger;
  player.hunger = clamp(player.hunger + gain, 0, CONFIG.player.maxHunger);
  return true;
}
