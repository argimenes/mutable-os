/** Experiment-private installed identities. A Facta resident opts in once.
 * History retains reversible images. This map retains only last touched
 * revisions until exact acknowledgement or resident disposal.
 * Glossary: ../../ontology/glossary.md#term-checkpoint, #term-owner.
 */
import type { Edit } from './document-edit.ts';

/** Only the successful installation guard writes these maps. */
export interface PendingEffects {
  /** Owner-local Block IDs stamped by editor, property or relationship edits. */
  blocks: Map<string, number>;
  /** Text targets whose complete local segment generation may have changed. */
  targets: Map<string, number>;
  /** Session header handles, including removed and reassigned extents. */
  headers: Map<number, number>;
  /** Stable segment handles for local endpoint edits, never local mark keys. */
  segments: Map<number, number>;
  /** Serialized parent and role pairs needing sibling order evaluation. */
  orders: Map<string, number>;
  /** Read the graph's first admission rank for generated members at Save.
   * Bound lazily by the graph when a new or replayed member is activated. */
  admissionRank?: (id: string) => number | undefined;
  /** Successful commits since admission, including replay, excluding no-ops. */
  installs: number;
}
export const checkpointEffects = new WeakMap<object, PendingEffects>();

/** Coalesce effects before publication, without calling a provider or
 * materialising any anchor. A missing internal participant seals the writer. */
export function recordInstalledEffects(authority: object, edit: Edit, revision: number) {
  const pending = checkpointEffects.get(authority);
  if (!pending) return;
  pending.installs++;
  for (const part of [edit.text, ...(edit.participants ?? [])]) {
    if (!part) continue;
    pending.blocks.set(part.state.ref.id, revision);
    if (part.splice || part.splices) pending.targets.set(part.state.ref.id, revision);
    for (const header of part.headers ?? []) pending.headers.set(header, revision);
    for (const image of part.properties) {
      const mark = image.kind === 'retired' ? image.before : image.after;
      pending.segments.set(mark.segment, revision);
    }
  }
  for (const { before, after } of edit.semantics?.headers ?? []) {
    if (before) pending.headers.set(before.id, revision);
    if (after) pending.headers.set(after.id, revision);
  }
  for (const { before, after } of edit.semantics?.bindings ?? []) {
    if (before) pending.headers.set(before.property, revision);
    if (after) pending.headers.set(after.property, revision);
  }
  if (edit.component) {
    if (!edit.component.blockId) throw Error('Unknown checkpoint component');
    pending.blocks.set(edit.component.blockId, revision);
  }
  if (edit.relationship) {
    const effects = edit.relationship.checkpointEffects;
    if (!effects) throw Error('Unknown checkpoint membership');
    for (const id of effects.blocks) pending.blocks.set(id, revision);
    for (const id of effects.members) pending.targets.set(id, revision);
    for (const pair of effects.orders) pending.orders.set(JSON.stringify(pair), revision);
  }
}
