/** Mutable establishment and durable Cabinet identity locks.
 * Glossary. [Cabinet](../../metamorphosis/ontology/glossary.md#concept-cabinet) — local owner of persistent infrastructure.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { isMainThread } from 'node:worker_threads';
const require=createRequire(import.meta.url);
const exists=p=>{try{return fs.lstatSync(p);}catch(e){if(e.code==='ENOENT')return;throw e;}};
/** Maximum filesystem entries examined by ordinary Knowledge scope admission. */
export const cabinetKnowledgeScopeEntryBudget = 100000;
export function inspectVaultScope(vault,{maxEntries=cabinetKnowledgeScopeEntryBudget,maxDepth=128,maxMs=5000,allowUninitialisedCabinet=false,inspectDescendants=true,rejectIndirect=true}={}) {
 if(typeof vault!=='string'||!path.isAbsolute(vault))throw Error('Supply an absolute Vault directory');
 const stat=fs.lstatSync(vault);if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Vault must be a real directory');
 const root=fs.realpathSync(vault),start=Date.now();let count=0;
 for(let dir=path.dirname(root);;dir=path.dirname(dir)){
  if(exists(path.join(dir,'.mutable')))throw Error(`Overlapping Vault: ancestor Mutable infrastructure at ${dir}`);
  if(dir===path.dirname(dir))break;
 }
 const home=path.join(root,'.mutable'),own=exists(home);
 if(own&&(!own.isDirectory()||own.isSymbolicLink()))throw Error('Invalid Mutable system directory: expected a real directory, not a symlink');
 const walk=(dir,depth)=>{
  if(depth>maxDepth||Date.now()-start>maxMs)throw Error('Vault overlap inspection incomplete: scan budget exceeded');
  const handle=fs.opendirSync(dir);
  try{for(let e;(e=handle.readSync());){
   if(++count>maxEntries||Date.now()-start>maxMs)throw Error('Vault overlap inspection incomplete: scan budget exceeded');
   const p=path.join(dir,e.name);
   if(e.name==='.mutable'){if(dir!==root)throw Error(`Overlapping Vault: descendant Mutable infrastructure at ${dir}`);continue;}
   if(rejectIndirect&&e.isSymbolicLink())throw Error(`Vault overlap inspection incomplete: symlink at ${p}`);
   if(e.isDirectory())walk(p,depth+1);
  }}finally{handle.closeSync();}
 };
 if(inspectDescendants)walk(root,0);
 // Never repair a partial existing home by manufacturing a new canonical database.
 if(own&&!allowUninitialisedCabinet){const database=exists(path.join(home,'mutable.db'));if(!database?.isFile()||database.isSymbolicLink())throw Error('Existing Mutable infrastructure has missing or invalid current database; expected a private regular file, restore current knowledge explicitly');}
 return {root,home,existing:!!own,entries:count};
}
export function lockVaultEstablishment(){
 return lockLocalIdentity('establishment');
}
/** Hold the durable GUID while this Cabinet has a writer. A second live path
 * with the same identity requires an explicit fork decision. */
export function lockCabinetIdentity(id){
 if(!/^[0-9a-f-]{36}$/i.test(id))throw Error('Invalid Cabinet Knowledge identity');
 return lockLocalIdentity('knowledge-'+id.toLowerCase());
}
/** Reserve native file publication for one checked physical Cabinet, even if its
 * Knowledge store is unavailable. The caller shares the lease among local activations. */
export function lockManagedCabinet(markerIdentity) {
 if(!/^\d+:\d+$/.test(markerIdentity))throw Error('Invalid managed Cabinet marker identity');
 return lockLocalIdentity('managed-'+markerIdentity.replace(':','-'));
}
function lockLocalIdentity(key){
 if(!isMainThread)throw Error('The host must coordinate Vault establishment');
 // Purpose-specific, per-user coordination across server/CLI processes and managed roots.
 // Held only across scope inspection and database establishment/open; never ordinary reads/writes.
 const file=path.join(fs.realpathSync(os.tmpdir()),`mutable-vault-${key}-${process.getuid?.()??'user'}.lock`);
 const fd=fs.openSync(file,fs.constants.O_CREAT|fs.constants.O_RDWR|fs.constants.O_NOFOLLOW,0o600);
 const stat=fs.fstatSync(fd);
 if(!stat.isFile()||stat.nlink!==1||(process.getuid&&stat.uid!==process.getuid())){fs.closeSync(fd);throw Error('Invalid Vault establishment coordinator');}
 try{require('fs-ext').flockSync(fd,'exnb');}catch(e){fs.closeSync(fd);throw Object.assign(Error(key === 'establishment' ? 'Another Vault establishment is in progress; retry' : key.startsWith('managed-') ? 'Managed Cabinet already has a file authority' : 'Cabinet Knowledge identity is already active; a copy requires an explicit identity decision'),{code:e.code});}
 let closed=false;return()=>{if(!closed){closed=true;fs.closeSync(fd);}};
}
