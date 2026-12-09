/**
 * Build the read-only Atlas and its executable examples into dist.
 * The HTML files use stable entry names while shared chunks and fonts use content hashes.
 * Mermaid is copied separately because the reader loads it only for documents with diagrams.
 *
 * Glossary
 * [Trial entry](../metamorphosis/ontology/glossary.md#term-trial-entry) — A separately loadable browser example for one of the historical or Chrysalis editor models.
 * [Chunk](../metamorphosis/ontology/glossary.md#term-chunk) — An emitted JavaScript module shared by browser entry points.
 */
import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
await mkdir('dist', {
  recursive: true,
});
await build({
  /** Keys become output paths; the shell and three independent prototype pages each load their own bundle. */
  entryPoints: {
    main: 'src/main.jsx',
    'prototypes/chrysalis': 'prototypes/chrysalis.js',
    'prototypes/i1': '../metamorphosis/chrysalis-i/html/demo.ts',
    'prototypes/i1-solid': '../metamorphosis/chrysalis-i/qualification/i1c/hybrid.mjs',
  },
  /** Resolve shared browser dependencies from the Atlas package even for sibling prototype sources. */
  nodePaths: [path.resolve('node_modules')],
  bundle: true,
  format: 'esm',
  /** Allow ES-module entry points to share dependency chunks. */
  splitting: true,
  outdir: 'dist',
  minify: true,
  /** Emit bundled font files as assets referenced by the generated stylesheets. */
  loader: {
    '.woff2': 'file',
    '.woff': 'file',
  },
  /** Keep file content hashes in font URLs so changed bytes acquire distinct cache keys. */
  assetNames: 'assets/[name]-[hash]',
  /** Keep content hashes in shared module names so companion entry points load matching code. */
  chunkNames: 'assets/[name]-[hash]',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  target: 'es2022',
  logLevel: 'warning',
});
await Promise.all([
  copyFile('../metamorphosis/chrysalis-i/html/i1-solid.html', 'dist/prototypes/i1-solid.html'),
  copyFile('../metamorphosis/chrysalis-i/html/i1.html', 'dist/prototypes/i1.html'),
  copyFile('../metamorphosis/chrysalis-i/html/i1.css', 'dist/prototypes/i1.css'),
  copyFile('prototypes/chrysalis.html', 'dist/prototypes/chrysalis.html'),
  copyFile('prototypes/chrysalis.css', 'dist/prototypes/chrysalis.css'),
  copyFile('index.html', 'dist/index.html'),
  copyFile('node_modules/mermaid/dist/mermaid.min.js', 'dist/mermaid.min.js'),
]);
