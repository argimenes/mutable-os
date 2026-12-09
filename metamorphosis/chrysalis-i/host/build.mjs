/**
 * Bundle the browser desktop as ESM and copy its two static assets into dist/i2. The
 * server serves these three files by fixed name. Resolving from this module allows builds
 * from other working directories.
 *
 * Glossary
 * Browser entry — desktop module from which the bundler follows imports.
 * ESM — browser JavaScript module output.
 * Browser condition — package export variant used by the desktop (including Solid). dist/i2 —
 * static directory served by the local host.
 */
import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const packageDirectory = fileURLToPath(new URL('../', import.meta.url));
await mkdir(packageDirectory + 'dist/i2', { recursive: true });
await build({
  absWorkingDir: packageDirectory,
  entryPoints: ['host/desktop.mjs'],
  bundle: true,
  platform: 'browser',
  format: 'esm',
  conditions: ['browser'],
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: 'dist/i2/desktop.js',
});
await Promise.all(
  ['index.html', 'desktop.css'].map((assetFilename) =>
    copyFile(
      packageDirectory + 'host/' + assetFilename,
      packageDirectory + 'dist/i2/' + assetFilename,
    ),
  ),
);
