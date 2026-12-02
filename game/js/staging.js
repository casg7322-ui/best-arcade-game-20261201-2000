// Screenshot staging for EMBERWARD behind ?shot=title|wave|boss|over|win.
// Each scene arranges a real, playable world state with the game's own spawn
// and scoring rules — foes placed mid-approach, bullets in flight, the combo
// hot — then freezes it, so the maker's screenshots show the game exactly as
// its code draws it, the same frame for the same seed.

import { FORGE } from './config.js';
import { spawnEnemy, startRun } from './world.js';

function place(world, kind, angleDeg, dist, extra) {
  const a = (angleDeg * Math.PI) / 180;
  const enemy = spawnEnemy(world, kind, { x: FORGE.x + Math.cos(a) * dist, y: FORGE.y + Math.sin(a) * dist });
  if (extra) Object.assign(enemy, extra);
  return enemy;
}

function bulletsToward(world, from, to, count) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  for (let i = 1; i <= count; i += 1) {
    const f = i / (count + 1);
    world.bullets.push({
      x: from.x + dx * f,
      y: from.y + dy * f,
      vx: (dx / len) * 770,
      vy: (dy / len) * 770,
      r: 4,
      dmg: 2,
      life: 1,
    });
  }
}

function burstAt(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(60, 240);
    world.particles.push({
      x: x + world.rng.range(-8, 8),
      y: y + world.rng.range(-8, 8),
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: world.rng.range(0.2, 0.5),
      maxLife: 0.55,
      size: world.rng.range(2.5, 5),
      color,
    });
  }
}

function shardsAround(world, cx, cy, count) {
  for (let i = 0; i < count; i += 1) {
    world.shards.push({
      x: cx + world.rng.range(-70, 70),
      y: cy + world.rng.range(-50, 50),
      vx: world.rng.range(-20, 20),
      vy: world.rng.range(-20, 20),
      life: 8,
      t: world.rng.range(0, 6),
    });
  }
}

function stageWave(world) {
  startRun(world);
  world.staged = true;
  world.wave = 3;
  world.waveState = 'active';
  world.queue = ['chaser', 'weaver', 'splitter', 'chaser', 'weaver'];
  world.score = 48250;
  world.best = 96400;
  world.chain = 22;
  world.chainT = 2.4;
  world.mult = 5;
  world.bestChain = 22;
  world.kills = 41;
  world.coreHp = 84;
  world.elapsed = 96;
  world.shotsFired = 286;
  world.shotsHit = 219;
  world.shardsCollected = 57;
  const p = world.player;
  p.x = FORGE.x + 168;
  p.y = FORGE.y + 96;
  p.angle = Math.atan2(FORGE.y - 210 - p.y, FORGE.x - 260 - p.x);
  p.powers.triple = 8.4;
  p.powers.magnet = 5.2;
  p.muzzleT = 0.05;

  const lead = place(world, 'splitter', 215, 300);
  place(world, 'chaser', 200, 380);
  place(world, 'chaser', 232, 350);
  place(world, 'weaver', 168, 320);
  place(world, 'weaver', 150, 380);
  place(world, 'chaser', 320, 340);
  place(world, 'shielded', 20, 360);
  place(world, 'dasher', 55, 300, { mode: 'telegraph', modeT: 0.3, lockAngle: 2.4, facing: 2.4 });
  place(world, 'chaser', 130, 300);
  place(world, 'weaver', 270, 330);
  place(world, 'small', 225, 250);
  place(world, 'small', 205, 265);
  place(world, 'splitter', 345, 410);
  place(world, 'chaser', 255, 300);
  place(world, 'weaver', 305, 285);

  bulletsToward(world, p, lead, 4);
  burstAt(world, FORGE.x - 300, FORGE.y - 130, '#ff4757', 16);
  burstAt(world, FORGE.x + 250, FORGE.y - 170, '#e056fd', 12);
  burstAt(world, FORGE.x - 90, FORGE.y + 190, '#2ed573', 12);
  shardsAround(world, FORGE.x - 180, FORGE.y + 60, 7);
  shardsAround(world, FORGE.x + 210, FORGE.y + 180, 5);
  world.powerups.push({ x: FORGE.x - 330, y: FORGE.y + 150, type: 'rapid', life: 9, t: 1.2 });
  world.popups.push({ x: FORGE.x - 300, y: FORGE.y - 160, vy: -46, life: 0.8, maxLife: 0.95, text: '+750', color: '#ffe66d', size: 25 });
  world.popups.push({ x: FORGE.x + 250, y: FORGE.y - 200, vy: -46, life: 0.7, maxLife: 0.95, text: '+500', color: '#ffffff', size: 21 });
  world.popups.push({ x: p.x, y: p.y - 42, vy: -46, life: 0.85, maxLife: 0.95, text: 'TRIPLE SHOT!', color: '#ffe66d', size: 24 });
}

function stageBoss(world) {
  startRun(world);
  world.staged = true;
  world.wave = 8;
  world.waveState = 'active';
  world.queue = ['chaser', 'weaver', 'chaser'];
  world.score = 186400;
  world.best = 231400;
  world.chain = 33;
  world.chainT = 2.6;
  world.mult = 7;
  world.bestChain = 33;
  world.kills = 158;
  world.coreHp = 67;
  world.elapsed = 318;
  world.shotsFired = 1044;
  world.shotsHit = 811;
  world.shardsCollected = 176;
  const p = world.player;
  p.x = FORGE.x - 150;
  p.y = FORGE.y + 130;
  p.shield = true;
  p.nova = 2;
  p.powers.triple = 6.8;
  p.powers.rapid = 4.1;
  p.muzzleT = 0.05;

  const boss = place(world, 'boss', -38, 292);
  boss.orbitA = (-38 * Math.PI) / 180;
  boss.hp = Math.floor(boss.maxHp * 0.55);
  boss.flashT = 0;
  p.angle = Math.atan2(boss.y - p.y, boss.x - p.x);

  place(world, 'chaser', 190, 330);
  place(world, 'chaser', 215, 380);
  place(world, 'weaver', 150, 350);
  place(world, 'splitter', 20, 380);
  place(world, 'dasher', 95, 310, { mode: 'telegraph', modeT: 0.35, lockAngle: -1.2, facing: -1.2 });
  place(world, 'shielded', 340, 390);
  place(world, 'small', 205, 270);
  place(world, 'weaver', 228, 320);
  place(world, 'chaser', 130, 300);

  // A radial burst caught mid-flight.
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + 0.3;
    const d = 120 + (i % 3) * 26;
    world.ebullets.push({ x: boss.x + Math.cos(a) * d, y: boss.y + Math.sin(a) * d, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, r: 6, life: 4 });
  }
  bulletsToward(world, p, boss, 5);
  burstAt(world, boss.x - 30, boss.y + 20, '#ff6b81', 18);
  burstAt(world, FORGE.x - 260, FORGE.y - 90, '#ff4757', 14);
  shardsAround(world, FORGE.x + 60, FORGE.y + 150, 9);
  world.powerups.push({ x: FORGE.x + 300, y: FORGE.y + 120, type: 'nova', life: 9, t: 0.8 });
  world.popups.push({ x: boss.x, y: boss.y - 66, vy: -46, life: 0.8, maxLife: 0.95, text: '+1,050', color: '#ffe66d', size: 26 });
  world.popups.push({ x: FORGE.x - 260, y: FORGE.y - 120, vy: -46, life: 0.7, maxLife: 0.95, text: '+700', color: '#ffffff', size: 21 });
  world.bannerText = 'WAVE 8 — CINDERMAW';
  world.bannerT = 0;
}

function stageOver(world) {
  startRun(world);
  world.staged = true;
  world.screen = 'over';
  world.reason = 'THE SUN FORGE FELL';
  world.wave = 9;
  world.score = 214850;
  world.best = 231400;
  world.lives = 1;
  world.coreHp = 0;
  world.kills = 187;
  world.bestChain = 38;
  world.shotsFired = 912;
  world.shotsHit = 664;
  world.shardsCollected = 143;
  world.elapsed = 402;
  place(world, 'chaser', 210, 300);
  place(world, 'weaver', 160, 340);
  place(world, 'splitter', 320, 320);
  burstAt(world, FORGE.x, FORGE.y, '#ffb03a', 30);
}

function stageWin(world) {
  startRun(world);
  world.staged = true;
  world.screen = 'win';
  world.reason = 'ALL TWELVE WAVES BROKEN';
  world.wave = 12;
  world.score = 342900;
  world.best = 342900;
  world.lives = 2;
  world.coreHp = 58;
  world.kills = 312;
  world.bestChain = 54;
  world.shotsFired = 1480;
  world.shotsHit = 1153;
  world.elapsed = 588;
  burstAt(world, FORGE.x, FORGE.y - 40, '#ffe66d', 26);
  shardsAround(world, FORGE.x, FORGE.y + 90, 10);
}

export function stageShot(world, name) {
  if (name === 'wave') stageWave(world);
  else if (name === 'boss') stageBoss(world);
  else if (name === 'over') stageOver(world);
  else if (name === 'win') stageWin(world);
  else {
    startRun(world);
    world.staged = true;
    world.screen = 'title';
    world.score = 0;
    world.best = 231400;
  }
}
