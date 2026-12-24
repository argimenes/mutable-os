/** Versioned inert Facta inquiry compiler. Only fixed predicate forms
 * yield SQL identifiers; values bind as parameters. A bounded keyset page
 * returns record identity and detached labels using two batch projections.
 * Glossary: ../../../ontology/glossary.md#concept-claim, #term-bounded-work.
 */
import { parse, print, form, atom, list, addressAst, decodeAddress, addressKey, valueAst, decodeValue } from './codec.mjs';

const maxNodes = 3, maxPredicates = 16, maxPage = 100;
function checkString(value, label) {
  if (typeof value !== 'string' || !value.length || value.length > 1024 || value.includes('\0')) throw Error('Invalid '+label);
  return value;
}
function comparable(value) {
  if (value.t==='integer') {
    const n=BigInt(value.v); if(n>=-(2n**63n)&&n<2n**63n)return {profile:'int64@1',column:'integer_key',value:n};
  }
  if(value.t==='binary64')return {profile:'binary64@1',column:'binary64_key',value:Number(value.v)};
  throw Error('Unsupported exact numeric comparison profile');
}
function targetValue(node) {
  if (Array.isArray(node) && atom(node[0])==='address') return addressKey(decodeAddress(node));
  return print(valueAst(decodeValue(node)));
}

/** Grammar: (facta-query@1 (find "s") (node "s" predicates...)
 * (node "t" predicates...) (limit "12") (after "cursor")).
 * Shared (var "x") role targets bind equality over exact incidence target
 * keys; repeated role predicates are independent existential tests. Distinct
 * incidence constraint is explicitly outside this profile. */
export function compileQuery(source, activation) {
  const expression = typeof source==='string'?parse(source):source;
  const parts=form(expression,'facta-query@1');
  const nodes=parts.filter(p=>atom(p[0])==='node');
  if(!nodes.length||nodes.length>maxNodes)throw Error('Query node limit');
  const names=nodes.map(p=>checkString(p[1],'node'));
  if(new Set(names).size!==names.length)throw Error('Duplicate node name');
  const find=parts.find(p=>atom(p[0])==='find');
  if(!find||!names.includes(form(find,'find',1)[0]))throw Error('Select exact query node');
  const chosen='n'+names.indexOf(find[1]);
  const limitForm=parts.filter(p=>atom(p[0])==='limit'), afterForm=parts.filter(p=>atom(p[0])==='after');
  if(parts.some(p=>!['node','find','limit','after'].includes(atom(p[0])))||
      limitForm.length>1||afterForm.length>1||parts.filter(p=>atom(p[0])==='find').length!==1)
    throw Error('Unsupported query form');
  const limit=limitForm.length?Number(form(limitForm[0],'limit',1)[0]):12;
  if(!Number.isSafeInteger(limit)||limit<1||limit>maxPage)throw Error('Invalid bounded page');
  const signature=print([expression[0],...parts.filter(p=>atom(p[0])!=='after')])+'|'+activation;
  const from=nodes.map((_,i)=>'facta_node_index n'+i);
  const joins=[], conditions=[], params=[], variables=new Map();
  let predicateCount=0, usesFts=false;
  function add(sql,...values){conditions.push(sql);params.push(...values);}
  for(const [index,node] of nodes.entries()){
    const alias='n'+index;
    add(alias+".state='active'");
    for(const predicate of node.slice(2)){
      if(++predicateCount>maxPredicates)throw Error('Query predicate limit');
      const kind=atom(predicate[0]);
      const args=predicate.slice(1);
      if(kind==='kind'||kind==='statement-kind'||kind==='state'){
        if(args.length!==1||kind==='state')throw Error('Use explicit exact inspection for retired records');
        add(alias+'.'+(kind==='kind'?'record_kind':'statement_kind')+'=?',checkString(args[0],kind));
      }else if(kind==='statement-kinds'){
        if(!args.length||args.length>6)throw Error('Invalid Statement kind partition');
        add(alias+'.statement_kind IN ('+args.map(()=>'?').join(',')+')',...args.map(v=>checkString(v,'kind')));
      }else if(kind==='id'){
        if(args.length!==1)throw Error('Exact address required');
        add(alias+'.record_key=?',addressKey(decodeAddress(args[0])));
      }else if(kind==='type'){
        if(args.length!==1)throw Error('Typed semantic classification required');
        const typed=decodeValue(args[0]);
        if(!['reference','symbol','string'].includes(typed.t))throw Error('Unsupported semantic type');
        add(alias+'.type_kind=? AND '+alias+'.type_key=?',typed.t==='string'?'legacy-string':typed.t,typed.t==='reference'?addressKey(typed.v):typed.v);
      }else if(kind==='role'||kind==='related'){
        if(kind==='role'&&args.length!==3||kind==='related'&&args.length!==1)throw Error('Invalid role predicate');
        const target=args.at(-1);
        const filter=kind==='role'?' AND i.family=? AND i.role_key=?':'';
        const values=kind==='role'?[checkString(args[0],'family'),checkString(args[1],'role')]:[];
        if(Array.isArray(target)&&atom(target[0])==='var'){
          const variable=checkString(form(target,'var',1)[0],'variable');
          const i='i'+predicateCount;
          joins.push('JOIN facta_incidence_index '+i+' ON '+i+'.record_key='+alias+'.record_key');
          if(kind==='role')add(i+'.family=? AND '+i+'.role_key=?',...values);
          if(variables.has(variable))add(i+'.target_key='+variables.get(variable)+'.target_key');
          else variables.set(variable,i);
        }else add(alias+'.record_key IN (SELECT i.record_key FROM facta_incidence_index i WHERE 1'+filter+' AND i.target_key=?)',
          ...values,targetValue(target));
      }else if(kind==='literal'){
        if(args.length!==1)throw Error('Literal text required');
        add("instr(lower(coalesce("+alias+".label,'')),lower(?))>0",checkString(args[0],'literal'));
      }else if(kind==='fts'){
        if(args.length!==1)throw Error('Text phrase required');
        usesFts=true;
        const phrase='"'+checkString(args[0],'phrase').replaceAll('"','""')+'"';
        add(alias+".record_key IN (SELECT f.record_key FROM facta_text_index f JOIN facta_coverage_index c ON c.projection_key='text' AND c.scope_key=f.record_key AND c.state='current' WHERE facta_text_index MATCH ?)",phrase);
      }else if(kind==='value'){
        if(args.length!==3)throw Error('Field, comparison, typed value required');
        const path=checkString(args[0],'value path'), operator=atom(args[1]), value=decodeValue(args[2]);
        // Anchor a free scalar query at the selective field index. Once
        // an ID or another predicate fixes the candidates, check just the
        // per-record field pair rather than materialising a second corpus.
        const scalarPrefix=node.length===3
          ? alias+'.record_key IN (SELECT v.record_key FROM facta_value_index v WHERE '
          : 'EXISTS(SELECT 1 FROM facta_value_index v WHERE v.record_key='+alias+'.record_key AND ';
        if(operator==='eq')add(scalarPrefix+'v.value_key=? AND v.value_kind=? AND v.exact_token=?)',
          path,value.t,print(valueAst(value)));
        else{
          const op={lt:'<',le:'<=',gt:'>',ge:'>='}[operator];if(!op)throw Error('Unsupported comparison');
          const comparison=comparable(value);
          add(scalarPrefix+'v.value_key=? AND v.comparison_profile=? AND v.'+comparison.column+op+'?)',
            path,comparison.profile,comparison.value);
        }
      }else if(kind==='overlap'){
        if(args.length!==3)throw Error('Range path and closed query bounds required');
        const path=checkString(args[0],'range path'), low=comparable(decodeValue(args[1])), high=comparable(decodeValue(args[2]));
        if(low.profile!==high.profile||low.value>high.value)throw Error('Incomparable range bounds');
        // Supported recorded ranges have two comparable endpoints; endpoints
        // equal to the query boundary count only if their own bracket includes it.
        const column=low.column;
        for(const [suffix,operator,bound,bracket] of [['.lower','<',high.value,'.lower-inclusive'],['.upper','>',low.value,'.upper-inclusive']]){
          add('EXISTS(SELECT 1 FROM facta_value_index v WHERE v.record_key='+alias+'.record_key AND v.value_key=? AND v.comparison_profile=? AND (v.'+column+operator+'? OR (v.'+column+'=? AND EXISTS(SELECT 1 FROM facta_value_index b WHERE b.record_key=v.record_key AND b.value_key=? AND b.exact_token=?))))',
            path+suffix,low.profile,bound,bound,path+bracket,'(boolean true)');
        }
      }else throw Error('Unsupported inert query predicate '+kind);
    }
  }
  if(afterForm.length){
    let cursor;
    try{cursor=JSON.parse(Buffer.from(form(afterForm[0],'after',1)[0],'base64url').toString());}catch{throw Error('Invalid cursor');}
    if(cursor.signature!==signature||typeof cursor.key!=='string')throw Error('Query continuation expired or changed');
    add(chosen+'.record_key>?',cursor.key);
  }
  const sql='SELECT DISTINCT '+chosen+'.record_key AS key FROM '+from.join(' CROSS JOIN ')+' '+joins.join(' ')+
    ' WHERE '+conditions.join(' AND ')+' ORDER BY '+chosen+'.record_key LIMIT ?';
  return {sql,params:[...params,limit+1],limit,signature,usesFts};
}

/** Evaluate one bounded current snapshot. A detached node and its actual
 * role-bearing incidence labels arrive in batches, never per-row inspect. */
export function executeQuery(store,ticket,source,{explain=false}={}){
  store.admit(ticket,'reader');
  const compiled=compileQuery(source,store.activation);
  return store.db.transaction(()=>{
    const plan=explain?store.prepare('EXPLAIN QUERY PLAN '+compiled.sql).all(...compiled.params):undefined;
    const matches=store.prepare(compiled.sql).all(...compiled.params);
    const keys=matches.slice(0,compiled.limit).map(r=>r.key);
    const json=JSON.stringify(keys);
    const nodes=store.prepare('SELECT n.* FROM json_each(?) p JOIN facta_node_index n ON n.record_key=p.value ORDER BY p.key').all(json);
    // Resolve roles only for the selected page. Joining the full node
    // view on the nullable side made SQLite materialise every current
    // record for even a single Claim. The target ID already selects its
    // current label directly. Keep missing targets through the left join.
    const contextSql=`WITH ranked AS (
      SELECT p.value AS record_key,i.incidence_key,i.family,i.role_key,t.token AS target_key,
        i.authored_order,i.source_revision,n.label AS target_label,n.state AS target_state,
        row_number() OVER (PARTITION BY p.value ORDER BY i.family,i.role_key,i.authored_order,i.incidence_key) AS rank
      FROM json_each(?) p
      CROSS JOIN facta_address_token r ON r.token=p.value
      CROSS JOIN facta_incidence_compact i ON i.record_id=r.id
      CROSS JOIN facta_address_token t ON t.id=i.target_id
      LEFT JOIN facta_current n ON n.physical_id=i.target_id)
      SELECT * FROM ranked WHERE rank<=17 ORDER BY record_key,rank`;
    const incidences=store.prepare(contextSql).all(json);
    const contextPlan=explain?store.prepare('EXPLAIN QUERY PLAN '+contextSql).all(json):undefined;
    const byKey=new Map(nodes.map(row=>[row.record_key,{...row,roles:[]}]));
    for(const role of incidences){
      const target=byKey.get(role.record_key);
      if(target.roles.length<16)target.roles.push(role);else target.moreContext=true;
    }
    const next=matches.length>compiled.limit?Buffer.from(JSON.stringify({signature:compiled.signature,key:keys.at(-1)})).toString('base64url'):undefined;
    const stale=compiled.usesFts&&store.prepare("SELECT 1 FROM facta_coverage_index WHERE projection_key='text' AND state<>'current' LIMIT 1").get();
    return {rows:[...byKey.values()],next,complete:!next,coverage:stale?'partial':'current',readUnits:{candidatePages:1,nodeBatches:1,incidenceBatches:1},plan,contextPlan};
  })();
}
export function queryText(predicates,limit=12,after){
  return print(list('facta-query@1',list('find','s'),list('node','s',...predicates),list('limit',String(limit)),...(after?[list('after',after)]:[])));
}
export const rolePredicate=(family,role,target)=>list('role',family,role,addressAst(target));
