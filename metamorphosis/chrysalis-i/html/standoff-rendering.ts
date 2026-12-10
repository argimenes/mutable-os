/** Register a visual interpretation of a Standoff type in one host. Native run
 * styles affect the text projection. Drawn interpretations receive immutable
 * semantic and measured images plus authority over their own keyed SVG only.
 *
 * Glossary
 * [Fragment](../../ontology/glossary.md#term-fragment) — One measured local piece of visible text.
 * [Segment](../../ontology/glossary.md#term-segment) — One identified extent in the source Block.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One presentation lifetime.
 */
import type { SegmentHit, SourceInterval } from '../sdk.ts';
import { Channel } from '../shared/publication.ts';

export interface RenderFragment {
  /** Stable identity within this Segment's visible fragments. */
  readonly key: string;
  /** Local SVG CSS-pixel origin and size of the measured run rectangle. */
  readonly x: number;
  /** Physical top from the SVG origin in CSS pixels. */
  readonly y: number;
  /** Horizontal extent in local CSS pixels, zero for a point. */
  readonly width: number;
  /** Native text rectangle height in local CSS pixels. */
  readonly height: number;
  /** Zero-based stroke lane, or -1 when this provider requested raw boxes. */
  readonly lane: number;
  /** Stroke ordinate in local CSS pixels. Raw boxes expose their bottom edge here. */
  readonly laneY: number;
  /** True when the component exceeds the reserved lane capacity. */
  readonly overflow?: boolean;
  /** Physical X of the actual logical start or end when present in this piece. */
  readonly startX?: number;
  /** Physical position of the true logical end, absent at a clipping edge. */
  readonly endX?: number;
}
export interface RenderSlice extends SegmentHit<string | number> {
  /** Intersection of the complete anchor with this occurrence, in source scalar gaps. */
  readonly coverage: SourceInterval;
  /** Source revision used to join this header and anchor. Comparable only within source. */
  readonly revision: number;
  /** Mount-bound identity of the live or pinned saved source and its Block. */
  readonly source: {
    /** A live writer can advance. A saved edition remains pinned throughout the mount. */
    readonly kind: 'live' | 'saved';
    /** Unique presentation origin, renewed at every remount. */
    readonly occurrence: symbol;
    /** Owner-qualified identity of the Block supplying scalar coverage. */
    readonly block: import('../sdk.ts').Ref;
  };
  /** Monotonic occurrence measurement generation for this immutable snapshot. */
  readonly generation: number;
  /** Exact geometry is available only inside the measured occurrence coverage. */
  readonly status: 'exact' | 'pending' | 'unavailable';
  /** Ordered local line/run pieces, empty while geometry is unavailable. */
  readonly fragments: readonly RenderFragment[];
}
/** A synchronous render owns a private key namespace. Reissuing a key updates the
 * same element. Unmentioned keys expire at the end of the callback. A retained
 * drawing handle refuses subsequent writes. Coordinates are occurrence-local CSS pixels. */
export interface OwnedDrawing {
  /** Set one open, unfilled path in the assigned layer. Stroke is a CSS colour. */
  path(key: string, localPath: string, stroke: string): void;
  /** Register a retained underline and a browser-interpolated emphasis stroke for this
   * Segment. The source subscribes once per drawing and returns its disposer. The native
   * host supplies a pure drawing-liveness read before synchronous initial delivery.
   * Older hosts can omit it. Independent sources may use their own lifetime protocol. */
  ink?(
    key: string,
    localPath: string,
    stroke: string,
    observe: (set: (active: boolean) => void, isDrawingLive?: () => boolean) => () => void,
    reveal?: {
      /** Fraction across this physical stroke from which colour spreads, measured left to right. */
      origin: number;
      /** Fraction of the theme activation time before this stroke joins the reveal. */
      delay: number;
      /** Fraction of the theme activation time spent revealing this stroke. */
      duration: number;
    },
  ): void;
  /** Put plain text at a local SVG baseline. */
  label(key: string, at: Pick<RenderFragment, 'x' | 'y'>, text: string): void;
  /** Retire a previously owned key immediately. */
  remove(key: string): void;
}
export type StandoffRenderer =
  | {
      /** Native shaping style. Enabled properties combine across overlapping live bindings. */
      readonly run: {
        /** Request bold weight throughout the covered native runs. */
        readonly fontWeight?: 'bold';
        /** Request italic face throughout the covered native runs. */
        readonly fontStyle?: 'italic';
        /** Raise the run for a scholarly superscript without altering authored text. */
        readonly verticalAlign?: 'super';
      };
    }
  | {
      /** Stroke placement is the compatible default. Raw boxes reserve no lane or line spacing. */
      readonly placement?: 'none' | 'stroke';
      /** Present one affected Segment after the coordinator has finished reading layout. */
      render(slice: RenderSlice, drawing: OwnedDrawing): void;
    };

/** One installed provider. Withdrawal reaches only bindings holding this installation. */
export interface RenderRegistration {
  /** The host's immutable registration image. */
  readonly provider: StandoffRenderer;
  /** Acquire a terminal notification. Explicit release ends only this subscription. */
  onWithdraw(release: () => void): () => void;
}

/** Own type registrations for one view registry. Existing occurrences may release bindings
 * independently. Newly installed providers bind on the next admission or mount. */
export class StandoffRenderers {
  /** Current installed provider for each versioned type key in this host. */
  #byType = new Map<string, RenderRegistration>();
  lookup(type: string) {
    return this.#byType.get(type);
  }
  /** Capture the renderer and return its withdrawal capability. Check uniqueness again
   * after reading provider-owned getters, which can synchronously install another renderer. */
  register(type: string, offered: StandoffRenderer) {
    if (!/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(type) || this.#byType.has(type))
      throw Error('Invalid or duplicate Standoff renderer');
    let provider: StandoffRenderer;
    if ('run' in offered) {
      const { fontWeight, fontStyle, verticalAlign } = offered.run;
      if (
        (!fontWeight && !fontStyle && !verticalAlign) ||
        (verticalAlign !== undefined && verticalAlign !== 'super') ||
        (fontWeight !== undefined && fontWeight !== 'bold') ||
        (fontStyle !== undefined && fontStyle !== 'italic')
      )
        throw Error('Invalid Standoff run style');
      provider = Object.freeze({ run: Object.freeze({ fontWeight, fontStyle, verticalAlign }) });
    } else {
      const render = offered.render;
      if (typeof render !== 'function') throw Error('Expected Standoff render callback');
      const placement = offered.placement ?? 'stroke';
      if (placement !== 'stroke' && placement !== 'none') throw Error('Unknown fragment placement');
      provider = Object.freeze({ render, placement });
    }
    const lifetime = new Channel<never>();
    const entry = Object.freeze({
      provider,
      onWithdraw: (release: () => void) => lifetime.registerListener(() => {}, release),
    });
    if (this.#byType.has(type)) throw Error('Duplicate Standoff renderer');
    this.#byType.set(type, entry);
    return () => {
      if (this.#byType.get(type) !== entry) return;
      this.#byType.delete(type);
      lifetime.withdrawAndCloseListeners(() => {});
    };
  }
}
