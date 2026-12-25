/** Private Folio operations for one Desktop. An explicit selected file can
 * produce one isolated, revocable preview. Publication uses the existing
 * staged dependency journal and conditional native installation.
 * Glossary. [Adoption](../../ontology/glossary.md#concept-adoption) installs
 * a checked candidate. A [Cabinet](../../ontology/glossary.md#concept-cabinet)
 * retains the original and figures beside its native file. */
import { fork } from 'node:child_process';
import path from 'node:path';
import { digest, readCheckedLocalSource, relativeMediaName } from './cabinet-files.mjs';
import { publishAdoptedImage, requireVerifiedBinding } from './cabinet-adoption.mjs';
import { composePublication } from './folio-document.mjs';
import { encodeFolioAsset, verifyFolioMedia } from './folio-source.mjs';
import { pdfLimit } from '../extensions/folio-profile.mjs';
import { parseFile } from '../application/profile.mts';
import { admitDocumentImage } from '../application/document.mts';

/** Give one import a killable native parser process. A late worker response
 * cannot install files. The provisional 120 second limit bounds wall time,
 * not the complexity or resident memory of every possible PDF. */
function extractPublication(bytes,signal) {
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted();
    const child = fork(new URL('./folio-extract.mjs',import.meta.url),[],{
      // Keep Desktop settings, launch credentials and optional parser
      // configuration out of the worker environment.
      env:{},serialization:'advanced',stdio:['ignore','ignore','inherit','ipc'],
    });
    const stop = ()=>child.kill('SIGKILL');
    signal.addEventListener('abort',stop,{once:true});
    child.once('error',reject);
    child.once('exit',()=>{
      signal.removeEventListener('abort',stop);
      reject(Error(signal.aborted ? 'PDF import cancelled or timed out.' : 'PDF parser stopped before completion.'));
    });
    child.once('message',result=>{
      stop();
      if (result.error) reject(Error(result.error));
      else resolve(result);
    });
    child.send(bytes);
  });
}

/** Keep only this Cabinet activation's candidate. A random requester ticket
 * distinguishes cancellation of a pending parse from a later selection.
 * The published result stays queryable until the caller resolves delivery. */
export function createFolioImport(registry, installNativeSource) {
  let job;
  function retire(root,ticket) {
    if (!job || job.root !== root || (ticket && job.ticket !== ticket)) return;
    job.controller.abort();
    job = undefined;
  }
  async function prepare(root,body,grant,current) {
    if (job) throw Error('Finish or discard the current PDF import first.');
    if (grant?.kind !== 'external' || typeof body.ticket !== 'string' || !body.ticket)
      throw Error('Select a local PDF first.');
    const active = job = {root,ticket:body.ticket,controller:new AbortController()};
    const signal = AbortSignal.any([active.controller.signal,AbortSignal.timeout(120000)]);
    try {
      const pdf = await readCheckedLocalSource(grant.location,{maxBytes:pdfLimit});
      current();
      verifyFolioMedia(pdf.bytes,'application/pdf');
      const result = await extractPublication(pdf.bytes,signal);
      signal.throwIfAborted();
      current();
      const {file,assets} = composePublication(pdf.bytes,result.pages);
      const native = parseFile(JSON.stringify(file),'document',{rejectSignedZero:true});
      admitDocumentImage(registry,native,true).runtime.dispose();
      signal.throwIfAborted();
      Object.assign(active,{file:native,assets});
      return {file:native,warnings:result.warnings};
    } catch(error) {
      if (job === active) retire(root,body.ticket);
      throw error;
    }
  }

  /** Verify uncertain delivery using the exact same destination and bytes.
   * The journal verifies dependency installation. Keep ambiguous attempts
   * locked to that key until the result is resolved or the user closes. */
  async function publish(active,key,current) {
    relativeMediaName(key);
    if (!/\.ink$/i.test(key)) throw Error('Choose a native .ink filename.');
    if (active.writing) throw Error('Publication in progress. Check again.');
    if (active.key && active.key !== key) throw Error('Resolve the previous destination first.');
    const {root,file,assets} = active;
    const bytes = JSON.stringify(file);
    const token = digest(bytes);
    function admit() {
      current();
      if (active !== job) throw Error('Publication withdrawn');
    }
    active.writing = true;
    try {
      await requireVerifiedBinding(root.folder,key);
      await root.folder.resolve(key,true);
      const existing = await root.disk.read(key);
      admit();
      if (active.key && existing?.token === token) {
        for (const asset of assets.values()) {
          const location = await root.folder.resolve(path.posix.join(path.posix.dirname(key),asset.path));
          if ((await readCheckedLocalSource(location)).token !== asset.domain)
            throw Error('Publication needs inspection. A dependency changed.');
        }
        admit();
        return {key,token};
      }
      if (existing) throw Error('Destination already exists. Choose an unused name.');
      const dependencies = [...assets.values()].map(asset=>({
        key:relativeMediaName(path.posix.join(path.posix.dirname(key),asset.path)),bytes:asset.bytes,
      }));
      active.key = key;
      const receipt = await installNativeSource(root,key,file,bytes,async prepare=>{
        await publishAdoptedImage(root.folder,key,bytes,dependencies,()=>
          root.disk.replace(key,null,bytes,admit,prepare));
        return {token};
      });
      return {key,token,index:receipt.standoffIndex?.status};
    } catch(error) {
      // Only confirmed absence unlocks the destination. A failed read
      // cannot authorise a second publication of this same owner.
      if (active.key) {
        try {
          if (!(await root.disk.read(key))) active.key = undefined;
        } catch { /* leave the uncertain key pinned */ }
      }
      if (active.key) throw Object.assign(Error('Save needs verification. '+error.message),{code:'uncertain'});
      throw error;
    } finally { active.writing = false; }
  }
  async function dispatch(root,body,grant,current) {
    current();
    if (body.op === 'folio-import') return prepare(root,body,grant,current);
    if (!job || job.root !== root || job.ticket !== body.ticket) throw Error('Folio preview expired.');
    if (body.op === 'folio-cancel') {
      if (job.writing) throw Error('Wait for publication to finish.');
      retire(root,body.ticket);
      return true;
    }
    if (!job.file) throw Error('PDF import not ready.');
    if (body.op === 'folio-publish') return publish(job,body.key,current);
    if (body.op !== 'folio-preview') throw Error('Unsupported Folio request.');
    const asset = job.assets.get(body.asset);
    if (!asset) throw Error('Missing preview asset');
    return encodeFolioAsset(asset.bytes,asset.mime);
  }
  return {dispatch,retire};
}
