/** Format 4 representation policy for private graph Documents. The caller
 * supplies a detached whole image at admission or explicit full export.
 * Text, payload arrays, field order and actual role positions are untouched.
 * Glossary: ../../../ontology/glossary.md#term-order, #concept-document. */
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
export const byIdentity = (a, b) => compare(a.id, b.id);

/** Derive presentation traversal from owned edges only. An iterative walk
 * bounds the JS stack even for a deep owner. Never omit an unvisited member
 * or use a record's arrival position as a tie breaker. */
export function enumerateGraph(file) {
  const members = new Map(file.blocks.map((block) => [block.id, block]));
  const children = new Map();
  for (const edge of file.relations) {
    if (edge.kind !== 'owned') continue;
    if (!children.has(edge.subject)) children.set(edge.subject, []);
    children.get(edge.subject).push(edge);
  }
  const blocks = [],
    pending = [file.root];
  while (pending.length) {
    const id = pending.pop(),
      block = members.get(id);
    if (!block) throw Error('Duplicate or missing graph membership');
    members.delete(id);
    blocks.push({ ...block, properties: [...block.properties].sort(byIdentity) });
    const edges = children.get(id) ?? [];
    edges.sort((a, b) => compare(a.role, b.role) || a.order - b.order || byIdentity(a, b));
    for (let i = edges.length - 1; i >= 0; i--) pending.push(edges[i].object.id);
  }
  if (blocks.length !== file.blocks.length) throw Error('Disconnected graph membership');
  return {
    ...file,
    blocks,
    relations: [...file.relations].sort(byIdentity),
    standoff: file.standoff
      .map((property) => ({ ...property, segments: [...property.segments].sort(byIdentity) }))
      .sort(byIdentity),
  };
}
