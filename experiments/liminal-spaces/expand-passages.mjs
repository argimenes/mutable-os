// Offline one-hop demonstration over ONE already-authorized saved SQL projection.
// No provider, vector search, filesystem discovery, grants or document writes.
import assert from 'node:assert/strict';
import {planPassages,verifyPassage} from '../../src/retrieval/passages.mjs';
import {decodeAuthoredValue} from '../../src/history/preplan-spike/authored-values.mjs';

export function expandPassage(projection, hitId, maxTokens=384) {
  assert(Number.isSafeInteger(maxTokens) && maxTokens>=0);
  const chunks=planPassages(projection), hit=chunks.find(c=>c.id===hitId);
  assert(hit,'Unknown eligible passage');
  const blocks=new Map(projection.blocks.map(b=>[b.block.guid,b]));
  const anchors=span=>{
    if(span.provenance.supplement)return [];
    const block=blocks.get(span.blockGuid);
    return block.segments.filter(s=>{
      if(s.isDeleted || s.typename!=='liminal/note-anchor' || s.resolution!=='direct')return false;
      // The SQL point column may be UTF-16. The preserved authored coordinates
      // use the native paragraph Cell convention used by these source spans.
      const raw=decodeAuthoredValue(JSON.parse(s.attributes));
      return raw.isZeroWidth ? raw.start>=span.start && (raw.start<span.end ||
        raw.start===span.end && span.end===block.block.cellCount) : raw.start<span.end && raw.end>=span.start;
    });
  };
  function link(source,note){
    const space=note.provenance.supplement;
    if(!space?.noteId || space.ownerId!==projection.resource.rootBlockGuid && space.ownerId!==source.provenance.pageId)return [];
    return anchors(source).filter(a=>a.value===space.noteId).map(a=>a.guid);
  }
  const related=[];
  for(const other of chunks){
    if(other===hit)continue;
    const segments=new Set();
    for(const a of hit.spans)for(const b of other.spans)
      for(const id of [...link(a,b),...link(b,a)])segments.add(id);
    if(!segments.size || other.tokens>maxTokens)continue;
    verifyPassage(projection,other);
    related.push({text:other.text,spans:other.spans,segmentIds:[...segments],reason:'authored-association'});
    maxTokens-=other.tokens;
  }
  return related;
}
