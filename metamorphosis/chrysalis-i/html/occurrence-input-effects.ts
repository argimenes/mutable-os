/** Optional native occurrence input/effect borrow. The gateway owns the text
 * writer, the mounted projection and exact local receipt; participants own
 * their presentation state. No callback supplies a different Document writer.
 * Glossary: [Text gap](../../ontology/glossary.md#term-text-gap) — Block scalar gap.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — mounted native view.
 */
import type { Delta, Receipt } from '../sdk.ts';

export interface FreshOccurrenceInput {
  readonly event: InputEvent;
  /** Ordered scalar target of this actual native input. */
  readonly start: number;
  readonly end: number;
  /** Exact owner revision at input observation. */
  readonly revision: number;
}
export type InputSettlement = 'blur' | 'composition' | 'clipboard' | 'history' | 'navigation' | 'save' | 'dispose';
export interface LocalOccurrenceReceipt {
  /** Actual writer result and synchronous delta for this Block, if changed here. */
  readonly receipt: Receipt;
  readonly delta?: Delta<import('../sdk.ts').BlockAddress>;
  readonly kind: 'replace' | 'undo' | 'redo' | 'surroundRange';
}
export interface OccurrenceInputParticipant {
  beforeInput(input: FreshOccurrenceInput): 'delegate' | 'consume' | 'recompute';
  keydown(event: KeyboardEvent): boolean;
  settle(reason: InputSettlement): void;
  /** True only while this occurrence owns a live or pending effect. */
  observesReceipts(): boolean;
  localReceipt(receipt: LocalOccurrenceReceipt): void;
  /** A change not installed by this occurrence cannot renew its local capture. */
  withdrawn(): void;
}
export interface GeneratedTextRun {
  /** Consumer-owned node; no canonical text extent. */
  readonly element: HTMLElement;
  /** Block scalar gap in the current native version. */
  readonly gap: number;
}
export interface OccurrenceInputEffects {
  register(participant: OccurrenceInputParticipant): () => void;
  /** True while an actual local native admission is synchronously underway. */
  dispatching(): boolean;
  /** Install physically typed input for the exact captured source. */
  literal(start: number, end: number, text: string, revision: number): Receipt | undefined;
  /** Install literal text at both seams through the approved owner operation. */
  surround(start: number, end: number, prefix: string, suffix: string, revision: number): Receipt | undefined;
  settle(reason: InputSettlement): void;
  /** Paint only the supplied sparse generated runs at current eligible gaps. */
  setRuns(runs: readonly GeneratedTextRun[]): void;
  /** Whether a collapsed selection at the run lies on its earlier or later visual side. */
  side(element: HTMLElement): 'before' | 'after' | undefined;
  place(element: HTMLElement, side: 'before' | 'after'): void;
}
