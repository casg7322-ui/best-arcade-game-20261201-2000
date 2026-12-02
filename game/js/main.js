// EMBERWARD boot and game loop: parses the URL modes (seed, demo pilot,
// screenshot staging, fast-forward for playtests), runs the fixed-step
// simulation, routes sound events, and keeps a small status line updated for
// screen readers and automated checks.

import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, startRun, stepWorld } from './world.js';
import { autopilotInput } from './autopilot.js';
import { stageShot } from './staging.js';
import { render } from './render.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) || 7;
const demo = params.get('demo') === '1';
const shot = params.get('shot');
const autostart = params.get('autostart') === '1';
const fast = Math.max(1, Math.min(40, Number(params.get('fast') || 1) || 1));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const probeEl = document.getElementById('probe');

const world = createWorld(seed);
world.demo = demo;
world.muted = false;
const input = createInput(canvas);
const audio = createAudio();

const BEST_KEY = 'emberward-best';
try {
  world.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
} catch (err) {
  world.best = 0;
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(world.best));
  } catch (err) {
    // Storage may be unavailable; the best score simply stays in memory.
  }
}

if (shot) {
  stageShot(world, shot);
  if (shot === 'title') world.best = Math.max(world.best, 231400);
} else if (demo || autostart) {
  startRun(world);
}

let lastBest = world.best;
function noteBest() {
  if (world.best !== lastBest) {
    lastBest = world.best;
    saveBest();
  }
}

function idleInput() {
  return { moveX: 0, moveY: 0, aimX: world.player.x, aimY: world.player.y - 100, fire: false, dash: false, nova: false };
}

function handlePresses() {
  if (input.consume('KeyM')) {
    world.muted = audio.toggleMute();
  }
  if (world.screen === 'title') {
    if (input.consume('Enter') || input.consume('MouseClick') || input.consume('Space')) {
      audio.unlock();
      startRun(world);
    }
  } else if (world.screen === 'playing') {
    if (input.consume('KeyP')) world.screen = 'paused';
    if (input.consume('KeyR')) startRun(world);
  } else if (world.screen === 'paused') {
    if (input.consume('KeyP') || input.consume('Enter')) world.screen = 'playing';
    if (input.consume('KeyR')) startRun(world);
  } else if (world.screen === 'over' || world.screen === 'win') {
    if (input.consume('KeyR') || input.consume('Enter')) {
      audio.unlock();
      startRun(world);
    }
  }
  input.clearPressed();
}

function describe() {
  if (world.screen === 'title') return 'EMBERWARD title screen. Press Enter to play.';
  if (world.screen === 'paused') return 'Paused.';
  if (world.screen === 'over') return `Game over. Final score ${world.score}.`;
  if (world.screen === 'win') return `Victory. Final score ${world.score}.`;
  return `Wave ${world.wave} of 12. Score ${world.score}. Lives ${world.lives}. Forge ${Math.ceil(world.coreHp)}.`;
}

let accumulator = 0;
let lastTs = 0;
let frame = 0;

function loop(ts) {
  requestAnimationFrame(loop);
  if (!lastTs) lastTs = ts;
  const frameDt = Math.min(0.1, (ts - lastTs) / 1000);
  lastTs = ts;
  frame += 1;

  handlePresses();

  if (!shot) {
    accumulator += frameDt * fast;
    let steps = 0;
    while (accumulator >= STEP && steps < 240) {
      let control;
      if (world.screen === 'playing' && demo) control = autopilotInput(world);
      else if (world.screen === 'playing' && autostart && !demo) control = idleInput();
      else control = input.control();
      const events = stepWorld(world, control, STEP);
      for (const name of events) audio.play(name);
      accumulator -= STEP;
      steps += 1;
    }
    if (accumulator > STEP * 240) accumulator = 0;
  } else {
    // Staged screenshot scenes stay frozen exactly as arranged; only the
    // clock advances so glows and blinks still animate.
    world.time += frameDt;
  }

  noteBest();
  render(ctx, world);

  if (frame % 15 === 0) {
    statusEl.textContent = describe();
    probeEl.textContent = JSON.stringify({
      screen: world.screen,
      wave: world.wave,
      score: world.score,
      lives: world.lives,
      coreHp: Math.ceil(world.coreHp),
      kills: world.kills,
      foes: world.enemies.length + world.queue.length,
      elapsed: Math.round(world.elapsed),
      reason: world.reason,
    });
  }
}

window.addEventListener('keydown', () => audio.unlock(), { once: true });
canvas.addEventListener('mousedown', () => audio.unlock(), { once: true });

window.__EMBERWARD__ = {
  world,
  start: () => startRun(world),
  snapshot: () => ({
    screen: world.screen,
    wave: world.wave,
    score: world.score,
    lives: world.lives,
    coreHp: Math.ceil(world.coreHp),
    kills: world.kills,
    reason: world.reason,
  }),
};

requestAnimationFrame(loop);
