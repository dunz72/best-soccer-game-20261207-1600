// LUMEN CUP — main.ts: hands the entry in. It copies game/ and
// screenshots/ from this repository to the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node standard library only; run with `node main.ts`, no build step.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function repoDir(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)));
}

function outDir(): string {
  return resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
}

function fail(message: string): never {
  throw new Error(`main.ts: ${message}`);
}

function requireDir(path: string, label: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) fail(`${label} is missing from the repository`);
}

function listShots(shotsDir: string): string[] {
  const shots = readdirSync(shotsDir).filter((f) => /\.(png|jpe?g)$/i.test(f));
  if (shots.length < 3 || shots.length > 4) {
    fail(`screenshots/ holds ${shots.length} images, need 3 or 4`);
  }
  // Each shot must already fit the scorer's per-image cap; a shot over it
  // would fail the hand-in, so refuse here with the file named.
  for (const shot of shots) {
    const bytes = statSync(join(shotsDir, shot)).size;
    if (bytes > DOSSIER_CAPS.screenshots.max_bytes) {
      fail(`screenshots/${shot} is ${bytes} bytes, over the ${DOSSIER_CAPS.screenshots.max_bytes} allowed`);
    }
  }
  return shots;
}

function copyEntry(repo: string, out: string, shots: string[]): void {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(join(repo, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(repo, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  void shots;
}

function writeDossier(out: string): Uint8Array {
  const dossier = buildDossier(out, DOSSIER_CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);
  return dossier;
}

function main(): void {
  const repo = repoDir();
  const out = outDir();
  requireDir(join(repo, 'game'), 'game/');
  if (!existsSync(join(repo, 'game', 'index.html'))) fail('game/index.html is missing');
  requireDir(join(repo, 'screenshots'), 'screenshots/');
  const shots = listShots(join(repo, 'screenshots'));
  copyEntry(repo, out, shots);
  const dossier = writeDossier(out);
  const text = JSON.parse(new TextDecoder().decode(dossier)).text;
  console.log(`LUMEN CUP handed in to ${out}`);
  console.log(`game/ copied, screenshots/: ${shots.join(', ')}`);
  console.log(`dossier.json: ${dossier.length} bytes, text ${Buffer.byteLength(text, 'utf8')} bytes`);
}

main();
