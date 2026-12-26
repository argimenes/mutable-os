/** Connect one mounted Edition to CARDex with explicit identity reads. The
 * Edition retains selection and native coordinates. No subscription, file read
 * or copy of the Document is needed to capture one selected mark.
 *
 * Glossary
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — boundary counted from the start of the named Text Block.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted view of a source.
 */
import { isNominated } from '../media/entity-qualification.mjs';
import type { EditionSource } from './edition-context.mts';
import type { LiveStandoff, StandoffAddress, StandoffEditionSource } from '../mutable/standoff-contracts.mts';
import { qualifyEntityReference } from '../media/knowledge-reference.mjs';
import { editionProperties } from '../media/vocabulary.mjs';

/** Read and navigate only the exact authored mark currently lent by this Edition. */
export function createEditionStandoffSource(source: EditionSource): StandoffEditionSource {
  const { lease, surfaces, signal } = source;
  function resolveLiveSegment(address: StandoffAddress, cabinet: string) {
    signal.throwIfAborted();
    if (address.document !== lease.owner) return;
    const handle = lease.semantics.handleForAuthoredId(address.property);
    const mark = handle === undefined ? undefined : lease.semantics.property(handle);
    if (!mark || !isNominated(mark) || mark.type !== editionProperties.entityReference) return;
    const target = qualifyEntityReference(mark.value, cabinet);
    if (!target || target.cabinet !== cabinet) return;
    for (const segment of mark.segments) {
      const editor = source.readTextEditor?.(segment.block) ?? surfaces.get(segment.block)?.editor;
      if (editor) return { target, segment, editor };
    }
  }
  function resolveDirect(address: StandoffAddress, cabinet: string): LiveStandoff | undefined {
    const current = resolveLiveSegment(address, cabinet);
    if (!current) return;
    const { target, segment: { anchor }, editor } = current;
    const excerpt = anchor.kind === 'range'
      ? editor.readRange(anchor.start, Math.min(anchor.end, anchor.start + 160))
      : 'Point';
    const saved = lease.dirty ? undefined : source.savedReferenceSource?.();
    return { ...address, target, excerpt, ...(saved && { binding: { ...saved, document: lease.owner } }) };
  }
  function matchingBorrow(address: StandoffAddress, cabinet: string) {
    for (const reader of source.boundStandoffFor?.(address.document) ?? []) {
      const mark = reader.resolve(address, cabinet);
      if (mark) return { reader, mark };
    }
  }
  return {
    capture(cabinet) {
      signal.throwIfAborted();
      const borrowed = source.focusedBoundStandoff?.();
      if (borrowed) return borrowed.capture(cabinet);
      const surface = source.selected();
      const selection = surface?.selection();
      if (!surface || !selection || surface.composing()) return [];
      const start = Math.min(selection.anchor, selection.head);
      const end = Math.max(selection.anchor, selection.head);
      const hits = lease.semantics.query(surface.editor.target.id,
        start === end ? { kind: 'at', at: start } : { kind: 'intersect', start, end });
      const selected = new Map<string, LiveStandoff>();
      for (const { header } of hits) {
        if (header.type !== editionProperties.entityReference) continue;
        const property = lease.semantics.authoredId(header.id);
        if (!property || selected.has(property)) continue;
        const value = resolveDirect({ document: lease.owner, property }, cabinet);
        if (value) selected.set(property, value);
        if (selected.size === 32) break;
      }
      return [...selected.values()];
    },
    resolve(address, cabinet) {
      return resolveDirect(address, cabinet) ?? matchingBorrow(address, cabinet)?.mark;
    },
    navigate(address, cabinet) {
      const current = resolveLiveSegment(address, cabinet);
      if (!current) {
        const borrowed = matchingBorrow(address, cabinet);
        if (!borrowed) throw Error('The exact mark is not currently presented in this Edition.');
        return borrowed.reader.navigate(address, cabinet);
      }
      const { anchor } = current.segment;
      const surface = source.revealTextBlock?.(current.segment.block) ?? surfaces.get(current.segment.block);
      if (!surface) throw Error('The exact mark has no eligible Text surface.');
      surface.restore(anchor.kind === 'range' ? anchor.start : anchor.at,
        anchor.kind === 'range' ? anchor.end : anchor.at);
    },
  };
}
