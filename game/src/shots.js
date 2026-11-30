// ?shot= scenes for the four screenshots: day, night, build and hunt.
// Each stages a lively, already-playing moment, then flags __shotReady.
import { generateWorld } from './world.js';

function baseState(state, seed) {
  state.world = generateWorld(seed);
  state.wolves = [];
  state.harvest = null;
  state.score = { kills: 0 };
  state.player.x = 1300;
  state.player.y = 900;
  state.player.health = 100;
  state.player.hunger = 92;
  state.player.inventory = { wood: 0, stone: 0, berry: 0 };
  state.player.hasAxe = false;
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
  state.nightSpawned = true;
  state.phase = 'playing';
}

export function stageShot(state, name, seed) {
  baseState(state, seed);
  const p = state.player;
  if (name === 'day') {
    state.day = 1;
    state.timeOfDay = 0.18;
    p.inventory = { wood: 3, stone: 1, berry: 2 };
    p.x = state.world.trees[3].x - 70;
    p.y = state.world.trees[3].y + 40;
  } else if (name === 'night') {
    state.day = 2;
    state.timeOfDay = 0.72;
    p.inventory = { wood: 6, stone: 4, berry: 3 };
    state.world.campfires.push({ x: p.x + 60, y: p.y + 30, flicker: 0.4 });
    state.wolves.push(
      { x: p.x + 260, y: p.y - 120, hp: 30, speed: 95, biteCd: 0, phase: 1 },
      { x: p.x - 300, y: p.y + 90, hp: 30, speed: 95, biteCd: 0, phase: 2 },
    );
  } else if (name === 'build') {
    state.day = 3;
    state.timeOfDay = 0.25;
    p.inventory = { wood: 14, stone: 8, berry: 5 };
    state.world.campfires.push({ x: p.x + 60, y: p.y + 30, flicker: 1.2 });
    for (const [dx, dy] of [[-70, -50], [70, -50], [-70, 60], [70, 60]]) {
      state.world.walls.push({ x: p.x + dx, y: p.y + dy, w: 46, h: 15 });
    }
  } else if (name === 'hunt') {
    state.day = 4;
    state.timeOfDay = 0.7;
    p.hasAxe = true;
    p.inventory = { wood: 8, stone: 5, berry: 2 };
    p.swing = 0.2;
    state.world.campfires.push({ x: p.x - 120, y: p.y + 60, flicker: 2.1 });
    state.wolves.push(
      { x: p.x + 130, y: p.y - 40, hp: 13, speed: 95, biteCd: 0, phase: 0 },
      { x: p.x + 220, y: p.y + 80, hp: 30, speed: 95, biteCd: 0, phase: 1 },
      { x: p.x - 190, y: p.y - 130, hp: 30, speed: 95, biteCd: 0, phase: 2 },
    );
  }
  state.camera.x = p.x;
  state.camera.y = p.y;
  window.__shotReady = true;
}
