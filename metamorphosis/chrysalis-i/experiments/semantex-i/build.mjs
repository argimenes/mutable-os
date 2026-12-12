/** Build only the opt-in laboratory bundle using Solid's normal JSX transform.
 * The original Desktop build can restore stock assets in this worktree.
 *
 * Glossary. [Desktop](../../../ontology/glossary.md#term-desktop) — the
 * host serving browser assets and independently admitting resource access.
 */
import { build, transform } from 'esbuild';
import { transformAsync } from '@babel/core';
import solid from 'babel-preset-solid';
import { copyFile, mkdir, readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const experiment = fileURLToPath(new URL('./', import.meta.url));
const output = path.join(root, 'dist/mutable');
await mkdir(output, { recursive: true });
const bundle = await build({
  absWorkingDir: root,
  entryPoints: [path.join(experiment, 'lab-app.mjs')],
  bundle: true, platform: 'browser', format: 'esm', conditions: ['browser'],
  outfile: path.join(output, 'app.js'),
  metafile: true,
  plugins: [{
    name: 'semantex-solid',
    setup(builder) {
      builder.onLoad({ filter: /\.tsx$/ }, async ({ path: filename }) => {
        const source = await readFile(filename, 'utf8');
        const typesRemoved = await transform(source, { loader: 'tsx', jsx: 'preserve', target: 'esnext' });
        const compiled = await transformAsync(typesRemoved.code, {
          filename, configFile: false, babelrc: false, presets: [[solid, { generate: 'dom' }]],
        });
        if (!compiled?.code) throw Error('Solid compilation returned no code for ' + filename);
        return { contents: compiled.code, loader: 'js', resolveDir: path.dirname(filename) };
      });
    },
  }],
});
for (const file of ['index.html', 'style.css']) await copyFile(path.join(root, 'mutable', file), path.join(output, file));
for (const icon of ['flint', 'cardex', 'browse', 'search'])
  await copyFile(path.join(root, '../../src/assets/desktop-icons', icon + '.png'), path.join(output, icon + '.png'));
const file = path.join(output, 'app.js');
const { inputs } = Object.values(bundle.metafile.outputs)[0];
const bytesFor = predicate => Object.entries(inputs)
  .filter(([filename]) => predicate(filename))
  .reduce((total, [, site]) => total + site.bytesInOutput, 0);
console.log(JSON.stringify({
  bundleBytes: (await stat(file)).size,
  gzipBytes: gzipSync(await readFile(file)).length,
  solidRuntimeBytes: bytesFor(filename => filename.includes('/solid-js/')),
  experimentImplementationBytes: bytesFor(filename => filename.includes('semantex-i/')),
}));
