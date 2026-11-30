// Wolves: a pack arrives each night, hunts the player, fears firelight.
import {
  WOLF_HP, WOLF_SPEED, WOLF_BITE, WOLF_BITE_COOLDOWN,
  WOLF_ATTACK_RANGE, WOLF_PACK, CAMPFIRE_LIGHT,
} from './config.js';
import { dist } from './random.js';

export function createWolf(x, y) {
  return {
    x, y,
    hp: WOLF_HP,
    speed: WOLF_SPEED * (0.9 + Math.random() * 0.25),
    biteCd: 0,
    phase: Math.random() * Math.PI * 2, // run-cycle offset
  };
}

export function spawnPack(state) {
  const p = state.player;
  for (let i = 0; i < WOLF_PACK; i++) {
    const angle = (i / WOLF_PACK) * Math.PI * 2 + Math.random() * 0.8;
    const r = 480 + Math.random() * 120;
    state.wolves.push(createWolf(
      p.x + Math.cos(angle) * r,
      p.y + Math.sin(angle) * r,
    ));
  }
}

function blockedByWall(state, x, y) {
  for (const w of state.world.walls) {
    if (Math.abs(x - w.x) < 34 && Math.abs(y - w.y) < 26) return true;
  }
  return false;
}

export function updateWolves(state, dt) {
  const p = state.player;
  for (const w of state.wolves) {
    if (w.biteCd > 0) w.biteCd -= dt;
    w.phase += dt * 9;
    const d = dist(w.x, w.y, p.x, p.y);
    if (d > WOLF_ATTACK_RANGE) {
      // Wolves slow to a wary prowl near campfire light.
      let speed = w.speed;
      for (const f of state.world.campfires) {
        if (dist(w.x, w.y, f.x, f.y) < CAMPFIRE_LIGHT) speed *= 0.35;
      }
      const nx = w.x + ((p.x - w.x) / d) * speed * dt;
      const ny = w.y + ((p.y - w.y) / d) * speed * dt;
      if (!blockedByWall(state, nx, ny)) {
        w.x = nx;
        w.y = ny;
      }
    } else if (w.biteCd <= 0 && state.phase === 'playing') {
      w.biteCd = WOLF_BITE_COOLDOWN;
      p.health = Math.max(0, p.health - WOLF_BITE);
      state.sfx?.hurt?.();
      if (p.health <= 0) state.phase = 'over';
    }
  }
}
