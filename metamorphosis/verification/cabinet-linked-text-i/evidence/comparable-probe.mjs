/** Design-only comparison. Uses the preliminary fixture and the actual saved
 * header projector and canonical rank SQL. All SQL changes are confined to
 * disposable SQLite files. No user Cabinet, host adapter or product schema is
 * modified. Timings are local stages, without IPC, browser or scheduler delay.
 * Glossary: ../../../ontology/glossary.md#term-text-gap (scalar gap from Block start),
 * #term-bounded-work (including entries examined before LIMIT), #term-revision.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir, cpus, totalmem, release } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { migrate } from '../../../../src/knowledge-sqlite/schema.mjs';
import { canonicalEntityPage } from '../../../../src/knowledge-sqlite/cardex-query.mjs';
import { fixture, headerReader, exactWords, normalize, independentIds, expectedMatches, bytes, uuid, headerLimit, select, from, order } from './engine-probe.mjs';

const readPages = db => db.prepare('SELECT text FROM NativeTextPage WHERE document=? AND block=? AND page=?');
const counters = () => ({pageReads:0,pageBytes:0,requestedScalars:0,maxOriginalUnits:0,maxNormalizedUnits:0});
const eligible = row => row.targetEntityGuid && row.profile===1 && row.type==='core/text@1' && row.block!==null && row.startGap<row.endGap && row.endGap<=row.scalarLength;
const match = (wording,key,exact) => exact ? wording===key : wording.includes(key);
const size = value => Buffer.byteLength(JSON.stringify(value));
const elapsed = start => performance.now()-start;
// Optional separate memory-sampling run, because collecting whole-process
// heap values inside every physical page alters the latency measurement.
const sampleHeap = process.env.CLT_HEAP_SAMPLES==='1';
function heapObservation() {
  const start=sampleHeap?process.memoryUsage().heapUsed:0;
  let max=start;
  let samples=0;
  return {
    sample(){if(sampleHeap){max=Math.max(max,process.memoryUsage().heapUsed);samples++;}},
    finish(){
      if(!sampleHeap)return undefined;
      const end=process.memoryUsage().heapUsed;
      return {startHeapBytes:start,maxSampledHeapBytes:Math.max(max,end),endHeapBytes:end,samples:samples+2};
    },
  };
}
const queries = [
  ['the emperor',true],['é',true],['fff',true],['never appears',true],
  ['the emperor',false],['emper',false],['raw only',false],['meter%_',false],['ffi',false],['ος',true],['a',false],
];

/** Traverse exactly one finite physical index, without retaining wordings
 * between queries. Only the oracle's matched addresses survive this stage. */
function direct(db, query, exact) {
  const start=performance.now(), reader=headerReader(db), read=readPages(db), work=counters();
  const matches=[],key=normalize(query), heap=heapObservation();
  let after, rows, visited=0, omissions=0, maxBatchMs=0, batches=0;
  do {
    const batchStart=performance.now();
    rows=reader.next(after); batches++;
    const pages=new Map();
    for(const row of rows) {
      after=row; visited++;
      if(!eligible(row)){omissions++;continue;}
      if(match(exactWords(read,row,pages,work).normalized,key,exact))
        matches.push({doc:row.document,property:row.property,id:row.targetEntityGuid});
    }
    maxBatchMs=Math.max(maxBatchMs,elapsed(batchStart));
    heap.sample();
  } while(rows.length===headerLimit);
  return {matches, visited, omissions, batches, maxBatchMs, ...work, ms:elapsed(start),heap:heap.finish()};
}

/** Materialise the narrower proposed variant. Head columns record the complete
 * derivative profile and omissions; each Property row holds only the key.
 * Parent head and Property supply generation, target and provenance. */
function createProjection(db) {
  db.exec(`ALTER TABLE NativeStandoffSource ADD COLUMN linkedProfile INTEGER;
    ALTER TABLE NativeStandoffSource ADD COLUMN linkedOmissions INTEGER;
    CREATE TABLE ProbeLinkedExtent(document TEXT NOT NULL, property TEXT NOT NULL,
      wordingKey TEXT NOT NULL, PRIMARY KEY(document,property),
      FOREIGN KEY(document,property) REFERENCES NativeStandoffProperty(document,property) ON DELETE CASCADE) STRICT, WITHOUT ROWID;
    CREATE INDEX ProbeLinkedExact ON ProbeLinkedExtent(wordingKey,document,property)`);
}

/** Rebuild one owner's exact key rows and coverage in the caller's transaction.
 * The original interval is assembled before NFKC and case conversion. The
 * synthetic fixture has 50 references per owner, including one long extent. */
function publishOwner(db, owner, differential=false) {
  const read=readPages(db), work=counters(), start=performance.now();
  const rows=db.prepare(select+from+'WHERE p.isEntityReference=1 AND p.document=? ORDER BY p.document,p.block,p.startGap,p.endGap,p.property').all(owner);
  const pages=new Map(), put=db.prepare('INSERT INTO ProbeLinkedExtent VALUES(?,?,?)');
  const previous=new Map(differential ? db.prepare('SELECT property,wordingKey FROM ProbeLinkedExtent WHERE document=?').all(owner).map(row=>[row.property,row.wordingKey]) : []);
  let removed=differential?0:db.prepare('DELETE FROM ProbeLinkedExtent WHERE document=?').run(owner).changes;
  const change=db.prepare('UPDATE ProbeLinkedExtent SET wordingKey=? WHERE document=? AND property=?');
  const remove=db.prepare('DELETE FROM ProbeLinkedExtent WHERE document=? AND property=?');
  let inserted=0, updated=0, unchanged=0, omitted=0;
  for(const row of rows) {
    if(!eligible(row)){omitted++;continue;}
    const key=exactWords(read,row,pages,work).normalized;
    if(previous.has(row.property)){
      if(previous.get(row.property)===key)unchanged++;
      else {change.run(key,owner,row.property);updated++;}
      previous.delete(row.property);
    }else{put.run(owner,row.property,key);inserted++;}
  }
  for(const property of previous.keys())removed+=remove.run(owner,property).changes;
  db.prepare('UPDATE NativeStandoffSource SET linkedProfile=1,linkedOmissions=? WHERE document=?').run(omitted,owner);
  return {removed,inserted,updated,unchanged,omitted,...work,ms:elapsed(start)};
}

/** Return candidate addresses in bounded keyset batches. Exact visits equality
 * members. Contains evaluates every physical candidate row before advancing;
 * no LIMIT-after-filter scan. An owner known pending is withheld on admission. */
function projected(db, query, exact, pending = new Set(), afterBatch = () => {}) {
  const start=performance.now(), matches=[], key=normalize(query),heap=heapObservation();
  const joinSql=' FROM ProbeLinkedExtent x JOIN NativeStandoffProperty p ON p.document=x.document AND p.property=x.property JOIN NativeStandoffSource h ON h.document=x.document ';
  const selected='SELECT x.document AS doc,x.property,p.targetEntityGuid AS id,h.generation,h.linkedProfile';
  const sql=exact ? selected+joinSql+'WHERE x.wordingKey=? AND (x.document,x.property)>(?,?) ORDER BY x.document,x.property LIMIT ?'
    : selected+',instr(x.wordingKey,?)>0 AS matched'+joinSql+'WHERE (x.document,x.property)>(?,?) ORDER BY x.document,x.property LIMIT ?';
  const statement=db.prepare(sql);
  let owner='', property='', rows, visited=0, batches=0, maxBatchMs=0;
  do {
    const batchStart=performance.now();
    rows=statement.all(key,owner,property,headerLimit); batches++; visited+=rows.length;
    for(const row of rows) {
      if(row.linkedProfile!==1 || pending.has(row.doc) || (!exact && !row.matched))continue;
      matches.push({doc:row.doc,property:row.property,id:row.id});
    }
    if(rows.length) {owner=rows.at(-1).doc;property=rows.at(-1).property;}
    maxBatchMs=Math.max(maxBatchMs,elapsed(batchStart));
    heap.sample();
    afterBatch({batches,visited});
  } while(rows.length===headerLimit);
  return {matches,visited,batches,maxBatchMs,ms:elapsed(start),heap:heap.finish(),plan:db.prepare('EXPLAIN QUERY PLAN '+sql).all(key,'','',headerLimit).map(row=>row.detail)};
}

/** Bound coverage enumeration separately from matching. This design probe
 * scans actual head rows once and models the owner's known pending set. */
function coverage(db,pending=new Set()) {
  const start=performance.now(), statement=db.prepare('SELECT document,linkedProfile,linkedOmissions FROM NativeStandoffSource WHERE document>? ORDER BY document LIMIT ?');
  let after='', rows, heads=0, omissions=0, unavailable=0;
  do {
    rows=statement.all(after,headerLimit);
    for(const row of rows) {after=row.document;heads++; if(row.linkedProfile!==1||pending.has(row.document))unavailable++; else omissions+=row.linkedOmissions;}
  } while(rows.length===headerLimit);
  return {heads,omissions,unavailable,complete:omissions===0&&unavailable===0,ms:elapsed(start)};
}

/** Shared result stage: group observed occurrence addresses, then use actual
 * canonical rank-only queries in 100-key partitions and visible 20 summaries.
 * A local sort models global merge (production uses cooperative merge). Read
 * at most two actual 160-scalar examples for each visible active Entity.
 * Matched occurrence addresses reside only in the disposable oracle arrays. */
function assemble(db,matches,sort='name',direction='asc') {
  const start=performance.now(),groups=new Map(),heap=heapObservation();
  for(const row of matches){
    let group=groups.get(row.id);
    if(!group){group={count:0,examples:[]};groups.set(row.id,group);}
    group.count++;
    if(group.examples.length<2)group.examples.push(row);
  }
  heap.sample();
  const groupingMs=elapsed(start),rankStart=performance.now(),ranks=[];
  const ids=[...groups.keys()], request={term:'',field:'name',match:'contains',sort,direction,connection:'probe',limit:100,rankOnly:true};
  let consistency,unresolved=0,partitions=0,rankBytes=0;
  for(let i=0;i<ids.length||i===0;i+=100){
    const page=canonicalEntityPage(db,{...request,members:ids.slice(i,i+100),consistency});
    consistency=page.consistency;unresolved+=page.unresolved;partitions++;ranks.push(...page.ranks);rankBytes+=size(page);heap.sample();
  }
  const sqlRankMs=elapsed(rankStart),mergeStart=performance.now(),sign=direction==='asc'?1:-1;
  const compare=(a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b));
  ranks.sort((a,b)=>{
    if(sort==='created' && (a.addedUtc==null)!==(b.addedUtc==null))return a.addedUtc==null?1:-1;
    return sign*compare(sort==='created'?a.addedUtc??'':a.nameKey,sort==='created'?b.addedUtc??'':b.nameKey)||compare(a.id,b.id);
  });
  const mergeMs=elapsed(mergeStart),summaryStart=performance.now(),visible=ranks.slice(0,20).map(r=>r.id);
  const page=canonicalEntityPage(db,{...request,rankOnly:false,limit:20,members:visible,consistency});
  assert.deepEqual(page.rows.map(r=>r.id),visible);
  const summaryMs=elapsed(summaryStart),exampleStart=performance.now(),read=readPages(db),work=counters();
  const exampleRow=db.prepare(select+from+'WHERE p.isEntityReference=1 AND p.document=? AND p.property=?');
  const segment=db.prepare("SELECT json_extract(original,'$.segments[0].id') AS segment FROM NativeStandoffProperty WHERE document=? AND property=?");
  const examples=[];
  for(const id of visible){
    for(const address of groups.get(id).examples){
      const row=exampleRow.get(address.doc,address.property);
      const preview=exactWords(read,{...row,endGap:Math.min(row.endGap,row.startGap+160)},new Map(),work).wording;
      examples.push({id,owner:row.document,path:row.path,generation:row.generation,root:row.root,block:row.block,property:row.property,segment:segment.get(row.document,row.property).segment,start:row.startGap,end:row.endGap,wording:preview,clipped:row.endGap-row.startGap>160});
    }
  }
  heap.sample();
  const activeOccurrences=ranks.reduce((sum,rank)=>sum+groups.get(rank.id).count,0);
  const output={activeOccurrences,entities:ranks.length,unresolved,ordered:ranks.map(r=>r.id),visible:page.rows,examples};
  return {output,groupingMs,sqlRankMs,mergeMs,summaryMs,exampleMs:elapsed(exampleStart),partitions,rankBytes,visibleBytes:size({rows:page.rows,examples}),groupAddressBytes:size([...groups]),rankStateBytes:size(ranks),oracleAddressBytes:size(matches),examplePageReads:work.pageReads,examplePageBytes:work.pageBytes,totalMs:elapsed(start),heap:heap.finish()};
}

/** Seed a canonical Graph independently of native authored reference identity.
 * Some targets are deleted or missing, and dates include unknown values. */
function seedGraph(db) {
  const insert=db.prepare('INSERT INTO Entity(guid,name,nameKey,typename,createdUtc,deletedUtc) VALUES(?,?,?,?,?,?)');
  db.transaction(()=>{
    for(let i=1;i<=10997;i++){
      if(i%101===0)continue;
      const name=(i%2?'𐀀':'É')+' Entity '+String(11000-i).padStart(5,'0');
      insert.run(uuid(i),name,normalize(name),'Person',i%17===0?null:`2026-01-${String(i%28+1).padStart(2,'0')}T00:00:00.000Z`,i%97===0?'2026-02-01T00:00:00.000Z':null);
    }
  })();
}

const root=mkdtempSync(join(tmpdir(),'clt-comparable-'));
const evidence={sampleHeap,environment:{node:process.version,arch:process.arch,os:release(),cpu:cpus()[0].model,memoryBytes:totalmem()},workloads:[]};
try {
  for(const count of [2101,25000]){
    const filename=join(root,`${count}.db`),db=new Database(filename);
    try {
      db.pragma('journal_mode=WAL');db.pragma('synchronous=FULL');migrate(db,'mutable',{fresh:true});
      const {oracle,omissions}=fixture(db,count);seedGraph(db);
      // SQLite literal predicate must agree with whole-string JS matching even
      // after an embedded source NUL, and with normalized Unicode contents.
      const compareLiteral=db.prepare('SELECT instr(?,?)>0 AS contains, ? = ? COLLATE BINARY AS exact');
      for(const [word,query] of [['a\0b','b'],['a\0b','ab'],['e\u0301','é'],['ΟΣ','ος'],['𐀀','𐀀']]){
        const x=normalize(word),y=normalize(query),actual=compareLiteral.get(x,y,x,y);
        assert.equal(Boolean(actual.contains),x.includes(y));
        assert.equal(Boolean(actual.exact),x===y);
      }
      const sourceOracle=new Map(oracle.map(row=>[`${row.doc}\0${row.property}`,row]));
      db.pragma('wal_checkpoint(TRUNCATE)');const baselineBytes=bytes(db);
      const owners=db.prepare('SELECT document FROM NativeStandoffSource ORDER BY document').all().map(row=>row.document);
      const buildStart=performance.now();createProjection(db);
      const build=owners.map(owner=>db.transaction(()=>publishOwner(db,owner))());
      const buildMs=elapsed(buildStart),buildWalBytes=statSync(filename+'-wal').size;
      db.pragma('wal_checkpoint(TRUNCATE)');const addedBytes=bytes(db)-baselineBytes;
      const storage=db.prepare("SELECT name,sum(pgsize) AS bytes FROM dbstat WHERE name IN ('ProbeLinkedExtent','ProbeLinkedExact') GROUP BY name").all();
      const cov=coverage(db);assert.equal(cov.omissions,omissions);
      const results=[];
      for(const [query,exact] of queries){
        const expected=expectedMatches(oracle,query,exact);
        const scan=direct(db,query,exact), projection=projected(db,query,exact);
        assert.deepEqual(independentIds(scan.matches),expected);assert.deepEqual(independentIds(projection.matches),expected);
        const a=assemble(db,scan.matches), b=assemble(db,projection.matches);
        assert.deepEqual(a.output,b.output);
        for(const example of a.output.examples){
          const authored=sourceOracle.get(`${example.owner}\0${example.property}`);
          assert.equal(example.wording,[...authored.original].slice(0,160).join(''));
          assert.equal(example.end-example.start,[...authored.original].length);
          assert.equal(example.generation,'generation-'+example.owner);
          assert.equal(example.segment,'seg-'+Number(example.property.slice(5)));
          assert.equal(example.path,example.owner+'.ink');
        }
        const repeated=projected(db,query,exact);
        const repeatDirect=direct(db,query,exact);
        assert.deepEqual(independentIds(repeatDirect.matches),expected);
        const {matches:discardA,...scanStats}=scan,{matches:discardB,...projectionStats}=projection;
        const {output,...aStages}=a,{output:ignore,...bStages}=b;
        results.push({query,exact,matched:expected.length,distinctTargets:new Set(scan.matches.map(row=>row.id)).size,activeOccurrences:output.activeOccurrences,entities:output.entities,unresolved:output.unresolved,oracleDifferences:0,scan:scanStats,projection:projectionStats,repeatProjectionMs:repeated.ms,repeatDirectMs:repeatDirect.ms,scanStages:aStages,projectionStages:bStages});
      }
      // The synchronous probe deliberately aborts at a physical boundary.
      // The proposed host yields between those boundaries; no browser timing
      // or asynchronous request cancellation is claimed by this control.
      let cancelledVisited=0;
      assert.throws(()=>projected(db,'a',false,new Set(),({batches,visited})=>{
        if(batches===2){cancelledVisited=visited;throw Error('cancelled');}
      }),/cancelled/);
      assert.equal(cancelledVisited,2*headerLimit);
      const high=projected(db,'a',false).matches;
      for(const sort of ['name','created'])for(const direction of ['asc','desc']){
        const a=assemble(db,high,sort,direction);const b=assemble(db,direct(db,'a',false).matches,sort,direction);assert.deepEqual(a.output,b.output);
        // Verification-only unpartitioned SQL ordering oracle. Production
        // requests continue using the established 100-key physical limit.
        const members=[...new Set(high.map(row=>row.id))];
        const all=canonicalEntityPage(db,{term:'',field:'name',match:'contains',sort,direction,connection:'probe',limit:members.length,members});
        assert.deepEqual(a.output.ordered,all.rows.map(row=>row.id));
      }
      // Simulate the owner admission fence with a known newer pending Save.
      // This is a decision-table probe, not the actual host Save or retry.
      const rankRequest={term:'',field:'name',match:'contains',sort:'name',direction:'asc',connection:'probe',limit:100,rankOnly:true,members:[uuid(1)]};
      const previousRank=canonicalEntityPage(db,rankRequest);
      db.prepare('UPDATE Entity SET name=?,nameKey=? WHERE guid=?').run('Changed name','changed name',uuid(1));
      assert.throws(()=>canonicalEntityPage(db,{...rankRequest,consistency:previousRank.consistency}),error=>error.code==='changed');
      const owner=owners[0],pending=new Set([owner]);
      const prior=projected(db,'the emperor',false).matches;
      const whilePending=projected(db,'the emperor',false,pending).matches;
      assert.deepEqual(whilePending,prior.filter(row=>row.doc!==owner));
      assert.equal(coverage(db,pending).complete,false);
      const before=db.prepare('SELECT generation FROM NativeStandoffSource WHERE document=?').get(owner).generation;
      const page=db.prepare('SELECT text FROM NativeTextPage WHERE document=? AND block=? AND page=0').get(owner,'text').text;
      const firstRange=db.prepare('SELECT startGap FROM NativeStandoffProperty WHERE document=? AND property=?').get(owner,'mark-0000');
      const scalars=[...page];scalars[firstRange.startGap+10]='b';
      const nativeWrite=()=>{db.prepare('UPDATE NativeTextPage SET text=? WHERE document=? AND block=? AND page=0').run(scalars.join(''),owner,'text');db.prepare('UPDATE NativeStandoffSource SET generation=? WHERE document=?').run('changed-generation',owner);};
      db.pragma('wal_checkpoint(TRUNCATE)');
      assert.throws(()=>db.transaction(()=>{nativeWrite();publishOwner(db,owner);throw Error('injected failure');})(),/injected failure/);
      assert.equal(db.prepare('SELECT generation FROM NativeStandoffSource WHERE document=?').get(owner).generation,before);
      assert.deepEqual(projected(db,'the emperor',false,pending).matches,whilePending);
      const writeStart=performance.now();let incremental;
      db.transaction(()=>{nativeWrite();incremental=publishOwner(db,owner,true);})();
      const atomicPublicationMs=elapsed(writeStart),incrementalWalBytes=statSync(filename+'-wal').size;
      assert.equal(db.prepare('SELECT generation FROM NativeStandoffSource WHERE document=?').get(owner).generation,'changed-generation');
      assert.equal(incremental.updated,1);
      const newQuery='ab';assert.deepEqual(independentIds(projected(db,newQuery,false).matches),independentIds(direct(db,newQuery,false).matches));
      // Compare a normal short edit against replacement of all keys for an
      // affected saved generation. The edit is inside the first admitted link.
      const ordinary=owners[1];
      const shortRow=db.prepare(select+from+'WHERE p.isEntityReference=1 AND p.document=? ORDER BY p.document,p.block,p.startGap,p.endGap,p.property').all(ordinary).find(eligible);
      const shortPage=Math.floor(shortRow.startGap/512);
      const beforeText=readPages(db).get(ordinary,shortRow.block,shortPage).text;
      const edited=[...beforeText];edited[shortRow.startGap%512]='Z';
      function changeShortNative() {
        db.prepare('UPDATE NativeTextPage SET text=? WHERE document=? AND block=? AND page=?').run(edited.join(''),ordinary,shortRow.block,shortPage);
        db.prepare('UPDATE NativeStandoffSource SET generation=? WHERE document=?').run('short-changed-generation',ordinary);
      }
      db.pragma('wal_checkpoint(TRUNCATE)');
      const shortStart=performance.now();let shortEdit;
      db.transaction(()=>{changeShortNative();shortEdit=publishOwner(db,ordinary,true);})();
      shortEdit.atomicPublicationMs=elapsed(shortStart);shortEdit.walBytes=statSync(filename+'-wal').size;
      db.pragma('wal_checkpoint(TRUNCATE)');
      const replaceStart=performance.now();let wholeGeneration;
      db.transaction(()=>{db.prepare('UPDATE NativeStandoffSource SET generation=? WHERE document=?').run('replacement-generation',ordinary);wholeGeneration=publishOwner(db,ordinary);})();
      wholeGeneration.atomicPublicationMs=elapsed(replaceStart);wholeGeneration.walBytes=statSync(filename+'-wal').size;
      assert.deepEqual(independentIds(projected(db,'z',false).matches),independentIds(direct(db,'z',false).matches));
      evidence.workloads.push({count,baselineBytes,addedBytes,storage,buildMs,buildWalBytes,buildRows:build.reduce((sum,row)=>sum+row.inserted,0),buildPageReads:build.reduce((sum,row)=>sum+row.pageReads,0),buildPageBytes:build.reduce((sum,row)=>sum+row.pageBytes,0),coverage:cov,results,incremental:{...incremental,atomicPublicationMs,incrementalWalBytes,pendingWithheld:prior.length-whilePending.length,rollbackPreserved:true},shortEdit,wholeGeneration,cancelledVisited,graphStampRefused:true,globalOrderComparisons:4,unicodeSqlControls:5});
      evidence.sqlite=db.prepare('SELECT sqlite_version() AS version').get().version;
    }finally{db.close();}
  }
  console.log(JSON.stringify(evidence,null,2));
} finally {rmSync(root,{recursive:true,force:true});}
