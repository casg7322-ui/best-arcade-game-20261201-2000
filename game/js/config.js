// EMBERWARD tuning tables: field geometry, the five foe kinds, the Cindermaw
// boss, power-ups and the twelve-wave campaign. Pure data, no behaviour.

export const VIEW = { width: 1280, height: 720 };
export const HUD_H = 96;
export const ARENA = { x: 0, y: HUD_H, w: 1004, h: VIEW.height - HUD_H };
export const PANEL = { x: ARENA.w, y: HUD_H, w: VIEW.width - ARENA.w, h: VIEW.height - HUD_H };
export const FORGE = { x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2, r: 36, maxHp: 100 };
export const STEP = 1 / 60;
export const TOTAL_WAVES = 12;

export const PLAYER = {
  r: 16,
  speed: 305,
  bulletSpeed: 770,
  bulletDamage: 2,
  fireInterval: 0.115,
  rapidInterval: 0.058,
  dashCooldown: 1.6,
  dashTime: 0.16,
  dashBoost: 3.3,
  startLives: 3,
  maxLives: 5,
  startNova: 1,
  maxNova: 3,
};

export const ENEMIES = {
  chaser:   { name: 'CHASER',   r: 19, hp: 4,  speed: 82,  score: 100, coreDamage: 6, color: '#ff4757', dark: '#c0392b' },
  weaver:   { name: 'WEAVER',   r: 18, hp: 4,  speed: 98,  score: 150, coreDamage: 5, color: '#e056fd', dark: '#9b2fb8' },
  splitter: { name: 'SPLITTER', r: 25, hp: 8,  speed: 56,  score: 200, coreDamage: 6, color: '#2ed573', dark: '#1a9e52' },
  small:    { name: 'SPARK',    r: 14, hp: 2,  speed: 138, score: 50,  coreDamage: 3, color: '#7bed9f', dark: '#3cb371' },
  shielded: { name: 'AEGIS',    r: 24, hp: 8,  speed: 62,  score: 300, coreDamage: 9, color: '#5b8cff', dark: '#2f4fb8', shieldHp: 12 },
  dasher:   { name: 'LANCER',   r: 19, hp: 6,  speed: 74,  score: 250, coreDamage: 8, color: '#ffa502', dark: '#cc7a00' },
  boss:     { name: 'CINDERMAW', r: 52, hp: 240, speed: 0,  score: 5000, coreDamage: 0, color: '#ff6b81', dark: '#a8324a' },
};

export const BOSS_HP = { 4: 240, 8: 360, 12: 500 };

export const POWERUPS = {
  triple: { name: 'TRIPLE SHOT', glyph: 'T', color: '#ffe66d', seconds: 12, weight: 22 },
  rapid:  { name: 'RAPID FIRE',  glyph: 'R', color: '#ff9f43', seconds: 10, weight: 22 },
  shield: { name: 'AEGIS SHIELD', glyph: 'S', color: '#54c8ff', seconds: 0, weight: 18 },
  nova:   { name: 'NOVA BOMB',   glyph: 'N', color: '#ff5e7a', seconds: 0, weight: 14 },
  magnet: { name: 'SHARD MAGNET', glyph: 'M', color: '#c56cf0', seconds: 12, weight: 16 },
  life:   { name: 'EXTRA LIFE',  glyph: '+', color: '#2ed573', seconds: 0, weight: 8 },
};

export const WAVE_FLAVOR = [
  'THE DARK SENDS ITS FIRST EMBERS',
  'THEY COME IN PAIRS NOW',
  'SOMETHING SPLITS IN THE DARK',
  'THE CINDERMAW WAKES',
  'LANCERS JOIN THE HUNT',
  'AEGIS WALLS ADVANCE',
  'THE SWARM THICKENS',
  'THE CINDERMAW RETURNS, HUNGRY',
  'NO MERCY IN THE DEEP',
  'THE FORGE BURNS BRIGHTER',
  'THE LAST SWARM GATHERS',
  'THE CINDERMAW, ENRAGED',
];

// Each wave: counts per kind, spawn gap in seconds, boss flag.
export const WAVES = [
  { chaser: 8 },
  { chaser: 10, weaver: 4 },
  { chaser: 8, weaver: 6, splitter: 3 },
  { boss: true, chaser: 6 },
  { chaser: 12, weaver: 6, splitter: 4, dasher: 2 },
  { chaser: 10, weaver: 8, splitter: 4, shielded: 3, dasher: 3 },
  { chaser: 14, weaver: 8, splitter: 6, shielded: 4, dasher: 4 },
  { boss: true, chaser: 5, weaver: 3 },
  { chaser: 16, weaver: 10, splitter: 6, shielded: 5, dasher: 5 },
  { chaser: 18, weaver: 10, splitter: 8, shielded: 6, dasher: 6 },
  { chaser: 20, weaver: 12, splitter: 8, shielded: 7, dasher: 7 },
  { boss: true, chaser: 6, weaver: 3, dasher: 3 },
];

export function spawnGapForWave(wave) {
  return Math.max(0.5, 1.45 - wave * 0.08);
}

export function comboMultiplier(chain) {
  return Math.min(8, 1 + Math.floor(chain / 5));
}
