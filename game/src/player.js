// The forager: movement, hunger, health, eating and the axe swing.
import {
  WORLD_W, WORLD_H, PLAYER_SPEED, PLAYER_RADIUS,
  HUNGER_DRAIN, BERRY_FOOD, STARVE_DAMAGE, REGEN_RATE,
  AXE_DAMAGE, FIST_DAMAGE, AXE_RANGE, SWING_TIME, SWING_COOLDOWN,
} from './config.js';
import { clamp, dist } from './random.js';

export function createPlayer() {
  return {
    x: WORLD_W / 2,
    y: WORLD_H / 2,
    health: 100,
    hunger: 100,
    inventory: { wood: 0, stone: 0, berry: 0 },
    hasAxe: false,
    facing: 1, // 1 right, -1 left
    swing: 0, // seconds of swing animation left
    swingCd: 0, // seconds until the next swing is allowed
    moving: false,
  };
}

export function updatePlayer(state, dt) {
  const p = state.player;
  const keys = state.input.keys;
  let dx = 0;
  let dy = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
  p.moving = dx !== 0 || dy !== 0;
  if (p.moving) {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
    p.x = clamp(p.x + dx * PLAYER_SPEED * dt, PLAYER_RADIUS, WORLD_W - PLAYER_RADIUS);
    p.y = clamp(p.y + dy * PLAYER_SPEED * dt, PLAYER_RADIUS, WORLD_H - PLAYER_RADIUS);
  }
  if (p.swing > 0) p.swing -= dt;
  if (p.swingCd > 0) p.swingCd -= dt;

  // Hunger always falls; an empty belly eats into health.
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) {
    p.health = Math.max(0, p.health - STARVE_DAMAGE * dt);
  } else if (p.hunger > 60 && p.health < 100) {
    p.health = Math.min(100, p.health + REGEN_RATE * dt);
  }
  // Warmth of a nearby campfire mends the forager, fastest at night.
  // It heals wounds, never starvation: an empty belly still kills.
  const nearFire = state.world.campfires.some((f) => dist(p.x, p.y, f.x, f.y) < 170);
  if (nearFire && p.health < 100 && p.hunger > 0) {
    p.health = Math.min(100, p.health + 1.5 * dt);
  }
  if (p.health <= 0 && state.phase === 'playing') {
    state.phase = 'over';
  }
}

export function eatBerry(state) {
  const p = state.player;
  if (p.inventory.berry <= 0 || p.hunger >= 100) return false;
  p.inventory.berry -= 1;
  p.hunger = Math.min(100, p.hunger + BERRY_FOOD);
  return true;
}

export function swingAxe(state) {
  const p = state.player;
  if (p.swingCd > 0 || state.phase !== 'playing') return false;
  p.swing = SWING_TIME;
  p.swingCd = SWING_COOLDOWN;
  const damage = p.hasAxe ? AXE_DAMAGE : FIST_DAMAGE;
  let hit = null;
  let best = Infinity;
  for (const w of state.wolves) {
    const d = dist(p.x, p.y, w.x, w.y);
    if (d < AXE_RANGE && d < best) {
      best = d;
      hit = w;
    }
  }
  if (hit) {
    hit.hp -= damage;
    hit.x += (hit.x - p.x) / (best || 1) * 26; // knockback
    hit.y += (hit.y - p.y) / (best || 1) * 26;
    if (hit.hp <= 0) {
      state.wolves.splice(state.wolves.indexOf(hit), 1);
      state.score.kills += 1;
      return 'kill';
    }
    return 'hit';
  }
  return 'miss';
}
