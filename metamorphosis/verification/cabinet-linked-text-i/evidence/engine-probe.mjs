/** Disposable design comparison for Cabinet saved linked-wording. Uses the
 * installed SQLite engine, actual native schema migrations and saved Standoff
 * projector. Candidate SQL and probe-only table are never installed in a user
 * Cabinet or product schema.
 * Glossary: ../../../ontology/glossary.md#concept-cabinet,
 * #term-text-gap (scalar origin within a saved TextBlock),
 * #term-bounded-work, #term-revision.
 */
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, statSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import Database from 'better-sqlite3';
import { projectAdmittedStandoff } from '../../../chrysalis-i/host/saved-standoff.mjs';
import { editionProperties } from '../../../chrysalis-i/media/vocabulary.mjs';
import { PAGE_SCALARS } from '../../../chrysalis-i/application/fragment-postings.mts';
import { cabinetKnowledgeTarget } from '../../../chrysalis-i/media/knowledge-reference.mjs';

const cabinet = '00000000-0000-0000-0000-000000000001';
const foreign = '00000000-0000-0000-0000-000000000002';
const headerLimit = 128;
const normalize = text => text.normalize('NFKC').toLowerCase();
const queries = ['the emperor', 'é', 'fff', 'meter%_', 'ος', 'raw only', 'never appears', 'the emperor', 'emper', 'ffi'];
const uuid = index => '00000000-0000-0000-0001-' + String(index).padStart(12,'0');
const migrations = ['0017-native-standoff-source.sql','0018-native-block-index.sql'];
const baseUrl = new URL('../../../../src/knowledge-sqlite/migrations/mutable/',import.meta.url);

const select = 'SELECT p.document,p.property,p.block,p.startGap,p.endGap,p.targetEntityGuid,h.generation,h.profile,h.path,h.root,h.title,b.scalarLength,b.type ';
const from = 'FROM NativeStandoffProperty p INDEXED BY IX_NativeStandoff_Block_Range LEFT JOIN NativeStandoffSource h ON h.document=p.document LEFT JOIN NativeBlock b ON b.document=p.document AND b.block=p.block ';
const order = ' ORDER BY p.document,p.block,p.startGap,p.endGap,p.property LIMIT ?';
const predicates = {
  first: 'p.isEntityReference=1',
  laterDocs: 'p.isEntityReference=1 AND p.document>?',
  nullRemainder: 'p.isEntityReference=1 AND p.document=? AND p.block IS NULL AND p.startGap IS NULL AND p.endGap IS NULL AND p.property>?',
  nonnullAfterNull: 'p.isEntityReference=1 AND p.document=? AND p.block IS NOT NULL',
  sameDoc: 'p.isEntityReference=1 AND p.document=? AND (p.block,p.startGap,p.endGap,p.property)>(?,?,?,?)',
};

/** Candidate A header reader. Use the physical partial index's native BINARY
 * order, null-first. Resume within the last Document then fill the remaining
 * bounded batch from later Documents; no OFFSET or per-Document request. */
function headerReader(db) {
  const statements = Object.fromEntries(Object.entries(predicates).map(([key,where])=>[key,db.prepare(select+from+'WHERE '+where+order)]));
  let statementsRun=0;
  function read(key,args,limit) {
    if(limit===0)return [];
    statementsRun++;
    return statements[key].all(...args,limit);
  }
  function next(after) {
    if(!after)return read('first',[],headerLimit);
    let rows=[];
    if(after.block===null){
      rows=read('nullRemainder',[after.document,after.property],headerLimit);
      rows.push(...read('nonnullAfterNull',[after.document],headerLimit-rows.length));
    } else rows=read('sameDoc',[after.document,after.block,after.startGap,after.endGap,after.property],headerLimit);
    rows.push(...read('laterDocs',[after.document],headerLimit-rows.length));
    return rows;
  }
  return {next, work:()=>statementsRun};
}

/** The actual migrated NativeTextPage rows contain 512 source scalars per
 * page. Collect only an exact linked interval, clipping at its scalar gaps.
 * Cache decoded pages only for the current physical header page. */
function exactWords(statement,row,pageCache,counters) {
  const chunks=[];
  const first=Math.floor(row.startGap/PAGE_SCALARS);
  const last=Math.floor((row.endGap-1)/PAGE_SCALARS);
  for(let page=first;page<=last;page++){
    const key=JSON.stringify([row.document,row.block,page]);
    let scalars=pageCache.get(key);
    if(!scalars){
      const value=statement.get(row.document,row.block,page)?.text;
      if(value===undefined||!value.isWellFormed())throw Error('Ineligible persisted page');
      scalars=[...value];
      counters.pageReads++;counters.pageBytes+=Buffer.byteLength(value);
      if(pageCache.size===128)pageCache.delete(pageCache.keys().next().value);
      pageCache.set(key,scalars);
    }
    const origin=page*PAGE_SCALARS;
    const from=Math.max(0,row.startGap-origin),to=Math.min(scalars.length,row.endGap-origin);
    chunks.push(scalars.slice(from,to).join(''));
  }
  const wording=chunks.join('');
  assert.equal([...wording].length,row.endGap-row.startGap);
  counters.requestedScalars+=row.endGap-row.startGap;
  counters.maxOriginalUnits=Math.max(counters.maxOriginalUnits,wording.length);
  const normalized=normalize(wording);
  counters.maxNormalizedUnits=Math.max(counters.maxNormalizedUnits,normalized.length);
  return {wording,normalized};
}

/** Make a representative synthetic saved corpus, projecting actual native
 * reference headers through the existing owner algorithm. Stored pages use
 * the actual migrated schema and original per-Property/Segment identities.
 * Non-reference marks stress the physical partial index. */
function fixture(db,referenceCount) {
  const insertHead=db.prepare('INSERT INTO NativeStandoffSource(document,path,generation,title,rangeOmissions,root,revision,profile,wireSchema) VALUES(?,?,?,?,?,?,?,?,?)');
  const insertBlock=db.prepare('INSERT INTO NativeBlock(document,block,type,descriptor,descriptorInput,contextInput,textHash,scalarLength,postingHash) VALUES(?,?,?,?,?,?,?,?,?)');
  const insertPage=db.prepare('INSERT INTO NativeTextPage VALUES(?,?,?,?)');
  const insertMark=db.prepare('INSERT INTO NativeStandoffProperty(document,property,typename,sourceOrder,isEntityReference,targetEntityGuid,actorGuid,block,startGap,endGap,original,fingerprint) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)');
  const insertSearch=db.prepare('INSERT INTO NativeBlockSearch(rowid,text) VALUES(?,?)');
  const oracle=[];
  let unrelated=0, omissions=0;
  const countPerDocument=50;
  const propertyType=editionProperties.entityReference;
  db.transaction(()=>{
    for(let base=0;base<referenceCount;base+=countPerDocument){
      const doc='doc-'+String(base).padStart(8,'0'),block='text',root='root';
      let scalars=[...'raw only outside a linked extent. '];
      const properties=[];
      const make=(id,value,segments,type=propertyType)=>({id,type,value,segments,owner:{kind:'document'}});
      for(let i=base;i<Math.min(referenceCount,base+countPerDocument);i++){
        const local=i-base;
        const word=i===0?'a'.repeat(100001)+'e\u0301 the Emperor':i%17===0?'e\u0301':i%19===0?'ΟΣ':i%23===0?'ＦＦＦ meter%_':i%29===0?'ﬃ content':i%5===0?'the Emperor':'Attested name '+String(i).padStart(6,'0');
        // Force selected short ranges across scalar-page boundaries, with
        // non-BMP and combining/Greek cases. Add varying independent context.
        if(i===1||i===17||i===19||i===23||i===29){
          while(scalars.length%PAGE_SCALARS!==PAGE_SCALARS-1)scalars.push('𐀀');
        }else scalars.push(...' intervening prose ');
        const start=scalars.length;
        scalars.push(...word);
        const end=scalars.length;
        const value=cabinetKnowledgeTarget(i%31===0&&i!==0?foreign:cabinet,'entities',uuid(i%997+1));
        const first={id:'seg-'+local,block,anchor:{kind:'range',start,end}};
        const property='mark-'+String(local).padStart(4,'0');
        let segments=[first];
        if(i%37===0&&i!==0)segments=[first,{...first,id:'other-'+local}];
        if(i%41===0&&i!==0)segments=[{...first,anchor:{kind:'point',at:start}}];
        properties.push(make(property,value,segments));
        if(segments.length===1&&segments[0].anchor.kind==='range'&&value.cabinet===cabinet)
          oracle.push({doc,property,id:value.id,original:word,normalized:normalize(word)});
        else omissions++;
        for(let noise=0;noise<3;noise++){
          properties.push(make('noise-'+local+'-'+noise,'unrelated',[{...first,id:'noise-seg-'+local+'-'+noise}],'probe/unrelated'));
          unrelated++;
        }
      }
      const text=scalars.join('');
      const file={owner:doc,root,blocks:[{id:root,data:{title:doc}},{id:block,data:{text}}],standoff:properties};
      const projected=projectAdmittedStandoff(file,cabinet,new Map([[block,scalars.length]]),true);
      insertHead.run(doc,doc+'.ink','generation-'+doc,doc,projected.rangeOmissions,root,1,1,2);
      const id=insertBlock.run(doc,block,'core/text@1','{}','descriptor','context','text-hash',scalars.length,'posting-hash').lastInsertRowid;
      insertSearch.run(id,text);
      for(let i=0;i<scalars.length;i+=PAGE_SCALARS)insertPage.run(doc,block,i/PAGE_SCALARS,scalars.slice(i,i+PAGE_SCALARS).join(''));
      for(const row of projected.rows)insertMark.run(doc,row.property,row.typename,row.sourceOrder,row.isEntityReference,row.targetEntityGuid,row.actorGuid,row.block,row.startGap,row.endGap,row.original,'fingerprint');
    }
    db.prepare('UPDATE NativeCorpusCoverage SET established=1 WHERE singleton=1').run();
  })();
  return {oracle,unrelated,omissions};
}

const bytes=(db)=>db.pragma('page_count',{simple:true})*db.pragma('page_size',{simple:true});
const match=(value,key,exact)=>exact?value===key:value.includes(key);
const keyFor=(row)=>row.document+'\0'+row.property;

/** Candidate comparison only, no lifetime/network claim. First reads scan
 * actual partial index, and a 1 MiB whole-range LRU approximates the proposed
 * active-demand residency. Each header page has a fresh bounded page cache. */
function traverse(db,query,exact,cache) {
  const started=performance.now();
  const reader=headerReader(db), key=normalize(query);
  const readPage=db.prepare('SELECT text FROM NativeTextPage WHERE document=? AND block=? AND page=?');
  const matches=[];
  const counters={headerRows:0,headerBatches:0,pageReads:0,pageBytes:0,requestedScalars:0,cacheHits:0,cacheMisses:0,evictions:0,maxOriginalUnits:0,maxNormalizedUnits:0,omissions:0,uniqueTargets:0,maxHeaderPageMs:0};
  // Estimate actual detached response shape with grouped counts and at most
  // two original 160-scalar examples per key per window. This is an estimate
  // of JSON body bytes, excluding HTTP and Graph traffic.
  const exampleSegment=db.prepare("SELECT json_extract(original,'$.segments[0].id') AS segment FROM NativeStandoffProperty WHERE document=? AND property=?");
  let windowGroups=new Map(),windowVisited=0,windowBytes=0,maxWindowBytes=0,windows=0;
  const wholeGroups=new Map();
  function addGroup(groups,row,words){
    let group=groups.get(row.targetEntityGuid);
    if(!group){
      group={target:cabinetKnowledgeTarget(cabinet,'entities',row.targetEntityGuid),count:0,examples:[]};
      groups.set(row.targetEntityGuid,group);
    }
    group.count++;
    if(group.examples.length<2){
      let preview='',scalars=0;
      for(const scalar of words.wording){if(scalars++===160)break;preview+=scalar;}
      group.examples.push({extent:{owner:row.document,root:row.root,binding:row.path,generation:row.generation,
        title:row.title,block:row.block,property:row.property,segment:exampleSegment.get(row.document,row.property).segment,
        start:row.startGap,end:row.endGap},wording:preview,clipped:preview.length<words.wording.length});
    }
  }
  function flushWindow() {
    if(!windowVisited)return;
    const body=Buffer.byteLength(JSON.stringify({observation:'x'.repeat(64),groups:[...windowGroups.values()],visited:windowVisited}));
    windowBytes+=body;maxWindowBytes=Math.max(maxWindowBytes,body);windows++;
    windowGroups=new Map();windowVisited=0;
  }
  let after,rows;
  do{
    const pageStart=performance.now();
    rows=reader.next(after);
    if(!rows.length)break;
    counters.headerBatches++;
    const pageCache=new Map();
    for(const row of rows){
      if(windowVisited===2048)flushWindow();
      counters.headerRows++;after=row;
      windowVisited++;
      if(!row.targetEntityGuid||row.block===null||row.startGap===row.endGap||row.profile!==1||row.type!=='core/text@1'||row.endGap>row.scalarLength){
        counters.omissions++;continue;
      }
      const extentKey=keyFor(row)+'\0'+row.generation;
      let words=cache.values.get(extentKey);
      if(words){
        counters.cacheHits++;cache.values.delete(extentKey);cache.values.set(extentKey,words);
      }else{
        counters.cacheMisses++;
        words=exactWords(readPage,row,pageCache,counters);
        const charge=96+2*(extentKey.length+words.wording.length+words.normalized.length);
        if(charge<=cache.limit){
          while(cache.retained+charge>cache.limit){
            const oldest=cache.values.keys().next().value;
            cache.retained-=cache.values.get(oldest).charge;cache.values.delete(oldest);counters.evictions++;
          }
          cache.values.set(extentKey,{...words,charge});cache.retained+=charge;
        }
      }
      if(match(words.normalized,key,exact)){
        matches.push({doc:row.document,property:row.property,id:row.targetEntityGuid});
        if(!windowGroups.has(row.targetEntityGuid)&&windowGroups.size===128) {
          windowVisited--;flushWindow();windowVisited++;
        }
        addGroup(windowGroups,row,words);
        addGroup(wholeGroups,row,words);
      }
    }
    counters.maxHeaderPageMs=Math.max(counters.maxHeaderPageMs,performance.now()-pageStart);
  }while(rows.length===headerLimit);
  flushWindow();
  let finalGroupBytes=0,maxFinalGroupPageBytes=0,groupPages=0,current=[];
  function flushGroups(){
    if(!current.length)return;
    const body=Buffer.byteLength(JSON.stringify({observation:'x'.repeat(64),groups:current}));
    finalGroupBytes+=body;maxFinalGroupPageBytes=Math.max(maxFinalGroupPageBytes,body);groupPages++;
    current=[];
  }
  for(const group of wholeGroups.values()){
    current.push(group);if(current.length===100)flushGroups();
  }
  flushGroups();
  assert.equal([...wholeGroups.values()].reduce((count,group)=>count+group.count,0),matches.length);
  counters.uniqueTargets=new Set(matches.map(row=>row.id)).size;
  return {matches,...counters,windows,windowBytes,maxWindowBytes,finalGroupBytes,maxFinalGroupPageBytes,groupPages,canonicalRankPartitions:Math.ceil(counters.uniqueTargets/100),statements:reader.work(),retainedBytes:cache.retained,elapsedMs:performance.now()-started};
}

function independentIds(matches){return matches.map(row=>row.doc+'\0'+row.property+'\0'+row.id).sort();}
function expectedMatches(oracle,query,exact){return independentIds(oracle.filter(row=>match(row.normalized,normalize(query),exact)));}

/** Candidate B rows are derived from the exact same eligible extents. The
 * temporary probe table includes the full normalized wording and exact
 * BINARY key index. No product schema is altered. */
function buildProjection(db){
  db.exec('CREATE TABLE ProbeLinkedExtent(document TEXT NOT NULL,property TEXT NOT NULL,generation TEXT NOT NULL,target TEXT NOT NULL,wordingKey TEXT NOT NULL,PRIMARY KEY(document,property)) STRICT, WITHOUT ROWID; CREATE INDEX ProbeLinkedExact ON ProbeLinkedExtent(wordingKey,document,property);');
  const insert=db.prepare('INSERT INTO ProbeLinkedExtent VALUES(?,?,?,?,?)');
  const reader=headerReader(db);
  const readPage=db.prepare('SELECT text FROM NativeTextPage WHERE document=? AND block=? AND page=?');
  let after,rows,projected=0;
  const counters={pageReads:0,pageBytes:0,requestedScalars:0,maxOriginalUnits:0,maxNormalizedUnits:0};
  db.transaction(()=>{
    do{
      rows=reader.next(after);
      const pageCache=new Map();
      for(const row of rows){
        after=row;
        if(!row.targetEntityGuid||row.block===null||row.endGap===row.startGap||row.profile!==1||row.type!=='core/text@1'||row.endGap>row.scalarLength)continue;
        insert.run(row.document,row.property,row.generation,row.targetEntityGuid,exactWords(readPage,row,pageCache,counters).normalized);
        projected++;
      }
    }while(rows.length===headerLimit);
  })();
  return {projected,...counters};
}

/** Bound candidate B Contains by projection-key pages before filtering so a
 * rare or absent term cannot silently examine the entire table in one call.
 * Exact is an indexed equality seek. */
function projectionQuery(db,query,exact){
  const started=performance.now(),key=normalize(query),matches=[];
  let batches=0;
  if(exact){
    const statement=db.prepare('SELECT document AS doc,property,target AS id FROM ProbeLinkedExtent WHERE wordingKey=? AND (document,property)>(?,?) ORDER BY document,property LIMIT ?');
    let doc='',property='',rows;
    do{
      rows=statement.all(key,doc,property,headerLimit);batches++;
      matches.push(...rows);
      if(rows.length){doc=rows.at(-1).doc;property=rows.at(-1).property;}
    }while(rows.length===headerLimit);
  }else{
    const statement=db.prepare('SELECT document AS doc,property,target AS id,instr(wordingKey,?)>0 AS matched FROM ProbeLinkedExtent WHERE (document,property)>(?,?) ORDER BY document,property LIMIT ?');
    let doc='',property='',rows;
    do{
      rows=statement.all(key,doc,property,headerLimit);batches++;
      matches.push(...rows.filter(row=>row.matched));
      if(rows.length){doc=rows.at(-1).doc;property=rows.at(-1).property;}
    }while(rows.length===headerLimit);
  }
  return {matches,batches,elapsedMs:performance.now()-started};
}

// Export the original fixture and exact-range oracle for the equivalent-work study.
export { fixture, headerReader, exactWords, normalize, independentIds, expectedMatches, bytes, cabinet, uuid, headerLimit, select, from, order };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
const root=mkdtempSync(join(tmpdir(),'clt-design-probe-'));
const result={sqlite:null,pageScalars:PAGE_SCALARS,headerLimit,workloads:[]};
try{
  for(const count of [2101,25000]){
    const filename=join(root,'probe-'+count+'.db'),db=new Database(filename);
    db.pragma('journal_mode=WAL');db.pragma('synchronous=FULL');db.pragma('foreign_keys=ON');
    try{
      for(const name of migrations)db.exec(readFileSync(new URL(name,baseUrl),'utf8'));
      result.sqlite=db.prepare('SELECT sqlite_version() AS version').get().version;
      const seedStart=performance.now();const {oracle,unrelated,omissions}=fixture(db,count);
      const seedMs=performance.now()-seedStart;
      db.pragma('wal_checkpoint(TRUNCATE)');
      const baselineBytes=bytes(db);
      const cache={values:new Map(),retained:0,limit:1024*1024},scanResults=[];
      for(let index=0;index<queries.length;index++){
        const query=queries[index],exact=index===0||index===1||index===2||index===4;
        const scan=traverse(db,query,exact,cache);
        assert.equal(scan.headerRows,count);assert.equal(scan.omissions,omissions);
        assert.deepEqual(independentIds(scan.matches),expectedMatches(oracle,query,exact));
        const {matches,...stats}=scan;
        scanResults.push({query,exact,matchCount:matches.length,...stats});
      }
      const buildStart=performance.now(),build=buildProjection(db),buildMs=performance.now()-buildStart;
      const buildWalBytes=existsSync(filename+'-wal')?statSync(filename+'-wal').size:0;
      db.pragma('wal_checkpoint(TRUNCATE)');
      const projectionBytes=bytes(db)-baselineBytes;
      const projectionResults=[];
      for(let index=0;index<queries.length;index++){
        const query=queries[index],exact=index===0||index===1||index===2||index===4;
        const p=projectionQuery(db,query,exact);
        assert.deepEqual(independentIds(p.matches),expectedMatches(oracle,query,exact));
        projectionResults.push({query,exact,matchCount:p.matches.length,batches:p.batches,elapsedMs:p.elapsedMs});
      }
      // An affected owner Save may alter wording even with unchanged mark offsets.
      // Measure re-deriving that owner's rows and updating 50 generation tags.
      // This is a probe of extra derivative work, not the native Save protocol.
      const owner='doc-00000000';
      const ownerRows=db.prepare(select+from+'WHERE p.isEntityReference=1 AND p.document=?'+order).all(owner,headerLimit);
      const readPage=db.prepare('SELECT text FROM NativeTextPage WHERE document=? AND block=? AND page=?');
      const original=readPage.get(owner,'text',0).text;
      const scalars=[...original];scalars[40]='b'; // one same-length edit inside the first long extent
      const nativeStart=performance.now();
      db.transaction(()=>{
        db.prepare('UPDATE NativeTextPage SET text=? WHERE document=? AND block=? AND page=0').run(scalars.join(''),owner,'text');
        db.prepare('UPDATE NativeStandoffSource SET generation=? WHERE document=?').run('changed-generation',owner);
      })();
      const nativePageAndHeadMs=performance.now()-nativeStart;
      const nativeWalBytes=existsSync(filename+'-wal')?statSync(filename+'-wal').size:0;
      db.pragma('wal_checkpoint(TRUNCATE)');
      const changedBefore=db.prepare('SELECT total_changes() n').get().n;
      const incrementalStart=performance.now();
      const counters={pageReads:0,pageBytes:0,requestedScalars:0,maxOriginalUnits:0,maxNormalizedUnits:0};
      db.transaction(()=>{
        const update=db.prepare('UPDATE ProbeLinkedExtent SET generation=?,wordingKey=? WHERE document=? AND property=?');
        const pageCache=new Map();
        for(const row of ownerRows){
          if(!row.targetEntityGuid||row.block===null||row.startGap===row.endGap)continue;
          update.run('changed-generation',exactWords(readPage,row,pageCache,counters).normalized,row.document,row.property);
        }
      })();
      const incrementalMs=performance.now()-incrementalStart;
      const incrementalRows=db.prepare('SELECT total_changes() n').get().n-changedBefore;
      const incrementalWalBytes=existsSync(filename+'-wal')?statSync(filename+'-wal').size:0;
      const plans={};
      const args={first:[],laterDocs:['doc-00000000'],nullRemainder:['doc-00000000','mark-0000'],nonnullAfterNull:['doc-00000000'],sameDoc:['doc-00000000','text',1,2,'mark-0000']};
      for(const [name,where] of Object.entries(predicates))
        plans[name]=db.prepare('EXPLAIN QUERY PLAN '+select+from+'WHERE '+where+order).all(...args[name],headerLimit).map(row=>row.detail);
      plans.headCoverage=db.prepare('EXPLAIN QUERY PLAN SELECT document,profile FROM NativeStandoffSource WHERE document>? ORDER BY document LIMIT ?').all('',128).map(row=>row.detail);
      plans.exactProjection=db.prepare('EXPLAIN QUERY PLAN SELECT document,property FROM ProbeLinkedExtent WHERE wordingKey=? AND (document,property)>(?,?) ORDER BY document,property LIMIT ?').all('the emperor','','',headerLimit).map(row=>row.detail);
      plans.sparseUnboundedContains=db.prepare('EXPLAIN QUERY PLAN SELECT document,property FROM ProbeLinkedExtent WHERE instr(wordingKey,?)>0 LIMIT ?').all('never appears',headerLimit).map(row=>row.detail);
      plans.boundedContains=db.prepare('EXPLAIN QUERY PLAN SELECT document,property,instr(wordingKey,?)>0 FROM ProbeLinkedExtent WHERE (document,property)>(?,?) ORDER BY document,property LIMIT ?').all('never appears','','',headerLimit).map(row=>row.detail);
      const rawFts=db.prepare("SELECT count(*) AS n FROM NativeBlockSearch WHERE NativeBlockSearch MATCH ?").get('"raw only"').n;
      const rawFtsSubstring=db.prepare("SELECT count(*) AS n FROM NativeBlockSearch WHERE NativeBlockSearch MATCH ?").get('"emper"').n;
      result.workloads.push({referenceCount:count,unrelated,omissions,seedMs,baselineBytes,scanResults,build,buildMs,buildWalBytes,projectionBytes,projectionResults,incremental:{nativePageAndHeadMs,nativeWalBytes,incrementalMs,incrementalRows,incrementalWalBytes,...counters},rawFts,rawFtsSubstring,plans});
    }finally{db.close();}
  }
  console.log(JSON.stringify(result,null,2));
}finally{
  // Only this probe-owned disposable directory is removed.
  rmSync(root,{recursive:true,force:true});
}
}
