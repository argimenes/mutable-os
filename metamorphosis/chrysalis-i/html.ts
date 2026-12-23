/**
 * Public HTML presentation entry point. A host creates a view registry here and registers
 * providers such as the Text view. Occurrence ports carry DOM and lifecycle access while
 * the underlying runtime retains content ownership.
 *
 * Glossary
 * [View registry](../ontology/glossary.md#term-view-registry) — host mapping from Block types to presenters.
 * [ViewPort](../ontology/glossary.md#term-view-port) — capabilities scoped to one mounted Block.
 * [TextSurface](../ontology/glossary.md#term-textsurface) — occurrence-local access to native selection, focus and temporary highlights.
 */
export { createViews } from './html/views.ts';
export type { ViewPort } from './html/views.ts';
export { mountText } from './html/text-view.ts';
export type {
  MarkStyle,
  TextViewOptions,
  TextSurface,
  PresentationInspection,
  FormattingPreview,
} from './html/text-view.ts';

export type { OccurrenceInputEffects, OccurrenceInputParticipant, FreshOccurrenceInput, LocalOccurrenceReceipt, GeneratedTextRun, InputSettlement } from './html/occurrence-input-effects.ts';

export type { CellRun, CellRunCell, CellRunGeometry, CellRunRead, CellRunRequest } from './html/cell-runs.ts';

export type {
  BlockPresentationContext,
  BlockEffectSurface,
  BlockPropertyEffect,
} from './html/block-presentation.ts';

export type {
  RenderSlice,
  RenderFragment,
  OwnedDrawing,
  StandoffRenderer,
  NativeRunStyle,
} from './html/standoff-rendering.ts';

export type { FrameScope, FramePhase } from './html/frame-coordinator.ts';

export { createRenderingEnvironments, requireSynchronousResult } from './html/frame-coordinator.ts';
export type { GeometryNotice, GeometryRow } from './html/geometry-observation.ts';

export type { PresentationStylesheet } from './html/presentation-styles.ts';
