/** The issuing editor lends Scry a revision-pinned review of eligible local text. All lease
 * access stays here. Search has no subscription or background input path.
 *
 * Glossary. [Text gaps](../../../ontology/glossary.md#term-text-gap) are zero-based
 * scalar boundaries within one Block. A [Mention](../../../ontology/glossary.md#concept-entity)
 * is an authored reference, never inferred from wording alone. */
import { readCharacterStandoff, type Ref, type Editor } from '../../sdk.ts';
import type { Resource } from '../../application/public.mts';
import { entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { entityTypes } from '../../extensions/edition-mentions.mjs';
import { segmentLogicalWords } from '../../html/cell-runs.ts';
import { wholeReferences, duplicateReason } from './folio-link.mjs';
import { qualifyLiveEntityTarget } from '../document-gateway.mts';
import type { KnowledgeTarget } from '../knowledge-contracts.mts';
import type { ScryPassage } from './scry-source.mts';

/** Placement in the captured Document, with exclusive end. */
type Placement = { block: string; start: number; end: number };
/** Compact eligibility facts survive a change of nominee without another scan. */
export type MentionHit = Readonly<Placement & {
  /** An interior Character endpoint makes the entire interval unavailable. */
  split: boolean;
  /** Only Folio delegates classification to its whole-extent policy. */
  spatialExclusion?(target: KnowledgeTarget): string;
  /** Qualified intersecting referents, with undefined for unresolvable addresses. */
  references: readonly (string | undefined)[];
}>;
type Filter = {
  /** Literal wording as typed in the independent review field. */
  literal: string;
  /** Reject endpoints cutting a logical word. */
  whole: boolean;
  /** Require original casing. */
  sensitive: boolean;
  /** Index in this capture's finite ancestor choices. */
  scope: number;
};
interface Capture {
  /** Present only in a spatial session. Read the live invocation choice. */
  spatialSuppression?(): boolean;
  /** Native authority stays with the opening editor. */
  lease: Resource;
  /** Invoking TextBlock address. */
  source: Ref;
  /** Directed extent frozen on entry to review. */
  passage: ScryPassage;
  /** Cabinet used for exact address qualification. */
  cabinet: string;
  /** Whether this owner can interpret historical lexical Entity IDs. */
  legacyBound: boolean;
  /** Refuse withdrawal, composition or owner change. */
  requireSource(): void;
  /** Logical Edition traversal, independent of mounting. */
  walk(root: Ref): ReturnType<typeof import('../../extensions/edition.mts').walkOwnedEditionBlocks>;
  /** Borrow an existing editor SVG preview or a Folio paper Range without moving the source. */
  preview(range: Placement): (() => void) | undefined;
  /** Synchronous admission at the original owner and revision. */
  install(target: KnowledgeTarget, ranges: Placement[], lifetime: AbortSignal): void;
}

/** Compare literal UTF-16 hits without changing the original scalar coordinate space. */
function literalPattern(filter: Filter) {
  if (!filter.literal) throw Error('Enter mention text.');
  return new RegExp(filter.literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), filter.sensitive ? 'gu' : 'giu');
}

/** Convert monotone UTF-16 boundaries through the editor buffer. Overlapping starts
 * are legal. A word boundary check applies to both ends of the literal. */
function* findLiteralRanges(editor: Editor, filter: Filter) {
  const text = editor.read();
  const pattern = literalPattern(filter);
  const words = filter.whole ? segmentLogicalWords(text) : undefined;
  function insideWord(gap: number) {
    const word = words?.containing(gap);
    return word?.isWordLike && word.index < gap;
  }
  for (let match; (match = pattern.exec(text));) {
    const start = match.index, end = pattern.lastIndex;
    pattern.lastIndex = start + (text.codePointAt(start)! > 0xffff ? 2 : 1);
    if (!insideWord(start) && !insideWord(end))
      yield { block: editor.target.id, start: editor.scalarAt(start), end: editor.scalarAt(end) };
  }
}

/** Classify real positive intersections only. Point annotations and styles coexist. */
function inspectPlacement(capture: Capture, range: Placement, characters: ReturnType<typeof readCharacterStandoff>): MentionHit {
  const { block, start, end } = range;
  const split = characters.toCharacterGap(start) === undefined || characters.toCharacterGap(end) === undefined;
  const suppress = capture.spatialSuppression;
  if (suppress) {
    // These detached identities live only in this generation. The effect
    // path reconstructs each selected hit under its own fresh check.
    const revision = capture.lease.revision;
    let keys: ReturnType<typeof wholeReferences> | undefined;
    return Object.freeze({block,start,end,split,references:[],
      spatialExclusion(target: KnowledgeTarget) {
        if (!suppress()) return '';
        keys ??= wholeReferences(capture.lease,revision,range,capture.cabinet);
        return duplicateReason(keys,target);
      },
    });
  }
  const references: (string | undefined)[] = [];
  for (const { header, segment } of capture.lease.semantics.query(block, { kind: 'intersect', start, end })) {
    const anchor = segment.anchor;
    if (anchor.kind !== 'range' || anchor.start >= end || anchor.end <= start || !entityTypes.includes(header.type)) continue;
    references.push(entityReferenceKey(qualifyLiveEntityTarget(header.value, capture.cabinet, capture.legacyBound)));
  }
  return Object.freeze({ block, start, end, references: Object.freeze(references),
    split });
}

/** Resolve conflict labels against the latest nomination without changing any checks. */
export function exclusion(hit: MentionHit, nominee?: KnowledgeTarget) {
  if (hit.split) return 'Splits a Character';
  if (hit.spatialExclusion) return nominee ? hit.spatialExclusion(nominee) : 'Choose an Entity';
  if (hit.references.includes(undefined)) return 'Unresolved reference';
  if (!nominee) return 'Choose an Entity';
  if (hit.references.some(key => key !== entityReferenceKey(nominee))) return 'Overlaps another Entity';
  if (hit.references.length) return 'Already linked to this Entity';
  return '';
}

/** Reject duplicate and intersecting targets while allowing touching endpoints.
 * Sorting a copy preserves the original procedural receipt order. */
export function hasOverlap(hits: readonly Placement[]) {
  const ordered = [...hits].sort((a,b) => a.block === b.block ? a.start - b.start : a.block < b.block ? -1 : 1);
  return ordered.some((hit,i) => i > 0 && hit.block === ordered[i-1].block && hit.start < ordered[i-1].end);
}

/** Open one exact review. Only this closure can attest membership of the latest
 * completed generation. The immutable owner revision also pins word boundaries,
 * scope and the exact case variant at each discovered range. */
/* <site id="flint.review-live-mentions" contributes="assertion:FaithfulReferenceAuthorship assertion:CharacterBoundaryCoherence"/> */
export function openMentionReview(capture: Capture) {
  const { lease, source, passage, requireSource } = capture;
  requireSource();
  const scopes: { label: string; root: Ref }[] = [];
  for (let parent = lease.parent(source); parent; parent = lease.parent(parent.parent)) {
    const type = lease.type(parent.parent);
    const label = type === 'ink/page@1' ? 'Page' : type === 'core/container@1' ? 'Container' : '';
    if (label && !scopes.some(item => item.label === label)) scopes.push({ label, root: parent.parent });
  }
  const page = scopes.findIndex(item => item.label === 'Page');
  scopes.push({ label: page < 0 ? 'Document · no enclosing Page' : 'Document', root: lease.root });
  const original = inspectPlacement(capture, { block: source.id, start: passage.start, end: passage.end },
    readCharacterStandoff(lease.editor(source)));
  let generation: { signal: AbortSignal; filter: Filter; members: Set<MentionHit> } | undefined;

  /** Collect exact verified ranges, excluding rediscovery of the pinned original.
   * Yield every 64 visits or hits as a responsiveness choice, never a result limit.
   * A failed walk cannot attest coverage. A failed Block read leaves verified peers. */
  async function find(filter: Filter, signal: AbortSignal) {
    generation = undefined;
    requireSource();
    signal.throwIfAborted();
    if (!filter.literal) throw Error('Enter mention text.');
    const rows: MentionHit[] = [];
    const root = scopes[filter.scope].root;
    let unreadable = 0, skipped = 0, visited = 0, work = 0;
    const pause = async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      signal.throwIfAborted();
      requireSource();
    };
    for (const block of capture.walk(root)) {
      if (++work % 64 === 0) await pause();
      if (!block.text) { if (!block.parent) skipped++; continue; }
      const begin = rows.length;
      try {
        const editor = lease.editor(block.ref);
        const characters = readCharacterStandoff(editor);
        for (const range of findLiteralRanges(editor, filter)) {
          if (++work % 64 === 0) await pause();
          if (range.block === original.block && range.start === original.start && range.end === original.end) continue;
          rows.push(inspectPlacement(capture, range, characters));
        }
        visited++;
      } catch (error) {
        signal.throwIfAborted();
        requireSource();
        if (error instanceof RangeError) throw error;
        rows.length = begin;
        unreadable++;
      }
    }
    signal.throwIfAborted();
    requireSource();
    generation = { signal, filter, members: new Set(rows) };
    return { rows, unreadable, skipped, visited };
  }

  /** Revalidate checked members by touched Block, with one character view per
   * participant. No await separates the last check from native admission. */
  function link(hits: readonly MentionHit[], target: KnowledgeTarget, lifetime: AbortSignal) {
    requireSource();
    lifetime.throwIfAborted();
    if (!generation || generation.signal.aborted || !hits.length ||
        (capture.spatialSuppression ? new Set(hits).size !== hits.length : hasOverlap(hits)) ||
        target.cabinet !== capture.cabinet)
      throw Error('Review the current selection again.');
    const pattern = literalPattern(generation.filter);
    const groups = new Map<string, MentionHit[]>();
    for (const hit of hits) {
      if (hit !== original && !generation.members.has(hit)) throw Error('Mention results changed.');
      const group = groups.get(hit.block) ?? [];
      group.push(hit);
      groups.set(hit.block, group);
    }
    for (const [id, group] of groups) {
      const editor = lease.editor({ owner: lease.owner, id });
      const characters = readCharacterStandoff(editor);
      for (const hit of group) {
        const wording = editor.readRange(hit.start, hit.end);
        pattern.lastIndex = 0;
        if (hit === original ? wording !== passage.wording : pattern.exec(wording)?.[0] !== wording)
          throw Error('The selected wording changed.');
        const reason = exclusion(inspectPlacement(capture, hit, characters), target);
        if (reason) throw Error(reason);
      }
    }
    requireSource();
    capture.install(target, hits.map(({block,start,end}) => ({block,start,end})), lifetime);
  }
  return {
    original, scopes: scopes.map(item => item.label), initial: capture.spatialSuppression || page < 0 ? scopes.length - 1 : page,
    find, link,
    preview(hit: MentionHit) { requireSource(); return capture.preview(hit); },
    /** Materialise short context only for the visible page or active reveal. */
    excerpt(hit: MentionHit) {
      requireSource();
      const editor = lease.editor({ owner: lease.owner, id: hit.block });
      const before = editor.readRange(Math.max(0, hit.start - 38), hit.start);
      const after = editor.readRange(hit.end, Math.min(editor.length, hit.end + 38));
      const wording = editor.readRange(hit.start, Math.min(hit.end, hit.start + 72));
      return { before, wording: wording + (hit.end - hit.start > 72 ? '…' : ''), after };
    },
  };
}
export type MentionReview = ReturnType<typeof openMentionReview>;
