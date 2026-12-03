// Alternate the pre-Delivery-1 editor and the current editor in production.
// Only the benchmark driver is shared. Each revision compiles its own app.
import {execFileSync} from 'node:child_process';
import {mkdtemp, mkdir, symlink, copyFile, readFile, writeFile, rm} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {tmpdir} from 'node:os';
import path from 'node:path';

const repo=process.cwd(),out=path.resolve(process.env.BENCHMARK_OUTPUT || '/tmp/material-typing');
const reuse=process.env.MATERIAL_TYPED_RUNS,revision=process.env.MATERIAL_TYPING_BASELINE || '4ca6024';
const root=reuse || await mkdtemp(path.join(tmpdir(),'material-typing-')), baseline=path.join(root,'baseline');
await mkdir(out,{recursive:true});
try {
  if(!reuse){
    await mkdir(baseline);
    execFileSync('git',['archive','-o',path.join(root,'control.tar'),revision,'src','scripts','experiments','server','index.html','folio','vite.config.ts','tsconfig.json','package.json']);
    execFileSync('tar',['-xf',path.join(root,'control.tar'),'-C',baseline]);
    for(const name of ['node_modules','public','vaults'])await symlink(path.join(repo,name),path.join(baseline,name));
    await copyFile('scripts/benchmark-flint-typing-browser.mjs',path.join(baseline,'scripts/benchmark-flint-typing-browser.mjs'));
  }
  const runs=[];
  for(const run of ['control1','pilot1','control2','pilot2']){
    const control=run.startsWith('control'),dir=path.join(root,'flint-'+run);
    if(!reuse)execFileSync(process.execPath,['scripts/benchmark-flint-typing-browser.mjs'],{cwd:control?baseline:repo,stdio:'inherit',env:{...process.env,
      BENCHMARK_DOM_PRODUCTION:'1',BENCHMARK_VAULT_SIZE:'1000',BENCHMARK_TYPING_SAMPLES:'160',BENCHMARK_CELL_TRACE:'1',BENCHMARK_SKIP_CPU_PROFILE:'1',
      BENCHMARK_OUTPUT:dir,BENCHMARK_DOM_BUILD:path.join(root,control?'build-control':'build-pilot')}});
    const {result}=JSON.parse(await readFile(path.join(dir,'results.json'))),bytes=await readFile(path.join(dir,'trace.json'));
    await writeFile(path.join(out,run+'.trace.json.gz'),gzipSync(bytes));
    const events=JSON.parse(bytes),trace={};
    for(const name of ['Layout','UpdateLayoutTree','Paint','PrePaint','MinorGC','MajorGC']){
      const eventsOfType=events.filter(e=>e.main && e.name===name);
      trace[name]={count:eventsOfType.length,totalMs:eventsOfType.reduce((n,e)=>n+e.us/1000,0),maxMs:Math.max(0,...eventsOfType.map(e=>e.us/1000))};
    }
    runs.push({run,baseline:revision,...result,trace});
  }
  await writeFile(path.join(out,'flint.json'),JSON.stringify(runs,null,2));
} finally {if(!reuse)await rm(root,{recursive:true,force:true});}
