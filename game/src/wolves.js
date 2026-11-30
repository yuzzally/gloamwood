// The threat: shadow wolves that hunt once it is dark and keep clear of
// firelight. From the second night on, an alpha leads the pack.
import { CONFIG } from './config.js';
import { clamp, dist, angleTo } from './random.js';

export function createWolf(x, y, alpha) {
  return {
    x, y,
    alpha: !!alpha,
    hp: alpha ? CONFIG.wolf.alphaHp : CONFIG.wolf.hp,
    maxHp: alpha ? CONFIG.wolf.alphaHp : CONFIG.wolf.hp,
    speed: alpha ? CONFIG.wolf.alphaSpeed : CONFIG.wolf.speed,
    state: 'stalk',
    biteTimer: 0,
    hitFlash: 0,
    wanderAngle: Math.random() * Math.PI * 2,
    circleDir: Math.random() < 0.5 ? 1 : -1,
    dead: false,
    radius: alpha ? 22 : 17,
  };
}

export function spawnNightPack(world, player, day, rng) {
  const pack = [];
  const count = Math.min(2 + day, 5);
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const r = 700 + rng() * 260;
    const x = clamp(player.x + Math.cos(angle) * r, 60, CONFIG.worldWidth - 60);
    const y = clamp(player.y + Math.sin(angle) * r, 60, CONFIG.worldHeight - 60);
    pack.push(createWolf(x, y, false));
  }
  if (day >= 2) {
    const angle = rng() * Math.PI * 2;
    pack.push(createWolf(
      clamp(player.x + Math.cos(angle) * 760, 60, CONFIG.worldWidth - 60),
      clamp(player.y + Math.sin(angle) * 760, 60, CONFIG.worldHeight - 60),
      true,
    ));
  }
  return pack;
}

// One wolf's brain, run every tick. Lit fires are warm circles the pack
// refuses to cross; a burning torch keeps them a little further away too.
export function updateWolf(wolf, dt, player, world, onBite) {
  if (wolf.dead) return;
  if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
  if (wolf.hitFlash > 0) wolf.hitFlash -= dt;

  const dPlayer = dist(wolf.x, wolf.y, player.x, player.y);
  let nearestFireD = Infinity;
  for (const f of world.campfires) {
    if (!f.lit) continue;
    nearestFireD = Math.min(nearestFireD, dist(wolf.x, wolf.y, f.x, f.y));
  }
  const fireLine = nearestFireD < CONFIG.wolf.fireKeepAway;
  const torchLine = player.torchLit && dPlayer < CONFIG.wolf.torchKeepAway + 40;

  if (player.dead) {
    wolf.state = 'wander';
  } else if (dPlayer < CONFIG.wolf.attackRange && !fireLine) {
    wolf.state = 'attack';
  } else if (fireLine || torchLine) {
    wolf.state = 'circle';
  } else if (dPlayer < CONFIG.wolf.senseRange) {
    wolf.state = 'stalk';
  } else {
    wolf.state = 'wander';
  }

  const step = (tx, ty, speed) => {
    const a = angleTo(wolf.x, wolf.y, tx, ty);
    wolf.x += Math.cos(a) * speed * dt;
    wolf.y += Math.sin(a) * speed * dt;
  };

  if (wolf.state === 'stalk') {
    step(player.x, player.y, wolf.speed);
  } else if (wolf.state === 'circle') {
    // Prowl the rim of the light, hunting for a gap in it.
    const a = angleTo(player.x, player.y, wolf.x, wolf.y);
    const edge = fireLine ? CONFIG.wolf.fireKeepAway : CONFIG.wolf.torchKeepAway + 30;
    const tx = player.x + Math.cos(a + wolf.circleDir * 0.5) * edge;
    const ty = player.y + Math.sin(a + wolf.circleDir * 0.5) * edge;
    step(tx, ty, wolf.speed * 0.7);
    if (Math.random() < dt * 0.2) wolf.circleDir *= -1;
  } else if (wolf.state === 'attack') {
    if (wolf.biteTimer <= 0) {
      wolf.biteTimer = CONFIG.wolf.biteCooldown;
      const dmg = wolf.alpha ? CONFIG.wolf.alphaBiteDamage : CONFIG.wolf.biteDamage;
      onBite(dmg, wolf);
    }
  } else {
    wolf.wanderAngle += (Math.random() - 0.5) * dt * 2;
    wolf.x += Math.cos(wolf.wanderAngle) * wolf.speed * 0.35 * dt;
    wolf.y += Math.sin(wolf.wanderAngle) * wolf.speed * 0.35 * dt;
    wolf.x = clamp(wolf.x, 40, CONFIG.worldWidth - 40);
    wolf.y = clamp(wolf.y, 40, CONFIG.worldHeight - 40);
  }
}

// The player's swing. Wolves inside the arc are hurt and knocked back;
// returns the wolves that were hit.
export function swingHits(player, wolves) {
  const hit = [];
  const dmg = player.hasAxe ? CONFIG.player.axeDamage : CONFIG.player.fistDamage;
  for (const w of wolves) {
    if (w.dead) continue;
    const d = dist(player.x, player.y, w.x, w.y);
    if (d > CONFIG.player.swingRange + w.radius) continue;
    const a = angleTo(player.x, player.y, w.x, w.y);
    let diff = Math.abs(a - player.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > CONFIG.player.swingArc) continue;
    w.hp -= dmg;
    w.hitFlash = 0.25;
    const ka = angleTo(player.x, player.y, w.x, w.y);
    w.x += Math.cos(ka) * 46;
    w.y += Math.sin(ka) * 46;
    hit.push({ wolf: w, damage: dmg });
    if (w.hp <= 0) {
      w.dead = true;
      w.hp = 0;
    }
  }
  return hit;
}
