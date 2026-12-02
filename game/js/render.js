// EMBERWARD rendering: the arena, the Sun Forge, bold readable foes, the
// warden ship, and a HUD built to survive being shrunk — score huge at the
// top, lives in the corner, the wave at the top right, and a side ledger with
// the foe legend and power-up timers. Pure drawing; reads world state only.

import { ARENA, ENEMIES, FORGE, HUD_H, PANEL, PLAYER, POWERUPS, TOTAL_WAVES, VIEW, WAVE_FLAVOR } from './config.js';
import { createRng } from './rng.js';
import { foesRemaining, remainingByKind } from './world.js';

const FONT = '"Arial Black","Liberation Sans",Arial,sans-serif';
const FONT_BODY = 'Verdana,Geneva,Arial,sans-serif';

const STARS = (() => {
  const rng = createRng(99);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({ x: rng.range(6, ARENA.w - 6), y: rng.range(HUD_H + 6, VIEW.height - 6), r: rng.range(0.8, 2.2), a: rng.range(0.15, 0.6) });
  }
  return stars;
})();

function text(ctx, str, x, y, size, color, align, font) {
  ctx.font = `900 ${size}px ${font || FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function bodyText(ctx, str, x, y, size, color, align, bold) {
  ctx.font = `${bold ? '700' : '400'} ${size}px ${FONT_BODY}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = 'rgba(2,18,24,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function fmt(n) {
  return n.toLocaleString('en-US');
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawBackground(ctx, world) {
  const grad = ctx.createRadialGradient(FORGE.x, FORGE.y, 60, FORGE.x, FORGE.y, 760);
  grad.addColorStop(0, '#0a3d47');
  grad.addColorStop(0.55, '#062a35');
  grad.addColorStop(1, '#03161e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.clip();
  for (const star of STARS) {
    ctx.globalAlpha = star.a * (0.7 + 0.3 * Math.sin(world.time * 1.7 + star.x));
    ctx.fillStyle = '#bff3ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(84,224,255,0.08)';
  ctx.lineWidth = 1;
  for (let x = ARENA.x + 64; x < ARENA.x + ARENA.w; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, ARENA.y); ctx.lineTo(x, ARENA.y + ARENA.h); ctx.stroke();
  }
  for (let y = ARENA.y + 64; y < ARENA.y + ARENA.h; y += 64) {
    ctx.beginPath(); ctx.moveTo(ARENA.x, y); ctx.lineTo(ARENA.x + ARENA.w, y); ctx.stroke();
  }
  // Forge light pool.
  const pool = ctx.createRadialGradient(FORGE.x, FORGE.y, 10, FORGE.x, FORGE.y, 300);
  pool.addColorStop(0, 'rgba(255,176,58,0.20)');
  pool.addColorStop(1, 'rgba(255,176,58,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(FORGE.x - 300, FORGE.y - 300, 600, 600);
  ctx.restore();

  // Arena frame with corner brackets.
  ctx.strokeStyle = 'rgba(84,224,255,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.x + 2, ARENA.y + 2, ARENA.w - 4, ARENA.h - 4);
  ctx.strokeStyle = '#54e0ff';
  ctx.lineWidth = 5;
  const L = 34;
  const corners = [
    [ARENA.x + 2, ARENA.y + 2, 1, 1],
    [ARENA.x + ARENA.w - 2, ARENA.y + 2, -1, 1],
    [ARENA.x + 2, ARENA.y + ARENA.h - 2, 1, -1],
    [ARENA.x + ARENA.w - 2, ARENA.y + ARENA.h - 2, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * L, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * L);
    ctx.stroke();
  }
}

function drawForge(ctx, world) {
  const t = world.time;
  const pulse = 1 + Math.sin(t * 3.2) * 0.05 + (world.coreFlash > 0 ? 0.12 : 0);
  const hpFrac = world.coreHp / FORGE.maxHp;
  ctx.save();
  ctx.translate(FORGE.x, FORGE.y);

  // Rotating rays.
  ctx.save();
  ctx.rotate(t * 0.35);
  ctx.fillStyle = 'rgba(255,154,60,0.75)';
  for (let i = 0; i < 8; i += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(FORGE.r * 0.9, -7);
    ctx.lineTo(FORGE.r * 1.65 * pulse, 0);
    ctx.lineTo(FORGE.r * 0.9, 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Counter-rotating dashed ring.
  ctx.save();
  ctx.rotate(-t * 0.6);
  ctx.strokeStyle = 'rgba(255,214,106,0.8)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, FORGE.r * 1.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.setLineDash([]);

  // Core body.
  const core = ctx.createRadialGradient(-8, -8, 4, 0, 0, FORGE.r * pulse);
  core.addColorStop(0, '#fff3c4');
  core.addColorStop(0.45, '#ffd76a');
  core.addColorStop(0.8, '#ff9a3c');
  core.addColorStop(1, '#ff5e3a');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, FORGE.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff0b3';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner anvil mark.
  ctx.fillStyle = 'rgba(120,40,10,0.55)';
  ctx.beginPath();
  ctx.arc(0, 2, FORGE.r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(0, 0, FORGE.r * 0.2, 0, Math.PI * 2);
  ctx.fill();

  // HP arc around the forge.
  ctx.strokeStyle = hpFrac > 0.5 ? '#2ed573' : hpFrac > 0.25 ? '#ffb03a' : '#ff4757';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, FORGE.r * 1.5, -Math.PI / 2, -Math.PI / 2 + hpFrac * Math.PI * 2);
  ctx.stroke();

  if (hpFrac < 0.35 && world.coreHp > 0) {
    ctx.strokeStyle = 'rgba(60,20,10,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -20); ctx.lineTo(-4, -6); ctx.lineTo(-12, 8);
    ctx.moveTo(16, -12); ctx.lineTo(8, 2); ctx.lineTo(18, 14);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawShip(ctx, x, y, angle, scale, flameT) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  // Engine flame.
  const flick = 0.8 + 0.35 * Math.sin(flameT * 31);
  ctx.fillStyle = '#ffb03a';
  ctx.beginPath();
  ctx.moveTo(-13, -5);
  ctx.lineTo(-13 - 15 * flick, 0);
  ctx.lineTo(-13, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath();
  ctx.moveTo(-13, -3);
  ctx.lineTo(-13 - 9 * flick, 0);
  ctx.lineTo(-13, 3);
  ctx.closePath();
  ctx.fill();
  // Wings.
  ctx.fillStyle = '#1b7f9e';
  ctx.beginPath();
  ctx.moveTo(-4, -6); ctx.lineTo(-14, -17); ctx.lineTo(-16, -4); ctx.closePath();
  ctx.moveTo(-4, 6); ctx.lineTo(-14, 17); ctx.lineTo(-16, 4); ctx.closePath();
  ctx.fill();
  // Hull.
  ctx.fillStyle = '#37e6ff';
  ctx.beginPath();
  ctx.moveTo(21, 0);
  ctx.lineTo(-6, -9);
  ctx.lineTo(-13, -4);
  ctx.lineTo(-13, 4);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#eafcff';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(6, 0, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFoe(ctx, kind, x, y, r, angle, opts) {
  const def = ENEMIES[kind];
  const o = opts || {};
  ctx.save();
  ctx.translate(x, y);
  const body = o.flash ? '#ffffff' : def.color;
  const dark = o.flash ? '#ffd9d9' : def.dark;

  if (kind === 'chaser' || kind === 'small') {
    ctx.rotate(angle);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(-r * 0.8, -r * 0.85);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r * 0.8, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.25, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'weaver') {
    ctx.rotate(angle + Math.PI / 4);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(r, 0); ctx.lineTo(0, r * 0.8); ctx.lineTo(-r, 0); ctx.lineTo(0, -r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.rotate(-angle - Math.PI / 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'splitter') {
    ctx.rotate(angle * 0.4 + (o.time || 0) * 0.8);
    ctx.fillStyle = body;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-r * 0.3, 0, r * 0.2, 0, Math.PI * 2);
    ctx.arc(r * 0.3, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eafff1';
    ctx.beginPath();
    ctx.arc(-r * 0.3, 0, r * 0.09, 0, Math.PI * 2);
    ctx.arc(r * 0.3, 0, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'shielded') {
    ctx.rotate(angle);
    ctx.fillStyle = body;
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    if (o.shieldUp) {
      ctx.strokeStyle = 'rgba(174,230,255,0.95)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, -1.22, 1.22);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(84,200,255,0.4)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, -1.22, 1.22);
      ctx.stroke();
    }
  } else if (kind === 'dasher') {
    ctx.rotate(angle);
    const warn = o.telegraph && Math.floor((o.time || 0) * 10) % 2 === 0;
    ctx.fillStyle = warn ? '#ffffff' : body;
    ctx.beginPath();
    ctx.moveTo(r * 1.25, 0);
    ctx.lineTo(-r * 0.3, -r * 0.95);
    ctx.lineTo(-r * 0.05, 0);
    ctx.lineTo(-r * 0.3, r * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(r * 0.75, 0);
    ctx.lineTo(-r * 0.1, -r * 0.4);
    ctx.lineTo(-r * 0.1, r * 0.4);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'boss') {
    const t = o.time || 0;
    const frac = o.hpFrac === undefined ? 1 : o.hpFrac;
    // Spiked shell.
    ctx.save();
    ctx.rotate(t * 0.5);
    ctx.fillStyle = dark;
    for (let i = 0; i < 12; i += 1) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(r * 0.82, -9);
      ctx.lineTo(r * 1.28, 0);
      ctx.lineTo(r * 0.82, 9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    const grad = ctx.createRadialGradient(-10, -10, 6, 0, 0, r);
    grad.addColorStop(0, o.flash ? '#ffffff' : '#ff8fa3');
    grad.addColorStop(0.5, body);
    grad.addColorStop(1, dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // Maw.
    ctx.rotate(angle);
    ctx.fillStyle = '#3d0a16';
    ctx.beginPath();
    ctx.arc(r * 0.28, 0, r * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = -2; i <= 2; i += 1) {
      const ty = i * r * 0.18;
      ctx.beginPath();
      ctx.moveTo(r * 0.55, ty - 5);
      ctx.lineTo(r * 0.32, ty);
      ctx.lineTo(r * 0.55, ty + 5);
      ctx.closePath();
      ctx.fill();
    }
    // Burning eye.
    ctx.fillStyle = frac < 0.33 ? '#ff2e2e' : '#ffd76a';
    ctx.beginPath();
    ctx.arc(-r * 0.34, 0, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d0a16';
    ctx.beginPath();
    ctx.arc(-r * 0.34, 0, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemies(ctx, world) {
  for (const enemy of world.enemies) {
    if (enemy.kind === 'dasher' && enemy.mode === 'telegraph') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,165,2,0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(enemy.x + Math.cos(enemy.lockAngle) * 230, enemy.y + Math.sin(enemy.lockAngle) * 230);
      ctx.stroke();
      ctx.restore();
      ctx.setLineDash([]);
    }
    drawFoe(ctx, enemy.kind, enemy.x, enemy.y, enemy.r, enemy.facing, {
      flash: enemy.flashT > 0,
      shieldUp: enemy.kind === 'shielded' && enemy.shieldHp > 0,
      telegraph: enemy.mode === 'telegraph',
      hpFrac: enemy.hp / enemy.maxHp,
      time: world.time,
    });
    if (enemy.kind !== 'boss' && enemy.kind !== 'small' && enemy.hp < enemy.maxHp) {
      const w = 38;
      const frac = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = 'rgba(2,18,24,0.75)';
      ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.r - 13, w, 6);
      ctx.fillStyle = frac > 0.4 ? '#2ed573' : '#ff4757';
      ctx.fillRect(enemy.x - w / 2 + 1, enemy.y - enemy.r - 12, (w - 2) * frac, 4);
    }
  }
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (world.screen === 'over') return;
  const blink = p.invulnT > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  drawShip(ctx, p.x, p.y, p.angle, 1.22, world.time);
  ctx.restore();
  if (p.shield) {
    ctx.strokeStyle = 'rgba(84,200,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.r + 10 + Math.sin(world.time * 5) * 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.muzzleT > 0) {
    const mx = p.x + Math.cos(p.angle) * 26;
    const my = p.y + Math.sin(p.angle) * 26;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(mx, my, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath();
    ctx.arc(mx, my, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBulletsAndFx(ctx, world) {
  for (const shard of world.shards) {
    const blink = shard.life < 1.5 && Math.floor(world.time * 8) % 2 === 0;
    if (blink) continue;
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.t * 3);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(7, 0); ctx.lineTo(0, 5); ctx.lineTo(-7, 0); ctx.lineTo(0, -5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
  for (const item of world.powerups) {
    const def = POWERUPS[item.type];
    const bob = Math.sin(item.t * 4) * 3;
    const blink = item.life < 2 && Math.floor(world.time * 8) % 2 === 0;
    if (blink) continue;
    ctx.save();
    ctx.translate(item.x, item.y + bob);
    ctx.fillStyle = 'rgba(2,18,24,0.85)';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 3;
    const s = 17;
    ctx.beginPath();
    ctx.roundRect(-s, -s, s * 2, s * 2, 7);
    ctx.fill();
    ctx.stroke();
    text(ctx, def.glyph, 0, 1, 21, def.color, 'center');
    ctx.restore();
  }
  ctx.lineCap = 'round';
  for (const bullet of world.bullets) {
    const len = Math.hypot(bullet.vx, bullet.vy) || 1;
    const ux = bullet.vx / len;
    const uy = bullet.vy / len;
    ctx.strokeStyle = '#ffe66d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bullet.x - ux * 8, bullet.y - uy * 8);
    ctx.lineTo(bullet.x + ux * 6, bullet.y + uy * 6);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bullet.x - ux * 5, bullet.y - uy * 5);
    ctx.lineTo(bullet.x + ux * 5, bullet.y + uy * 5);
    ctx.stroke();
  }
  for (const bullet of world.ebullets) {
    ctx.fillStyle = 'rgba(255,107,255,0.35)';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff6bff';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pop of world.popups) {
    ctx.globalAlpha = Math.min(1, pop.life / 0.35);
    outlinedText(ctx, pop.text, pop.x, pop.y, pop.size, pop.color, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(2,20,28,0.94)';
  ctx.fillRect(0, 0, VIEW.width, HUD_H);
  ctx.fillStyle = '#54e0ff';
  ctx.fillRect(0, HUD_H - 3, VIEW.width, 3);

  // Lives, top-left corner.
  bodyText(ctx, 'LIVES', 20, 24, 15, '#8fd8ec', 'left', true);
  for (let i = 0; i < world.lives; i += 1) {
    drawShip(ctx, 34 + i * 34, 60, -Math.PI / 2, 0.85, world.time + i);
  }
  text(ctx, `×${world.lives}`, 34 + world.lives * 34 + 8, 60, 30, '#ffffff', 'left');

  // Score, top center.
  bodyText(ctx, 'SCORE', FORGE.x, 20, 16, '#8fd8ec', 'center', true);
  text(ctx, fmt(world.score), FORGE.x, 52, 44, '#ffffff', 'center');
  // Combo meter under the score.
  const comboW = 230;
  const comboX = FORGE.x - comboW / 2;
  text(ctx, `COMBO ×${world.mult}`, comboX - 10, 82, 19, world.mult >= 5 ? '#ffe66d' : '#54e0ff', 'right');
  ctx.fillStyle = 'rgba(84,224,255,0.18)';
  ctx.fillRect(comboX, 76, comboW, 11);
  const chainFrac = Math.max(0, Math.min(1, world.chainT / 3));
  ctx.fillStyle = world.mult >= 5 ? '#ffe66d' : '#54e0ff';
  ctx.fillRect(comboX, 76, comboW * chainFrac, 11);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(comboX, 76, comboW, 11);

  // Wave, top right.
  text(ctx, `WAVE ${world.wave}/${TOTAL_WAVES}`, VIEW.width - 20, 38, 34, '#ffffff', 'right');
  bodyText(ctx, `FOES LEFT ${foesRemaining(world)}`, VIEW.width - 20, 72, 16, '#8fd8ec', 'right', true);
}

function drawArenaHud(ctx, world) {
  // Boss health bar across the top of the arena.
  if (world.boss && !world.boss.dead) {
    const w = 560;
    const x = FORGE.x - w / 2;
    const frac = Math.max(0, world.boss.hp / world.boss.maxHp);
    text(ctx, 'CINDERMAW', FORGE.x, ARENA.y + 22, 19, '#ff8fa3', 'center');
    ctx.fillStyle = 'rgba(2,18,24,0.8)';
    ctx.fillRect(x, ARENA.y + 34, w, 15);
    ctx.fillStyle = frac > 0.33 ? '#ff6b81' : '#ff2e2e';
    ctx.fillRect(x + 2, ARENA.y + 36, (w - 4) * frac, 11);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, ARENA.y + 34, w, 15);
  }

  // Forge HP bar, bottom center.
  const w = 470;
  const x = FORGE.x - w / 2;
  const y = VIEW.height - 34;
  const frac = Math.max(0, world.coreHp / FORGE.maxHp);
  text(ctx, 'SUN FORGE', x - 12, y + 8, 18, '#ffb03a', 'right');
  ctx.fillStyle = 'rgba(2,18,24,0.8)';
  ctx.fillRect(x, y, w, 17);
  ctx.fillStyle = frac > 0.5 ? '#2ed573' : frac > 0.25 ? '#ffb03a' : '#ff4757';
  ctx.fillRect(x + 2, y + 2, (w - 4) * frac, 13);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, 17);
  text(ctx, `${Math.ceil(world.coreHp)}`, x + w + 12, y + 8, 19, '#ffffff', 'left');

  // Dash and nova, bottom left.
  const p = world.player;
  bodyText(ctx, 'DASH [SHIFT]', 18, VIEW.height - 66, 13, '#8fd8ec', 'left', true);
  ctx.fillStyle = 'rgba(84,224,255,0.18)';
  ctx.fillRect(18, VIEW.height - 56, 120, 10);
  const dashFrac = p.dashCd <= 0 ? 1 : 1 - p.dashCd / PLAYER.dashCooldown;
  ctx.fillStyle = p.dashCd <= 0 ? '#54e0ff' : '#3a7d94';
  ctx.fillRect(18, VIEW.height - 56, 120 * dashFrac, 10);
  if (p.dashCd <= 0) text(ctx, 'READY', 146, VIEW.height - 51, 14, '#54e0ff', 'left');
  bodyText(ctx, 'NOVA [E]', 18, VIEW.height - 30, 13, '#8fd8ec', 'left', true);
  for (let i = 0; i < p.nova; i += 1) {
    ctx.fillStyle = '#ff5e7a';
    ctx.beginPath();
    ctx.arc(96 + i * 24, VIEW.height - 30, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  if (p.nova === 0) bodyText(ctx, '—', 96, VIEW.height - 30, 14, '#5b7d8c', 'left', true);
}

function panelSection(ctx, title, y) {
  text(ctx, title, PANEL.x + 18, y, 16, '#54e0ff', 'left');
  ctx.fillStyle = 'rgba(84,224,255,0.4)';
  ctx.fillRect(PANEL.x + 18, y + 11, PANEL.w - 36, 2);
  return y + 25;
}

function drawPanel(ctx, world) {
  ctx.fillStyle = 'rgba(3,24,33,0.96)';
  ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  ctx.fillStyle = '#54e0ff';
  ctx.fillRect(PANEL.x, PANEL.y, 3, PANEL.h);

  text(ctx, "WARDEN'S LEDGER", PANEL.x + 18, PANEL.y + 24, 20, '#ffe66d', 'left');
  let y = PANEL.y + 50;

  y = panelSection(ctx, 'FOES REMAINING', y);
  const counts = remainingByKind(world);
  const rows = ['chaser', 'weaver', 'splitter', 'shielded', 'dasher'];
  for (const kind of rows) {
    drawFoe(ctx, kind, PANEL.x + 36, y + 7, 12, -Math.PI / 2, { shieldUp: kind === 'shielded', time: world.time });
    bodyText(ctx, ENEMIES[kind].name, PANEL.x + 60, y + 7, 15, '#eafcff', 'left', true);
    text(ctx, `×${counts[kind]}`, PANEL.x + PANEL.w - 18, y + 7, 17, counts[kind] > 0 ? '#ffffff' : '#4d6b78', 'right');
    y += 28;
  }
  if (world.boss && !world.boss.dead) {
    drawFoe(ctx, 'boss', PANEL.x + 36, y + 9, 14, 0, { hpFrac: world.boss.hp / world.boss.maxHp, time: world.time });
    bodyText(ctx, 'CINDERMAW', PANEL.x + 60, y + 2, 15, '#ff8fa3', 'left', true);
    const frac = Math.max(0, world.boss.hp / world.boss.maxHp);
    ctx.fillStyle = 'rgba(255,107,129,0.25)';
    ctx.fillRect(PANEL.x + 60, y + 11, PANEL.w - 96, 7);
    ctx.fillStyle = '#ff6b81';
    ctx.fillRect(PANEL.x + 60, y + 11, (PANEL.w - 96) * frac, 7);
    y += 34;
  }

  y += 5;
  y = panelSection(ctx, 'POWER-UPS', y);
  const p = world.player;
  const active = [];
  if (p.powers.triple > 0) active.push(['triple', p.powers.triple, POWERUPS.triple.seconds]);
  if (p.powers.rapid > 0) active.push(['rapid', p.powers.rapid, POWERUPS.rapid.seconds]);
  if (p.powers.magnet > 0) active.push(['magnet', p.powers.magnet, POWERUPS.magnet.seconds]);
  if (active.length === 0 && !p.shield) {
    bodyText(ctx, 'none active — foes drop them', PANEL.x + 18, y + 5, 13, '#5b7d8c', 'left', false);
    y += 23;
  }
  for (const [key, left, total] of active) {
    const def = POWERUPS[key];
    bodyText(ctx, def.name, PANEL.x + 18, y + 3, 14, def.color, 'left', true);
    bodyText(ctx, `${left.toFixed(1)}s`, PANEL.x + PANEL.w - 18, y + 3, 13, '#eafcff', 'right', true);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(PANEL.x + 18, y + 12, PANEL.w - 36, 6);
    ctx.fillStyle = def.color;
    ctx.fillRect(PANEL.x + 18, y + 12, (PANEL.w - 36) * (left / total), 6);
    y += 29;
  }
  if (p.shield) {
    bodyText(ctx, 'AEGIS SHIELD', PANEL.x + 18, y + 5, 14, '#54c8ff', 'left', true);
    bodyText(ctx, 'UP', PANEL.x + PANEL.w - 18, y + 5, 13, '#eafcff', 'right', true);
    y += 23;
  }
  bodyText(ctx, 'NOVA BOMBS', PANEL.x + 18, y + 5, 14, '#ff8fa3', 'left', true);
  text(ctx, `×${p.nova}`, PANEL.x + PANEL.w - 18, y + 5, 16, '#ffffff', 'right');
  y += 27;

  y += 3;
  y = panelSection(ctx, 'RECORD', y);
  const acc = world.shotsFired > 0 ? Math.round((world.shotsHit / world.shotsFired) * 100) : 100;
  const stats = [
    ['KILLS', fmt(world.kills)],
    ['BEST CHAIN', `×${world.bestChain}`],
    ['ACCURACY', `${acc}%`],
    ['TIME', fmtTime(world.elapsed)],
    ['BEST SCORE', fmt(Math.max(world.best, world.score))],
  ];
  for (const [label, value] of stats) {
    bodyText(ctx, label, PANEL.x + 18, y + 4, 13, '#8fd8ec', 'left', true);
    text(ctx, value, PANEL.x + PANEL.w - 18, y + 4, 15, '#ffffff', 'right');
    y += 21;
  }

  y += 5;
  bodyText(ctx, 'WAVES', PANEL.x + 18, y + 3, 13, '#8fd8ec', 'left', true);
  for (let i = 1; i <= TOTAL_WAVES; i += 1) {
    const px = PANEL.x + 18 + (i - 1) * 19;
    ctx.fillStyle = i < world.wave ? '#2ed573' : i === world.wave ? '#ffe66d' : 'rgba(255,255,255,0.16)';
    ctx.fillRect(px, y + 12, 14, 9);
  }
  y += 34;

  const controls = [
    'WASD — move · MOUSE — aim + fire',
    'SHIFT — dash · E — nova bomb',
    'P — pause · M — mute · R — restart',
  ];
  for (const line of controls) {
    bodyText(ctx, line, PANEL.x + 18, y + 3, 12.5, '#6f97a8', 'left', false);
    y += 17;
  }
  if (world.demo) text(ctx, 'DEMO PILOT', PANEL.x + 18, VIEW.height - 16, 14, '#ffe66d', 'left');
  if (world.muted) text(ctx, 'MUTED', PANEL.x + PANEL.w - 18, VIEW.height - 16, 14, '#ff8fa3', 'right');
}

function drawBanner(ctx, world) {
  if (world.waveState !== 'banner' || world.screen !== 'playing') return;
  const total = 1.7;
  const frac = 1 - world.bannerT / total;
  const scale = frac < 0.18 ? 0.6 + (frac / 0.18) * 0.4 : 1;
  const alpha = world.bannerT < 0.35 ? world.bannerT / 0.35 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(FORGE.x, FORGE.y - 150);
  ctx.scale(scale, scale);
  outlinedText(ctx, world.bannerText, 0, 0, 54, '#ffe66d', 'center');
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = alpha;
  bodyText(ctx, WAVE_FLAVOR[world.wave - 1] || '', FORGE.x, FORGE.y - 108, 17, '#aee6ff', 'center', true);
  ctx.restore();
}

function drawFlashes(ctx, world) {
  if (world.hurtFlash > 0) {
    const a = Math.min(0.4, world.hurtFlash * 0.8);
    const grad = ctx.createRadialGradient(FORGE.x, FORGE.y, 240, FORGE.x, FORGE.y, 640);
    grad.addColorStop(0, 'rgba(255,46,46,0)');
    grad.addColorStop(1, `rgba(255,46,46,${a})`);
    ctx.fillStyle = grad;
    ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  }
  if (world.novaFlash > 0) {
    const p = world.player;
    const frac = 1 - world.novaFlash / 0.55;
    ctx.strokeStyle = `rgba(255,230,109,${0.85 * (1 - frac)})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 40 + frac * 620, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.22 * (1 - frac)})`;
    ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(3,16,22,0.88)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Decorative orbit of foes around the forge.
  const kinds = ['chaser', 'weaver', 'splitter', 'shielded', 'dasher', 'chaser', 'weaver', 'splitter'];
  kinds.forEach((kind, i) => {
    const a = world.time * 0.22 + (i / kinds.length) * Math.PI * 2;
    const d = 215 + Math.sin(world.time * 1.3 + i * 1.7) * 16;
    drawFoe(ctx, kind, FORGE.x + Math.cos(a) * d, FORGE.y + Math.sin(a) * d * 0.8, ENEMIES[kind].r, a + Math.PI / 2, { shieldUp: kind === 'shielded', time: world.time });
  });
  drawShip(ctx, FORGE.x, FORGE.y + 132, -Math.PI / 2 + Math.sin(world.time * 0.9) * 0.2, 1.15, world.time);

  outlinedText(ctx, 'EMBERWARD', VIEW.width / 2, 108, 88, '#ffe66d', 'center');
  text(ctx, 'HOLD THE SUN FORGE', VIEW.width / 2, 168, 29, '#54e0ff', 'center');
  bodyText(ctx, 'One warden. One forge. Twelve waves of the dark.', VIEW.width / 2, 198, 16, '#aee6ff', 'center', false);

  // How to play box.
  const bx = 44;
  const by = 252;
  const bw = 400;
  ctx.fillStyle = 'rgba(3,24,33,0.92)';
  ctx.strokeStyle = 'rgba(84,224,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, 300, 12);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', bx + 22, by + 30, 21, '#ffe66d', 'left');
  const lines = [
    ['WASD / ARROWS', 'fly the warden'],
    ['MOUSE', 'aim · hold to fire'],
    ['SHIFT', 'dash through danger'],
    ['E / RIGHT-CLICK', 'nova bomb (clears the field)'],
    ['P · M · R', 'pause · mute · restart'],
    ['', ''],
    ['Guard the Sun Forge at the centre.', ''],
    ['Chain kills to raise the combo to ×8.', ''],
    ['Collect gold shards — every 25 feeds', ''],
    ['the forge. Grab power-ups foes drop.', ''],
  ];
  lines.forEach(([a, b], i) => {
    const ly = by + 66 + i * 24;
    if (b) {
      bodyText(ctx, a, bx + 22, ly, 14.5, '#54e0ff', 'left', true);
      bodyText(ctx, b, bx + 168, ly, 14.5, '#eafcff', 'left', false);
    } else if (a) {
      bodyText(ctx, a, bx + 22, ly, 14.5, '#eafcff', 'left', false);
    }
  });

  // Foes box.
  const fx = VIEW.width - 444;
  ctx.fillStyle = 'rgba(3,24,33,0.92)';
  ctx.strokeStyle = 'rgba(84,224,255,0.6)';
  ctx.beginPath();
  ctx.roundRect(fx, by, 400, 300, 12);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'KNOW YOUR FOES', fx + 22, by + 30, 21, '#ffe66d', 'left');
  const foeLines = [
    ['chaser', 'CHASER — dives at the forge'],
    ['weaver', 'WEAVER — sways as it comes'],
    ['splitter', 'SPLITTER — bursts into sparks'],
    ['shielded', 'AEGIS — shielded from the front'],
    ['dasher', 'LANCER — telegraphs, then lunges'],
    ['boss', 'CINDERMAW — waves 4, 8 and 12'],
  ];
  foeLines.forEach(([kind, label], i) => {
    const ly = by + 70 + i * 36;
    drawFoe(ctx, kind, fx + 36, ly, kind === 'boss' ? 15 : 13, -Math.PI / 2, { shieldUp: kind === 'shielded', hpFrac: 1, time: world.time });
    bodyText(ctx, label, fx + 62, ly, 14.5, '#eafcff', 'left', true);
  });

  const blink = Math.floor(world.time * 1.6) % 2 === 0;
  if (blink) outlinedText(ctx, 'INSERT COIN — PRESS ENTER', VIEW.width / 2, 614, 34, '#ffffff', 'center');
  bodyText(ctx, '3 LIVES · 12 WAVES · SLAY THE CINDERMAW', VIEW.width / 2, 652, 16, '#aee6ff', 'center', true);
  bodyText(ctx, `BEST ${fmt(world.best)} · CREDITS 1`, VIEW.width / 2, 684, 15, '#6f97a8', 'center', true);
}

function drawEndScreen(ctx, world) {
  const won = world.screen === 'win';
  ctx.fillStyle = won ? 'rgba(20,16,3,0.78)' : 'rgba(22,4,8,0.80)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, won ? 'THE FORGE HOLDS!' : 'GAME OVER', VIEW.width / 2, 150, 76, won ? '#ffe66d' : '#ff5e7a', 'center');
  bodyText(ctx, world.reason, VIEW.width / 2, 200, 18, '#aee6ff', 'center', true);

  bodyText(ctx, 'FINAL SCORE', VIEW.width / 2, 262, 20, '#8fd8ec', 'center', true);
  outlinedText(ctx, fmt(world.score), VIEW.width / 2, 318, 72, '#ffffff', 'center');
  if (world.score >= world.best && world.score > 0) {
    text(ctx, 'NEW BEST!', VIEW.width / 2, 362, 20, '#ffe66d', 'center');
  }

  const acc = world.shotsFired > 0 ? Math.round((world.shotsHit / world.shotsFired) * 100) : 100;
  const stats = [
    ['WAVE REACHED', `${world.wave}/${TOTAL_WAVES}`],
    ['KILLS', fmt(world.kills)],
    ['BEST CHAIN', `×${world.bestChain}`],
    ['ACCURACY', `${acc}%`],
    ['SHARDS', fmt(world.shardsCollected)],
    ['TIME', fmtTime(world.elapsed)],
  ];
  const startX = VIEW.width / 2 - 330;
  stats.forEach(([label, value], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = startX + col * 220 + 110;
    const cy = 430 + row * 86;
    ctx.fillStyle = 'rgba(3,24,33,0.9)';
    ctx.strokeStyle = 'rgba(84,224,255,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - 100, cy - 34, 200, 68, 9);
    ctx.fill();
    ctx.stroke();
    bodyText(ctx, label, cx, cy - 14, 13, '#8fd8ec', 'center', true);
    text(ctx, value, cx, cy + 14, 27, '#ffffff', 'center');
  });

  const blink = Math.floor(world.time * 1.6) % 2 === 0;
  if (blink) outlinedText(ctx, 'PRESS R TO PLAY AGAIN', VIEW.width / 2, 640, 30, '#ffffff', 'center');
  bodyText(ctx, `BEST ${fmt(world.best)}`, VIEW.width / 2, 678, 16, '#6f97a8', 'center', true);
}

function drawPause(ctx, world) {
  ctx.fillStyle = 'rgba(3,16,22,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, 'PAUSED', VIEW.width / 2, 250, 64, '#ffffff', 'center');
  bodyText(ctx, 'The forge waits. Press P to resume.', VIEW.width / 2, 300, 17, '#aee6ff', 'center', true);
  const lines = [
    'WASD / ARROWS — fly · MOUSE — aim and fire',
    'SHIFT — dash · E — nova bomb',
    'Chain kills for a ×8 combo. Shards feed the forge.',
    'R — restart the run',
  ];
  lines.forEach((line, i) => bodyText(ctx, line, VIEW.width / 2, 356 + i * 28, 15, '#eafcff', 'center', false));
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world);
  drawForge(ctx, world);
  drawBulletsAndFx(ctx, world);
  drawEnemies(ctx, world);
  drawPlayer(ctx, world);
  drawFlashes(ctx, world);
  ctx.restore();

  drawTopBar(ctx, world);
  if (world.screen !== 'title') {
    drawArenaHud(ctx, world);
    drawPanel(ctx, world);
  }
  drawBanner(ctx, world);

  if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'over' || world.screen === 'win') drawEndScreen(ctx, world);
  else if (world.screen === 'paused') drawPause(ctx, world);
}
