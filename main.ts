// GLOAMWOOD — dossier builder.
//
// Scans this entry directory (game/ + screenshots/) and writes the
// make.fun dossier (makefun/dossier/v1) to dossier.json, using the
// vendored helper from the competition kit (vendor/makefun-game.ts).
//
// Run it:
//   node main.ts
//
// The scorer re-runs the same helper on the same files, so the
// dossier on disk must equal what buildDossier writes here.
// Caps below mirror the kit's documented example: 4 screenshots of
// at most 256 KiB each, at most 993 game entries, 48 MiB of game
// files, and a 160 KiB text budget. Screenshots are JPEGs, so the
// 256 KiB cap also bounds how busy a single frame may be.
// Run from the entry root; paths below are resolved from this file.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const dir = dirname(fileURLToPath(import.meta.url));
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};
const bytes = buildDossier(dir, caps);
const outPath = join(dir, 'dossier.json');
writeFileSync(outPath, bytes);
const dossier = JSON.parse(new TextDecoder().decode(bytes));
const shots = dossier.images ?? [];
const names = shots.map((s) => s.name);
console.log(`dossier.json written: ${bytes.length} bytes`);
console.log(`schema: ${dossier.schema}`);
console.log(`cover: ${dossier.cover} (${names[dossier.cover] ?? 'n/a'})`);
console.log(`images: ${shots.length} (${names.join(', ')})`);
console.log(`text bytes: ${new TextEncoder().encode(dossier.text ?? '').length}`);

// Sanity check: the dossier must list the four screenshots and the
// game entrypoint, or the scorer will refuse the entry outright.
// The cover is the first screenshot by index, per the dossier schema.
if (shots.length !== 4) throw new Error(`expected 4 screenshots, got ${shots.length}`);
if (dossier.cover !== 0) throw new Error('cover is not the first screenshot');
if (!dossier.text?.includes('game/index.html')) throw new Error('game/index.html missing from dossier');
console.log('dossier checks passed.');
