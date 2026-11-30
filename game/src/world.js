// Procedural forest: pines, boulders, berry bushes and one small lake.
import { WORLD_W, WORLD_H } from './config.js';
import { mulberry32, range } from './random.js';

const START_X = WORLD_W / 2;
const START_Y = WORLD_H / 2;

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const lake = {
    x: range(rng, 420, 900),
    y: range(rng, 350, 700),
    rx: range(rng, 190, 250),
    ry: range(rng, 120, 165),
  };
  const trees = [];
  const rocks = [];
  const bushes = [];

  function clearOfLake(x, y, pad) {
    const nx = (x - lake.x) / (lake.rx + pad);
    const ny = (y - lake.y) / (lake.ry + pad);
    return nx * nx + ny * ny > 1;
  }
  function clearOfStart(x, y, pad) {
    return Math.hypot(x - START_X, y - START_Y) > pad;
  }

  let guard = 0;
  while (trees.length < 95 && guard++ < 4000) {
    const x = range(rng, 60, WORLD_W - 60);
    const y = range(rng, 60, WORLD_H - 60);
    if (!clearOfLake(x, y, 40) || !clearOfStart(x, y, 130)) continue;
    trees.push({
      x, y,
      size: range(rng, 0.85, 1.3),
      hue: range(rng, -8, 10),
      fallen: false,
      woodLeft: 4,
    });
  }
  guard = 0;
  while (rocks.length < 36 && guard++ < 2000) {
    const x = range(rng, 60, WORLD_W - 60);
    const y = range(rng, 60, WORLD_H - 60);
    if (!clearOfLake(x, y, 30) || !clearOfStart(x, y, 110)) continue;
    rocks.push({ x, y, size: range(rng, 0.8, 1.35), mined: false, stoneLeft: 4 });
  }
  guard = 0;
  while (bushes.length < 32 && guard++ < 2000) {
    const x = range(rng, 60, WORLD_W - 60);
    const y = range(rng, 60, WORLD_H - 60);
    if (!clearOfLake(x, y, 30) || !clearOfStart(x, y, 100)) continue;
    bushes.push({ x, y, size: range(rng, 0.9, 1.25), berries: 3 });
  }

  return { trees, rocks, bushes, lake, campfires: [], walls: [] };
}

export function inLake(world, x, y) {
  const nx = (x - world.lake.x) / world.lake.rx;
  const ny = (y - world.lake.y) / world.lake.ry;
  return nx * nx + ny * ny <= 1;
}
