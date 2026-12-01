// KEBUN SENJA — Twilight Garden: hand-in program (Node 22, stdlib only).
// Copies this repo's game/ and screenshots/ into the output directory and
// writes the dossier the judge reads, using the kit's vendored library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The output directory itself is a mount point in the grader: never remove
// it, only the known entries this program owns inside it.
const owned = ['game', 'screenshots', 'dossier.json'];
for (const name of owned) {
  const target = join(out, name);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}
mkdirSync(out, { recursive: true });

const gameSrc = join(here, 'game');
const shotsSrc = join(here, 'screenshots');
if (!existsSync(gameSrc)) {
  console.error('main.ts: game/ is missing beside main.ts — nothing to hand in');
  process.exitCode = 1;
} else {
  cpSync(gameSrc, join(out, 'game'), { recursive: true });
  if (existsSync(shotsSrc)) cpSync(shotsSrc, join(out, 'screenshots'), { recursive: true });
  else mkdirSync(join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: only text_max_bytes shapes the bytes;
// the rest refuse an entry the scorer would refuse (more than 4 shots or
// one over 256 KiB; more than 993 entries in game/ or 48 MiB of game files;
// a game path over 1000 bytes).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

let dossier;
try {
  dossier = buildDossier(out, caps);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}${err.limit ? ` (limit: ${err.limit})` : ''}`);
  } else {
    console.error(`main.ts: buildDossier failed: ${(err as Error).message}`);
  }
  process.exitCode = 1;
  process.exit(process.exitCode);
}

writeFileSync(join(out, 'dossier.json'), dossier);
const shotBytes = (name: string) => statSync(join(out, 'screenshots', name)).size;
const shots = existsSync(join(out, 'screenshots'))
  ? readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort()
  : [];
console.log(`main.ts: handed in Kebun Senja`);
console.log(`  game files copied to ${join(out, 'game')}`);
console.log(`  screenshots: ${shots.map((n) => `${n} (${shotBytes(n)} bytes)`).join(', ') || 'none'}`);
console.log(`  dossier.json: ${dossier.length} bytes`);
