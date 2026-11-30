// Deterministic screenshot staging: ?shot=day|night|build|hunt&seed=N puts
// the game into a composed scene and raises window.__shotReady once drawn.
import { CONFIG } from './config.js';
import { addCampfire, addWall } from './world.js';
import { createWolf } from './wolves.js';

function give(state, wood, stone, berry, meat, cooked, torch) {
  const inv = state.player.inventory;
  inv.wood = wood;
  inv.stone = stone;
  inv.berry = berry;
  inv.meat = meat;
  inv.cooked = cooked;
  inv.torch = torch;
}

function putPlayer(state, x, y, facing) {
  state.player.x = x;
  state.player.y = y;
  state.player.facing = facing;
  state.camera.x = x;
  state.camera.y = y;
}

function addWolfAt(state, x, y, alpha) {
  const wolf = createWolf(x, y, alpha);
  state.wolves.push(wolf);
  return wolf;
}

// Returns the shot name, or null when no ?shot= was given.
export function applyShot(state) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || '7');
  const world = state.world;
  const cx = world.clearing.x;
  const cy = world.clearing.y;

  // Every shot starts from the same base: a lit campfire in the clearing,
  // a few trees and bushes nearby, and a calm morning player.
  state.phase = 'playing';
  state.timeOfDay = 0.18;
  state.day = 1;
  state.weather = 'clear';
  putPlayer(state, cx - 40, cy + 40, -Math.PI / 2);
  give(state, 6, 4, 5, 0, 0, 1);
  state.player.health = 100;
  state.player.hunger = 82;
  state.player.warmth = 100;

  if (shot === 'day') {
    // Morning gathering: the forager chopping a pine, a wolf watching far off.
    state.objective = 'Day 1 — gather wood and stone before dusk';
    state.score.gathered = 3;
    addCampfire(world, cx + 60, cy - 30);
    const tree = world.trees.find((t) => !t.fallen && Math.hypot(t.x - (cx - 40), t.y - (cy - 30)) < 320);
    if (tree) {
      putPlayer(state, tree.x - 70, tree.y + 40, Math.atan2(tree.y - (cy + 10), tree.x - (cx - 110)));
      state.player.gatherTarget = { kind: 'tree', target: tree };
      state.player.gatherTimer = 0.2;
      tree.hits = 2;
    }
    addWolfAt(state, cx + 260, cy + 190, false);
    state.toasts = [{ text: 'Chop pines for wood — 3 hits fells one', life: 4 }];
  } else if (shot === 'night') {
    // Deep night at the fire: two wolves circling the light, torch in hand.
    state.timeOfDay = 0.72;
    state.nightSpawned = true;
    state.objective = 'Night 1 — stay in the firelight, the wolves are hungry';
    state.score.gathered = 6;
    state.score.crafted = 1;
    const fire = addCampfire(world, cx + 40, cy - 20);
    fire.fuel = 78;
    putPlayer(state, cx - 30, cy + 50, Math.PI * 0.15);
    state.player.torchLit = true;
    state.player.torchTimeLeft = 52;
    state.player.hunger = 58;
    state.player.warmth = 64;
    give(state, 4, 2, 3, 1, 1, 0);
    // Wolves prowl just inside the firelight's rim so they read clearly.
    const w1 = addWolfAt(state, cx + 195, cy + 95, false);
    const w2 = addWolfAt(state, cx - 175, cy - 85, false);
    w1.state = 'circle';
    w2.state = 'circle';
    state.toasts = [{ text: 'The pack circles the fire — do not step into the dark', life: 4 }];
  } else if (shot === 'build') {
    // A walled camp at golden hour: fire lit, walls up, axe and torches ready.
    state.timeOfDay = 0.38;
    state.objective = 'Day 1 — the camp is walled, the fire is fed';
    state.score.gathered = 14;
    state.score.crafted = 4;
    const fire = addCampfire(world, cx, cy);
    fire.fuel = 92;
    addWall(world, cx - 120, cy - 90, 0.3);
    addWall(world, cx + 110, cy - 100, -0.4);
    addWall(world, cx - 130, cy + 90, 0.9);
    addWall(world, cx + 120, cy + 80, -0.9);
    putPlayer(state, cx + 30, cy + 60, -Math.PI * 0.35);
    state.player.hasAxe = true;
    give(state, 8, 5, 6, 2, 2, 2);
    state.player.hunger = 88;
    addWolfAt(state, cx + 300, cy + 220, false);
    state.toasts = [{ text: 'Walls hold a wolf for a while — the axe does the rest', life: 4 }];
  } else if (shot === 'hunt') {
    // Night fight: the axe connects with a wolf mid-lunge, damage in the air.
    state.timeOfDay = 0.68;
    state.nightSpawned = true;
    state.objective = 'Night 1 — drive the pack off before it bites';
    state.score.gathered = 9;
    state.score.crafted = 2;
    const fire = addCampfire(world, cx - 60, cy - 40);
    fire.fuel = 66;
    putPlayer(state, cx + 40, cy + 30, Math.PI * 0.7);
    state.player.hasAxe = true;
    state.player.torchLit = true;
    state.player.torchTimeLeft = 40;
    state.player.health = 76;
    state.player.hunger = 61;
    give(state, 3, 2, 2, 1, 0, 0);
    const wolf = addWolfAt(state, cx + 105, cy + 75, false);
    wolf.hp = 17;
    wolf.state = 'attack';
    wolf.hitFlash = 0.2;
    const alpha = addWolfAt(state, cx - 230, cy + 150, true);
    alpha.state = 'stalk';
    state.particles.push({
      kind: 'text', x: cx + 105, y: cy + 40, text: '-13', color: '#ffd34a',
      life: 1.2, maxLife: 1.2, size: 17,
    });
    state.particles.push({
      kind: 'text', x: cx + 40, y: cy - 20, text: 'CRITICAL!', color: '#ffd34a',
      life: 1.2, maxLife: 1.2, size: 13,
    });
    state.toasts = [{ text: 'The axe lands — 13 damage, the wolf staggers', life: 4 }];
  } else {
    return null;
  }
  state.shotName = shot;
  return shot;
}
