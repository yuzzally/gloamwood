// Click-to-gather: click a pine, boulder or bush and the forager works it
// until it is spent, one resource per tick, faster with an axe in hand.
import {
  INTERACT_RANGE, CHOP_INTERVAL, CHOP_INTERVAL_AXE, MINE_INTERVAL,
  PICK_INTERVAL, TREE_WOOD, ROCK_STONE, BUSH_BERRIES,
} from './config.js';
import { dist } from './random.js';

function nearestResource(world, wx, wy, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const t of world.trees) {
    if (t.fallen) continue;
    const d = dist(wx, wy, t.x, t.y);
    if (d < bestD) { bestD = d; best = { kind: 'tree', ref: t }; }
  }
  for (const r of world.rocks) {
    if (r.mined) continue;
    const d = dist(wx, wy, r.x, r.y);
    if (d < bestD) { bestD = d; best = { kind: 'rock', ref: r }; }
  }
  for (const b of world.bushes) {
    if (b.berries <= 0) continue;
    const d = dist(wx, wy, b.x, b.y);
    if (d < bestD) { bestD = d; best = { kind: 'bush', ref: b }; }
  }
  return best;
}

export function startHarvest(state, wx, wy) {
  const found = nearestResource(state.world, wx, wy, 80);
  if (!found) return false;
  const p = state.player;
  if (dist(p.x, p.y, found.ref.x, found.ref.y) > INTERACT_RANGE) return false;
  state.harvest = { kind: found.kind, ref: found.ref, t: 0 };
  return true;
}

function intervalFor(state, kind) {
  if (kind === 'tree') return state.player.hasAxe ? CHOP_INTERVAL_AXE : CHOP_INTERVAL;
  if (kind === 'rock') return MINE_INTERVAL;
  return PICK_INTERVAL;
}

export function updateHarvest(state, dt) {
  const h = state.harvest;
  if (!h) return;
  const p = state.player;
  const ref = h.ref;
  const spent =
    (h.kind === 'tree' && ref.fallen) ||
    (h.kind === 'rock' && ref.mined) ||
    (h.kind === 'bush' && ref.berries <= 0);
  if (spent || dist(p.x, p.y, ref.x, ref.y) > INTERACT_RANGE + 40) {
    state.harvest = null;
    return;
  }
  h.t += dt;
  const interval = intervalFor(state, h.kind);
  h.frac = Math.min(1, h.t / interval);
  if (h.t < interval) return;
  h.t -= interval;
  if (h.kind === 'tree') {
    p.inventory.wood += 1;
    ref.woodLeft -= 1;
    state.sfx?.chop?.();
    if (ref.woodLeft <= 0) { ref.fallen = true; state.harvest = null; }
  } else if (h.kind === 'rock') {
    p.inventory.stone += 1;
    ref.stoneLeft -= 1;
    state.sfx?.mine?.();
    if (ref.stoneLeft <= 0) { ref.mined = true; state.harvest = null; }
  } else {
    p.inventory.berry += 1;
    ref.berries -= 1;
    state.sfx?.pick?.();
    if (ref.berries <= 0) state.harvest = null;
  }
}

export { TREE_WOOD, ROCK_STONE, BUSH_BERRIES };
