// EMBERWARD world simulation: the warden ship, the Sun Forge, five foe kinds,
// the Cindermaw boss, bullets, shards, power-ups, combo scoring and the
// twelve-wave campaign. Fixed-step and deterministic from the seed; rendering
// lives in render.js and never touches this state.

import { ARENA, BOSS_HP, ENEMIES, FORGE, PLAYER, POWERUPS, TOTAL_WAVES, WAVES, comboMultiplier, spawnGapForWave } from './config.js';
import { createRng } from './rng.js';

const MAX_ALIVE = 26;
const CHAIN_WINDOW = 3.0;

export function createWorld(seed) {
  const world = {
    seed,
    rng: createRng(seed),
    screen: 'title',
    time: 0,
    elapsed: 0,
    score: 0,
    best: 0,
    lives: PLAYER.startLives,
    wave: 1,
    chain: 0,
    chainT: 0,
    mult: 1,
    bestChain: 0,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    shardsCollected: 0,
    coreHp: FORGE.maxHp,
    player: freshPlayer(),
    enemies: [],
    bullets: [],
    ebullets: [],
    particles: [],
    popups: [],
    shards: [],
    powerups: [],
    queue: [],
    spawnT: 0,
    waveState: 'banner',
    bannerT: 0,
    bannerText: '',
    bannerSub: '',
    shake: 0,
    hurtFlash: 0,
    coreFlash: 0,
    novaFlash: 0,
    reason: '',
    staged: false,
    boss: null,
    events: [],
  };
  return world;
}

function freshPlayer() {
  return {
    x: FORGE.x,
    y: FORGE.y + 132,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fireT: 0,
    dashCd: 0,
    dashT: 0,
    dashAngle: 0,
    invulnT: 0,
    muzzleT: 0,
    shield: false,
    nova: PLAYER.startNova,
    powers: { triple: 0, rapid: 0, magnet: 0 },
    alive: true,
  };
}

export function startRun(world) {
  world.rng = createRng(world.seed);
  world.screen = 'playing';
  world.elapsed = 0;
  world.score = 0;
  world.lives = PLAYER.startLives;
  world.wave = 1;
  world.chain = 0;
  world.chainT = 0;
  world.mult = 1;
  world.bestChain = 0;
  world.kills = 0;
  world.shotsFired = 0;
  world.shotsHit = 0;
  world.shardsCollected = 0;
  world.coreHp = FORGE.maxHp;
  world.player = freshPlayer();
  world.enemies.length = 0;
  world.bullets.length = 0;
  world.ebullets.length = 0;
  world.particles.length = 0;
  world.popups.length = 0;
  world.shards.length = 0;
  world.powerups.length = 0;
  world.shake = 0;
  world.hurtFlash = 0;
  world.coreFlash = 0;
  world.novaFlash = 0;
  world.reason = '';
  world.staged = false;
  world.boss = null;
  beginWave(world, 1);
}

function beginWave(world, wave) {
  world.wave = wave;
  const spec = WAVES[wave - 1];
  const queue = [];
  if (spec.boss) queue.push('boss');
  for (const kind of ['chaser', 'weaver', 'splitter', 'shielded', 'dasher']) {
    const n = spec[kind] || 0;
    for (let i = 0; i < n; i += 1) queue.push(kind);
  }
  // Shuffle the non-boss tail so waves arrive mixed, boss always first.
  const tail = queue.slice(spec.boss ? 1 : 0);
  for (let i = tail.length - 1; i > 0; i -= 1) {
    const j = Math.floor(world.rng.next() * (i + 1));
    [tail[i], tail[j]] = [tail[j], tail[i]];
  }
  world.queue = (spec.boss ? ['boss'] : []).concat(tail);
  world.spawnT = 0.4;
  world.waveState = 'banner';
  world.bannerT = 1.7;
  world.bannerText = spec.boss ? `WAVE ${wave} — CINDERMAW` : `WAVE ${wave}`;
  world.bannerSub = '';
  if (spec.boss) world.events.push('bossAlarm');
}

function spawnPosition(world) {
  const edge = world.rng.int(0, 3);
  const m = 34;
  if (edge === 0) return { x: world.rng.range(ARENA.x + m, ARENA.x + ARENA.w - m), y: ARENA.y + m };
  if (edge === 1) return { x: world.rng.range(ARENA.x + m, ARENA.x + ARENA.w - m), y: ARENA.y + ARENA.h - m };
  if (edge === 2) return { x: ARENA.x + m, y: world.rng.range(ARENA.y + m, ARENA.y + ARENA.h - m) };
  return { x: ARENA.x + ARENA.w - m, y: world.rng.range(ARENA.y + m, ARENA.y + ARENA.h - m) };
}

export function spawnEnemy(world, kind, at) {
  const def = ENEMIES[kind];
  const pos = at || spawnPosition(world);
  const speedScale = 1 + (world.wave - 1) * 0.045;
  const enemy = {
    kind,
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    r: def.r,
    hp: kind === 'boss' ? BOSS_HP[world.wave] : def.hp + Math.floor((world.wave - 1) / 4),
    maxHp: 0,
    speed: def.speed * speedScale,
    score: def.score,
    coreDamage: def.coreDamage,
    t: 0,
    phase: world.rng.range(0, Math.PI * 2),
    facing: Math.atan2(FORGE.y - pos.y, FORGE.x - pos.x),
    flashT: 0,
    shieldHp: def.shieldHp || 0,
    mode: 'approach',
    modeT: 0,
    lockAngle: 0,
    orbitA: Math.atan2(pos.y - FORGE.y, pos.x - FORGE.x),
    atkT: 1.6,
    aimedT: 1.2,
    spawnMinionT: 4,
    spiralT: 0,
    spiralA: 0,
    dead: false,
  };
  enemy.maxHp = enemy.hp;
  world.enemies.push(enemy);
  if (kind === 'boss') world.boss = enemy;
  burst(world, pos.x, pos.y, 6, def.color, 90, 0.3, 3);
  return enemy;
}

function burst(world, x, y, count, color, speed, life, size) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: world.rng.range(life * 0.5, life),
      maxLife: life,
      size: world.rng.range(size * 0.5, size * 1.4),
      color,
    });
  }
}

function popup(world, x, y, text, color, size) {
  world.popups.push({ x, y, vy: -46, life: 0.95, maxLife: 0.95, text, color: color || '#ffffff', size: size || 21 });
}

function addScore(world, base, x, y) {
  const gained = base * world.mult;
  world.score += gained;
  if (x !== undefined) popup(world, x, y, `+${gained.toLocaleString('en-US')}`, world.mult >= 5 ? '#ffe66d' : '#ffffff', world.mult >= 5 ? 25 : 20);
  return gained;
}

function dropShard(world, x, y) {
  const a = world.rng.range(0, Math.PI * 2);
  const v = world.rng.range(30, 120);
  world.shards.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 8, t: world.rng.range(0, 6) });
}

function maybeDropPowerup(world, enemy) {
  if (enemy.kind === 'small') return;
  const guaranteed = enemy.kind === 'boss';
  if (!guaranteed && !world.rng.chance(0.11)) return;
  const drops = guaranteed ? 2 : 1;
  for (let i = 0; i < drops; i += 1) {
    let roll = world.rng.range(0, 100);
    let type = 'triple';
    for (const [key, def] of Object.entries(POWERUPS)) {
      roll -= def.weight;
      if (roll <= 0) { type = key; break; }
    }
    world.powerups.push({
      x: enemy.x + world.rng.range(-26, 26),
      y: enemy.y + world.rng.range(-26, 26),
      type,
      life: 11,
      t: 0,
    });
  }
}

function killEnemy(world, enemy, byNova) {
  enemy.dead = true;
  world.kills += 1;
  if (!byNova) {
    world.chain += 1;
    world.chainT = CHAIN_WINDOW;
    world.bestChain = Math.max(world.bestChain, world.chain);
    world.mult = comboMultiplier(world.chain);
  }
  addScore(world, enemy.score, enemy.x, enemy.y - enemy.r - 6);
  const def = ENEMIES[enemy.kind];
  burst(world, enemy.x, enemy.y, enemy.kind === 'boss' ? 70 : 16, def.color, enemy.kind === 'boss' ? 320 : 210, 0.55, 4);
  burst(world, enemy.x, enemy.y, 8, '#ffffff', 140, 0.3, 2.5);
  world.events.push(enemy.kind === 'boss' ? 'bigExplode' : 'explode');
  world.shake = Math.min(14, world.shake + (enemy.kind === 'boss' ? 12 : 2.2));
  const shardCount = enemy.kind === 'boss' ? 12 : 1 + (world.rng.chance(0.4) ? 1 : 0);
  for (let i = 0; i < shardCount; i += 1) dropShard(world, enemy.x, enemy.y);
  maybeDropPowerup(world, enemy);
  if (enemy.kind === 'splitter') {
    for (let i = 0; i < 2; i += 1) {
      const small = spawnEnemy(world, 'small', { x: enemy.x + world.rng.range(-16, 16), y: enemy.y + world.rng.range(-16, 16) });
      small.vx = world.rng.range(-90, 90);
      small.vy = world.rng.range(-90, 90);
    }
  }
  if (enemy.kind === 'boss') {
    world.boss = null;
    world.player.nova = Math.min(PLAYER.maxNova, world.player.nova + 1);
    popup(world, FORGE.x, FORGE.y - 90, 'CINDERMAW DOWN! +1 NOVA', '#ffe66d', 30);
    world.ebullets.length = 0;
  }
}

function hurtPlayer(world) {
  const p = world.player;
  if (p.invulnT > 0 || p.dashT > 0 || world.screen !== 'playing') return;
  if (p.shield) {
    p.shield = false;
    p.invulnT = 1.1;
    world.events.push('shieldBlock');
    popup(world, p.x, p.y - 34, 'SHIELD HELD!', '#54c8ff', 22);
    burst(world, p.x, p.y, 14, '#54c8ff', 190, 0.35, 3);
    return;
  }
  world.lives -= 1;
  world.chain = 0;
  world.chainT = 0;
  world.mult = 1;
  p.invulnT = 2.0;
  world.hurtFlash = 0.5;
  world.shake = Math.min(16, world.shake + 9);
  world.events.push('playerHit');
  burst(world, p.x, p.y, 26, '#37e6ff', 260, 0.5, 4);
  popup(world, p.x, p.y - 36, world.lives > 0 ? 'SHIP HIT!' : 'SHIP LOST!', '#ff5e7a', 26);
  if (world.lives <= 0) endRun(world, false, 'YOUR SHIP WAS LOST IN THE DARK');
}

function hurtCore(world, amount, x, y) {
  world.coreHp -= amount;
  world.coreFlash = 0.4;
  world.shake = Math.min(14, world.shake + 5);
  world.events.push('coreHit');
  burst(world, x, y, 12, '#ffb03a', 200, 0.4, 3.5);
  popup(world, FORGE.x, FORGE.y - FORGE.r - 18, `FORGE -${amount}`, '#ffb03a', 22);
  if (world.coreHp <= 0) {
    world.coreHp = 0;
    endRun(world, false, 'THE SUN FORGE FELL');
  }
}

function endRun(world, won, reason) {
  world.screen = won ? 'win' : 'over';
  world.reason = reason;
  world.best = Math.max(world.best, world.score);
  world.events.push(won ? 'win' : 'gameOver');
  if (!won) {
    burst(world, FORGE.x, FORGE.y, 60, '#ffb03a', 340, 0.9, 5);
    world.shake = 16;
  }
}

function fireNova(world) {
  const p = world.player;
  if (p.nova <= 0) return;
  p.nova -= 1;
  world.novaFlash = 0.55;
  world.shake = 15;
  world.events.push('nova');
  world.ebullets.length = 0;
  let slain = 0;
  for (const enemy of world.enemies) {
    if (enemy.dead) continue;
    if (enemy.kind === 'boss') {
      enemy.hp -= 60;
      enemy.flashT = 0.2;
      popup(world, enemy.x, enemy.y - enemy.r - 10, 'NOVA -60', '#ff5e7a', 26);
      if (enemy.hp <= 0) { killEnemy(world, enemy, true); slain += 1; }
    } else {
      killEnemy(world, enemy, true);
      slain += 1;
    }
  }
  world.chain += slain;
  world.chainT = CHAIN_WINDOW;
  world.bestChain = Math.max(world.bestChain, world.chain);
  world.mult = comboMultiplier(world.chain);
  popup(world, p.x, p.y - 44, `NOVA! ${slain} SLAIN`, '#ff5e7a', 30);
}

function enemyTarget(world, enemy) {
  const p = world.player;
  const distPlayer = Math.hypot(p.x - enemy.x, p.y - enemy.y);
  if ((enemy.kind === 'chaser' || enemy.kind === 'dasher' || enemy.kind === 'small') && distPlayer < 150) {
    return { x: p.x, y: p.y, isPlayer: true };
  }
  return { x: FORGE.x, y: FORGE.y, isPlayer: false };
}

function updateEnemy(world, enemy, dt) {
  enemy.t += dt;
  if (enemy.flashT > 0) enemy.flashT -= dt;
  const p = world.player;

  if (enemy.kind === 'boss') {
    updateBoss(world, enemy, dt);
    return;
  }

  const target = enemyTarget(world, enemy);
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;

  if (enemy.kind === 'dasher') {
    enemy.modeT -= dt;
    if (enemy.mode === 'approach') {
      enemy.vx = ux * enemy.speed;
      enemy.vy = uy * enemy.speed;
      enemy.facing = Math.atan2(uy, ux);
      if (dist < 270 && enemy.modeT <= 0) {
        enemy.mode = 'telegraph';
        enemy.modeT = 0.55;
        enemy.lockAngle = Math.atan2(uy, ux);
      }
    } else if (enemy.mode === 'telegraph') {
      enemy.vx *= 0.82;
      enemy.vy *= 0.82;
      enemy.facing = enemy.lockAngle;
      if (enemy.modeT <= 0) {
        enemy.mode = 'lunge';
        enemy.modeT = 0.34;
        enemy.vx = Math.cos(enemy.lockAngle) * 440;
        enemy.vy = Math.sin(enemy.lockAngle) * 440;
      }
    } else if (enemy.mode === 'lunge') {
      if (enemy.modeT <= 0) { enemy.mode = 'recover'; enemy.modeT = 0.65; }
    } else {
      enemy.vx *= 0.9;
      enemy.vy *= 0.9;
      if (enemy.modeT <= 0) { enemy.mode = 'approach'; enemy.modeT = 0.4; }
    }
  } else if (enemy.kind === 'weaver') {
    const sway = Math.sin(enemy.t * 4.2 + enemy.phase) * 0.85;
    const px = -uy;
    const py = ux;
    enemy.vx = (ux + px * sway) * enemy.speed;
    enemy.vy = (uy + py * sway) * enemy.speed;
    enemy.facing = Math.atan2(enemy.vy, enemy.vx);
  } else {
    enemy.vx = ux * enemy.speed;
    enemy.vy = uy * enemy.speed;
    enemy.facing = Math.atan2(uy, ux);
  }

  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  enemy.x = Math.max(ARENA.x + enemy.r, Math.min(ARENA.x + ARENA.w - enemy.r, enemy.x));
  enemy.y = Math.max(ARENA.y + enemy.r, Math.min(ARENA.y + ARENA.h - enemy.r, enemy.y));

  // Ram the forge.
  const coreDist = Math.hypot(FORGE.x - enemy.x, FORGE.y - enemy.y);
  if (coreDist < FORGE.r + enemy.r - 4) {
    enemy.dead = true;
    burst(world, enemy.x, enemy.y, 14, ENEMIES[enemy.kind].color, 200, 0.4, 3.5);
    hurtCore(world, enemy.kind === 'dasher' && enemy.mode === 'lunge' ? 10 : enemy.coreDamage, enemy.x, enemy.y);
    return;
  }
  // Ram the ship.
  const playerDist = Math.hypot(p.x - enemy.x, p.y - enemy.y);
  if (playerDist < PLAYER.r + enemy.r - 2) {
    hurtPlayer(world);
    if (p.invulnT > 0) {
      enemy.dead = true;
      burst(world, enemy.x, enemy.y, 12, ENEMIES[enemy.kind].color, 190, 0.35, 3);
    }
  }
}

function updateBoss(world, boss, dt) {
  const p = world.player;
  const frac = boss.hp / boss.maxHp;
  const phase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
  boss.orbitA += dt * (phase === 3 ? 0.34 : 0.24);
  const orbitR = 292;
  boss.x = FORGE.x + Math.cos(boss.orbitA) * orbitR;
  boss.y = FORGE.y + Math.sin(boss.orbitA) * orbitR * 0.82;
  boss.facing = Math.atan2(p.y - boss.y, p.x - boss.x);

  // Radial burst.
  boss.atkT -= dt;
  if (boss.atkT <= 0) {
    boss.atkT = phase === 1 ? 2.7 : phase === 2 ? 2.3 : 1.9;
    const count = phase === 3 ? 18 : 14;
    const offset = world.rng.range(0, Math.PI * 2);
    for (let i = 0; i < count; i += 1) {
      const a = offset + (i / count) * Math.PI * 2;
      world.ebullets.push({ x: boss.x, y: boss.y, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, r: 6, life: 4.5 });
    }
    world.events.push('enemyHit');
  }
  // Aimed triple shot, phase 2 and up.
  if (phase >= 2) {
    boss.aimedT -= dt;
    if (boss.aimedT <= 0) {
      boss.aimedT = 1.7;
      const base = Math.atan2(p.y - boss.y, p.x - boss.x);
      for (const off of [-0.14, 0, 0.14]) {
        world.ebullets.push({ x: boss.x, y: boss.y, vx: Math.cos(base + off) * 252, vy: Math.sin(base + off) * 252, r: 6, life: 4.5 });
      }
    }
  }
  // Spiral streams, phase 3.
  if (phase === 3) {
    boss.spiralT -= dt;
    if (boss.spiralT <= 0) {
      boss.spiralT = 0.16;
      boss.spiralA += 0.42;
      world.ebullets.push({ x: boss.x, y: boss.y, vx: Math.cos(boss.spiralA) * 230, vy: Math.sin(boss.spiralA) * 230, r: 6, life: 4.5 });
      world.ebullets.push({ x: boss.x, y: boss.y, vx: Math.cos(boss.spiralA + Math.PI) * 230, vy: Math.sin(boss.spiralA + Math.PI) * 230, r: 6, life: 4.5 });
    }
  }
  // Summon minions.
  boss.spawnMinionT -= dt;
  if (boss.spawnMinionT <= 0) {
    boss.spawnMinionT = 6;
    const minions = world.enemies.filter((e) => !e.dead && e.kind !== 'boss').length;
    if (minions < 8) {
      spawnEnemy(world, world.rng.chance(0.6) ? 'chaser' : 'weaver', { x: boss.x + world.rng.range(-30, 30), y: boss.y + world.rng.range(-30, 30) });
      spawnEnemy(world, 'chaser', { x: boss.x + world.rng.range(-30, 30), y: boss.y + world.rng.range(-30, 30) });
    }
  }
}

function updatePlayer(world, input, dt) {
  const p = world.player;
  p.angle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
  if (p.fireT > 0) p.fireT -= dt;
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.invulnT > 0) p.invulnT -= dt;
  if (p.muzzleT > 0) p.muzzleT -= dt;
  for (const key of Object.keys(p.powers)) if (p.powers[key] > 0) p.powers[key] -= dt;

  if (input.dash && p.dashCd <= 0 && p.dashT <= 0) {
    const moving = Math.hypot(input.moveX, input.moveY) > 0.1;
    p.dashAngle = moving ? Math.atan2(input.moveY, input.moveX) : p.angle;
    p.dashT = PLAYER.dashTime;
    p.dashCd = PLAYER.dashCooldown;
    world.events.push('dash');
  }

  let speed = PLAYER.speed;
  let mx = input.moveX;
  let my = input.moveY;
  if (p.dashT > 0) {
    p.dashT -= dt;
    speed = PLAYER.speed * PLAYER.dashBoost;
    mx = Math.cos(p.dashAngle);
    my = Math.sin(p.dashAngle);
    world.particles.push({ x: p.x, y: p.y, vx: -mx * 40, vy: -my * 40, life: 0.25, maxLife: 0.25, size: 5, color: '#37e6ff' });
  }
  p.vx = mx * speed;
  p.vy = my * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(ARENA.x + PLAYER.r, Math.min(ARENA.x + ARENA.w - PLAYER.r, p.x));
  p.y = Math.max(ARENA.y + PLAYER.r, Math.min(ARENA.y + ARENA.h - PLAYER.r, p.y));

  if (input.nova) fireNova(world);

  if (input.fire && p.fireT <= 0) {
    p.fireT = p.powers.rapid > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
    p.muzzleT = 0.05;
    const angles = p.powers.triple > 0 ? [-0.16, 0, 0.16] : [0];
    for (const off of angles) {
      const a = p.angle + off;
      world.bullets.push({
        x: p.x + Math.cos(a) * 22,
        y: p.y + Math.sin(a) * 22,
        vx: Math.cos(a) * PLAYER.bulletSpeed + p.vx * 0.25,
        vy: Math.sin(a) * PLAYER.bulletSpeed + p.vy * 0.25,
        r: 4,
        dmg: PLAYER.bulletDamage,
        life: 1.15,
      });
      world.shotsFired += 1;
    }
    world.events.push('shoot');
  }
}

function updateBullets(world, dt) {
  for (const bullet of world.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
    if (bullet.life <= 0) continue;
    for (const enemy of world.enemies) {
      if (enemy.dead) continue;
      const d = Math.hypot(enemy.x - bullet.x, enemy.y - bullet.y);
      if (d > enemy.r + bullet.r) continue;
      bullet.life = 0;
      world.shotsHit += 1;
      if (enemy.kind === 'shielded' && enemy.shieldHp > 0) {
        const hitAngle = Math.atan2(bullet.y - enemy.y, bullet.x - enemy.x);
        let diff = Math.abs(hitAngle - enemy.facing);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 1.22) {
          enemy.shieldHp -= bullet.dmg;
          enemy.flashT = 0.08;
          world.events.push('shieldBlock');
          burst(world, bullet.x, bullet.y, 4, '#aee6ff', 120, 0.2, 2.5);
          if (enemy.shieldHp <= 0) popup(world, enemy.x, enemy.y - enemy.r - 8, 'SHIELD BROKEN!', '#54c8ff', 20);
          break;
        }
      }
      enemy.hp -= bullet.dmg;
      enemy.flashT = 0.09;
      world.events.push('enemyHit');
      burst(world, bullet.x, bullet.y, 3, '#ffe66d', 110, 0.18, 2.5);
      if (enemy.hp <= 0) killEnemy(world, enemy, false);
      break;
    }
  }
  world.bullets = world.bullets.filter((b) => b.life > 0 && b.x > ARENA.x - 20 && b.x < ARENA.x + ARENA.w + 20 && b.y > ARENA.y - 20 && b.y < ARENA.y + ARENA.h + 20);

  const p = world.player;
  for (const bullet of world.ebullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
    if (bullet.life <= 0) continue;
    if (Math.hypot(p.x - bullet.x, p.y - bullet.y) < PLAYER.r + bullet.r - 2) {
      bullet.life = 0;
      hurtPlayer(world);
      continue;
    }
    if (Math.hypot(FORGE.x - bullet.x, FORGE.y - bullet.y) < FORGE.r + bullet.r) {
      bullet.life = 0;
      hurtCore(world, 1, bullet.x, bullet.y);
    }
  }
  world.ebullets = world.ebullets.filter((b) => b.life > 0 && b.x > ARENA.x - 20 && b.x < ARENA.x + ARENA.w + 20 && b.y > ARENA.y - 20 && b.y < ARENA.y + ARENA.h + 20);
}

function updatePickups(world, dt) {
  const p = world.player;
  for (const shard of world.shards) {
    shard.life -= dt;
    shard.t += dt;
    const d = Math.hypot(p.x - shard.x, p.y - shard.y);
    const magnetR = p.powers.magnet > 0 ? 240 : 64;
    if (d < magnetR) {
      const pull = p.powers.magnet > 0 ? 620 : 320;
      shard.vx += ((p.x - shard.x) / (d || 1)) * pull * dt * 3.2;
      shard.vy += ((p.y - shard.y) / (d || 1)) * pull * dt * 3.2;
    } else {
      shard.vx *= 0.94;
      shard.vy *= 0.94;
    }
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    if (d < PLAYER.r + 12) {
      shard.life = 0;
      world.shardsCollected += 1;
      addScore(world, 20);
      world.events.push('shard');
      if (world.shardsCollected % 25 === 0 && world.coreHp < FORGE.maxHp) {
        world.coreHp = Math.min(FORGE.maxHp, world.coreHp + 2);
        popup(world, FORGE.x, FORGE.y - FORGE.r - 20, 'FORGE FED +2', '#2ed573', 20);
      }
    }
  }
  world.shards = world.shards.filter((s) => s.life > 0);

  for (const item of world.powerups) {
    item.life -= dt;
    item.t += dt;
    const d = Math.hypot(p.x - item.x, p.y - item.y);
    if (d < PLAYER.r + 20) {
      item.life = 0;
      applyPowerup(world, item.type);
    }
  }
  world.powerups = world.powerups.filter((i) => i.life > 0);
}

function applyPowerup(world, type) {
  const p = world.player;
  const def = POWERUPS[type];
  world.events.push('powerup');
  burst(world, p.x, p.y, 16, def.color, 190, 0.4, 3.5);
  if (type === 'triple') p.powers.triple = def.seconds;
  else if (type === 'rapid') p.powers.rapid = def.seconds;
  else if (type === 'magnet') p.powers.magnet = def.seconds;
  else if (type === 'shield') p.shield = true;
  else if (type === 'nova') p.nova = Math.min(PLAYER.maxNova, p.nova + 1);
  else if (type === 'life') world.lives = Math.min(PLAYER.maxLives, world.lives + 1);
  popup(world, p.x, p.y - 40, `${def.name}!`, def.color, 26);
  addScore(world, 50);
}

function updateFx(world, dt) {
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.92;
    particle.vy *= 0.92;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const pop of world.popups) {
    pop.y += pop.vy * dt;
    pop.life -= dt;
  }
  world.popups = world.popups.filter((pop) => pop.life > 0);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.hurtFlash > 0) world.hurtFlash -= dt;
  if (world.coreFlash > 0) world.coreFlash -= dt;
  if (world.novaFlash > 0) world.novaFlash -= dt;
  if (world.chainT > 0) {
    world.chainT -= dt;
    if (world.chainT <= 0) {
      world.chain = 0;
      world.mult = 1;
    }
  }
}

export function stepWorld(world, input, dt) {
  world.time += dt;
  world.events.length = 0;
  if (world.screen !== 'playing') {
    updateFx(world, dt);
    return world.events;
  }
  world.elapsed += dt;

  if (world.waveState === 'banner') {
    world.bannerT -= dt;
    if (world.bannerT <= 0) world.waveState = 'active';
  }

  if (!world.staged) {
    world.spawnT -= dt;
    const alive = world.enemies.filter((e) => !e.dead).length;
    if (world.queue.length > 0 && world.spawnT <= 0 && alive < MAX_ALIVE && world.waveState === 'active') {
      const kind = world.queue.shift();
      spawnEnemy(world, kind);
      world.spawnT = spawnGapForWave(world.wave);
    }
  }

  updatePlayer(world, input, dt);
  for (const enemy of world.enemies) if (!enemy.dead) updateEnemy(world, enemy, dt);
  world.enemies = world.enemies.filter((e) => !e.dead);
  if (world.screen !== 'playing') return world.events;
  updateBullets(world, dt);
  world.enemies = world.enemies.filter((e) => !e.dead);
  if (world.screen !== 'playing') return world.events;
  updatePickups(world, dt);
  updateFx(world, dt);

  if (!world.staged && world.queue.length === 0 && world.enemies.length === 0 && world.waveState === 'active') {
    if (world.wave >= TOTAL_WAVES) {
      endRun(world, true, 'ALL TWELVE WAVES BROKEN');
    } else {
      const bonus = 200 * world.wave;
      world.score += bonus;
      world.coreHp = Math.min(FORGE.maxHp, world.coreHp + 5);
      popup(world, FORGE.x, FORGE.y - 110, `WAVE CLEAR +${bonus.toLocaleString('en-US')}`, '#ffe66d', 30);
      world.events.push('waveClear');
      beginWave(world, world.wave + 1);
    }
  }
  return world.events;
}

export function foesRemaining(world) {
  return world.queue.length + world.enemies.filter((e) => !e.dead).length;
}

export function remainingByKind(world) {
  const counts = { chaser: 0, weaver: 0, splitter: 0, shielded: 0, dasher: 0, boss: 0 };
  for (const kind of world.queue) if (counts[kind] !== undefined) counts[kind] += 1;
  for (const enemy of world.enemies) {
    if (enemy.dead) continue;
    if (enemy.kind === 'small') counts.splitter += 0;
    else if (counts[enemy.kind] !== undefined) counts[enemy.kind] += 1;
  }
  return counts;
}
