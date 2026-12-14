/** Bundle the browser-only Desktop. The local host separately owns filesystem authority.
 * Glossary
 * [Desktop](../../ontology/glossary.md#term-desktop) — presentation of a Workspace.
 */
import { build, transform } from 'esbuild';
import { transformAsync } from '@babel/core';
import solid from 'babel-preset-solid';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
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
  plugins: [{
    name: 'stock-annotation-drawer-semantex',
    setup(builder) {
      builder.onLoad({ filter: /annotation-drawer\/.*\.tsx$/ }, async ({ path: filename }) => {
        const source = await readFile(filename, 'utf8');
        const typed = await transform(source, { loader: 'tsx', jsx: 'preserve', target: 'esnext' });
        const result = await transformAsync(typed.code, {
          filename, configFile: false, babelrc: false, presets: [[solid, { generate: 'dom' }]],
        });
        if (!result?.code) throw Error('Missing Drawer presentation output');
        return { contents: result.code, loader: 'js', resolveDir: path.dirname(filename) };
      });
    },
  }],
});
for (const file of ['index.html', 'style.css'])
  await copyFile(root + 'mutable/' + file, out + file);
for (const icon of ['flint', 'cardex', 'browse', 'search'])
  await copyFile(root + '../../src/assets/desktop-icons/' + icon + '.png', out + icon + '.png');
