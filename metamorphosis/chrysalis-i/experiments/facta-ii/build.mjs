/** Bundle the experimental mounted reader. No production build changes.
 * Glossary: ../../../ontology/glossary.md#term-entry-point.
 */
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const entry=fileURLToPath(new URL('./browser.mjs',import.meta.url));
const outfile=fileURLToPath(new URL('../../dist/facta-ii/browser.js',import.meta.url));
await build({entryPoints:[entry],outfile,bundle:true,platform:'browser',format:'esm',conditions:['browser']});
