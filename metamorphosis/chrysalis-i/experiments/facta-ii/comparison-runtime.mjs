/** The comparison runner may load the preserved first-spike executable from
 * its separate checkout. Only newly generated fixtures reach those owners.
 * The interactive Economy specimen never imports this module.
 * Glossary: ../../../ontology/glossary.md#term-qualification.
 */
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const profile=process.env.FACTA_PROFILE??'combined';
const oldRoot=process.env.FACTA_BASELINE_WORKTREE;
let base;
if(profile==='baseline'){
  if(!oldRoot)throw Error('Supply the preserved first-spike comparison checkout');
  const checkout=execFileSync('git',['-C',oldRoot,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  if(checkout!=='801795979af1ab6076f57a4608ce218ed3b5b385')throw Error('First-spike comparison checkout differs');
  const diff=execFileSync('git',['-C',oldRoot,'diff','59595e60ba8514f74d6eed58fa1ac3a137c13931','--','metamorphosis/chrysalis-i/experiments/facta-ii'],{encoding:'utf8'});
  if(diff)throw Error('Prior tested executable files differ');
  base=pathToFileURL(resolve(oldRoot,'metamorphosis/chrysalis-i/experiments/facta-ii')+'/');
}else base=new URL('./',import.meta.url);
export const comparisonProfile=profile;
export const comparisonStore=await import(new URL('store.mjs',base));
export const comparisonNative=await import(new URL('native.mjs',base));
export const comparisonQuery=await import(new URL('query.mjs',base));
export const comparisonGateway=await import(new URL('gateway.mjs',base));
