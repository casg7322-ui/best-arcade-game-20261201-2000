// EMBERWARD hand-in program (Node 22, standard library only).
//
// The game is the game/ folder beside this file: plain static files a desktop
// browser loads offline. This program copies game/ and screenshots/ into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and
// writes dossier.json there with the vendored make.fun library, after a
// pre-flight pass that names anything the scorer would refuse. It writes only
// under the output directory, never beside itself, and two runs over the same
// entry produce the same bytes.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  const shotsDir = join(here, 'screenshots');

  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  }

  let gameEntries = 0;
  let gameBytes = 0;
  const walk = (dir: string, rel: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      gameEntries += 1;
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(path) > 1000) problems.push(`game/${path} path exceeds 1000 bytes`);
      if (entry.isDirectory()) walk(join(dir, entry.name), path);
      else if (entry.isFile()) gameBytes += statSync(join(dir, entry.name)).size;
      else problems.push(`game/${path} is not a plain file`);
    }
  };
  if (existsSync(gameDir)) walk(gameDir, '');
  if (gameEntries > 993) problems.push(`game/ holds ${gameEntries} entries (max 993)`);
  if (gameBytes > 50331648) problems.push(`game/ files total ${gameBytes} bytes (max 50331648)`);

  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (want 3 or 4)`);
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name} has an unusable name`);
    }
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  console.error('main.ts: entry is not ready to hand in:');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log('main.ts: dossier.json written');
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: buildDossier refused this entry: ${err.message}`);
    process.exitCode = 1;
  }
}
