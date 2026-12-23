/** Seed a fresh disposable Cabinet for the approved CLT-I-001 authorial play.
 * No existing user directory is opened. Run from this review checkout.
 * Glossary: [Cabinet](../../ontology/glossary.md#concept-cabinet),
 * [Text gap](../../ontology/glossary.md#term-text-gap) — scalar gap in the authored TextBlock.
 */
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { openCabinetKnowledge } from '../../chrysalis-i/host/cabinet-knowledge.mjs';
import { createLocalIdentity } from '../../chrysalis-i/host/local-identity.mjs';
import { localFolder } from '../../chrysalis-i/host/folder.mjs';
import { createResolver } from '../../chrysalis-i/application/index.mjs';
import { mediaServices } from '../../chrysalis-i/media/convert.mjs';
import { editionProperties } from '../../chrysalis-i/media/vocabulary.mjs';

const scratch=await mkdtemp(join(tmpdir(),'cabinet-linked-authorial-'));
const folder=join(scratch,'Cabinet'),settings=join(scratch,'Settings');
await mkdir(join(folder,'.mutable'),{recursive:true});
const identity=await createLocalIdentity(await localFolder(settings));
const profile=await identity.request({op:'identity-create',name:'Authorial Play',actorName:'Authorial Play'});
const {participation}=await identity.request({op:'identity-select',profileId:profile.profiles[0].id});
const actor=identity.captureWrite(participation,participation).actor;
const graph=openCabinetKnowledge(folder);
const grant={actor,check(){},checkOrigin(){}};
function entity(name,description){return graph.write({id:randomUUID(),operationId:randomUUID(),expected:null,fields:{name,type:'Person',description}},()=>{},grant).record.target;}
const augustus=entity('Augustus','Roman emperor; two separately authored saved linked occurrences.');
const napoleon=entity('Napoleon','French emperor; one independently authored saved linked occurrence.');
graph.deliverAudit();graph.close();identity.close();
const repository=createResolver({...mediaServices(),storage:await localFolder(folder)});
async function create(name,text,target,occurrences){
  const document=await repository.create(name,{text});
  let seek=0;
  for(let index=0;index<occurrences;index++){
    const startUnit=text.indexOf('the Emperor',seek);
    const start=[...text.slice(0,startUnit)].length;
    document.semantics.dispatch({kind:'createProperty',owner:{kind:'document'},type:editionProperties.entityReference,value:target,
      segments:[{block:document.first.id,anchor:{kind:'range',start,end:start+11}}]},document.revision);
    seek=startUnit+11;
  }
  await document.save();document.close();
}
await create('Augustus.ink','In the annals, the Emperor addressed Rome. Later the Emperor returned. A raw quotation says the Emperor.',augustus,2);
await create('Napoleon.ink','The letter records that the Emperor crossed the Alps.',napoleon,1);
await create('Inquiry.ink','An inquiry\n\nThe historian described the ruler. The witness later called him the general. Compare the saved attestations.',undefined,0);
await writeFile(join(scratch,'specimen.json'),JSON.stringify({folder,settings,augustus,napoleon,executable:process.env.CLT_EXECUTABLE??null},null,2));
console.log(JSON.stringify({scratch,folder,settings}));
