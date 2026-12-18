// Ember & Tide — hand-in program for the make.fun best-card-game bounty.
// Copies game/ and screenshots/ into the output directory and writes the
// dossier the judge reads, using the kit's own buildDossier library.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

for (const required of ['game/index.html', 'screenshots']) {
  if (!existsSync(join(repoRoot, required))) {
    throw new Error('Ember & Tide hand-in is missing ' + required);
  }
}
mkdirSync(outputDir, { recursive: true });
// Clear any earlier hand-in first, so two runs leave byte-identical output
// even when the output directory is reused.
for (const stale of ['game', 'screenshots', 'dossier.json']) {
  rmSync(join(outputDir, stale), { recursive: true, force: true });
}
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log('Ember & Tide handed in: game, screenshots and dossier.json written to ' + outputDir);
