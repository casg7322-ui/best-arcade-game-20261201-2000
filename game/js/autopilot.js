// The EMBERWARD demo pilot: an AI warden that plays the real game through the
// same input shape a human produces. It guards the forge line, leads its
// targets, sidesteps fire, spends nova bombs when swarmed and fetches
// power-ups when the field is calm. Used by ?demo=1 and by the playtests that
// prove the win path is reachable.

import { ARENA, FORGE, PLAYER } from './config.js';

function clampArena(x, y, margin) {
  return {
    x: Math.max(ARENA.x + margin, Math.min(ARENA.x + ARENA.w - margin, x)),
    y: Math.max(ARENA.y + margin, Math.min(ARENA.y + ARENA.h - margin, y)),
  };
}

function pickTarget(world) {
  const p = world.player;
  let best = null;
  let bestScore = Infinity;
  for (const enemy of world.enemies) {
    if (enemy.dead) continue;
    const coreDist = Math.hypot(FORGE.x - enemy.x, FORGE.y - enemy.y);
    const playerDist = Math.hypot(p.x - enemy.x, p.y - enemy.y);
    let score = coreDist * 0.62 + playerDist * 0.38;
    if (enemy.kind === 'boss') score *= 0.72;
    if (enemy.kind === 'dasher' && enemy.mode === 'telegraph') score *= 0.6;
    if (score < bestScore) { bestScore = score; best = enemy; }
  }
  return best;
}

function dodgeVector(world) {
  const p = world.player;
  let dx = 0;
  let dy = 0;
  let danger = 0;
  for (const bullet of world.ebullets) {
    const relX = p.x - bullet.x;
    const relY = p.y - bullet.y;
    const dist = Math.hypot(relX, relY);
    if (dist > 175) continue;
    const speed = Math.hypot(bullet.vx, bullet.vy) || 1;
    const approach = (bullet.vx * relX + bullet.vy * relY) / (speed * (dist || 1));
    if (approach < 0.5) continue;
    const side = bullet.vx * relY - bullet.vy * relX > 0 ? 1 : -1;
    const weight = (175 - dist) / 175;
    dx += (-bullet.vy / speed) * side * weight * 2.6;
    dy += (bullet.vx / speed) * side * weight * 2.6;
    danger = Math.max(danger, weight);
  }
  for (const enemy of world.enemies) {
    if (enemy.dead || enemy.kind === 'boss') continue;
    const relX = p.x - enemy.x;
    const relY = p.y - enemy.y;
    const dist = Math.hypot(relX, relY);
    if (dist < 105 && dist > 0) {
      const weight = (105 - dist) / 105;
      dx += (relX / dist) * weight * 2.6;
      dy += (relY / dist) * weight * 2.6;
      danger = Math.max(danger, weight * 0.8);
    }
  }
  return { x: dx, y: dy, danger };
}

export function autopilotInput(world) {
  const p = world.player;
  const target = pickTarget(world);
  const dodge = dodgeVector(world);

  let goalX = FORGE.x;
  let goalY = FORGE.y + 150;

  const nearestFoe = target ? Math.hypot(target.x - FORGE.x, target.y - FORGE.y) : Infinity;
  const calm = !target || nearestFoe > 330;
  const boss = world.boss && !world.boss.dead ? world.boss : null;
  const bossPhase3 = boss && boss.hp / boss.maxHp < 0.33;

  // A life or shield within reach is worth a detour even mid-fight.
  const rescue = world.powerups.find((item) => (item.type === 'life' || item.type === 'shield')
    && Math.hypot(item.x - p.x, item.y - p.y) < 270);

  if (rescue && dodge.danger < 0.55) {
    goalX = rescue.x;
    goalY = rescue.y;
  } else if (bossPhase3) {
    // Circle the forge opposite the boss: constant tangential motion slips
    // the spiral streams while keeping the boss in range.
    const a = boss.orbitA + 2.35 + Math.sin(world.time * 0.9) * 0.35;
    goalX = FORGE.x + Math.cos(a) * 205;
    goalY = FORGE.y + Math.sin(a) * 175;
  } else if (calm && world.powerups.length > 0) {
    const item = world.powerups[0];
    goalX = item.x;
    goalY = item.y;
  } else if (target) {
    // Stand between the target and the forge, a fighting distance away,
    // strafing so shielded foes show their backs and lancers miss.
    const toCoreX = FORGE.x - target.x;
    const toCoreY = FORGE.y - target.y;
    const len = Math.hypot(toCoreX, toCoreY) || 1;
    const standDist = target.kind === 'boss' ? 285 : 185;
    const strafe = target.kind === 'boss' ? Math.sin(world.time * 2.6) * 115 : Math.sin(world.time * 1.9) * 74;
    goalX = target.x + (toCoreX / len) * standDist + (-toCoreY / len) * strafe;
    goalY = target.y + (toCoreY / len) * standDist + (toCoreX / len) * strafe;
    if (target.kind === 'shielded' && target.shieldHp > 0) {
      // Slip around the aegis: stand off its shielded face.
      const side = Math.sin(world.time * 0.7) > 0 ? 1 : -1;
      goalX = target.x + Math.cos(target.facing + side * 2.2) * 175;
      goalY = target.y + Math.sin(target.facing + side * 2.2) * 175;
    }
  } else if (world.shards.length > 0) {
    goalX = world.shards[0].x;
    goalY = world.shards[0].y;
  }

  const clamped = clampArena(goalX, goalY, 30);
  let moveX = clamped.x - p.x;
  let moveY = clamped.y - p.y;
  const moveLen = Math.hypot(moveX, moveY);
  if (moveLen > 6) { moveX /= moveLen; moveY /= moveLen; } else { moveX = 0; moveY = 0; }
  moveX += dodge.x;
  moveY += dodge.y;
  const total = Math.hypot(moveX, moveY);
  if (total > 1) { moveX /= total; moveY /= total; }

  let aimX = p.x + Math.cos(p.angle) * 200;
  let aimY = p.y + Math.sin(p.angle) * 200;
  if (target) {
    const dist = Math.hypot(target.x - p.x, target.y - p.y);
    const lead = dist / PLAYER.bulletSpeed;
    aimX = target.x + target.vx * lead;
    aimY = target.y + target.vy * lead;
    if (target.kind === 'boss') {
      // The boss orbits the forge; aim where the orbit will carry it.
      const orbitSpeed = target.hp / target.maxHp < 0.33 ? 0.34 : 0.24;
      const futureA = target.orbitA + orbitSpeed * lead;
      aimX = FORGE.x + Math.cos(futureA) * 292;
      aimY = FORGE.y + Math.sin(futureA) * 292 * 0.82;
    }
  }

  const alive = world.enemies.filter((e) => !e.dead).length;
  const nova = p.nova > 0 && (alive >= 11 || (world.boss && world.boss.hp / world.boss.maxHp < 0.33 && alive >= 7));

  return {
    moveX,
    moveY,
    aimX,
    aimY,
    fire: Boolean(target),
    dash: dodge.danger > 0.5,
    nova,
  };
}
