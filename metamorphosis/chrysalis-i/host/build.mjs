import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('../', import.meta.url));
await mkdir(dir + 'dist/i2', { recursive: true });
await build({
  absWorkingDir: dir,
  entryPoints: ['host/desktop.mjs'],
  bundle: true,
  platform: 'browser',
  format: 'esm',
  conditions: ['browser'],
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: 'dist/i2/desktop.js',
});
await Promise.all(
  ['index.html', 'desktop.css'].map((f) => copyFile(dir + 'host/' + f, dir + 'dist/i2/' + f)),
);
