// Crafting: campfire (light for the night), wall (wolf barrier), axe.
import { COSTS } from './config.js';

function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

function pay(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

export function craft(state, kind) {
  const p = state.player;
  const cost = COSTS[kind];
  if (!cost || !canAfford(p.inventory, cost)) return false;
  pay(p.inventory, cost);
  if (kind === 'campfire') {
    state.world.campfires.push({
      x: p.x + 52 * p.facing,
      y: p.y + 30,
      flicker: Math.random() * Math.PI * 2,
    });
  } else if (kind === 'wall') {
    state.world.walls.push({
      x: p.x + 46 * p.facing,
      y: p.y,
      w: 46,
      h: 15,
    });
  } else if (kind === 'axe') {
    p.hasAxe = true;
  }
  return true;
}
