// Emberfall Isle — everything you see. One job: draw the island, the survivor,
// the wolves, the weather and the HUD on one canvas, in one consistent art style.
import { FIRE_RADIUS, VIEW_H, VIEW_W, WORLD_RADIUS, GRASS_RADIUS } from './config.js';
import { RECIPES, costText } from './crafting.js';
import { SLOT_LABEL, SLOT_ORDER } from './player.js';
import { clockText, darkness, daypart, isNight } from './weather.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

export function render(state) {
  const ctx = state.ctx;
  const cam = state.cam;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSeaAndIsland(ctx, state, cam);
  drawWorldObjects(ctx, state, cam);
  drawWolves(ctx, state, cam);
  drawPlayer(ctx, state, cam);
  drawFloats(ctx, state, cam);
  drawNightAndStorm(ctx, state, cam);
  drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'craft') drawCraftPanel(ctx, state);
  if (state.over) drawEndScreen(ctx, state);
}

function toScreen(cam, x, y) {
  return { x: x - cam.x + VIEW_W / 2, y: y - cam.y + VIEW_H / 2 };
}

function drawSeaAndIsland(ctx, state, cam) {
  // Sea.
  ctx.fillStyle = '#2b6a8c';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  const t = state.animT;
  for (let i = 0; i < 5; i++) {
    const r = WORLD_RADIUS + 60 + i * 46 + Math.sin(t * 0.7 + i * 1.7) * 8;
    ctx.beginPath();
    ctx.arc(-cam.x + VIEW_W / 2, -cam.y + VIEW_H / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Sand ring, then grass.
  ctx.fillStyle = '#e2cd96';
  ctx.beginPath();
  ctx.arc(-cam.x + VIEW_W / 2, -cam.y + VIEW_H / 2, WORLD_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#69a84f';
  ctx.beginPath();
  ctx.arc(-cam.x + VIEW_W / 2, -cam.y + VIEW_H / 2, GRASS_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  // Grass tufts.
  for (const tuft of state.world.tufts) {
    const s = toScreen(cam, tuft.x, tuft.y);
    if (s.x < -20 || s.x > VIEW_W + 20 || s.y < -20 || s.y > VIEW_H + 20) continue;
    ctx.strokeStyle = tuft.hue > 0.5 ? '#5a9440' : '#7cbf5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x - 4 * tuft.s, s.y);
    ctx.lineTo(s.x - 5 * tuft.s, s.y - 9 * tuft.s);
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x, s.y - 11 * tuft.s);
    ctx.moveTo(s.x + 4 * tuft.s, s.y);
    ctx.lineTo(s.x + 5 * tuft.s, s.y - 9 * tuft.s);
    ctx.stroke();
  }
}

function drawWorldObjects(ctx, state, cam) {
  const items = [];
  for (const n of state.world.trees) items.push({ y: n.y, draw: () => drawTree(ctx, cam, n, state.animT) });
  for (const n of state.world.rocks) items.push({ y: n.y, draw: () => drawRock(ctx, cam, n) });
  for (const n of state.world.bushes) items.push({ y: n.y, draw: () => drawBush(ctx, cam, n) });
  for (const f of state.world.fences) items.push({ y: f.y, draw: () => drawFence(ctx, cam, f) });
  for (const f of state.world.fires) items.push({ y: f.y, draw: () => drawCampfire(ctx, cam, f, state.animT) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
}

function drawTree(ctx, cam, n, t) {
  const s = toScreen(cam, n.x, n.y);
  if (s.x < -80 || s.x > VIEW_W + 80 || s.y < -120 || s.y > VIEW_H + 80) return;
  const sway = Math.sin(t * 1.1 + n.sway) * 2.5;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 6, 22 * n.size, 8 * n.size, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(s.x - 5 * n.size, s.y - 26 * n.size, 10 * n.size, 30 * n.size);
  if (!n.alive) {
    ctx.fillStyle = '#8a6a44';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 22 * n.size, 12 * n.size, 5 * n.size, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d4126'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 22 * n.size, 8 * n.size, 3 * n.size, 0, 0, Math.PI * 2); ctx.stroke();
    return;
  }
  ctx.fillStyle = '#3f7d33';
  ctx.beginPath(); ctx.arc(s.x + sway, s.y - 52 * n.size, 26 * n.size, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4c9a3d';
  ctx.beginPath(); ctx.arc(s.x - 14 * n.size + sway, s.y - 38 * n.size, 18 * n.size, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s.x + 14 * n.size + sway, s.y - 38 * n.size, 18 * n.size, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5cb84a';
  ctx.beginPath(); ctx.arc(s.x + sway, s.y - 60 * n.size, 14 * n.size, 0, Math.PI * 2); ctx.fill();
}

function drawRock(ctx, cam, n) {
  const s = toScreen(cam, n.x, n.y);
  if (s.x < -60 || s.x > VIEW_W + 60 || s.y < -60 || s.y > VIEW_H + 60) return;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 5, 24 * n.size, 8 * n.size, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d9299';
  ctx.beginPath();
  ctx.moveTo(s.x - 24 * n.size, s.y + 4);
  ctx.lineTo(s.x - 14 * n.size, s.y - 18 * n.size);
  ctx.lineTo(s.x + 8 * n.size, s.y - 24 * n.size);
  ctx.lineTo(s.x + 24 * n.size, s.y - 2);
  ctx.lineTo(s.x + 12 * n.size, s.y + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9adb3';
  ctx.beginPath();
  ctx.moveTo(s.x - 14 * n.size, s.y - 18 * n.size);
  ctx.lineTo(s.x + 8 * n.size, s.y - 24 * n.size);
  ctx.lineTo(s.x + 16 * n.size, s.y - 10 * n.size);
  ctx.lineTo(s.x - 6 * n.size, s.y - 6 * n.size);
  ctx.closePath(); ctx.fill();
  if (!n.alive) {
    ctx.fillStyle = '#7d8288';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 18 * n.size, 6 * n.size, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBush(ctx, cam, n) {
  const s = toScreen(cam, n.x, n.y);
  if (s.x < -60 || s.x > VIEW_W + 60 || s.y < -60 || s.y > VIEW_H + 60) return;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 4, 20 * n.size, 7 * n.size, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2f6b2a';
  ctx.beginPath(); ctx.arc(s.x, s.y - 10 * n.size, 20 * n.size, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3e8a35';
  ctx.beginPath(); ctx.arc(s.x - 10 * n.size, s.y - 6 * n.size, 13 * n.size, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s.x + 11 * n.size, s.y - 7 * n.size, 13 * n.size, 0, Math.PI * 2); ctx.fill();
  if (n.alive) {
    ctx.fillStyle = '#e8452c';
    for (const [dx, dy] of [[-8, -16], [6, -20], [12, -8], [-2, -6]]) {
      ctx.beginPath(); ctx.arc(s.x + dx * n.size, s.y + dy * n.size, 3.4 * n.size, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawFence(ctx, cam, f) {
  const s = toScreen(cam, f.x, f.y);
  if (s.x < -60 || s.x > VIEW_W + 60 || s.y < -60 || s.y > VIEW_H + 60) return;
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(s.x - 26, s.y - 26, 7, 34);
  ctx.fillRect(s.x + 19, s.y - 26, 7, 34);
  ctx.fillStyle = '#a97a45';
  ctx.fillRect(s.x - 28, s.y - 22, 56, 6);
  ctx.fillRect(s.x - 28, s.y - 8, 56, 6);
  if (f.hp < f.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(s.x - 26, s.y - 34, 52, 5);
    ctx.fillStyle = '#ff5b4d';
    ctx.fillRect(s.x - 26, s.y - 34, 52 * (f.hp / f.maxHp), 5);
  }
}

function drawCampfire(ctx, cam, f, t) {
  const s = toScreen(cam, f.x, f.y);
  if (s.x < -120 || s.x > VIEW_W + 120 || s.y < -120 || s.y > VIEW_H + 120) return;
  const flick = 1 + Math.sin(t * 9 + f.x) * 0.08 + Math.sin(t * 23) * 0.05;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 8, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d9299';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * 24, s.y + Math.sin(a) * 10, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s.x - 16, s.y + 2); ctx.lineTo(s.x + 16, s.y - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s.x + 16, s.y + 2); ctx.lineTo(s.x - 16, s.y - 4); ctx.stroke();
  if (f.lit) {
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - 44 * flick);
    ctx.quadraticCurveTo(s.x + 15 * flick, s.y - 14, s.x + 6, s.y);
    ctx.quadraticCurveTo(s.x - 2, s.y - 8, s.x - 10, s.y);
    ctx.quadraticCurveTo(s.x - 14, s.y - 16, s.x, s.y - 44 * flick);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - 26 * flick);
    ctx.quadraticCurveTo(s.x + 8, s.y - 6, s.x + 3, s.y + 2);
    ctx.quadraticCurveTo(s.x - 1, s.y - 4, s.x - 5, s.y + 2);
    ctx.quadraticCurveTo(s.x - 8, s.y - 8, s.x, s.y - 26 * flick);
    ctx.fill();
  }
}

function drawWolves(ctx, state, cam) {
  for (const w of state.wolves) {
    const s = toScreen(cam, w.x, w.y);
    if (s.x < -80 || s.x > VIEW_W + 80 || s.y < -80 || s.y > VIEW_H + 80) continue;
    const dir = state.player.x >= w.x ? 1 : -1;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + 8, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7d7d8a';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.x - dir * 24, s.y - 2, 12, 7, dir * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x + dir * 24, s.y - 6, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s.x + dir * 18, s.y - 14); ctx.lineTo(s.x + dir * 22, s.y - 26); ctx.lineTo(s.x + dir * 26, s.y - 13);
    ctx.moveTo(s.x + dir * 28, s.y - 15); ctx.lineTo(s.x + dir * 31, s.y - 27); ctx.lineTo(s.x + dir * 34, s.y - 13);
    ctx.fill();
    ctx.fillStyle = '#565660';
    ctx.beginPath(); ctx.arc(s.x + dir * 30, s.y - 4, 5, 0, Math.PI * 2); ctx.fill();
    const night = isNight(state.clock);
    ctx.fillStyle = night ? '#ff3b30' : '#1c1c22';
    ctx.beginPath(); ctx.arc(s.x + dir * 26, s.y - 9, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x + dir * 32, s.y - 9, 2.6, 0, Math.PI * 2); ctx.fill();
    if (w.fleeing) {
      ctx.fillStyle = '#fff';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', s.x, s.y - 34);
    }
  }
}

function drawPlayer(ctx, state, cam) {
  const p = state.player;
  const s = toScreen(cam, p.x, p.y);
  const bob = p.moving ? Math.sin(state.animT * 11) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 12, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Torch glow in hand.
  if (p.torchLit) {
    const g = ctx.createRadialGradient(s.x, s.y - 10, 4, s.x, s.y - 10, 60);
    g.addColorStop(0, 'rgba(255,180,60,0.5)');
    g.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(s.x, s.y - 10, 60, 0, Math.PI * 2); ctx.fill();
  }
  const flash = p.hurtT > 0 && Math.floor(state.animT * 14) % 2 === 0;
  ctx.fillStyle = flash ? '#ff8a7a' : '#2e7d6b';
  ctx.beginPath(); ctx.arc(s.x, s.y - 6 + bob, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = flash ? '#ffb3a8' : '#f2c79b';
  ctx.beginPath(); ctx.arc(s.x, s.y - 26 + bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.beginPath(); ctx.arc(s.x, s.y - 30 + bob, 11, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e7d6b';
  ctx.fillRect(s.x - 17, s.y - 14 + bob, 7, 12);
  ctx.fillRect(s.x + 10, s.y - 14 + bob, 7, 12);
  // Axe: swings on click, rests on the shoulder otherwise.
  const axeA = p.swingT > 0 ? p.swing + (p.swingT / 0.22) * 1.6 : -0.9 * p.dir;
  const hx = s.x + Math.cos(axeA) * 24;
  const hy = s.y - 10 + bob + Math.sin(axeA) * 24;
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s.x + p.dir * 10, s.y - 8 + bob); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fill();
  if (p.torchLit) {
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(s.x - p.dir * 12, s.y - 12 + bob); ctx.lineTo(s.x - p.dir * 18, s.y - 30 + bob); ctx.stroke();
    ctx.fillStyle = '#ffb43c';
    ctx.beginPath(); ctx.arc(s.x - p.dir * 18, s.y - 33 + bob, 6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFloats(ctx, state, cam) {
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    const s = toScreen(cam, f.x, f.y - f.t * 34);
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, s.x, s.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, s.x, s.y);
  }
  ctx.globalAlpha = 1;
}

function drawNightAndStorm(ctx, state, cam) {
  const dark = darkness(state.clock);
  const stormDim = state.weather.storm ? 0.16 : 0;
  const alpha = Math.min(0.85, dark * 0.62 + stormDim);
  if (alpha > 0.01) {
    // Punch the light holes on an offscreen canvas, so the dark lifts only
    // where a fire or torch burns — never erasing the world beneath.
    if (!state.nightCanvas) {
      state.nightCanvas = document.createElement('canvas');
      state.nightCanvas.width = VIEW_W;
      state.nightCanvas.height = VIEW_H;
    }
    const off = state.nightCanvas.getContext('2d');
    off.clearRect(0, 0, VIEW_W, VIEW_H);
    off.fillStyle = `rgba(7,11,34,${alpha})`;
    off.fillRect(0, 0, VIEW_W, VIEW_H);
    off.globalCompositeOperation = 'destination-out';
    const holes = [];
    for (const f of state.world.fires) {
      if (f.lit) holes.push({ x: f.x, y: f.y, r: FIRE_RADIUS + 40 });
    }
    if (state.player.torchLit) holes.push({ x: state.player.x, y: state.player.y, r: 175 });
    holes.push({ x: state.player.x, y: state.player.y, r: 70 });
    for (const h of holes) {
      const s = toScreen(cam, h.x, h.y);
      const g = off.createRadialGradient(s.x, s.y, 10, s.x, s.y, h.r);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.75, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      off.fillStyle = g;
      off.beginPath(); off.arc(s.x, s.y, h.r, 0, Math.PI * 2); off.fill();
    }
    off.globalCompositeOperation = 'source-over';
    ctx.drawImage(state.nightCanvas, 0, 0);
    // Warm glow around fires after the dark is punched through.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of state.world.fires) {
      if (!f.lit) continue;
      const s = toScreen(cam, f.x, f.y);
      const g = ctx.createRadialGradient(s.x, s.y, 8, s.x, s.y, FIRE_RADIUS);
      g.addColorStop(0, 'rgba(255,150,40,0.20)');
      g.addColorStop(1, 'rgba(255,150,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, FIRE_RADIUS, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // Moon or sun in the sky corner.
  const s = { x: VIEW_W - 92, y: 92 };
  if (isNight(state.clock)) {
    ctx.fillStyle = '#f4ead0';
    ctx.beginPath(); ctx.arc(s.x, s.y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(7,11,34,0.35)';
    ctx.beginPath(); ctx.arc(s.x - 9, s.y - 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x + 8, s.y + 8, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Rain.
  if (state.weather.drops.length > 0) {
    ctx.strokeStyle = 'rgba(174,194,224,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const d of state.weather.drops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.22, d.y + d.len);
    }
    ctx.stroke();
    if (state.weather.storm) {
      ctx.fillStyle = 'rgba(120,140,170,0.10)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
  if (state.weather.flash > 0) {
    ctx.fillStyle = `rgba(235,242,255,${state.weather.flash * 0.28})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// ---------- HUD ----------

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24,16,8,0.78)';
  ctx.strokeStyle = '#f5d67b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill(); ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * frac), h - 4, 5); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 3;
  ctx.strokeText(label, x + 8, y + h - 6);
  ctx.fillText(label, x + 8, y + h - 6);
}

function drawHud(ctx, state) {
  const p = state.player;
  // Top-left: title, day + clock, health, hunger.
  panel(ctx, 14, 12, 330, 128);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 24px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL ISLE', 28, 40);
  ctx.fillStyle = '#fff';
  ctx.font = `bold 18px ${FONT}`;
  const part = daypart(state.clock);
  const icon = part === 'NIGHT' ? '☾' : part === 'DAY' ? '☀' : '◐';
  ctx.fillText(`DAY ${state.day}  ·  ${clockText(state.clock)} ${icon} ${part}`, 28, 66);
  bar(ctx, 28, 76, 302, 22, p.hp / 100, '#e8452c', `♥  HEALTH  ${Math.ceil(p.hp)}`);
  bar(ctx, 28, 104, 302, 22, p.hunger / 100, '#ff9a2a', `🍗  HUNGER  ${Math.ceil(p.hunger)}`);
  if (state.weather.storm) {
    ctx.fillStyle = '#aebfe0';
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText('⛈  STORM — take cover by the fire!', 28, 158);
  }
  // Top-right: inventory, five slots.
  const slotW = 62; const gap = 8;
  const invX = VIEW_W - 14 - (slotW * 5 + gap * 4);
  panel(ctx, invX - 12, 12, slotW * 5 + gap * 4 + 24, 96);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('PACK  (1-5 eat / use)', invX, 34);
  SLOT_ORDER.forEach((slot, i) => {
    const x = invX + i * (slotW + gap);
    const y = 42;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.strokeStyle = '#f5d67b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, slotW, 54, 8); ctx.fill(); ctx.stroke();
    drawSlotIcon(ctx, slot, x + slotW / 2, y + 22);
    ctx.fillStyle = '#fff';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(SLOT_LABEL[slot], x + slotW / 2, y + 46);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`×${p.inv[slot]}`, x + slotW - 5, y + 18);
    ctx.fillStyle = '#cbb98a';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), x + 5, y + 15);
  });
  // Objective line, top centre.
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 5;
  const obj = state.objective;
  ctx.strokeText(obj, VIEW_W / 2, 34);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(obj, VIEW_W / 2, 34);
  // Messages above the craft bar.
  ctx.font = `bold 17px ${FONT}`;
  state.msgs.forEach((m, i) => {
    const y = VIEW_H - 128 - (state.msgs.length - 1 - i) * 24;
    ctx.globalAlpha = Math.max(0, 1 - m.t / 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 4;
    ctx.strokeText(m.text, VIEW_W / 2, y);
    ctx.fillStyle = '#fff';
    ctx.fillText(m.text, VIEW_W / 2, y);
    ctx.globalAlpha = 1;
  });
  // Bottom-centre: craft bar.
  drawCraftBar(ctx, state);
  // Bottom-left: controls.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(14, VIEW_H - 30, 560, 22);
  ctx.fillStyle = '#d8cfae';
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · Click / E gather & fight · C craft panel · R restart', 22, VIEW_H - 14);
}

function drawSlotIcon(ctx, slot, x, y) {
  if (slot === 'wood') {
    ctx.fillStyle = '#8a6238';
    ctx.beginPath(); ctx.roundRect(x - 13, y - 6, 26, 12, 6); ctx.fill();
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath(); ctx.arc(x + 13, y, 6, 0, Math.PI * 2); ctx.fill();
  } else if (slot === 'stone') {
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c3c8ce';
    ctx.beginPath(); ctx.arc(x - 3, y - 3, 5, 0, Math.PI * 2); ctx.fill();
  } else if (slot === 'berry') {
    ctx.fillStyle = '#e8452c';
    ctx.beginPath(); ctx.arc(x - 6, y + 2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 6, y + 2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 5, 6, 0, Math.PI * 2); ctx.fill();
  } else if (slot === 'torch') {
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x, y - 4); ctx.stroke();
    ctx.fillStyle = '#ffb43c';
    ctx.beginPath(); ctx.arc(x, y - 9, 7, 0, Math.PI * 2); ctx.fill();
  } else if (slot === 'meal') {
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath(); ctx.arc(x - 4, y - 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4, y - 2, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCraftBar(ctx, state) {
  const p = state.player;
  const bw = 196; const bh = 52; const gap = 10;
  const total = RECIPES.length * bw + (RECIPES.length - 1) * gap;
  const x0 = (VIEW_W - total) / 2;
  const y = VIEW_H - 84;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT  (click or press key)', x0, y - 8);
  RECIPES.forEach((r, i) => {
    const x = x0 + i * (bw + gap);
    const afford = Object.entries(r.cost).every(([k, v]) => (p.inv[k] || 0) >= v);
    ctx.fillStyle = afford ? 'rgba(46,125,107,0.85)' : 'rgba(24,16,8,0.78)';
    ctx.strokeStyle = afford ? '#ffe9a8' : '#8a7a55';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${r.name}  [${r.key}]`, x + 10, y + 21);
    ctx.fillStyle = afford ? '#ffe9a8' : '#cbb98a';
    ctx.font = `15px ${FONT}`;
    ctx.fillText(costText(r.cost), x + 10, y + 42);
  });
  state.craftBarRects = RECIPES.map((r, i) => ({
    id: r.id, x: x0 + i * (bw + gap), y, w: bw, h: bh,
  }));
  const invY = 42;
  state.invRects = SLOT_ORDER.map((slot, i) => {
    const invX = VIEW_W - 14 - (62 * 5 + 8 * 4);
    return { slot, x: invX + i * 70, y: invY, w: 62, h: 54 };
  });
}

function drawCraftPanel(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 620; const h = 420;
  const x = (VIEW_W - w) / 2; const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('CRAFTING', VIEW_W / 2, y + 46);
  ctx.fillStyle = '#fff';
  ctx.font = `17px ${FONT}`;
  ctx.fillText('Gather by day. Build before night. The fire is life.', VIEW_W / 2, y + 74);
  RECIPES.forEach((r, i) => {
    const ry = y + 104 + i * 68;
    const afford = Object.entries(r.cost).every(([k, v]) => (state.player.inv[k] || 0) >= v);
    ctx.fillStyle = afford ? 'rgba(46,125,107,0.5)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(x + 24, ry, w - 48, 56, 9); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${r.name}  [${r.key}]`, x + 40, ry + 24);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `17px ${FONT}`;
    ctx.fillText(`${costText(r.cost)}  —  ${r.desc}`, x + 40, ry + 46);
  });
  ctx.fillStyle = '#d8cfae';
  ctx.font = `16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Press C or click anywhere to close · Keys Q / Z / T / R craft directly', VIEW_W / 2, y + h - 18);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(5,10,18,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 74px ${FONT}`;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 8;
  ctx.strokeText('EMBERFALL ISLE', VIEW_W / 2, 220);
  ctx.fillText('EMBERFALL ISLE', VIEW_W / 2, 220);
  ctx.fillStyle = '#fff';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('A survival game — gather by day, survive the night', VIEW_W / 2, 268);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = '#d8cfae';
  ctx.fillText('Chop wood · Crack stone · Pick berries · Build a campfire and fences', VIEW_W / 2, 312);
  ctx.fillText('Eat to stay alive. When the wolves come, stay in the firelight.', VIEW_W / 2, 342);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 30px ${FONT}`;
  const blink = Math.sin(state.animT * 4) > -0.2;
  if (blink) ctx.fillText('— CLICK TO BEGIN —', VIEW_W / 2, 430);
  ctx.fillStyle = '#d8cfae';
  ctx.font = `18px ${FONT}`;
  ctx.fillText('WASD move · Click / E gather & fight · 1-5 eat · Q campfire · Z fence · T torch · R meal · C craft', VIEW_W / 2, 480);
  ctx.fillText('Survive 5 nights. The storm is coming.', VIEW_W / 2, 512);
}

function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,18,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const won = state.day >= 6 && state.player.hp > 0;
  ctx.fillStyle = won ? '#ffe9a8' : '#ff8a7a';
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText(won ? 'YOU SURVIVED!' : 'THE ISLE CLAIMS YOU', VIEW_W / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = `24px ${FONT}`;
  ctx.fillText(state.overReason || '', VIEW_W / 2, 348);
  ctx.fillStyle = '#d8cfae';
  ctx.font = `20px ${FONT}`;
  ctx.fillText(
    `Days survived: ${state.day - 1}  ·  Gathered: ${state.stats.gathered}  ·  Built: ${state.stats.built}  ·  Wolves driven off: ${state.stats.wolvesDown}`,
    VIEW_W / 2, 392,
  );
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('Press R to try again', VIEW_W / 2, 452);
}
