/**
 * Bundle the browser desktop as ESM and copy its two static assets into dist/i2. The
 * server serves these three files by fixed name. Resolving from this module allows builds
 * from other working directories.
 *
 * Glossary
 * [Browser entry](../../ontology/glossary.md#term-browser-entry) — desktop module from which the bundler follows imports.
 * [ESM](../../ontology/glossary.md#term-esm) — browser JavaScript module output.
 * [Browser condition](../../ontology/glossary.md#term-browser-condition) — package export variant used by the desktop (including Solid). [dist/i2](../../ontology/glossary.md#term-dist-i2) —
 * static directory served by the local host.
 */
import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const packageDirectory = fileURLToPath(new URL('../', import.meta.url));
await mkdir(packageDirectory + 'dist/i2', { recursive: true });
await build({
  absWorkingDir: packageDirectory,
  entryPoints: ['host/desktop.mjs', 'host/geometry-lab.mjs'],
  bundle: true,
  platform: 'browser',
  format: 'esm',
  /** Select the browser variants of Solid and all conditional package exports in this bundle. */
  conditions: ['browser'],
  define: { 'process.env.NODE_ENV': '"production"' },
  /** Fixed ES module URL requested by host/index.html and served from the desktop asset table. */
  outdir: 'dist/i2',
});
await Promise.all(
  ['index.html', 'desktop.css', 'geometry-lab.html', 'geometry-lab.css'].map((assetFilename) =>
    copyFile(
      packageDirectory + 'host/' + assetFilename,
      packageDirectory + 'dist/i2/' + assetFilename,
    ),
  ),
);
