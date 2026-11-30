// Every pixel of GLOAMWOOD: the valley, its creatures, the firelight, the
// night, and the HUD that tells the player what to do next.
import { CONFIG } from './config.js';
import { clamp, lerp } from './random.js';

const VIEW_W = CONFIG.viewWidth;
const VIEW_H = CONFIG.viewHeight;

// Darkness at a given time of day (0 = bright noon, 1 = deep night).
export function darknessAt(t) {
  if (t < 0.4) return 0;
  if (t < 0.54) return ((t - 0.4) / 0.14) * 0.85;
  if (t < 0.9) return 0.85;
  if (t < 0.97) return 0.85 - ((t - 0.9) / 0.07) * 0.6;
  return 0.25 - ((t - 0.97) / 0.03) * 0.25;
}

export function isNightAt(t) {
  return t >= CONFIG.nightStart && t < CONFIG.nightEnd;
}

export function phaseName(t) {
  if (t < 0.08) return 'DAWN';
  if (t < 0.25) return 'MORNING';
  if (t < 0.42) return 'AFTERNOON';
  if (t < 0.55) return 'DUSK';
  if (t < 0.9) return 'NIGHT';
  return 'PRE-DAWN';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(8,14,10,0.75)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = '#20261f';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  if (text) {
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
  }
}

function drawTree(ctx, tree, time) {
  const sway = Math.sin(time * 0.7 + tree.sway) * 2 * tree.size;
  const x = tree.x + sway;
  const y = tree.y;
  const s = tree.size;
  if (tree.fallen) return;
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 8, 26 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Trunk.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(x - 4 * s, y - 6, 8 * s, 16 * s);
  if (tree.kind === 'pine') {
    const layers = ['#1e4d2b', '#265c33', '#2f7040'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = layers[i];
      const w = (44 - i * 11) * s;
      const top = y - 14 - i * 20 * s;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, top + 22 * s);
      ctx.lineTo(x, top);
      ctx.lineTo(x + w / 2, top + 22 * s);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#4a7a35';
    ctx.beginPath();
    ctx.arc(x - 14 * s, y - 16 * s, 17 * s, 0, Math.PI * 2);
    ctx.arc(x + 14 * s, y - 16 * s, 17 * s, 0, Math.PI * 2);
    ctx.arc(x, y - 30 * s, 20 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d8f43';
    ctx.beginPath();
    ctx.arc(x - 6 * s, y - 34 * s, 10 * s, 0, Math.PI * 2);
    ctx.arc(x + 12 * s, y - 24 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Chop marks while the tree is being worked on.
  if (tree.hits < tree.maxHits) {
    ctx.fillStyle = '#e8c39a';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('×'.repeat(tree.maxHits - tree.hits), x, y - 52 * s);
  }
}

function drawRock(ctx, rock) {
  const s = rock.size;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(rock.x + 4, rock.y + 8, 20 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a8f96';
  ctx.beginPath();
  ctx.moveTo(rock.x - 18 * s, rock.y + 6);
  ctx.lineTo(rock.x - 12 * s, rock.y - 14 * s);
  ctx.lineTo(rock.x + 6 * s, rock.y - 18 * s);
  ctx.lineTo(rock.x + 18 * s, rock.y - 2);
  ctx.lineTo(rock.x + 10 * s, rock.y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e737a';
  ctx.beginPath();
  ctx.moveTo(rock.x + 6 * s, rock.y - 18 * s);
  ctx.lineTo(rock.x + 18 * s, rock.y - 2);
  ctx.lineTo(rock.x + 10 * s, rock.y + 8);
  ctx.lineTo(rock.x - 2 * s, rock.y + 4);
  ctx.closePath();
  ctx.fill();
  if (rock.hits < rock.maxHits) {
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('×'.repeat(rock.maxHits - rock.hits), rock.x, rock.y - 26 * s);
  }
}

function drawBush(ctx, bush, time) {
  const s = bush.size;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(bush.x + 3, bush.y + 6, 20 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5d2a';
  ctx.beginPath();
  ctx.arc(bush.x - 10 * s, bush.y, 12 * s, 0, Math.PI * 2);
  ctx.arc(bush.x + 10 * s, bush.y, 12 * s, 0, Math.PI * 2);
  ctx.arc(bush.x, bush.y - 9 * s, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7a35';
  ctx.beginPath();
  ctx.arc(bush.x - 4 * s, bush.y - 10 * s, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < bush.berries; i++) {
    const bx = bush.x - 12 * s + i * 11 * s + Math.sin(time + i) * 1.5;
    const by = bush.y - 4 * s + (i % 2) * 7 * s;
    ctx.fillStyle = '#d94f4f';
    ctx.beginPath();
    ctx.arc(bx, by, 3.4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a0a0';
    ctx.beginPath();
    ctx.arc(bx - 1, by - 1, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCampfire(ctx, fire, time) {
  const flick = Math.sin(time * 11 + fire.flicker) * 0.5 + Math.sin(time * 23 + fire.flicker * 2) * 0.3;
  // Ring of stones.
  ctx.fillStyle = '#7d838a';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(fire.x + Math.cos(a) * 22, fire.y + Math.sin(a) * 14, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crossed logs.
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(fire.x - 14, fire.y + 6);
  ctx.lineTo(fire.x + 14, fire.y - 4);
  ctx.moveTo(fire.x + 14, fire.y + 6);
  ctx.lineTo(fire.x - 14, fire.y - 4);
  ctx.stroke();
  // Flames, three layers.
  const h = 30 + flick * 5;
  const flame = (w, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(fire.x - w, fire.y - 2);
    ctx.quadraticCurveTo(fire.x - w * 0.4, fire.y - h * 0.7, fire.x + flick * 2, fire.y - h);
    ctx.quadraticCurveTo(fire.x + w * 0.4, fire.y - h * 0.7, fire.x + w, fire.y - 2);
    ctx.closePath();
    ctx.fill();
  };
  flame(15, '#ff5a1a');
  flame(10, '#ff9a2a');
  flame(5, '#ffc93a');
  // Fuel gauge.
  ctx.fillStyle = 'rgba(8,14,10,0.7)';
  ctx.fillRect(fire.x - 18, fire.y + 16, 36, 5);
  ctx.fillStyle = '#ff9a2a';
  ctx.fillRect(fire.x - 18, fire.y + 16, 36 * clamp(fire.fuel / CONFIG.campfire.fuelMax, 0, 1), 5);
}

function drawWall(ctx, wall) {
  ctx.save();
  ctx.translate(wall.x, wall.y);
  ctx.rotate(wall.angle);
  ctx.fillStyle = '#6b4e2e';
  ctx.fillRect(-29, -10, 58, 20);
  ctx.fillStyle = '#8a6a3e';
  ctx.fillRect(-29, -10, 58, 6);
  ctx.fillStyle = '#4a3826';
  ctx.beginPath();
  ctx.arc(-29, 0, 5, 0, Math.PI * 2);
  ctx.arc(29, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 18, -10);
    ctx.lineTo(i * 18, 10);
    ctx.stroke();
  }
  ctx.restore();
  if (wall.hp < wall.maxHp) {
    ctx.fillStyle = 'rgba(8,14,10,0.7)';
    ctx.fillRect(wall.x - 20, wall.y - 26, 40, 5);
    ctx.fillStyle = '#e8b34a';
    ctx.fillRect(wall.x - 20, wall.y - 26, 40 * clamp(wall.hp / wall.maxHp, 0, 1), 5);
  }
}

function drawWolf(ctx, wolf, time, dark) {
  const s = wolf.alpha ? 1.25 : 1;
  const bob = Math.sin(time * 6 + wolf.x * 0.01) * 1.5;
  ctx.save();
  ctx.translate(wolf.x, wolf.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 10 * s, 20 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = wolf.alpha ? '#5a4a5a' : '#4a5160';
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.moveTo(-16 * s, -2);
  ctx.quadraticCurveTo(-26 * s, -6 + Math.sin(time * 3) * 3, -24 * s, 4);
  ctx.stroke();
  // Body.
  ctx.fillStyle = wolf.hitFlash > 0 ? '#c9c9c9' : wolf.alpha ? '#5a4a5a' : '#4a5160';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.beginPath();
  ctx.arc(18 * s, -6 * s, 10 * s, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.beginPath();
  ctx.moveTo(12 * s, -13 * s);
  ctx.lineTo(15 * s, -22 * s);
  ctx.lineTo(19 * s, -13 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20 * s, -14 * s);
  ctx.lineTo(24 * s, -22 * s);
  ctx.lineTo(27 * s, -12 * s);
  ctx.closePath();
  ctx.fill();
  // Snout.
  ctx.fillStyle = '#363b47';
  ctx.beginPath();
  ctx.ellipse(27 * s, -4 * s, 7 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes glow once it is dark.
  ctx.fillStyle = dark > 0.4 ? '#ffd34a' : '#e8e6a1';
  ctx.beginPath();
  ctx.arc(19 * s, -8 * s, 2.4 * s, 0, Math.PI * 2);
  ctx.arc(24 * s, -8 * s, 2.4 * s, 0, Math.PI * 2);
  ctx.fill();
  if (dark > 0.4) {
    ctx.fillStyle = 'rgba(255,211,74,0.55)';
    ctx.beginPath();
    ctx.arc(19 * s, -8 * s, 7 * s, 0, Math.PI * 2);
    ctx.arc(24 * s, -8 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Health bar while hurt.
  if (wolf.hp < wolf.maxHp) {
    ctx.fillStyle = 'rgba(8,14,10,0.75)';
    ctx.fillRect(wolf.x - 20, wolf.y - 34 * s, 40, 6);
    ctx.fillStyle = wolf.alpha ? '#c95a5a' : '#e8b34a';
    ctx.fillRect(wolf.x - 20, wolf.y - 34 * s, 40 * clamp(wolf.hp / wolf.maxHp, 0, 1), 6);
    if (wolf.alpha) {
      ctx.fillStyle = '#f2e8c9';
      ctx.font = 'bold 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ALPHA', wolf.x, wolf.y - 40 * s);
    }
  }
}

function drawPlayer(ctx, player, time) {
  const p = player;
  const walkBob = p.moving ? Math.sin(time * 14) * 2 : 0;
  ctx.save();
  ctx.translate(p.x, p.y + walkBob * 0.4);
  // A pale ring under the forager so the eye finds them at a glance.
  ctx.strokeStyle = 'rgba(242,232,201,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 12, 21, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = p.hurtFlash > 0 ? '#c95a5a' : '#2e6f6a';
  ctx.beginPath();
  ctx.moveTo(-13, 12);
  ctx.quadraticCurveTo(-15, -6, -7, -10);
  ctx.lineTo(7, -10);
  ctx.quadraticCurveTo(15, -6, 13, 12);
  ctx.quadraticCurveTo(0, 16, -13, 12);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#245a55';
  ctx.beginPath();
  ctx.arc(0, -12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(Math.cos(p.facing) * 3, -12 + Math.sin(p.facing) * 2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Axe in hand once owned; an arc flashes while swinging.
  if (p.hasAxe) {
    const swing = p.swingTimer > 0
      ? (1 - p.swingTimer / CONFIG.player.swingSecondsAxe) * 2.2 - 1.1
      : 0;
    const a = p.facing + swing;
    const hx = Math.cos(a) * 20;
    const hy = Math.sin(a) * 20 - 4;
    ctx.strokeStyle = '#7a5c3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(p.facing) * 8, Math.sin(p.facing) * 8 - 2);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = '#b9c4cc';
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fill();
    if (p.swingTimer > 0) {
      ctx.strokeStyle = 'rgba(242,232,201,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 52, p.facing - 1.1, p.facing + 1.1);
      ctx.stroke();
    }
  }
  // Lit torch in hand.
  if (p.torchLit) {
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath();
    ctx.arc(Math.cos(p.facing) * 18, Math.sin(p.facing) * 18 - 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffc93a';
    ctx.beginPath();
    ctx.arc(Math.cos(p.facing) * 18, Math.sin(p.facing) * 18 - 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    const a = clamp(pt.life / pt.maxLife, 0, 1);
    if (pt.kind === 'text') {
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.font = 'bold 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(pt.text, pt.x, pt.y);
      ctx.globalAlpha = 1;
    } else if (pt.kind === 'ember' || pt.kind === 'smoke') {
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (pt.kind === 'leaf') {
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size * 0.6);
      ctx.globalAlpha = 1;
    }
  }
}

function drawHud(ctx, state) {
  const { player, day, timeOfDay, score } = state;
  // Top-left vitals.
  bar(ctx, 18, 16, 230, 18, player.health / CONFIG.player.maxHealth, '#c95a5a', '♥ HEALTH', Math.ceil(player.health) + '');
  bar(ctx, 18, 40, 230, 18, player.hunger / CONFIG.player.maxHunger, '#e8a34a', '◆ HUNGER', Math.ceil(player.hunger) + '');
  bar(ctx, 18, 64, 230, 14, player.warmth / CONFIG.player.maxWarmth, '#7fb7d9', '❄ WARMTH', Math.ceil(player.warmth) + '');

  // Top-centre day dial.
  ctx.fillStyle = 'rgba(8,14,10,0.72)';
  roundRect(ctx, VIEW_W / 2 - 150, 12, 300, 44, 8);
  ctx.fill();
  const dark = darknessAt(timeOfDay);
  ctx.fillStyle = dark > 0.4 ? '#ffd34a' : '#e8b34a';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2 - 128, 34, 11, 0, Math.PI * 2);
  ctx.fill();
  if (dark > 0.4) {
    ctx.fillStyle = '#8fa8c9';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 - 124, 31, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('DAY ' + day + ' — ' + phaseName(timeOfDay), VIEW_W / 2 - 108, 35);

  // Top-right score.
  ctx.fillStyle = 'rgba(8,14,10,0.72)';
  roundRect(ctx, VIEW_W - 218, 12, 200, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('Wolves beaten: ' + score.kills, VIEW_W - 30, 28);
  ctx.fillText('Gathered: ' + score.gathered + '  •  Crafted: ' + score.crafted, VIEW_W - 30, 46);

  // Objective line under the dial.
  ctx.fillStyle = 'rgba(8,14,10,0.6)';
  const obj = state.objective;
  ctx.font = 'italic 14px Georgia, serif';
  ctx.textAlign = 'center';
  const ow = ctx.measureText(obj).width + 24;
  roundRect(ctx, VIEW_W / 2 - ow / 2, 62, ow, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#e8d9a8';
  ctx.fillText(obj, VIEW_W / 2, 75);

  // Toasts.
  ctx.font = 'bold 15px Georgia, serif';
  let ty = 108;
  for (const toast of state.toasts) {
    ctx.globalAlpha = clamp(toast.life, 0, 1);
    const tw = ctx.measureText(toast.text).width + 24;
    ctx.fillStyle = 'rgba(8,14,10,0.72)';
    roundRect(ctx, VIEW_W / 2 - tw / 2, ty, tw, 26, 7);
    ctx.fill();
    ctx.fillStyle = '#f2e8c9';
    ctx.textAlign = 'center';
    ctx.fillText(toast.text, VIEW_W / 2, ty + 14);
    ctx.globalAlpha = 1;
    ty += 32;
  }

  // Bottom-left inventory.
  const inv = player.inventory;
  const slots = [
    { key: 'wood', label: 'Wood', color: '#8a6a3e', count: inv.wood },
    { key: 'stone', label: 'Stone', color: '#8a8f96', count: inv.stone },
    { key: 'berry', label: 'Berry', color: '#d94f4f', count: inv.berry },
    { key: 'meat', label: 'Meat', color: '#b06a5a', count: inv.meat },
    { key: 'cooked', label: 'Cooked', color: '#e8a34a', count: inv.cooked },
    { key: 'torch', label: 'Torch', color: '#ff9a2a', count: inv.torch },
  ];
  ctx.fillStyle = 'rgba(8,14,10,0.72)';
  roundRect(ctx, 18, VIEW_H - 66, 46 * slots.length + 14, 52, 8);
  ctx.fill();
  slots.forEach((slot, i) => {
    const x = 28 + i * 46;
    const y = VIEW_H - 58;
    ctx.fillStyle = '#20261f';
    ctx.fillRect(x, y, 38, 38);
    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.arc(x + 19, y + 14, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(slot.count), x + 19, y + 31);
    ctx.font = '9px Georgia, serif';
    ctx.fillStyle = '#c9bd9a';
    ctx.fillText(slot.label, x + 19, y + 46);
  });
  ctx.fillStyle = '#c9bd9a';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('E eat berry   •   Q eat meat   •   T torch   •   C cook at fire   •   F feed fire', 18, VIEW_H - 74);

  // Bottom-right crafting panel.
  const recipes = Object.entries(CONFIG.recipes);
  const panelW = 250;
  const panelH = 34 + recipes.length * 26;
  const px = VIEW_W - panelW - 18;
  const py = VIEW_H - panelH - 14;
  ctx.fillStyle = 'rgba(8,14,10,0.78)';
  roundRect(ctx, px, py, panelW, panelH, 8);
  ctx.fill();
  ctx.fillStyle = '#e8b34a';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT  (click or press key)', px + 12, py + 20);
  recipes.forEach(([name, recipe], i) => {
    const y = py + 40 + i * 26;
    let afford = true;
    const costs = [];
    for (const [item, cost] of Object.entries(recipe)) {
      if (item === 'key' || item === 'label') continue;
      costs.push(cost + ' ' + item);
      if ((player.inventory[item] ?? 0) < cost) afford = false;
    }
    const owned = name === 'axe' && player.hasAxe;
    ctx.fillStyle = owned ? '#7fb069' : afford ? '#f2e8c9' : '#8a8a7a';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('[' + recipe.key + '] ' + recipe.label, px + 12, y);
    ctx.textAlign = 'right';
    ctx.fillText(owned ? 'OWNED' : costs.join(' + '), px + panelW - 12, y);
    ctx.textAlign = 'left';
  });

  // Context hint near the player.
  if (state.hint) {
    ctx.font = 'italic 14px Georgia, serif';
    const hw = ctx.measureText(state.hint).width + 20;
    ctx.fillStyle = 'rgba(8,14,10,0.72)';
    roundRect(ctx, VIEW_W / 2 - hw / 2, VIEW_H - 110, hw, 26, 7);
    ctx.fill();
    ctx.fillStyle = '#e8d9a8';
    ctx.textAlign = 'center';
    ctx.fillText(state.hint, VIEW_W / 2, VIEW_H - 97);
  }
}

function drawWeather(ctx, state, time) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(174,194,214,0.5)';
    ctx.lineWidth = 1;
    for (const drop of state.world.rain) {
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 3, drop.y + 14);
      ctx.stroke();
    }
  }
  // Drifting fog around dawn and dusk.
  const t = state.timeOfDay;
  if ((t > 0.4 && t < 0.58) || (t > 0.92 || t < 0.06)) {
    ctx.fillStyle = 'rgba(200,210,200,0.05)';
    for (let i = 0; i < 5; i++) {
      const fx = ((time * 12 + i * 300) % (VIEW_W + 400)) - 200;
      ctx.beginPath();
      ctx.ellipse(fx, 140 + i * 120, 260, 46, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function renderGame(ctx, state) {
  const { world, player, camera, time } = state;
  const dark = darknessAt(state.timeOfDay);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 8, (Math.random() - 0.5) * state.shake * 8);
  }
  const camX = clamp(camera.x - VIEW_W / 2, 0, CONFIG.worldWidth - VIEW_W);
  const camY = clamp(camera.y - VIEW_H / 2, 0, CONFIG.worldHeight - VIEW_H);
  ctx.translate(-camX, -camY);

  // Ground.
  ctx.fillStyle = '#3f6b34';
  ctx.fillRect(camX - 20, camY - 20, VIEW_W + 40, VIEW_H + 40);
  for (const dot of world.grassDots) {
    if (dot.x < camX - 10 || dot.x > camX + VIEW_W + 10 || dot.y < camY - 10 || dot.y > camY + VIEW_H + 10) continue;
    ctx.fillStyle = dot.shade < 0.5 ? '#35592c' : '#4a7a3c';
    ctx.fillRect(dot.x, dot.y, dot.size, dot.size);
  }
  for (const f of world.flowers) {
    if (f.x < camX - 10 || f.x > camX + VIEW_W + 10 || f.y < camY - 10 || f.y > camY + VIEW_H + 10) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dirt of the home clearing.
  ctx.fillStyle = '#6b543a';
  ctx.beginPath();
  ctx.ellipse(world.clearing.x, world.clearing.y, world.clearing.r, world.clearing.r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d6547';
  ctx.beginPath();
  ctx.ellipse(world.clearing.x, world.clearing.y, world.clearing.r * 0.7, world.clearing.r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pond.
  ctx.fillStyle = '#3f7d8c';
  ctx.beginPath();
  ctx.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a9aa8';
  ctx.beginPath();
  ctx.ellipse(world.pond.x - 30, world.pond.y - 18, world.pond.rx * 0.6, world.pond.ry * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9e8e8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(world.pond.x, world.pond.y, world.pond.rx - 8, world.pond.ry - 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Stumps where trees fell.
  for (const s of world.stumps) {
    ctx.fillStyle = '#6b543a';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a3e';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Everything standing, drawn by y so near things overlap far things.
  const drawables = [];
  for (const tree of world.trees) if (!tree.fallen) drawables.push({ y: tree.y, fn: () => drawTree(ctx, tree, time) });
  for (const rock of world.rocks) if (!rock.mined) drawables.push({ y: rock.y, fn: () => drawRock(ctx, rock) });
  for (const bush of world.bushes) drawables.push({ y: bush.y, fn: () => drawBush(ctx, bush, time) });
  for (const wall of world.walls) drawables.push({ y: wall.y, fn: () => drawWall(ctx, wall) });
  for (const fire of world.campfires) drawables.push({ y: fire.y, fn: () => drawCampfire(ctx, fire, time) });
  for (const wolf of state.wolves) if (!wolf.dead) drawables.push({ y: wolf.y, fn: () => drawWolf(ctx, wolf, time, dark) });
  drawables.push({ y: player.y, fn: () => drawPlayer(ctx, player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  drawParticles(ctx, state.particles);
  ctx.restore();

  // Night lighting: a darkness sheet with holes cut where light lives.
  // The light canvas is reused every frame instead of being re-created.
  if (dark > 0.03) {
    if (!renderGame._light) {
      renderGame._light = document.createElement('canvas');
      renderGame._light.width = VIEW_W;
      renderGame._light.height = VIEW_H;
    }
    const light = renderGame._light;
    const lctx = light.getContext('2d');
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, VIEW_W, VIEW_H);
    lctx.fillStyle = 'rgba(7,11,26,' + dark.toFixed(2) + ')';
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (wx, wy, r, strength) => {
      const sx = wx - camX;
      const sy = wy - camY;
      const g = lctx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
      g.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, Math.PI * 2);
      lctx.fill();
    };
    hole(player.x, player.y, player.torchLit ? CONFIG.torch.lightRadius : 95, 0.92);
    for (const f of world.campfires) {
      if (f.lit) hole(f.x, f.y, CONFIG.campfire.lightRadius, 0.95);
    }
    ctx.drawImage(light, 0, 0);
    // Warm glow pools over the fires.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of world.campfires) {
      if (!f.lit) continue;
      const sx = f.x - camX;
      const sy = f.y - camY;
      const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, 150);
      g.addColorStop(0, 'rgba(255,154,42,0.20)');
      g.addColorStop(1, 'rgba(255,154,42,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 150, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Warm tint at dusk.
  if (state.timeOfDay >= 0.42 && state.timeOfDay < 0.58) {
    ctx.fillStyle = 'rgba(232,140,60,0.08)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Fireflies once it is dark.
  if (dark > 0.3) {
    for (const fly of state.fireflies) {
      const sx = fly.x - camX;
      const sy = fly.y - camY;
      if (sx < 0 || sx > VIEW_W || sy < 0 || sy > VIEW_H) continue;
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + fly.phase));
      ctx.fillStyle = 'rgba(220,255,140,' + (glow * 0.8).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWeather(ctx, state, time);

  // Red vignette when hurt.
  if (player.hurtFlash > 0) {
    ctx.fillStyle = 'rgba(180,40,40,' + (player.hurtFlash * 0.5).toFixed(2) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawHud(ctx, state);
}

function overlayPanel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(6,10,8,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, 190);
  ctx.fillStyle = '#f2e8c9';
  ctx.font = '17px Georgia, serif';
  let y = 250;
  for (const line of lines) {
    ctx.fillText(line, VIEW_W / 2, y);
    y += 30;
  }
}

export function renderTitle(ctx, state) {
  renderGame(ctx, state);
  ctx.fillStyle = 'rgba(6,10,8,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#e8b34a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GLOAMWOOD', VIEW_W / 2, 220);
  ctx.fillStyle = '#f2e8c9';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('Gather by day. Keep the fire alive. Survive the long night.', VIEW_W / 2, 262);
  ctx.font = '16px Georgia, serif';
  const lines = [
    'WASD / arrows — walk      •      Click — chop, mine, pick, swing',
    '1 Campfire   2 Torch   3 Wall   4 Axe   5 Bandage      •      E eat berry   Q eat meat',
    'C cook meat at a fire   •   F feed the fire   •   T light a torch',
    'Wolves hunt after dark and fear firelight. Hunger and cold will kill you too.',
    '',
  ];
  let y = 330;
  for (const line of lines) {
    ctx.fillText(line, VIEW_W / 2, y);
    y += 28;
  }
  ctx.fillStyle = '#e8b34a';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('— click to begin —', VIEW_W / 2, y + 8);
}

export function renderPaused(ctx) {
  overlayPanel(ctx, 'PAUSED', ['P — resume', 'M — sound on / off', 'H — help'], '#e8b34a');
}

export function renderHelp(ctx) {
  overlayPanel(ctx, 'HOW TO SURVIVE', [
    'Gather wood from pines, stone from boulders, berries from bushes.',
    'Craft a campfire before dusk: wolves will not cross its light.',
    'Walls hold a wolf for a while. An axe chops and fights twice as fast.',
    'Eat berries and cooked meat. A full belly heals you; an empty one kills you.',
    'Cold drains your warmth at night — stay near fire or torchlight.',
    'H — close this help',
  ], '#e8b34a');
}

export function renderGameOver(ctx, state) {
  renderGame(ctx, state);
  ctx.fillStyle = 'rgba(10,4,4,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#c95a5a';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE GLOAM TOOK YOU', VIEW_W / 2, 260);
  ctx.fillStyle = '#f2e8c9';
  ctx.font = '18px Georgia, serif';
  const s = state.score;
  ctx.fillText('You survived ' + (state.day - 1) + (state.day - 1 === 1 ? ' night' : ' nights') + '  •  ' + s.kills + ' wolves beaten  •  ' + s.gathered + ' gathered  •  ' + s.crafted + ' crafted', VIEW_W / 2, 310);
  ctx.fillStyle = '#e8b34a';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Press R to try again', VIEW_W / 2, 360);
}
