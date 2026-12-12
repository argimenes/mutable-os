/** Bundle the browser-only Desktop. The local host separately owns filesystem authority.
 * Glossary
 * [Desktop](../../ontology/glossary.md#term-desktop) — presentation of a Workspace.
 */
import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url)),
  out = root + 'dist/mutable/';
await mkdir(out, { recursive: true });
await build({
  absWorkingDir: root,
  entryPoints: ['mutable/bootstrap.mjs'],
  bundle: true,
  platform: 'browser',
  format: 'esm',
  conditions: ['browser'],
  outfile: out + 'app.js',
});
for (const file of ['index.html', 'style.css'])
  await copyFile(root + 'mutable/' + file, out + file);
for (const icon of ['flint', 'cardex', 'browse', 'search'])
  await copyFile(root + '../../src/assets/desktop-icons/' + icon + '.png', out + icon + '.png');
