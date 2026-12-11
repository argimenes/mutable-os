/** Document-local mention membership. Acquire the type index on opening an instrument.
 * Text-only rebasing leaves membership alone. Resolve scalar gaps at navigation time.
 *
 * Glossary
 * [Segment](../../ontology/glossary.md#term-segment) — identified local mention extent.
 */
import { editionProperties, readableTypes } from '../media/vocabulary.mjs';
import { entityReferenceKey } from '../media/knowledge-reference.mjs';
export const entityTypes = readableTypes(editionProperties.entityReference);
/** Open a live inventory for one edition. Publish both old and new reference
 * keys once per observed membership delta. Ordinary offset rebasing keeps the
 * same Property and Segment handles and publishes no membership change. */
export function observeMentions(view, changed, cabinet) {
  const { lease, surfaces } = view,
    byHeader = new Map(),
    segmentHeader = new Map(),
    groups = new Map();
  function replaceProperty(id, affected) {
    const old = byHeader.get(id),
      property = lease.semantics.property(id);
    const key = property && entityTypes.includes(property.type) ? entityReferenceKey(property.value, cabinet) : undefined;
    const next =
      key !== undefined
        ? { entity: key, segments: property.segments.map((s) => s.id) }
        : undefined;
    if (old?.entity === next?.entity && old?.segments.join() === next?.segments.join())
      return;
    if (old) {
      affected?.add(old.entity);
      for (const segment of old.segments) segmentHeader.delete(segment);
      const group = groups.get(old.entity);
      group.delete(id);
      if (!group.size) groups.delete(old.entity);
      byHeader.delete(id);
    }
    if (next) {
      affected?.add(next.entity);
      for (const segment of next.segments) segmentHeader.set(segment, id);
      byHeader.set(id, next);
      const group = groups.get(next.entity) ?? new Map();
      groups.set(next.entity, group);
      group.set(id, next.segments);
    }
  }
  for (const type of entityTypes)
    for (const h of lease.semantics.headers(type)) replaceProperty(h.id);
  const releases = [...surfaces.values()].map((s) =>
    s.editor.subscribe((delta) => {
      const ids = new Set(delta.headers ?? []);
      for (const change of delta.properties) {
        if (change.kind === 'created' && entityTypes.includes(change.after.type))
          ids.add(lease.semantics.segment(change.after.segment)?.header.id);
        if (change.kind === 'retired') ids.add(segmentHeader.get(change.before.segment));
      }
      const affected = new Set();
      for (const id of ids) if (Number.isInteger(id)) replaceProperty(id, affected);
      if (affected.size) changed([...affected]);
    }),
  );
  return {
    groups,
    close() {
      for (const release of releases) release();
    },
  };
}
