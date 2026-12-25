/** Read and renew one directed source extent at an eligible Document occurrence.
 * No physical geometry or authorial History is needed for logical motion.
 * Glossary. [Text gap](../../../ontology/glossary.md#term-text-gap) counts Unicode
 * scalars from the Block start until the pinned owner revision retires. */
import { readCharacterStandoff } from '@metamorphosis/chrysalis-i1';
import type { Editor } from '../../sdk.ts';
import type { KnowledgeTarget } from '../knowledge-contracts.mts';
import type { LiveLinkedTextDemand } from './scry-link-text.mts';
import type { PresentationInspection } from '@metamorphosis/chrysalis-i1/html';
import type { ContextInstrumentHost } from './context-menu.mts';
import { segmentLogicalWords } from '../../html/cell-runs.ts';

/** Exact detached wording and the native direction of one half-open range. */
export interface ScryPassage {
  readonly anchor: number;
  readonly head: number;
  readonly start: number;
  readonly end: number;
  readonly wording: string;
}

/** Read the selected Block's scalar interval verbatim and keep its direction. */
export function readScryPassage(editor: Editor, anchor: number, head: number): ScryPassage {
  const start = Math.min(anchor, head), end = Math.max(anchor, head);
  return { anchor, head, start, end, wording: editor.readRange(start, end) };
}

export interface ScryEdgeMotion {
  /** Which document-order endpoint to move, irrespective of selection direction. */
  readonly edge: 'start' | 'end';
  /** Earlier or later in the native Block's text. */
  readonly direction: 'previous' | 'next';
  /** Logical character or word-like run. */
  readonly unit: 'grapheme' | 'word';
}

/** Move one edge through the existing Unicode segmentation policies. A word
 * step selects the previous word start or next word end and skips separators.
 * A step that would empty or reverse the extent simply refuses. */
export function adjustScryPassage(editor: Editor, source: ScryPassage, motion: ScryEdgeMotion) {
  const at = source[motion.edge];
  const characters = readCharacterStandoff(editor);
  let moved: number | undefined;
  if (motion.unit === 'grapheme') {
    const gap = characters.toCharacterGap(at);
    if (gap !== undefined) {
      const adjacent = characters.adjacentGap(gap, motion.direction);
      if (adjacent !== undefined) moved = characters.toScalarGap(adjacent);
    }
  } else {
    const unit = editor.unitAt(at);
    for (const word of segmentLogicalWords(editor.read())) {
      if (!word.isWordLike) continue;
      const boundary = motion.direction === 'previous' ? word.index : word.index + word.segment.length;
      if (motion.direction === 'previous' && boundary >= unit) break;
      if (motion.direction === 'next' && boundary <= unit) continue;
      const scalar = editor.scalarAt(boundary);
      if (characters.toCharacterGap(scalar) === undefined) continue;
      moved = scalar;
      if (motion.direction === 'next') break;
    }
  }
  if (moved === undefined) return;
  const start = motion.edge === 'start' ? moved : source.start;
  const end = motion.edge === 'end' ? moved : source.end;
  if (start >= end) return;
  return source.anchor > source.head ? readScryPassage(editor, end, start) : readScryPassage(editor, start, end);
}

export interface ScrySource {
  /** Contextual offer and compact presenter, independent of an admitted Window. */
  readonly host: ContextInstrumentHost;
  /** Carry the issuing pane's temporary concealment across a menu-to-Window handoff. */
  holdContextSpace?(lifetime: AbortSignal): void;
  /** Invoking occurrence's clipping pane and geometry inspection. */
  readonly pane: HTMLElement;
  readonly inspection: PresentationInspection;
  readonly lifetime: AbortSignal;
  /** Source direction and detached wording at initial capture. */
  readonly passage: ScryPassage;
  /** Check the original occurrence and owner revision. */
  requireSource(): void;
  /** Borrow its existing temporary selection preview. */
  preview(passage: ScryPassage): () => void;
  /** Read and renew one legal edge without a native edit. */
  adjust(passage: ScryPassage, motion: ScryEdgeMotion): ScryPassage | undefined;
  /** Explicit review borrows a private exact-source reader, never the owning lease. */
  reviewMentions(passage: ScryPassage, cabinet: string): import('./flint-reviewed-mentions.mts').MentionReview;
  /** One demand for the current Document's authored reference membership. */
  liveDemand(cabinet: string, lifetime: AbortSignal): LiveLinkedTextDemand;
  /** Withdraw obsolete native authority after an unrelated owner edit. */
  observeWithdrawal(withdraw: () => void): () => void;
  /** Return eligible native focus and restored direction. */
  restore(): void;
  /** Admit one native Link, or replacement and Link over the passed live extent. */
  write(target: KnowledgeTarget, passage: ScryPassage, lifetime: AbortSignal, replacement?: string): void;
}
