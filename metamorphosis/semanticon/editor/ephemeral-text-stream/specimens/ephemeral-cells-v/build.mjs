/** Bundle the isolated actual-Chrysalis specimen as one portable HTML file.
 * Glossary: ../../../../../ontology/glossary.md#term-revision (pinned source
 * state); #term-occurrence (mounted projection). Existing esbuild is the
 * only build tool. The generated HTML requires no dependency or server.
 */
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const directory=dirname(fileURLToPath(import.meta.url));
const root=resolve(directory,'../../../../../..');
const binary=process.env.EPHEMERAL_ESBUILD ?? resolve(root,'node_modules/.bin/esbuild');
const entry=resolve(directory,'specimen.mjs');
const result=spawnSync(binary,[entry,'--bundle','--platform=browser','--format=iife','--target=es2022'],{
  cwd:root,encoding:'utf8',maxBuffer:8*1024*1024,
});
if(result.error||result.status!==0)throw result.error??Error(result.stderr);
if(result.stderr)process.stderr.write(result.stderr);
const html=readFileSync(resolve(directory,'template.html'),'utf8');
const script=result.stdout.replace(/<\/script/gi,'<\\/script');
const output=process.argv[2]??resolve(directory,'Ephemeral-Cells-IV.html');
writeFileSync(output,html.replace('<!-- SPECIMEN_BUNDLE -->',()=>'<script>\n'+script+'\n</script>'));
process.stdout.write(output+'\n');
