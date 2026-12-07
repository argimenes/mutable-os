import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  format: 'esm',
  splitting: true,
  outdir: 'dist',
  minify: true,
  loader: { '.woff2': 'file', '.woff': 'file' },
  assetNames: 'assets/[name]-[hash]',
  chunkNames: 'assets/[name]-[hash]',
  define: { 'process.env.NODE_ENV': '"production"' },
  target: 'es2022',
  logLevel: 'warning',
});
await Promise.all([
  copyFile('index.html', 'dist/index.html'),
  copyFile('node_modules/mermaid/dist/mermaid.min.js', 'dist/mermaid.min.js'),
]);
