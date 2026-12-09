/** Launch the ordinary Desktop against fresh disposable copies of real editions.
 * Print the Cabinet path so a reader can explicitly reopen this Workspace later.
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — selected local file directory.
 */
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const specimens = new URL('../../verification/emergence-ib/specimens/', import.meta.url);
const cabinet = await fs.mkdtemp(path.join(os.tmpdir(), 'Mutable-Editions-'));
await fs.mkdir(path.join(cabinet, '.mutable'));
for (const [name, source] of [
  ['Michelangelo letter', 'michelangelo-primary'],
  ['Landucci diary', 'landucci-primary'],
  ['Annotated letter', 'michelangelo-expanded'],
  ['Annotated diary', 'landucci-expanded'],
]) {
  await fs.copyFile(new URL(source + '/native.ink', specimens), path.join(cabinet, name + '.ink'));
}
console.log('Demonstration Cabinet · ' + cabinet);
process.argv = [
  ...process.argv.slice(0, 2),
  '--cabinet',
  cabinet,
  '--external',
  fileURLToPath(new URL('landucci-primary/source.ink', specimens)),
];
await import('./server.mjs');
