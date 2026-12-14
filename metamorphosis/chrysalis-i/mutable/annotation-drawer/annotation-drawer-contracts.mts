/** Published shapes of the Semantex presentation and the optional property
 * contributions. These shapes confer no Document or Knowledge authority.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) owns this presentation.
 */
import type { JsonValue, SegmentHit, Ref } from '../../sdk.ts';
import type { Resource } from '../../application/public.mts';

type Accessor<T> = () => T;
export type DrawerGesture = Pick<MouseEvent, 'shiftKey'>;
export interface DrawerField {
  /** Local field key and visible caption. */
  key: string;
  label: string;
  /** Current draft string. The contributor validates the eventual value. */
  value: string;
  kind: 'color' | 'number' | 'text' | 'select';
  options?: readonly { value: string; label: string }[];
}
export interface StyledLabel {
  /** Human-readable caption and optional type-owned marker. */
  text: string;
  icon?: string;
  /** Detached style values. No authored drawing or lifecycle callbacks. */
  weight?: 'bold';
  slant?: 'italic';
  colour?: string;
  stroke?: string;
}
export interface DrawerMark {
  /** This strip's local keyed identity. */
  identity: string;
  presentation: Accessor<StyledLabel>;
  selected: Accessor<boolean>;
  select(): void;
}
export interface DrawerAction {
  identity: string;
  glyph: Accessor<string>;
  name: Accessor<string>;
  enabled: Accessor<boolean>;
  run(): void;
}
export interface DrawerPlacement {
  /** CSS pixels relative to the viewport. */
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  /** Horizontal caret position from the panel's left edge, in CSS pixels. */
  seam?: number;
  docked: boolean;
}
export interface AnnotationDrawerController {
  placement: Accessor<DrawerPlacement>;
  hasMarks: Accessor<boolean>;
  marks: Accessor<readonly DrawerMark[]>;
  activeCaption: Accessor<string>;
  activeDetail: Accessor<string>;
  inlineActions: Accessor<readonly DrawerAction[]>;
  canClose: Accessor<boolean>;
  close(event?: DrawerGesture): void;
  canMovePreviousWord: Accessor<boolean>;
  movePreviousWord(event?: DrawerGesture): void;
  canMoveEarlier: Accessor<boolean>;
  moveEarlier(event?: DrawerGesture): void;
  canMoveLater: Accessor<boolean>;
  moveLater(event?: DrawerGesture): void;
  canMoveNextWord: Accessor<boolean>;
  moveNextWord(event?: DrawerGesture): void;
  hasRangeExtentActions: Accessor<boolean>;
  canExtend: Accessor<boolean>;
  canShorten: Accessor<boolean>;
  extend(event: DrawerGesture): void;
  shorten(event: DrawerGesture): void;
  canShowMore: Accessor<boolean>;
  toggleMore(event?: DrawerGesture): void;
  empty: Accessor<boolean>;
  emptyCaption: Accessor<string>;
  emptyDetail: Accessor<string>;
  canAddAnchor: Accessor<boolean>;
  addAnchor(event?: DrawerGesture): void;
  moreOpen: Accessor<boolean>;
  canExtendStart: Accessor<boolean>;
  canShortenStart: Accessor<boolean>;
  extendStart(): void;
  shortenStart(): void;
  fields: Accessor<readonly DrawerField[]>;
  editField(change: { key: string; value: string }): void;
  applyField(): void;
  cancelField(): void;
  hasLinkedSegments: Accessor<boolean>;
  segments: Accessor<readonly { id: number; label: string; selected: boolean }[]>;
  selectSegment(id: number): void;
  canRemoveSegment: Accessor<boolean>;
  removeSegment(): void;
  singleSegment: Accessor<boolean>;
  canRemoveAnnotation: Accessor<boolean>;
  removeAnnotation(): void;
  canEditExtent: Accessor<boolean>;
  editExtent(): void;
  canReveal: Accessor<boolean>;
  reveal(): void;
  feedback: Accessor<string>;
}

/** Property-owned optional Instrument contribution. A visual sample callback
 * is never offered a lease, authoring capability, or occurrence handle. */
export interface AnnotationDrawerContribution {
  label?(value: JsonValue, typeLabel: string): StyledLabel | undefined;
  valueField?(value: JsonValue): DrawerField;
  valueFromField?(value: string): JsonValue;
  actions?(target: CapturedDrawerAction): readonly DrawerAction[];
}

export interface CapturedDrawerAction {
  /** Detached authored images at invocation. */
  hit: SegmentHit;
  /** Display excerpt bounded to this segment, independent of the current caret. */
  caption: string;
  /** Ends when the source retires, independently of an open/closed Drawer. */
  signal: AbortSignal;
  /** Revalidate the original header and selected segment, then use the native writer. */
  updateValue(value: JsonValue): void;
  /** Disclose a refused optional action if this Drawer is still visible. */
  report(reason: unknown): void;
}

export interface AnnotationDrawerProviders {
  /** Human-readable caption for admitted Ink aliases. */
  title(type: string, registered: string): string;
  lookup(type: string): AnnotationDrawerContribution | undefined;
  /** Cheap eligibility check for the current source Page. */
  canAnchor(lease: Resource, source: Ref): boolean;
  /** Read eligible choices only on explicit demand from a bare caret. */
  anchors(lease: Resource, source: Ref): readonly { label: string; value: JsonValue; type: string }[];
}
