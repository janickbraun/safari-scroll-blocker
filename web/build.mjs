// Build: bündelt jeden Entry zu einer IIFE-Datei und kopiert static/ nach
// ../Extension/Resources (wird eingecheckt, damit Xcode ohne npm baut).
import * as esbuild from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = resolve(root, '../Extension/Resources');
const watch = process.argv.includes('--watch');

const entries = {
  instagram: 'src/content/instagram.ts',
  tiktok: 'src/content/tiktok.ts',
  background: 'src/background/background.ts',
  popup: 'src/popup/popup.ts',
  start: 'src/start/start.ts',
};

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(resolve(root, 'static'), out, { recursive: true });

/** @type {esbuild.BuildOptions} */
const options = {
  absWorkingDir: root,
  entryPoints: entries,
  outdir: out,
  bundle: true,
  format: 'iife',
  target: ['safari18'],
  charset: 'utf8',
  legalComments: 'none',
  logLevel: 'info',
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log(`watching → ${out}`);
} else {
  await esbuild.build(options);
}
