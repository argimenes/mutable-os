/** Pure Folio distribution and one pending frame per connector demand.
 * Glossary. [Property](../../../ontology/glossary.md#term-property) is a
 * distinct live assertion. [Frame](../../../ontology/glossary.md#term-layout-frame)
 * presents a half-open interval of Block-local scalar gaps on a one-based page. */

/** Separate the Document set, per-page sets and physical destinations.
 * Missing parts make absence uncertain even when another part is placed.
 * Keep cuts only during this pass and never borrow whole text for a point. */
export function projectMentions(items,intersections) {
  const pages=new Map(),properties=new Set(),blocks=new Set(),segments=new Set(),cuts=new Map();
  // Current number of parts lacking full positive coverage, including points.
  let unplaced=0;
  for (const {id,authored,nomination,parts} of items) {
    if (nomination!=='NOMINATED' || properties.has(id)) continue;
    properties.add(id);
    for (const part of parts) {
      const {block,anchor}=part;
      blocks.add(block);
      segments.add(part.id);
      if (anchor.kind!=='range' || !(anchor.start<anchor.end)) {unplaced++;continue;}
      const pieces=intersections(part,cuts);
      let through=anchor.start,complete=true;
      for (const piece of pieces) {
        if (piece.start!==through) complete=false;
        through=piece.end;
        const page=pages.get(piece.page)??{properties:new Set(),pieces:[]};
        pages.set(piece.page,page);
        page.properties.add(id);
        page.pieces.push({...piece,property:id,authored,segment:part.id,anchor});
      }
      if (!complete || through!==anchor.end) unplaced++;
    }
  }
  return {pages,blocks,segments,unplaced,documentCount:properties.size};
}

/** Intersect viewport CSS rectangles. A touching edge supplies no endpoint. */
export function clipRect(a,b) {
  if (!a || !b) return;
  const left=Math.max(a.left,b.left),right=Math.min(a.right,b.right);
  const top=Math.max(a.top,b.top),bottom=Math.min(a.bottom,b.bottom);
  if (right>left && bottom>top) return {left,right,top,bottom};
}

/** Schedule one read-then-paint turn. A scroll never cancels an outstanding
 * remeasurement. A delivered callback after scope withdrawal has no authority. */
export function fragmentSchedule(paint,request=requestAnimationFrame,cancel=cancelAnimationFrame) {
  let pending,dirty=false,closed=false;
  return {
    request(invalid) {
      if (closed) return;
      dirty ||= invalid;
      pending??=request(()=>{
        pending=undefined;
        if (closed) return;
        const measure=dirty;
        dirty=false;
        paint(measure);
      });
    },
    close() {
      closed=true;
      if (pending!==undefined) cancel(pending);
    },
  };
}
