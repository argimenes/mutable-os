/** Read and match native Entity-linked wording for the invoking Document only.
 * The Flint lease owns the source, and the panel owns one detached observation
 * at its captured revision. Canonical eligibility and ordered pages still
 * belong to the existing Graph reader.
 * Glossary. [Entity](../../../ontology/glossary.md#concept-entity) is the qualified
 * target. [Text gap](../../../ontology/glossary.md#term-text-gap) is a Block-local
 * scalar boundary; [Segment](../../../ontology/glossary.md#term-segment) locates
 * one authored extent. */
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import { entityReferenceKey, isLocalEntityGuid, qualifyEntityReference } from '../../media/knowledge-reference.mjs';
import { entityTypes } from '../../extensions/edition-mentions.mjs';
import type { KnowledgeTarget } from '../knowledge-contracts.mts';

/** Provisional exploratory limits, charged only on explicit linked-text demand.
 * The header limit includes unsupported headers. The scalar budget counts
 * requested extent lengths (including a failed read), not whole Blocks. */
const referenceHeaderBudget = 2000;
const linkedScalarBudget = 100000;

export interface OpenedLinkedExtent {
  /** Qualified local Entity named by the native Property. */
  readonly target: KnowledgeTarget;
  /** Live Property handle, interpretable at the returned owner revision. */
  readonly property: number;
  /** Local Text Block containing this range. */
  readonly block: string;
  /** Inclusive/exclusive scalar gaps in this Block. */
  readonly start: number;
  readonly end: number;
  /** Exact authored wording read from this extent. */
  readonly wording: string;
  /** Normalized comparison key, valid for this detached revision only. */
  readonly key: string;
}
export interface OpenedLinkTextObservation {
  /** Document owner and revision qualified by the invoking lease. */
  readonly owner: string;
  readonly revision: number;
  /** Eligible single-range native reference observations. */
  readonly extents: readonly OpenedLinkedExtent[];
  /** Headers inspected in this observation, including unsupported ones. */
  readonly inspected: number;
  /** Inspected references which could not supply eligible local wording. */
  readonly unsupported: number;
  /** A workload limit prevented inspecting the remainder. */
  readonly truncated: boolean;
}
export interface OpenedLinkTextMatch {
  /** Exact qualified target sent to the canonical member query. */
  readonly target: KnowledgeTarget;
  /** Number of matching native extents observed for this target. */
  count: number;
  /** At most two distinct actual wordings with their exact provenance. */
  examples: OpenedLinkedExtent[];
}

/** Capture only actual eligible singly anchored links through the live lease.
 * No native change, snapshot, whole-text reconstruction or Graph acquisition.
 * Caller pins and rechecks the invocation around this synchronous operation. */
export function observeOpenedLinkText(lease: Resource, cabinet: string, legacyBound: boolean): OpenedLinkTextObservation {
  const extents: OpenedLinkedExtent[] = [];
  const revision = lease.revision;
  let inspected = 0;
  let unsupported = 0;
  let chargedScalars = 0;
  let truncated = false;
  references: for (const type of entityTypes) {
    for (const header of lease.semantics.headers(type)) {
      if (inspected >= referenceHeaderBudget) {
        truncated = true;
        break references;
      }
      inspected++;
      const target = qualifyEntityReference(header.value, legacyBound ? cabinet : undefined);
      if (!target || target.cabinet !== cabinet || !isLocalEntityGuid(target.id)) {
        unsupported++;
        continue;
      }
      const property = lease.semantics.property(header.id);
      const segment = property?.segments.length === 1 ? property.segments[0] : undefined;
      if (!segment || segment.anchor.kind !== 'range') {
        unsupported++;
        continue;
      }
      const { start, end } = segment.anchor;
      if (end <= start) {
        unsupported++;
        continue;
      }
      if (chargedScalars + end - start > linkedScalarBudget) {
        truncated = true;
        break references;
      }
      chargedScalars += end - start;
      try {
        const editor = lease.editor({ owner: lease.owner, id: segment.block });
        if (end > editor.length) throw Error('Linked extent exceeds current Text.');
        const wording = editor.readRange(start, end);
        if (!wording.isWellFormed() || !wording.length) throw Error('Linked wording unavailable.');
        extents.push({ target: { ...target }, property: header.id, block: segment.block, start, end,
          wording, key: wording.normalize('NFKC').toLowerCase() });
      } catch {
        unsupported++;
      }
    }
  }
  if (lease.revision !== revision || lease.closed) throw Error('The linked-text source changed.');
  return { owner: lease.owner, revision, extents, inspected, unsupported, truncated };
}

/** Filter the bounded captured wording using the same normalized literal
 * comparison as canonical Name/Alias search. Group matches by exact Entity
 * identity before pagination. No new native read or Graph request occurs here.
 * A blank query is reserved for the existing membership-browse operation. */
export function matchOpenedLinkText(observation: OpenedLinkTextObservation, term: string, match: 'exact' | 'contains') {
  const matches = new Map<string, OpenedLinkTextMatch>();
  if (!term.trim()) return matches;
  const key = term.normalize('NFKC').toLowerCase();
  for (const extent of observation.extents) {
    if (match === 'exact' ? extent.key !== key : !extent.key.includes(key)) continue;
    const targetKey = entityReferenceKey(extent.target)!;
    const existing = matches.get(targetKey);
    if (existing) {
      existing.count++;
      if (existing.examples.length < 2 && !existing.examples.some(example => example.wording === extent.wording))
        existing.examples.push(extent);
    } else {
      matches.set(targetKey, { target: extent.target, count: 1, examples: [extent] });
    }
  }
  return matches;
}
