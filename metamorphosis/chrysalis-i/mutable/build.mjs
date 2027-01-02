/** Bundle the browser-only Desktop. The local host separately owns filesystem authority.
 * Glossary
 * [Desktop](../../ontology/glossary.md#term-desktop) — presentation of a Workspace.
 */
import { presets } from './background-sources.mjs';
import { build, transform } from 'esbuild';
import { transformAsync } from '@babel/core';
import solid from 'babel-preset-solid';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const lucideLicence = await readFile(path.resolve(path.dirname(require.resolve('lucide')), '../../LICENSE'), 'utf8');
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
  banner: { js: '/* Lucide icons\n' + lucideLicence + '*/' },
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

// Keep full media out of the script. Only the selected installed file is fetched.
for (const {path: route, thumbnail} of presets) {
  const tile = path.join(out,thumbnail);
  await mkdir(path.dirname(tile),{recursive:true});
  await copyFile(path.join(root,'mutable',thumbnail),tile);
  const output = path.join(out, route);
  await mkdir(path.dirname(output), {recursive:true});
  await copyFile(path.join(root, '../../src/assets/hosted', route), output);
}

// Copy installed PDF.js modules as separate same-origin assets. Ordinary
// startup and continuous Flint reading load neither the parser nor its worker.
for (const [file, target] of [['pdf.mjs','folio-pdf.js'],['pdf.worker.mjs','folio-worker.js']])
  await copyFile(require.resolve('pdfjs-dist/build/' + file), out + target);
