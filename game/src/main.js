// GLOAMWOOD — the loop: a forager gathers by day, keeps the fire alive,
// and survives the wolves that hunt after dark.
import { CONFIG } from './config.js';
import { createWorld, nearestResource, nearestCampfire } from './world.js';
import { createPlayer, movePlayer, drainVitals, hurtPlayer, eatBerry, eatMeat } from './player.js';
import { craft, toggleTorch, refuelFire } from './crafting.js';
import { spawnNightPack, updateWolf, swingHits } from './wolves.js';
import { createInput, wasPressed, clearPressed, moveVector } from './input.js';
import { createAudio } from './audio.js';
import { renderGame, renderTitle, renderPaused, renderHelp, renderGameOver, isNightAt } from './render.js';
import { applyShot } from './shots.js';
import { mulberry32, clamp, range } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

function toast(state, text) {
  state.toasts.push({ text, life: 4 });
  if (state.toasts.length > 3) state.toasts.shift();
}

function floatText(state, x, y, text, color) {
  state.particles.push({ kind: 'text', x, y, text, color, life: 1.1, maxLife: 1.1, size: 17 });
}

function burst(state, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      kind: 'leaf', x, y,
      vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
      life: 0.6, maxLife: 0.6, size: 3 + Math.random() * 3, color,
    });
  }
}

function createState(seed) {
  const world = createWorld(seed);
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const state = {
    seed,
    rng,
    world,
    player: createPlayer(world.clearing.x, world.clearing.y),
    wolves: [],
    timeOfDay: 0.08,
    day: 1,
    time: 0,
    camera: { x: world.clearing.x, y: world.clearing.y },
    particles: [],
    toasts: [],
    score: { kills: 0, gathered: 0, crafted: 0 },
    phase: 'title',
    helpOpen: false,
    nightSpawned: false,
    weather: 'clear',
    weatherTimer: 30,
    objective: 'Day 1 — gather wood and stone before dusk',
    hint: '',
    shake: 0,
    emberTimer: 0,
    fireflies: [],
    shotName: null,
  };
  for (let i = 0; i < 48; i++) {
    state.fireflies.push({
      x: world.clearing.x + range(rng, -620, 620),
      y: world.clearing.y + range(rng, -420, 420),
      phase: rng() * Math.PI * 2,
    });
  }
  return state;
}

let state = createState(7);
applyShot(state);
window.__game = state;

function camTopLeft() {
  return {
    x: clamp(state.camera.x - CONFIG.viewWidth / 2, 0, CONFIG.worldWidth - CONFIG.viewWidth),
    y: clamp(state.camera.y - CONFIG.viewHeight / 2, 0, CONFIG.worldHeight - CONFIG.viewHeight),
  };
}

function screenToWorld(sx, sy) {
  const cam = camTopLeft();
  return { x: sx + cam.x, y: sy + cam.y };
}

function startSwing() {
  const p = state.player;
  if (p.swingTimer > 0 || p.dead) return;
  p.swingTimer = p.hasAxe ? CONFIG.player.swingSecondsAxe : CONFIG.player.swingSecondsFist;
  audio.swing();
  const hits = swingHits(p, state.wolves);
  for (const { wolf, damage } of hits) {
    floatText(state, wolf.x, wolf.y - 26, '-' + damage, '#ffd34a');
    burst(state, wolf.x, wolf.y, '#c9c9c9', 6);
    audio.hit();
    if (wolf.dead) {
      state.score.kills += 1;
      p.inventory.meat += CONFIG.wolf.meatDrop;
      floatText(state, wolf.x, wolf.y - 48, 'MEAT +1', '#e8a34a');
      burst(state, wolf.x, wolf.y, '#3a3f4a', 14);
      audio.wolfDie();
      toast(state, 'Wolf down — it drops meat. Cook it at a fire (C).');
    }
  }
}

function startGather(target) {
  const p = state.player;
  p.gatherTarget = target;
  p.gatherTimer = p.hasAxe ? CONFIG.player.chopSecondsAxe : CONFIG.player.chopSecondsFist;
  if (target.kind === 'bush') p.gatherTimer = CONFIG.bush.pickSeconds;
}

function applyGatherHit() {
  const p = state.player;
  const g = p.gatherTarget;
  if (!g) return;
  const world = state.world;
  if (g.kind === 'tree') {
    const tree = g.target;
    if (tree.fallen) { p.gatherTarget = null; return; }
    tree.hits -= 1;
    p.inventory.wood += CONFIG.tree.woodPerHit;
    state.score.gathered += 1;
    burst(state, tree.x, tree.y - 10, '#2f7040', 5);
    audio.chop();
    if (tree.hits <= 0) {
      tree.fallen = true;
      tree.regrow = CONFIG.tree.regrowSeconds;
      p.inventory.wood += CONFIG.tree.woodOnFall;
      world.stumps.push({ x: tree.x, y: tree.y });
      floatText(state, tree.x, tree.y - 40, 'WOOD +' + (CONFIG.tree.woodPerHit + CONFIG.tree.woodOnFall), '#e8b34a');
      toast(state, 'Pine felled — +' + (CONFIG.tree.woodPerHit + CONFIG.tree.woodOnFall) + ' wood');
      p.gatherTarget = null;
    } else {
      floatText(state, tree.x, tree.y - 40, 'WOOD +1', '#e8b34a');
    }
  } else if (g.kind === 'rock') {
    const rock = g.target;
    if (rock.mined) { p.gatherTarget = null; return; }
    rock.hits -= 1;
    p.inventory.stone += CONFIG.rock.stonePerHit;
    state.score.gathered += 1;
    burst(state, rock.x, rock.y - 8, '#8a8f96', 5);
    audio.chop();
    if (rock.hits <= 0) {
      rock.mined = true;
      floatText(state, rock.x, rock.y - 30, 'STONE +1', '#c9c9c9');
      p.gatherTarget = null;
    } else {
      floatText(state, rock.x, rock.y - 30, 'STONE +1', '#c9c9c9');
    }
  } else if (g.kind === 'bush') {
    const bush = g.target;
    if (bush.berries <= 0) { p.gatherTarget = null; return; }
    bush.berries -= 1;
    bush.regrow = CONFIG.bush.regrowSeconds;
    p.inventory.berry += 1;
    state.score.gathered += 1;
    burst(state, bush.x, bush.y - 8, '#d94f4f', 4);
    audio.pickup();
    floatText(state, bush.x, bush.y - 26, 'BERRY +1', '#d98a9e');
    if (bush.berries <= 0) p.gatherTarget = null;
  }
}

function handleClick() {
  const p = state.player;
  if (p.dead) return;
  const w = screenToWorld(input.mouse.clickX, input.mouse.clickY);
  // A wolf in axe range takes priority: swing at it.
  for (const wolf of state.wolves) {
    if (wolf.dead) continue;
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d < CONFIG.player.swingRange + wolf.radius + 10) {
      p.facing = Math.atan2(wolf.y - p.y, wolf.x - p.x);
      startSwing();
      return;
    }
  }
  const res = nearestResource(state.world, w.x, w.y, CONFIG.player.gatherRange + 30);
  if (res && Math.hypot(res.target.x - p.x, res.target.y - p.y) < CONFIG.player.gatherRange + 60) {
    p.facing = Math.atan2(res.target.y - p.y, res.target.x - p.x);
    startGather(res);
    return;
  }
  // Otherwise a click in the open is a swing at the air.
  p.facing = Math.atan2(w.y - p.y, w.x - p.x);
  startSwing();
}

function update(dt) {
  const p = state.player;
  const world = state.world;
  state.time += dt;

  // Clock.
  const prevTime = state.timeOfDay;
  state.timeOfDay += dt / CONFIG.dayLength;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day += 1;
    state.nightSpawned = false;
    toast(state, 'Dawn breaks — Day ' + state.day + '. The pack melts away.');
    audio.daybreak();
    for (const wolf of state.wolves) wolf.dead = true;
    state.wolves = [];
    state.objective = 'Day ' + state.day + ' — gather, rebuild, prepare';
  }
  // Night falls: the pack arrives.
  if (isNightAt(state.timeOfDay) && !state.nightSpawned) {
    state.nightSpawned = true;
    const pack = spawnNightPack(world, p, state.day, state.rng);
    state.wolves.push(...pack);
    toast(state, 'Night falls — the wolves are coming. Stay in the light.');
    audio.growl();
    state.objective = 'Night ' + state.day + ' — stay in the firelight';
  }
  if (!isNightAt(state.timeOfDay) && prevTime >= CONFIG.nightStart) {
    state.objective = 'Day ' + state.day + ' — gather, rebuild, prepare';
  }

  // Weather.
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    if (state.weather === 'clear' && state.rng() < 0.35) {
      state.weather = 'rain';
      state.weatherTimer = 18 + state.rng() * 16;
      world.rain = [];
      for (let i = 0; i < 90; i++) {
        world.rain.push({ x: Math.random() * CONFIG.viewWidth, y: Math.random() * CONFIG.viewHeight });
      }
    } else {
      state.weather = 'clear';
      state.weatherTimer = 26 + state.rng() * 24;
      world.rain = [];
    }
  }
  if (state.weather === 'rain') {
    for (const drop of world.rain) {
      drop.y += 640 * dt;
      drop.x -= 70 * dt;
      if (drop.y > CONFIG.viewHeight) {
        drop.y = -20;
        drop.x = Math.random() * (CONFIG.viewWidth + 100);
      }
    }
  }

  // Fireflies drift.
  for (const fly of state.fireflies) {
    fly.x += Math.sin(state.time * 0.6 + fly.phase) * 8 * dt;
    fly.y += Math.cos(state.time * 0.4 + fly.phase) * 6 * dt;
  }

  // Campfires burn, smoke and spark.
  state.emberTimer -= dt;
  for (const fire of world.campfires) {
    if (!fire.lit) continue;
    fire.fuel -= CONFIG.campfire.burnPerSec * dt;
    if (fire.fuel <= 0) {
      fire.fuel = 0;
      fire.lit = false;
      toast(state, 'A campfire burned out — feed it wood (F) to relight');
      continue;
    }
    if (state.emberTimer <= 0) {
      state.particles.push({
        kind: 'ember', x: fire.x + (Math.random() - 0.5) * 14, y: fire.y - 12,
        vx: (Math.random() - 0.5) * 10, vy: -28 - Math.random() * 20,
        life: 0.9, maxLife: 0.9, size: 2, color: '#ff9a2a',
      });
      state.particles.push({
        kind: 'smoke', x: fire.x + (Math.random() - 0.5) * 8, y: fire.y - 30,
        vx: (Math.random() - 0.5) * 8, vy: -22,
        life: 1.6, maxLife: 1.6, size: 5, color: 'rgba(180,180,180,0.5)',
      });
    }
  }
  if (state.emberTimer <= 0) state.emberTimer = 0.22;

  // Trees regrow, bushes re-berry.
  for (const tree of world.trees) {
    if (tree.fallen) {
      tree.regrow -= dt;
      if (tree.regrow <= 0) {
        tree.fallen = false;
        tree.hits = tree.maxHits;
        const idx = world.stumps.findIndex((s) => s.x === tree.x && s.y === tree.y);
        if (idx >= 0) world.stumps.splice(idx, 1);
      }
    }
  }
  for (const bush of world.bushes) {
    if (bush.berries < CONFIG.bush.berries) {
      bush.regrow -= dt;
      if (bush.regrow <= 0) {
        bush.berries += 1;
        bush.regrow = CONFIG.bush.regrowSeconds;
      }
    }
  }

  // Player movement and gathering.
  const mv = moveVector(input);
  if (mv.x !== 0 || mv.y !== 0) {
    movePlayer(p, mv.x, mv.y, dt, world);
    p.gatherTarget = null;
  }
  if (p.gatherTarget && p.gatherTimer > 0) {
    p.gatherTimer -= dt;
    if (p.gatherTimer <= 0) {
      applyGatherHit();
      if (p.gatherTarget) {
        p.gatherTimer = p.gatherTarget.kind === 'bush'
          ? CONFIG.bush.pickSeconds
          : p.hasAxe ? CONFIG.player.chopSecondsAxe : CONFIG.player.chopSecondsFist;
      }
    }
  }

  // Cooking at a lit fire.
  const fire = nearestCampfire(world, p.x, p.y, CONFIG.campfire.cookRadius);
  if (p.cookTimer > 0) {
    p.cookTimer -= dt;
    if (p.cookTimer <= 0 && p.inventory.meat > 0) {
      p.inventory.meat -= 1;
      p.inventory.cooked += 1;
      floatText(state, p.x, p.y - 34, 'COOKED +1', '#e8a34a');
      audio.craft();
      toast(state, 'Meat cooked — restores much more hunger');
    }
  }

  // Wolves.
  const nearFire = !!nearestCampfire(world, p.x, p.y, CONFIG.campfire.warmthRadius);
  for (const wolf of state.wolves) {
    if (wolf.dead) continue;
    updateWolf(wolf, dt, p, world, (dmg, w) => {
      hurtPlayer(p, dmg);
      state.shake = 0.6;
      floatText(state, p.x, p.y - 30, '-' + dmg, '#c95a5a');
      audio.hurt();
      if (p.dead) {
        state.phase = 'over';
        audio.gameOver();
      }
    });
    // Walls hold the pack: a wolf chewing a wall damages it instead of passing.
    for (let i = world.walls.length - 1; i >= 0; i--) {
      const wall = world.walls[i];
      if (Math.hypot(wolf.x - wall.x, wolf.y - wall.y) < 36) {
        wall.hp -= 9 * dt;
        const a = Math.atan2(wolf.y - wall.y, wolf.x - wall.x);
        wolf.x = wall.x + Math.cos(a) * 36;
        wolf.y = wall.y + Math.sin(a) * 36;
        if (wall.hp <= 0) {
          world.walls.splice(i, 1);
          burst(state, wall.x, wall.y, '#8a6a3e', 10);
          toast(state, 'A wall was torn down!');
        }
      }
    }
  }
  // Dead wolves leave the field at once (their meat is already given).
  state.wolves = state.wolves.filter((w) => !w.dead);

  // Vitals.
  drainVitals(p, dt, isNightAt(state.timeOfDay), nearFire);
  if (p.dead && state.phase !== 'over') {
    state.phase = 'over';
    audio.gameOver();
  }

  // Cooking / feeding / torch keys.
  if (wasPressed(input, 'e')) {
    if (eatBerry(p)) { audio.eat(); floatText(state, p.x, p.y - 30, '+HUNGER', '#e8a34a'); }
    else toast(state, 'No berries — pick them from bushes');
  }
  if (wasPressed(input, 'q')) {
    if (eatMeat(p, true)) { audio.eat(); floatText(state, p.x, p.y - 30, '+HUNGER', '#e8a34a'); }
    else if (eatMeat(p, false)) { audio.eat(); floatText(state, p.x, p.y - 30, '+HUNGER', '#e8a34a'); }
    else toast(state, 'No meat — wolves drop it, fires cook it');
  }
  if (wasPressed(input, 't')) {
    const msg = toggleTorch(p);
    if (msg) toast(state, msg);
  }
  if (wasPressed(input, 'c')) {
    if (fire && p.inventory.meat > 0 && p.cookTimer <= 0) {
      p.cookTimer = CONFIG.cookedMeat.cookSeconds;
      toast(state, 'Cooking meat at the fire...');
    } else if (!fire) {
      toast(state, 'Cooking needs a lit campfire nearby');
    }
  }
  if (wasPressed(input, 'f')) {
    const anyFire = nearestCampfire(world, p.x, p.y, 140);
    const unlit = world.campfires.find((f2) => !f2.lit && Math.hypot(f2.x - p.x, f2.y - p.y) < 140);
    if (anyFire) {
      toast(state, refuelFire(p, anyFire));
      audio.fire();
    } else if (unlit) {
      if (p.inventory.wood > 0) {
        p.inventory.wood -= 1;
        unlit.lit = true;
        unlit.fuel = 40;
        toast(state, 'Fire relit');
        audio.fire();
      } else toast(state, 'No wood to relight the fire');
    } else {
      toast(state, 'No campfire close enough to feed');
    }
  }
  if (wasPressed(input, ' ')) startSwing();
  for (const [name, recipe] of Object.entries(CONFIG.recipes)) {
    if (wasPressed(input, recipe.key)) {
      const msg = craft(p, world, name);
      if (msg) {
        toast(state, msg);
        if (msg.indexOf('Not enough') !== 0 && msg.indexOf('already') !== 0 && msg.indexOf('full') !== 0) {
          state.score.crafted += 1;
          audio.craft();
        }
      }
    }
  }
  if (input.mouse.clicked) handleClick();

  // Camera follows the forager.
  state.camera.x += (p.x - state.camera.x) * Math.min(1, dt * 5);
  state.camera.y += (p.y - state.camera.y) * Math.min(1, dt * 5);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2);

  // Particles.
  for (const pt of state.particles) {
    pt.life -= dt;
    if (pt.vx !== undefined) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
    else pt.y -= 26 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  // Toasts.
  for (const t of state.toasts) t.life -= dt;
  state.toasts = state.toasts.filter((t) => t.life > 0);

  // Context hint.
  state.hint = contextHint();
}

function contextHint() {
  const p = state.player;
  if (p.dead) return '';
  if (p.hunger < 30 && p.inventory.berry > 0) return 'Hungry — press E to eat a berry';
  if (p.hunger < 30 && p.inventory.cooked > 0) return 'Hungry — press Q to eat cooked meat';
  const fire = nearestCampfire(state.world, p.x, p.y, 140);
  if (fire && p.inventory.meat > 0) return 'Press C to cook meat at the fire';
  if (fire && fire.fuel < 30) return 'The fire is low — press F to feed it wood';
  const res = nearestResource(state.world, p.x, p.y, CONFIG.player.gatherRange);
  if (res) {
    if (res.kind === 'tree') return 'Click the pine to chop wood';
    if (res.kind === 'rock') return 'Click the boulder to mine stone';
    return 'Click the bush to pick berries';
  }
  const wolfNear = state.wolves.some((w) => !w.dead && Math.hypot(w.x - p.x, w.y - p.y) < 260);
  if (wolfNear) return 'A wolf is near — Space to swing your axe';
  if (isNightAt(state.timeOfDay)) return 'Night — stay close to firelight';
  return '';
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;

  if (state.phase === 'title') {
    if (input.mouse.clicked || wasPressed(input, 'enter') || wasPressed(input, ' ')) {
      state.phase = 'playing';
      audio.unlock();
      toast(state, 'Gather wood and stone — dusk comes fast');
    }
    // Idle drift so the title scene stays alive.
    state.time += dt;
    state.timeOfDay = 0.18;
    renderTitle(ctx, state);
  } else if (state.phase === 'playing') {
    if (wasPressed(input, 'p')) {
      state.phase = 'paused';
    } else if (wasPressed(input, 'h')) {
      state.helpOpen = !state.helpOpen;
    } else if (wasPressed(input, 'm')) {
      toast(state, audio.toggleMute() ? 'Sound off' : 'Sound on');
    } else if (state.helpOpen) {
      renderGame(ctx, state);
      renderHelp(ctx);
    } else {
      update(dt);
      renderGame(ctx, state);
    }
  } else if (state.phase === 'paused') {
    renderGame(ctx, state);
    renderPaused(ctx);
    if (wasPressed(input, 'p')) state.phase = 'playing';
  } else if (state.phase === 'over') {
    renderGameOver(ctx, state);
    if (wasPressed(input, 'r')) {
      state = createState((state.seed + 13) >>> 0);
      window.__game = state;
      state.phase = 'playing';
    }
  }

  if (state.shotName && !window.__shotReady) {
    window.__shotReady = true;
  }
  clearPressed(input);
}

requestAnimationFrame(frame);
