/** Seed only a newly allocated disposable Cabinet, using the accepted Scry II
 * browser fixture's actual Knowledge owner, imported alias and native Resolver.
 * Glossary: ../../../../../ontology/glossary.md#concept-cabinet (local store);
 * #term-binding (native stored filename); #concept-entity (canonical record).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import Database from 'better-sqlite3';
import { createResolver } from '../../../../../chrysalis-i/application/index.mjs';
import { mediaServices } from '../../../../../chrysalis-i/media/convert.mjs';
import { localFolder } from '../../../../../chrysalis-i/host/folder.mjs';
import { createLocalIdentity } from '../../../../../chrysalis-i/host/local-identity.mjs';
import { openCabinetKnowledge } from '../../../../../chrysalis-i/host/cabinet-knowledge.mjs';
import { editionProperties } from '../../../../../chrysalis-i/media/vocabulary.mjs';

export const filename='Inline-Scry.ink';
export const prose='The works of Florentine painter are remarkable. The second Florentine painter is recorded. Leonardo da Vinci visited Florence. A note credits the Amber Lantern. A leaf names the Violet Compass. The later note recalls Violet Compass. A margin mentions Silver Sextant. A letter mentions the archivist. Café and Zoë. End  ';

/** Create real qualified records and the native stored Document. The direct
 * alias insertion is confined to pre-browser fixture establishment, as in
 * Scry II. All interaction reads and writes use admitted services. */
export async function seedDisposableCabinet(scratch) {
  const cabinet=join(scratch,'Cabinet');
  await mkdir(join(cabinet,'.mutable'),{recursive:true});
  // Seed a declared Profile using the real local identity owner in this
  // disposable settings directory. The browser's fresh connection will
  // receive its own actual host-issued participation on identity-read.
  const identity=await createLocalIdentity(await localFolder(join(scratch,'settings')));
  const profile=await identity.request({op:'identity-create',name:'Inline Scry II disposable',actorName:'Disposable specimen author'});
  const selected=await identity.request({op:'identity-select',profileId:profile.profiles[0].id});
  const actor=selected.profiles.find(row=>row.id===selected.profileId).actor;
  identity.close();
  const graph=openCabinetKnowledge(cabinet);
  const grant={actor,check(){},checkOrigin(){}};
  const make=(name,type,description)=>graph.write({
    id:randomUUID(),operationId:randomUUID(),expected:null,fields:{name,type,description}
  },()=>{},grant).record;
  let painter,archivist;
  try{
    painter=make('Leonardo da Vinci','Person','Florentine painter and inventor');
    archivist=make('Leonardo da Vinci','Person','Milanese archivist and witness');
    for(let index=1;index<=10;index++)
      make('Leonardo folio '+String(index).padStart(2,'0'),'Manuscript','Disposable Cabinet paging example');
    graph.deliverAudit();
  }finally{graph.close();}
  const db=new Database(join(cabinet,'.mutable','mutable.db'));
  try{
    const insert=db.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES (?,?,?,?,?)');
    insert.run(randomUUID(),painter.id,'Florentine painter','florentine painter','imported');
    insert.run(randomUUID(),archivist.id,'the archivist','the archivist','imported');
  }finally{db.close();}
  const repository=createResolver({...mediaServices(),storage:await localFolder(cabinet)});
  const edition=await repository.create(filename,{text:prose});
  const first=edition.first;
  const target=edition.editor(first);
  // Seed containing and unaffected formatting through actual semantic owner.
  const containingEnd=target.scalarAt(prose.indexOf(' are remarkable')+4);
  const format=edition.semantics.dispatch({kind:'createProperty',owner:{kind:'block',block:first.id},
    type:editionProperties.bold,value:true,segments:[{block:first.id,anchor:{kind:'range',start:4,end:containingEnd}}]},edition.revision);
  const last=prose.indexOf('archivist');
  const unrelated=edition.semantics.dispatch({kind:'createProperty',owner:{kind:'block',block:first.id},
    type:editionProperties.italics,value:true,segments:[{block:first.id,anchor:{kind:'range',start:target.scalarAt(last),end:target.scalarAt(last+9)}}]},edition.revision);
  await edition.save();
  const fixture={cabinet,filename,owner:edition.owner,block:first.id,painter,archivist,
    seedEntityWrites:12,declaredActor:actor,seedNativeProperties:[format.property,unrelated.property]};
  edition.close();
  await writeFile(join(scratch,'fixture.json'),JSON.stringify(fixture,null,2));
  return fixture;
}
