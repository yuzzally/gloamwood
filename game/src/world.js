// The valley: pines to chop, boulders to mine, berry bushes to pick, a pond,
// and everything the player builds (campfires, walls). State is plain
// objects, so the renderer and the screenshot staging can read it freely.
import { CONFIG } from './config.js';
import { mulberry32, range, pick, clamp } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const W = CONFIG.worldWidth;
  const H = CONFIG.worldHeight;
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    campfires: [],
    walls: [],
    pond: { x: W * 0.72, y: H * 0.3, rx: 210, ry: 130 },
    clearing: { x: W * 0.42, y: H * 0.52, r: 190 },
    grassDots: [],
    flowers: [],
    stumps: [],
    embers: [],
    smoke: [],
    rain: [],
    weather: 'clear',
    weatherTimer: 26,
  };

  // Ground dressing first: grass tufts and wildflowers.
  for (let i = 0; i < 900; i++) {
    world.grassDots.push({
      x: rng() * W,
      y: rng() * H,
      shade: rng(),
      size: range(rng, 2, 5),
    });
  }
  for (let i = 0; i < 130; i++) {
    world.flowers.push({
      x: rng() * W,
      y: rng() * H,
      color: pick(rng, ['#e8e6a1', '#d98a9e', '#9ec7e8', '#e8b34a']),
    });
  }

  const farFrom = (x, y, list, minDist) => {
    for (const o of list) {
      const dx = o.x - x;
      const dy = o.y - y;
      if (dx * dx + dy * dy < minDist * minDist) return false;
    }
    return true;
  };
  const inPond = (x, y) => {
    const dx = (x - world.pond.x) / world.pond.rx;
    const dy = (y - world.pond.y) / world.pond.ry;
    return dx * dx + dy * dy < 1.15;
  };
  const inClearing = (x, y) => {
    const dx = x - world.clearing.x;
    const dy = y - world.clearing.y;
    return dx * dx + dy * dy < world.clearing.r * world.clearing.r;
  };

  // Pines and oaks, kept out of the pond and the home clearing.
  for (let i = 0; i < 150; i++) {
    const x = 60 + rng() * (W - 120);
    const y = 60 + rng() * (H - 120);
    if (inPond(x, y) || inClearing(x, y)) continue;
    if (!farFrom(x, y, world.trees, 62)) continue;
    world.trees.push({
      x, y,
      kind: rng() < 0.62 ? 'pine' : 'oak',
      size: range(rng, 0.85, 1.3),
      sway: rng() * Math.PI * 2,
      hits: CONFIG.tree.hits,
      maxHits: CONFIG.tree.hits,
      fallen: false,
      regrow: 0,
    });
  }

  // Boulders, gathered in small clusters.
  for (let c = 0; c < 14; c++) {
    const cx = 80 + rng() * (W - 160);
    const cy = 80 + rng() * (H - 160);
    if (inPond(cx, cy) || inClearing(cx, cy)) continue;
    const n = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const x = cx + range(rng, -70, 70);
      const y = cy + range(rng, -50, 50);
      if (inPond(x, y) || inClearing(x, y)) continue;
      world.rocks.push({
        x, y,
        size: range(rng, 0.8, 1.4),
        hits: CONFIG.rock.hits,
        maxHits: CONFIG.rock.hits,
        mined: false,
      });
    }
  }

  // Berry bushes, often near the pond or the clearing's edge.
  for (let i = 0; i < 42; i++) {
    const nearPond = rng() < 0.4;
    const x = nearPond
      ? world.pond.x + range(rng, -330, 330)
      : 60 + rng() * (W - 120);
    const y = nearPond
      ? world.pond.y + range(rng, -230, 230)
      : 60 + rng() * (H - 120);
    if (x < 50 || x > W - 50 || y < 50 || y > H - 50) continue;
    if (inPond(x, y) || inClearing(x, y)) continue;
    if (!farFrom(x, y, world.bushes, 70)) continue;
    world.bushes.push({
      x, y,
      berries: CONFIG.bush.berries,
      regrow: 0,
      size: range(rng, 0.9, 1.25),
    });
  }

  return world;
}

// The nearest gatherable of any kind within reach of a point.
export function nearestResource(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  const consider = (list, kind) => {
    for (const o of list) {
      if (o.fallen || o.mined) continue;
      const d = Math.hypot(o.x - x, o.y - y);
      if (d < bestD) {
        bestD = d;
        best = { kind, target: o, dist: d };
      }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  return best;
}

export function addCampfire(world, x, y) {
  const fire = {
    x: clamp(x, 60, CONFIG.worldWidth - 60),
    y: clamp(y, 60, CONFIG.worldHeight - 60),
    fuel: CONFIG.campfire.fuelMax,
    lit: true,
    flicker: Math.random() * 10,
  };
  world.campfires.push(fire);
  return fire;
}

export function addWall(world, x, y, angle) {
  const wall = {
    x: clamp(x, 60, CONFIG.worldWidth - 60),
    y: clamp(y, 60, CONFIG.worldHeight - 60),
    angle,
    hp: CONFIG.wall.hp,
    maxHp: CONFIG.wall.hp,
  };
  world.walls.push(wall);
  return wall;
}

export function nearestCampfire(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const f of world.campfires) {
    if (!f.lit) continue;
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best;
}
