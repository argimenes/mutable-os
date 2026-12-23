/** Native Entity search and indexed CARDex projections. Query predicates bind
 * values and are shared by the ordinary native page and explicit recording.
 *
 * Glossary
 * [Entity](../../metamorphosis/ontology/glossary.md#concept-entity) — an independently addressed Knowledge record.
 */
import {createHash} from 'node:crypto';
export const eligible="s.typename='codex/entity-reference' AND s.isDeleted=0 AND s.isRetired=0 AND s.resolution IN ('direct','resolved') AND r.typename='document-block' AND r.indexStatus IN ('complete','incomplete')";
const text=(v,max=1000)=>{if(typeof v!=='string'||v.length>max||v.includes('\0'))throw Error('Invalid search value');return v;};
const like=v=>'%'+text(v).normalize('NFKC').toLowerCase().replace(/[\\%_]/g,'\\$&')+'%';
import {displayEntityName} from './entity-display.mjs';
export function compileEntityQuery(request,{omitText=false}={}){
 const f=request.filters??{},args=[],parts=[],status=request.status??'active',target=f.target??'nameAlias';
 if(!['active','deleted','all'].includes(status)||!['nameAlias','name','alias','description','any'].includes(target)||!['literal','regex'].includes(f.mode??'literal'))throw Error('Invalid search options');
 if(status!=='all')parts.push(`e.deletedUtc IS ${status==='active'?'':'NOT '}NULL`);
 const add=(sql,...values)=>{parts.push(sql);args.push(...values);};text(request.query??'');
 if(!omitText&&(request.query??'')!==''){
  const checks=[],values=[],pattern=like(request.query);
  if(['name','nameAlias','any'].includes(target)){checks.push("e.nameKey LIKE ? ESCAPE '\\'");values.push(pattern);}
  if(['alias','nameAlias','any'].includes(target)){checks.push("EXISTS(SELECT 1 FROM EntityAlias a WHERE a.entityGuid=e.guid AND a.origin IN ('curated','imported') AND a.aliasKey LIKE ? ESCAPE '\\')");values.push(pattern);}
  if(['description','any'].includes(target)){checks.push("lower(coalesce(e.description,'')) LIKE ? ESCAPE '\\'");values.push(pattern);}
  add('('+checks.join(' OR ')+')',...values);
 }
 if(f.typename)add('e.typename=?',text(f.typename,256));
 if(f.image){if(!['yes','no'].includes(f.image))throw Error('Invalid image filter');parts.push(`e.imageRef IS ${f.image==='yes'?'NOT ':''}NULL`);}
 for(const [field,operator] of [['createdFrom','>='],['createdTo','<']])if(f[field]){if(!/^\d{4}-\d{2}-\d{2}$/.test(f[field]))throw Error('Use an ISO date');const date=new Date(f[field]+'T00:00:00Z');if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==f[field])throw Error('Invalid date');if(field==='createdTo')date.setUTCDate(date.getUTCDate()+1);add(`e.createdUtc ${operator} ?`,date.toISOString());}
 if(f.relationshipType||f.otherEntity||f.direction){const direction=f.direction||'both';if(!['in','out','both'].includes(direction))throw Error('Invalid relationship direction');const endpoints=[];
  for(const d of direction==='both'?['in','out']:[direction]){const side=d==='in'?'target':'source',other=d==='in'?'source':'target';endpoints.push(`EXISTS(SELECT 1 FROM Relationship x WHERE x.${side}EntityGuid=e.guid${f.relationshipType?' AND x.typename=?':''}${f.otherEntity?` AND x.${other}EntityGuid=?`:''})`);if(f.relationshipType)args.push(text(f.relationshipType,256));if(f.otherEntity)args.push(text(f.otherEntity,512));}parts.push('('+endpoints.join(' OR ')+')');
 }
 if(f.claimType||f.role||f.claimOther){let sql='EXISTS(SELECT 1 FROM ClaimParticipant p JOIN Claim c ON c.guid=p.claimGuid WHERE p.entityGuid=e.guid';if(f.claimType){sql+=' AND c.typename=?';args.push(text(f.claimType,256));}if(f.role){sql+=' AND p.role=?';args.push(text(f.role,256));}if(f.claimOther){sql+=' AND EXISTS(SELECT 1 FROM ClaimParticipant o WHERE o.claimGuid=c.guid AND o.entityGuid=?)';args.push(text(f.claimOther,512));}parts.push(sql+')');}
 return {where:parts.join(' AND ')||'1',args,target};
}
/** Compile the exact stock Cabinet Entity predicate. The caller controls
 * pagination and sort separately from the filter's meaning. */
export function compileNativeEntitySearch({ term = '', deleted, status, eligibleKind }) {
 const {where: base,args}=compileEntityQuery({query:term,status:status??(deleted?'deleted':'active'),
   filters:{typename:eligibleKind}},{omitText:true});
 const where=eligibleKind==='Time'?base+' AND EXISTS(SELECT 1 FROM Time t WHERE t.entityGuid=e.guid)':base;
 if(!term)return {where,args};
 const match=compileEntityQuery({query:term,status:'all'});
 const pattern=like(term);
 return {where:where+" AND ("+match.where+
   " OR lower(e.typename) LIKE ? ESCAPE '\\' OR lower(e.guid) LIKE ? ESCAPE '\\')",
   args:[...args,...match.args,pattern,pattern],aliasPattern:pattern};
}
/** Read the cumulative canonical search row-change counter in this SQLite
 * snapshot. It advances transactionally through Entity/eligible Alias triggers. */
export function readEntitySearchRevision(db) {
 const revision=db.prepare("SELECT value FROM SchemaInfo WHERE key='entitySearchRevisionV1'").pluck().get();
 if(typeof revision!=='string'||!/^\d+$/.test(revision)) throw Error('Entity search revision unavailable');
 return revision;
}

/** Build the actual canonical predicate shared by pages and zero admission.
 * Member restriction can narrow a page independently of its lexical meaning. */
function canonicalEntityPredicate({term,field,match,members}) {
 const phrase=text(term);
 const key=match==='exact'?phrase.normalize('NFKC').toLowerCase():like(phrase);
 const operator=match==='exact'?'= ?':"LIKE ? ESCAPE '\\'";
 const name=field!=='alias' && !!phrase;
 const alias=field!=='name' && !!phrase;
 const aliasMatch="a.entityGuid=e.guid AND a.origin IN ('curated','imported') AND a.aliasKey "+operator;
 const conditions=['e.deletedUtc IS NULL'];
 const args=[];
 const ids=members===undefined?undefined:JSON.stringify(members);
 if(ids!==undefined) {
   conditions.push('e.guid IN (SELECT value FROM json_each(?))');
   args.push(ids);
 }
 const forms=[];
 if(name) forms.push('e.nameKey '+operator);
 if(alias) forms.push('EXISTS(SELECT 1 FROM EntityAlias a WHERE '+aliasMatch+')');
 if(forms.length) {
   conditions.push('('+forms.join(' OR ')+')');
   args.push(...forms.map(()=>key));
 }
 return {phrase,key,operator,name,alias,aliasMatch,conditions,args,ids};
}

/** Tokens bind one store opening and persisted revision. For zero evidence the
 * exact Inline predicate is additionally bound; only a complete zero page
 * issues this proof. The revision is visible so stale proof can be verified
 * without retaining an observation cache. */
function entitySearchToken(connection,revision,term) {
 const digest=createHash('sha256').update(JSON.stringify([connection,revision,term])).digest('hex');
 return revision+'.'+digest;
}
function issuedRevision(connection,token,term) {
 const revision=typeof token==='string'?token.split('.')[0]:undefined;
 if(!revision||!/^\d+$/.test(revision)||entitySearchToken(connection,revision,term)!==token)
   throw Object.assign(Error('Entity search observation expired. Choose the current result.'),{code:'changed'});
 return revision;
}

/** Admit an observed complete-zero Inline creation inside the canonical owner's
 * immediate writer transaction. An unchanged issued proof costs one scalar
 * read; a changed basis uses the identical full predicate's existence check.
 * The ledger checks prior receipts before invoking this new-write guard. */
export function admitObservedZeroEntityCreation(db, connection, {term,proof}) {
 if(!db.inTransaction)throw Error('Zero admission requires the canonical write transaction');
 const phrase=text(term);
 if(!phrase.trim())throw Error('Choose nonblank Entity wording');
 const prior=issuedRevision(connection,proof,phrase);
 if(readEntitySearchRevision(db)===prior)return;
 const {conditions,args}=canonicalEntityPredicate({term:phrase,field:'name-or-alias',match:'contains'});
 if(db.prepare('SELECT EXISTS(SELECT 1 FROM Entity e WHERE '+conditions.join(' AND ')+')').pluck().get(...args))
   throw Object.assign(Error('Entity matches changed. Choose the current result.'),{code:'changed'});
}

/** Valid canonical insertion UTC, shared by native and canonical date projections. */
export const nativeEntityAddedUtc = "CASE WHEN typeof(e.createdUtc)='text' AND length(e.createdUtc)=24 AND substr(e.createdUtc,12,2) BETWEEN '00' AND '23' AND strftime('%Y-%m-%dT%H:%M:%fZ',e.createdUtc)=e.createdUtc COLLATE BINARY THEN e.createdUtc END";

/** Search a canonical Entity page through the current Cabinet connection. The
 * host has checked local IDs. Count, coverage, forms, ordering and owner basis
 * share one read snapshot. Only explicit singleton consent can reassess an
 * older same-connection basis; paging and multi-member partitions stay strict. */
export function canonicalEntityPage(db, request) {
 const {term,field,match,sort,limit,members,after,connection,rankOnly,consistency,reassess}=request;
 const direction = request.direction ?? 'asc';
 if (!['name', 'alias', 'name-or-alias'].includes(field) ||
     !['exact', 'contains'].includes(match) || !['name', 'type', 'created'].includes(sort) ||
     !['asc', 'desc'].includes(direction))
   throw Error('Invalid canonical Entity search');
 if ((rankOnly || consistency!==undefined) && (!Array.isArray(members) || members.length>100 || after!==undefined))
   throw Error('Expected one bounded canonical member partition');
 if (rankOnly && limit!==100) throw Error('Rank partition requires complete bounded membership');
 if(reassess!==undefined&&(reassess!==true||!rankOnly||members?.length!==1||consistency===undefined))
   throw Error('Reassessment requires one selected Entity observation');
 const {phrase,key,operator,name,alias,aliasMatch,conditions,args,ids}=canonicalEntityPredicate(request);
 const joinedMembers=consistency!==undefined && !rankOnly;
 const from=joinedMembers?'json_each(?) m CROSS JOIN Entity e ON e.guid=m.value':'Entity e';
 const where=(joinedMembers?conditions.filter(condition=>condition!=='e.guid IN (SELECT value FROM json_each(?))'):conditions).join(' AND ');
 // Date added is local canonical insertion UTC. Preserve malformed legacy
 // bytes in storage, project unknown and always place it after known dates.
 // The hour guard excludes SQLite's accepted 24:00 from canonical UTC.
 const dateProjection = sort === 'created' ? ', '+nativeEntityAddedUtc+' AS addedUtc' : '';
 const primaryDirection = direction === 'asc' ? 'ASC' : 'DESC';
 const nameOrder = 'e.nameKey COLLATE BINARY ' + primaryDirection;
 const primaryOrder = sort === 'created' ? '(addedUtc IS NULL) ASC, addedUtc COLLATE BINARY ' + primaryDirection
   : sort === 'type' ? 'e.typename COLLATE BINARY ' + primaryDirection + ',' + nameOrder : nameOrder;
 const order = primaryOrder + ',e.guid COLLATE BINARY ASC';
 return db.transaction(()=>{
   // Reading the owner counter establishes the same snapshot as the rows.
   const revision=readEntitySearchRevision(db);
   const observation=entitySearchToken(connection,revision);
   if(consistency!==undefined && consistency!==observation) {
     if(!reassess)throw Object.assign(Error('Candidate members changed. Retry search.'),{code:'changed'});
     issuedRevision(connection,consistency);
   }
   const signature=createHash('sha256')
     .update(JSON.stringify([connection,revision,phrase,field,match,sort,direction,limit]))
     .update(ids??'null').digest('hex');
   let offset=0;
   try {
     if(after!==undefined) {
       const cursor=JSON.parse(Buffer.from(after,'base64url').toString());
       if(cursor.key!==signature || !Number.isSafeInteger(cursor.offset) || cursor.offset<0)
         throw Error('Page belongs to a different observation');
       offset=cursor.offset;
     }
   } catch (cause) {
     throw Object.assign(Error('Candidate page changed. Start again at the first page.',{cause}),{code:'changed'});
   }
   // A complete explicitly bounded rank partition needs only persisted order
   // keys and missing-key coverage. Join from the supplied keys before sorting.
   // Canonical predicates remain identical to the summary page.
   if(rankOnly){
     const rankWhere=conditions.filter(condition=>condition!=='e.guid IN (SELECT value FROM json_each(?))').join(' AND ');
     const ranks=db.prepare('SELECT e.guid AS id,e.nameKey,e.typename AS kind'+(reassess?',e.name':'')+dateProjection+' FROM json_each(?) m CROSS JOIN Entity e ON e.guid=m.value WHERE '+rankWhere+' ORDER BY '+order).all(ids,...args.slice(1));
     const unresolved=db.prepare('SELECT count(*) AS n FROM json_each(?) m WHERE NOT EXISTS (SELECT 1 FROM Entity e WHERE e.guid=m.value AND e.deletedUtc IS NULL)').get(ids).n;
     return {rows:[],ranks,total:ranks.length,unresolved,consistency:observation};
   }
   const matchingName=name?', e.nameKey '+operator+' AS matchName':'';
   const rows=db.prepare('SELECT e.guid AS id,e.name,e.typename,e.revision,substr(e.description,1,220) AS description'+
     matchingName+dateProjection+' FROM '+from+' WHERE '+where+' ORDER BY '+order+' LIMIT ? OFFSET ?')
     .all(...(name?[key]:[]),...args,limit,offset);
   const findAlias=alias?db.prepare('SELECT a.alias AS wording,a.origin FROM Entity e JOIN EntityAlias a '+
     'ON a.entityGuid=e.guid WHERE e.guid=? AND '+aliasMatch+' ORDER BY a.aliasKey,a.guid LIMIT 1'):undefined;
   const total=db.prepare('SELECT count(*) AS n FROM '+from+' WHERE '+where).get(...args).n;
   const unresolved=ids===undefined?0:db.prepare(
     'SELECT count(*) AS n FROM json_each(?) m WHERE NOT EXISTS '+
     '(SELECT 1 FROM Entity e WHERE e.guid=m.value AND e.deletedUtc IS NULL)').get(ids).n;
   return {
     rows:rows.map(row=>{
       const named=row.matchName?{kind:'name',wording:row.name}:undefined;
       const alternate=findAlias?.get(row.id,key);
       return {...row,forms:[...(named?[named]:[]),...(alternate?[{kind:'alias',...alternate}]:[])]};
     }),
     total, unresolved,
     consistency:observation,
     ...(ids===undefined && !total && phrase.trim() && field==='name-or-alias' && match==='contains' && {zeroObservation:entitySearchToken(connection,revision,phrase)}),
     next:offset+rows.length<total?pageCursor(signature,offset+rows.length):undefined,
     previous:offset?pageCursor(signature,Math.max(0,offset-limit)):undefined,
   };
 })();
}
export function pageOffset(request,configuration){
 if(!request.after)return 0;let cursor;try{cursor=JSON.parse(Buffer.from(request.after,'base64url').toString());}catch{throw Error('Invalid page');}
 if(cursor.key!==configuration||!Number.isInteger(cursor.offset)||cursor.offset<0||cursor.offset>1000000)throw Error('Page belongs to a different query or sort');return cursor.offset;
}
export const queryKey=r=>createHash('sha256').update(JSON.stringify([r.op,r.id??null,r.query??'',r.status??'active',r.sort??'name',r.direction??'asc',r.filters??{}])).digest('hex').slice(0,24);
export const pageCursor=(key,offset)=>Buffer.from(JSON.stringify({key,offset})).toString('base64url');
function populateEntityCounts(db,page,allCounts=false){
 const ids=JSON.stringify(page.map(r=>r.id)),map=new Map(page.map(r=>[r.id,r]));
 if(page.length){
  if(!allCounts)for(const row of db.prepare(`SELECT s.targetEntityGuid AS id,COUNT(DISTINCT s.logicalGuid) AS mentions,COUNT(DISTINCT s.resourceGuid) AS documents FROM StandoffProperty s JOIN Resource r ON r.guid=s.resourceGuid WHERE ${eligible} AND s.targetEntityGuid IN (SELECT value FROM json_each(?)) GROUP BY s.targetEntityGuid`).all(ids))Object.assign(map.get(row.id),row);
  for(const row of db.prepare('SELECT entityGuid AS id,COUNT(DISTINCT claimGuid) AS claims FROM ClaimParticipant WHERE entityGuid IN (SELECT value FROM json_each(?)) GROUP BY entityGuid').all(ids))Object.assign(map.get(row.id),row);
  for(const row of db.prepare('SELECT id,COUNT(DISTINCT guid) AS relationships FROM (SELECT sourceEntityGuid AS id,guid FROM Relationship WHERE sourceEntityGuid IN (SELECT value FROM json_each(?)) UNION ALL SELECT targetEntityGuid AS id,guid FROM Relationship WHERE targetEntityGuid IN (SELECT value FROM json_each(?))) GROUP BY id').all(ids,ids))Object.assign(map.get(row.id),row);
 }
}
// Exact-ID synopsis shares the same indexed counts and eligibility rules as CARDex.
export function entitySynopsis(db,id){
 const row=db.prepare('SELECT guid AS id,name,typename,deletedUtc FROM Entity WHERE guid=?').get(id);
 if(!row)return null;
 populateEntityCounts(db,[row]);
 const traits=db.prepare("SELECT COUNT(DISTINCT p.claimGuid) AS n FROM ClaimParticipant p JOIN Claim c ON c.guid=p.claimGuid WHERE p.entityGuid=? AND c.typename='Trait'").get(id).n;
 return {mentions:0,documents:0,claims:0,relationships:0,traits,...row,displayName:displayEntityName(row.name,row.deletedUtc)};
}
export function entitySearch(db,request,check=()=>{},regexIds){
 const started=performance.now(),sort=request.sort??'name',direction=request.direction??'asc';if(!['name','created','mentions','documents'].includes(sort)||!['asc','desc'].includes(direction))throw Error('Invalid Entity order');
 if(request.filters?.mode==='regex'&&!regexIds)throw Error('Regex requires the isolated search reader');
 const {where,args}=compileEntityQuery(request,{omitText:!!regexIds}),key=queryKey(request),offset=pageOffset(request,key),filter=where+(regexIds?' AND e.guid IN (SELECT value FROM json_each(?))':'');if(regexIds)args.push(JSON.stringify(regexIds));
 // Qualified covering-index scan avoids regrouping reference rows for global count order.
 const allCounts=['mentions','documents'].includes(sort),cte=allCounts?`WITH counts AS (SELECT s.targetEntityGuid AS id,COUNT(DISTINCT s.logicalGuid) AS mentions,COUNT(DISTINCT s.resourceGuid) AS documents FROM StandoffProperty s INDEXED BY IX_Standoff_Entity_Document_Logical JOIN Resource r ON r.guid=s.resourceGuid JOIN Entity e ON e.guid=s.targetEntityGuid WHERE ${eligible} AND ${filter} GROUP BY s.targetEntityGuid) `:'';
 const order=sort==='name'?'e.nameKey':sort==='created'?'e.createdUtc':`coalesce(c.${sort},0)`;
 const sql=cte+`SELECT e.guid AS id,e.name,e.revision,e.deletedUtc,e.createdUtc,e.typename,e.imageRef${allCounts?',coalesce(c.mentions,0) AS mentions,coalesce(c.documents,0) AS documents':''} FROM Entity e ${allCounts?'LEFT JOIN counts c ON c.id=e.guid':''} WHERE ${filter} ORDER BY ${sort==='created'?'e.createdUtc IS NULL,':''}${order} ${direction},e.guid LIMIT 31 OFFSET ?`;
 const rows=db.prepare(sql).all(...(allCounts?[...args,...args]:args),offset),page=rows.slice(0,30);check();
 populateEntityCounts(db,page,allCounts);
 const total=db.prepare(`SELECT COUNT(*) AS n FROM Entity e WHERE ${filter}`).get(...args).n;check();
 return {rows:page.map(r=>({mentions:0,documents:0,claims:0,relationships:0,...r,displayName:displayEntityName(r.name,r.deletedUtc),imageRef:r.imageRef?JSON.parse(r.imageRef):null})),total,offset,next:rows.length>30?pageCursor(key,offset+30):null,previous:offset?pageCursor(key,Math.max(0,offset-30)):null,sqlMs:performance.now()-started,notice:'Saved indexed Documents only; unsaved, stale and unavailable sources are excluded. Incomplete indexes may undercount.'};
}
export function cardexDetails(db,request,check=()=>{}){
 const {id,op}=request;text(id,512);const q=like(request.query??''),f=request.filters??{},key=queryKey(request),offset=pageOffset(request,key),args=[id];let sql;
 if(op==='documents'){
  args.push(q);const sorts={title:'coalesce(r.title,r.path) COLLATE NOCASE',date:'r.fileModifiedUtc',mentions:'mentions'},order=sorts[request.sort??'title'];if(!order)throw Error('Invalid Document order');if(!['asc','desc'].includes(request.direction??'asc'))throw Error('Invalid order');
  sql=`SELECT r.guid AS id,r.title,r.path,r.fileModifiedUtc AS date,COUNT(DISTINCT s.logicalGuid) AS mentions FROM StandoffProperty s JOIN Resource r ON r.guid=s.resourceGuid WHERE ${eligible} AND s.targetEntityGuid=? AND lower(coalesce(r.title,r.path)) LIKE ? ESCAPE '\\' GROUP BY r.guid ORDER BY ${order} ${request.direction??'asc'},r.guid`;
 }else if(op==='mentions'){
  const searchExcerpt=!!request.query;
  if(searchExcerpt){db.function('cardex_excerpt',{deterministic:true},(value,start,end,coordinate)=>{const units=coordinate==='cell'?[...value]:value.split('');return units.slice(Math.max(0,start-55),end+85).join('').normalize('NFKC').toLowerCase();});args.push(q);}if(f.document)args.push(text(f.document,512));
  sql=`SELECT s.logicalGuid AS id,s.resourceGuid,r.title,r.path FROM StandoffProperty s JOIN Resource r ON r.guid=s.resourceGuid JOIN Block b ON b.guid=s.sourceBlockGuid WHERE ${eligible} AND s.targetEntityGuid=? ${searchExcerpt?"AND cardex_excerpt(b.text,s.startIndex,s.endIndex,s.coordinate) LIKE ? ESCAPE '\\'":''} ${f.document?'AND r.guid=?':''} GROUP BY s.logicalGuid,s.resourceGuid ORDER BY r.guid,s.logicalGuid`;
 }else if(op==='claims'){
  args.push(q);let extra='';for(const [field,column]of [['type','c.typename'],['role','p.role']])if(f[field]){extra+=` AND ${column}=?`;args.push(text(f[field],256));}if(f.other){extra+=' AND EXISTS(SELECT 1 FROM ClaimParticipant o WHERE o.claimGuid=c.guid AND o.entityGuid=?)';args.push(text(f.other,512));}
  sql=`SELECT DISTINCT c.guid AS id,c.expression,c.typename,c.revision FROM ClaimParticipant p JOIN Claim c ON c.guid=p.claimGuid WHERE p.entityGuid=? AND lower(coalesce(c.expression,'')) LIKE ? ESCAPE '\\' ${extra} ORDER BY c.guid`;
 }else if(op==='relationships'){
  args.push(id);const d=f.direction??'both';if(!['both','in','out'].includes(d))throw Error('Invalid direction');let extra='';if(d!=='both'){extra+=` AND x.${d==='in'?'target':'source'}EntityGuid=?`;args.push(id);}if(f.type){extra+=' AND x.typename=?';args.push(text(f.type,256));}if(f.other){extra+=' AND (CASE WHEN x.sourceEntityGuid=? THEN x.targetEntityGuid ELSE x.sourceEntityGuid END)=?';args.push(id,text(f.other,512));}args.push(q);
  sql=`SELECT x.guid AS id,x.sourceEntityGuid AS source,x.targetEntityGuid AS target,x.typename AS type,x.revision,a.name AS sourceName,a.deletedUtc AS sourceDeleted,b.name AS targetName,b.deletedUtc AS targetDeleted FROM Relationship x JOIN Entity a ON a.guid=x.sourceEntityGuid JOIN Entity b ON b.guid=x.targetEntityGuid WHERE (x.sourceEntityGuid=? OR x.targetEntityGuid=?) ${extra} AND lower(x.typename) LIKE ? ESCAPE '\\' ORDER BY x.guid`;
 }else throw Error('Unknown detail tab');
 const rows=db.prepare(sql+' LIMIT 31 OFFSET ?').all(...args,offset),page=rows.slice(0,30);
 if(op==='mentions'&&page.length){const segments=db.prepare(`SELECT s.logicalGuid,s.resourceGuid,s.sourceBlockGuid AS blockGuid,s.startIndex,s.endIndex,s.coordinate,b.text FROM StandoffProperty s JOIN Resource r ON r.guid=s.resourceGuid JOIN Block b ON b.guid=s.sourceBlockGuid WHERE ${eligible} AND s.targetEntityGuid=? AND s.logicalGuid IN (SELECT value FROM json_each(?)) ORDER BY s.resourceGuid,s.sourceBlockGuid,s.startIndex LIMIT 301`).all(id,JSON.stringify(page.map(r=>r.id)));if(segments.length>300)throw Error('These mentions exceed the 300-segment page budget; narrow the search');
  for(const row of page)row.segments=segments.filter(s=>s.logicalGuid===row.id&&s.resourceGuid===row.resourceGuid).map(s=>{const units=s.coordinate==='cell'?[...s.text]:s.text.split(''),from=Math.max(0,s.startIndex-55),to=Math.min(units.length,s.endIndex+85);return {blockGuid:s.blockGuid,start:s.coordinate==='utf16'?[...s.text.slice(0,s.startIndex)].length:s.startIndex,end:s.coordinate==='utf16'?[...s.text.slice(0,s.endIndex)].length:s.endIndex,coordinate:s.coordinate==='utf16'&&(/[\uD800-\uDBFF]$/.test(s.text.slice(0,s.startIndex))||/[\uD800-\uDBFF]$/.test(s.text.slice(0,s.endIndex)))?'unsupported':'cell',blockHash:createHash('sha256').update(s.text).digest('hex'),before:units.slice(from,s.startIndex).join(''),text:units.slice(s.startIndex,s.endIndex).join(''),after:units.slice(s.endIndex,to).join('')};});
 }
 if(op==='relationships')for(const r of page){r.sourceName=displayEntityName(r.sourceName,r.sourceDeleted);r.targetName=displayEntityName(r.targetName,r.targetDeleted);}
 check();return {rows:page,next:rows.length>30?pageCursor(key,offset+30):null,previous:offset?pageCursor(key,Math.max(0,offset-30)):null,offset};
}
