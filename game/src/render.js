// All canvas drawing: forest, lake, campfires, wolves, night darkness
// with pools of firelight, the HUD, and the title / pause / game-over screens.
import {
  WORLD_W, WORLD_H, VIEW_W, VIEW_H, NIGHT_START, NIGHT_END,
  CAMPFIRE_LIGHT, PLAYER_LIGHT,
} from './config.js';
import { clamp, lerp } from './random.js';

function darknessAt(t) {
  if (t < 0.4) return 0;
  if (t < 0.55) return lerp(0, 0.72, (t - 0.4) / 0.15);
  if (t < 0.9) return 0.72;
  if (t < 0.97) return lerp(0.72, 0, (t - 0.9) / 0.07);
  return 0;
}

function isNight(t) {
  return t >= NIGHT_START && t < NIGHT_END;
}

function clockText(t) {
  const hours = (6 + t * 24) % 24;
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

function camOf(state) {
  return {
    x: clamp(state.camera.x - VIEW_W / 2, 0, WORLD_W - VIEW_W),
    y: clamp(state.camera.y - VIEW_H / 2, 0, WORLD_H - VIEW_H),
  };
}

function drawPine(ctx, t, s) {
  const w = 26 * t.size;
  const h = 62 * t.size;
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(t.x - 3 * t.size, t.y - 2, 6 * t.size, 14 * t.size);
  ctx.fillStyle = t.fallen ? '#2c4a2e' : `hsl(${128 + t.hue}, 42%, ${t.fallen ? 22 : 30}%)`;
  for (let i = 0; i < 3; i++) {
    const yTop = t.y - h + i * h * 0.3;
    const half = w * (0.5 + i * 0.28);
    ctx.beginPath();
    ctx.moveTo(t.x, yTop);
    ctx.lineTo(t.x - half, yTop + h * 0.42);
    ctx.lineTo(t.x + half, yTop + h * 0.42);
    ctx.closePath();
    ctx.fill();
  }
  if (t.fallen) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(1.35);
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(-30 * t.size, -4, 60 * t.size, 8);
    ctx.restore();
  }
}

function drawRock(ctx, r) {
  ctx.fillStyle = '#8a8f96';
  ctx.beginPath();
  ctx.ellipse(r.x, r.y, 26 * r.size, 19 * r.size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d7278';
  ctx.beginPath();
  ctx.ellipse(r.x - 6 * r.size, r.y - 5 * r.size, 12 * r.size, 8 * r.size, 0, 0, Math.PI * 2);
  ctx.fill();
  if (r.mined) {
    ctx.fillStyle = 'rgba(40,40,40,0.5)';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 26 * r.size, 19 * r.size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBush(ctx, b) {
  ctx.fillStyle = '#3f7a34';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 20 * b.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c5a24';
  ctx.beginPath();
  ctx.arc(b.x - 8 * b.size, b.y + 4, 12 * b.size, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < b.berries; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.6;
    ctx.fillStyle = '#e23b4e';
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 11 * b.size, b.y + Math.sin(a) * 8 * b.size, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCampfire(ctx, f, now) {
  const flick = 1 + Math.sin(now / 130 + f.flicker) * 0.12;
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(f.x - 14, f.y + 4, 28, 7);
  ctx.fillRect(f.x - 12, f.y - 2, 24, 6);
  const grad = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, 34 * flick);
  grad.addColorStop(0, 'rgba(255, 214, 110, 0.95)');
  grad.addColorStop(0.5, 'rgba(255, 140, 50, 0.75)');
  grad.addColorStop(1, 'rgba(255, 90, 20, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(f.x, f.y - 4, 34 * flick, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.moveTo(f.x, f.y - 22 * flick);
  ctx.lineTo(f.x - 8, f.y - 2);
  ctx.lineTo(f.x + 8, f.y - 2);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx, p, now) {
  const bob = p.moving ? Math.sin(now / 90) * 2 : 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3e6b34'; // cloak
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a'; // face
  ctx.beginPath();
  ctx.arc(p.facing * 4, -3, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e4d28'; // hood
  ctx.beginPath();
  ctx.arc(-p.facing * 2, -7, 9, Math.PI * 0.9, Math.PI * 2.05);
  ctx.fill();
  if (p.hasAxe) {
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.facing * 10, 2);
    ctx.lineTo(p.facing * 20, -12);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.fillRect(p.facing * 16 - 4, -18, 9, 7);
  }
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 34, -0.9 + p.facing * 0.4, 0.9 + p.facing * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWolf(ctx, w) {
  const bob = Math.sin(w.phase) * 3;
  ctx.save();
  ctx.translate(w.x, w.y + bob * 0.4);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a5f66';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(20, -6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -13);
  ctx.lineTo(17, -21);
  ctx.lineTo(21, -13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.arc(22, -8, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a5f66';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-20, -2);
  ctx.lineTo(-30, -8 + bob);
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-14, -16, 28 * (w.hp / 30), 3);
  ctx.restore();
}

function drawHud(ctx, state) {
  const p = state.player;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 18, 12, 0.72)';
  ctx.fillRect(12, 12, 300, 86);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(12, 12, 300, 86);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Day ' + state.day + '  ·  ' + clockText(state.timeOfDay) + '  ·  ' + (isNight(state.timeOfDay) ? 'Night' : 'Day'), 24, 34);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(24, 46, 180, 12);
  ctx.fillStyle = '#e74c3c';
  ctx.fillRect(24, 46, 180 * (p.health / 100), 12);
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.fillText('HP ' + Math.ceil(p.health), 212, 56);
  ctx.fillStyle = '#7a5a20';
  ctx.fillRect(24, 64, 180, 12);
  ctx.fillStyle = '#f39c12';
  ctx.fillRect(24, 64, 180 * (p.hunger / 100), 12);
  ctx.fillStyle = '#fff';
  ctx.fillText('Food ' + Math.ceil(p.hunger), 212, 74);
  ctx.fillStyle = 'rgba(12, 18, 12, 0.72)';
  ctx.fillRect(VIEW_W - 352, 12, 340, 52);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(VIEW_W - 352, 12, 340, 52);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(
    'Wood ' + p.inventory.wood + '   Stone ' + p.inventory.stone +
    '   Berry ' + p.inventory.berry + (p.hasAxe ? '   Axe ✓' : ''),
    VIEW_W - 340, 34,
  );
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#cfe3c8';
  ctx.fillText('1 campfire · 3 wall · 4 axe · E eat · Space swing · P pause', VIEW_W - 340, 54);
  if (state.wolves.length) {
    ctx.fillStyle = '#ffb3a0';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('Wolves: ' + state.wolves.length + '   Kills: ' + state.score.kills, 24, 122);
  }
  ctx.restore();
}

function drawOverlay(ctx, state) {
  ctx.save();
  if (state.phase === 'title') {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, 'rgba(30, 20, 50, 0.88)');
    g.addColorStop(1, 'rgba(10, 26, 14, 0.92)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('GLOAMWOOD', VIEW_W / 2, 250);
    ctx.fillStyle = '#dfeeda';
    ctx.font = '22px Georgia, serif';
    ctx.fillText('A twilight survival in the pine forest', VIEW_W / 2, 300);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#b8d4a8';
    ctx.fillText('Gather wood, stone and berries. Build a campfire before dark.', VIEW_W / 2, 350);
    ctx.fillText('Wolves hunt at night. Survive as many days as you can.', VIEW_W / 2, 378);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('— Click to begin —', VIEW_W / 2, 450);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#9db894';
    ctx.fillText('WASD move · Click a pine, boulder or bush to gather · 1 campfire · 3 wall · 4 axe · E eat berry', VIEW_W / 2, 500);
  } else if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(8, 12, 8, 0.7)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', VIEW_W / 2, 340);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P to keep surviving', VIEW_W / 2, 390);
  } else if (state.phase === 'over') {
    ctx.fillStyle = 'rgba(12, 4, 4, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The gloam takes you', VIEW_W / 2, 320);
    ctx.fillStyle = '#e8d8c8';
    ctx.font = '20px sans-serif';
    ctx.fillText('You survived ' + state.day + ' day' + (state.day === 1 ? '' : 's') + ' · ' + state.score.kills + ' wolves slain', VIEW_W / 2, 368);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Press R to try again', VIEW_W / 2, 430);
  }
  ctx.restore();
}

export function render(state, ctx, now) {
  const cam = camOf(state);
  const t = state.timeOfDay;
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.translate(-cam.x, -cam.y);

  // Forest floor with dusk tint.
  ctx.fillStyle = '#2e4d26';
  ctx.fillRect(cam.x, cam.y, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 40; i++) {
    const gx = ((i * 397) % WORLD_W) - 100;
    const gy = ((i * 631) % WORLD_H) - 100;
    ctx.beginPath();
    ctx.ellipse(gx, gy, 90, 55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const lake = state.world.lake;
  ctx.fillStyle = '#2f6d8f';
  ctx.beginPath();
  ctx.ellipse(lake.x, lake.y, lake.rx, lake.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.ellipse(lake.x - 30, lake.y - 20, lake.rx * 0.5, lake.ry * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const b of state.world.bushes) drawBush(ctx, b);
  for (const r of state.world.rocks) drawRock(ctx, r);
  const sorted = [...state.world.trees].sort((a, b) => a.y - b.y);
  for (const tree of sorted) drawPine(ctx, tree);
  for (const w of state.world.walls) {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h);
    ctx.fillStyle = '#5d3c20';
    ctx.fillRect(w.x - w.w / 2, w.y + w.h / 2 - 4, w.w, 4);
  }
  for (const f of state.world.campfires) drawCampfire(ctx, f, now);
  const p = state.player;
  for (const w of state.wolves) drawWolf(ctx, w);
  drawPlayer(ctx, p, now);

  // Harvest progress ring over the resource being worked.
  if (state.harvest) {
    const h = state.harvest;
    const frac = h.frac || 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(h.ref.x, h.ref.y - 30, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.stroke();
  }
  ctx.restore();

  // Night darkness, then warm pools of light.
  const dark = darknessAt(t);
  if (dark > 0) {
    ctx.fillStyle = `rgba(6, 8, 26, ${dark})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lights = [{ x: p.x - cam.x, y: p.y - cam.y, r: PLAYER_LIGHT, a: 0.16 }];
    for (const f of state.world.campfires) {
      lights.push({ x: f.x - cam.x, y: f.y - cam.y, r: CAMPFIRE_LIGHT, a: 0.5 });
    }
    for (const l of lights) {
      const g = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.r);
      g.addColorStop(0, `rgba(255, 190, 90, ${l.a})`);
      g.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (state.phase !== 'title') drawHud(ctx, state);
  drawOverlay(ctx, state);
}

export { darknessAt, isNight, clockText };
