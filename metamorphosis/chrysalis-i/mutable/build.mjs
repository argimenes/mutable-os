/** Bundle the browser-only Desktop. The local host separately owns filesystem authority.
 * Glossary
 * [Desktop](../../ontology/glossary.md#term-desktop) — presentation of a Workspace.
 */
import { indexHistoricalTraits } from '../media/archive-traits.mjs';
import { build } from 'esbuild';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url)),
  out = root + 'dist/mutable/';
await mkdir(out, { recursive: true });
await build({
  absWorkingDir: root,
  entryPoints: ['mutable/app.mjs'],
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

// Asset generation is confined to the bundled historical edition. Nothing in the
// Document runtime loads this catalogue or depends on the source graph.
const claims = JSON.parse(await readFile(root + '../../data/graph/nodes/claims.json', 'utf8'));
await writeFile(out + 'trait-labels.json', JSON.stringify(indexHistoricalTraits(claims)));
