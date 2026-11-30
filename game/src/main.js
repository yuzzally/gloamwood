// GLOAMWOOD entry point: builds the game state, runs the loop, wires input.
import { DAY_LENGTH, NIGHT_START, VIEW_W, VIEW_H } from './config.js';
import { generateWorld } from './world.js';
import { createPlayer, updatePlayer, eatBerry, swingAxe } from './player.js';
import { spawnPack, updateWolves } from './wolves.js';
import { craft } from './crafting.js';
import { createInput } from './input.js';
import { createSfx } from './audio.js';
import { render } from './render.js';
import { startHarvest, updateHarvest } from './interact.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '20261201');

function freshState() {
  return {
    phase: 'title',
    day: 1,
    timeOfDay: 0.15,
    nightSpawned: false,
    player: createPlayer(),
    wolves: [],
    world: generateWorld(seed),
    camera: { x: 1300, y: 900 },
    score: { kills: 0 },
    harvest: null,
    input: null,
    sfx: createSfx(),
  };
}

const state = freshState();
window.__game = state;
window.__shotReady = false;

function resetGame() {
  const next = freshState();
  for (const k of Object.keys(next)) state[k] = next[k];
  state.input = input;
  state.phase = 'playing';
}

function screenToWorld(sx, sy) {
  const camX = Math.max(0, Math.min(state.camera.x - VIEW_W / 2, 2600 - VIEW_W));
  const camY = Math.max(0, Math.min(state.camera.y - VIEW_H / 2, 1800 - VIEW_H));
  return { x: sx + camX, y: sy + camY };
}

function onKey(code) {
  if (state.phase === 'title') return;
  if (code === 'KeyP' && (state.phase === 'playing' || state.phase === 'paused')) {
    state.phase = state.phase === 'playing' ? 'paused' : 'playing';
    return;
  }
  if (code === 'KeyR' && state.phase === 'over') {
    resetGame();
    return;
  }
  if (state.phase !== 'playing') return;
  if (code === 'Digit1') { if (craft(state, 'campfire')) state.sfx.craft(); }
  if (code === 'Digit3') { if (craft(state, 'wall')) state.sfx.craft(); }
  if (code === 'Digit4') { if (craft(state, 'axe')) state.sfx.craft(); }
  if (code === 'KeyE') { if (eatBerry(state)) state.sfx.eat(); }
  if (code === 'Space') {
    const result = swingAxe(state);
    if (result === 'kill') state.sfx.kill();
    else if (result === 'hit') state.sfx.swing();
    else if (result === 'miss') state.sfx.swing();
  }
}

function onClick(sx, sy) {
  if (state.phase === 'title') {
    state.phase = 'playing';
    return;
  }
  if (state.phase !== 'playing') return;
  const w = screenToWorld(sx, sy);
  startHarvest(state, w.x, w.y);
}

const input = createInput(canvas, { onKey, onClick });
state.input = input;

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.phase === 'playing') {
    state.timeOfDay += dt / DAY_LENGTH;
    if (state.timeOfDay >= 1) {
      state.timeOfDay -= 1;
      state.day += 1;
      state.nightSpawned = false;
    }
    if (state.timeOfDay >= NIGHT_START && !state.nightSpawned) {
      state.nightSpawned = true;
      spawnPack(state);
    }
    updatePlayer(state, dt);
    updateHarvest(state, dt);
    updateWolves(state, dt);
    state.camera.x = state.player.x;
    state.camera.y = state.player.y;
  }
  render(state, ctx, now);
  requestAnimationFrame(loop);
}

const shot = params.get('shot');
if (shot) {
  stageShot(state, shot, seed);
  // Let the staged scene settle for a frame before the screenshot tool reads it.
  requestAnimationFrame(() => { window.__shotReady = true; });
}
requestAnimationFrame(loop);
