/** Bundle the isolated specimen entry into the existing Mutable local host's
 * browser asset slot. The host and its Cabinet protocol remain unchanged.
 * Glossary: ../../../../../ontology/glossary.md#term-occurrence (mounted view).
 */
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const directory=dirname(fileURLToPath(import.meta.url));
const chrysalis=resolve(directory,'../../../../../chrysalis-i');
const require=createRequire(resolve(chrysalis,'package.json'));
const {build}=require('esbuild');
const packageExports=JSON.parse(await readFile(resolve(chrysalis,'package.json'),'utf8')).exports;
const out=resolve(chrysalis,'dist/mutable');
await mkdir(out,{recursive:true});
await build({entryPoints:[resolve(directory,'specimen.mjs')],bundle:true,platform:'browser',
  conditions:['browser'],format:'esm',target:'es2022',outfile:resolve(out,'app.js'),
  plugins:[{name:'pin-experiment-package',setup(builder){
    builder.onResolve({filter:/^@metamorphosis\/chrysalis-i1(?:\/.*)?$/},args=>{
      const suffix=args.path.slice('@metamorphosis/chrysalis-i1'.length);
      const exported=packageExports['.'+suffix];
      if(!exported)throw Error('Unrecognised Chrysalis export '+args.path);
      return {path:resolve(chrysalis,exported)};
    });
  }}]});
const template=await readFile(resolve(directory,'template.html'),'utf8');
await writeFile(resolve(out,'index.html'),template.replace('<!-- SPECIMEN_BUNDLE -->','<script type="module" src="/app.js"></script>'));
