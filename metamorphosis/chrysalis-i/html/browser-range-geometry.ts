/** Measure demanded DOM ranges for a single horizontal Text occurrence. Each read phase
 * shares its SVG coordinate transform, font dependencies and coincident caret reads.
 * This adapter owns no observer, frame or authored state.
 *
 * Glossary
 * [Fragment](../../ontology/glossary.md#term-fragment) — one physical range rectangle in local SVG CSS pixels.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — offset from the start of the projected text, including styled runs.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted presentation with its own coordinate system.
 */

interface MountedTextGap {
  /** Text run belonging to this projection. */
  node: Text;
  /** UTF-16 boundary measured from the start of that native Text node. */
  offset: number;
}

/** Projected gap directory. The renderer owns the Text nodes and their lifetimes. */
export interface GeometryProjection {
  /** Current projected length in UTF-16 units, including all styled runs. */
  length(): number;
  /** Address this projected gap in its mounted Text node. A detached or provisional projection may return absence. */
  boundaryAt(unit: number): MountedTextGap | undefined;
}
export interface LocalRangeBox {
  /** Physical left edge from the occurrence's SVG origin in unscaled CSS pixels. */
  readonly x: number;
  /** Physical top edge from the same local origin. */
  readonly y: number;
  /** Width in unscaled CSS pixels, zero for a caret. */
  readonly width: number;
  /** Height of the browser's text rectangle, in unscaled CSS pixels. */
  readonly height: number;
  /** Physical inline position of the covered logical start, on its boundary fragment only. */
  readonly startX?: number;
  /** Physical inline position of the covered logical end, on its boundary fragment only. */
  readonly endX?: number;
}
export interface BrowserGeometryHost {
  /** Styled content surface. Its inline formatting context owns wrapping and the empty line. */
  surface: HTMLElement;
  /** Local drawing origin shared with the text. The qualified transform is positive axis-aligned scale and translation. */
  overlay: HTMLElement | SVGSVGElement;
  /** Mounted text coordinates, independent of the source Document. */
  projection: GeometryProjection;
}
/** A native collapsed range can return two boxes at a bidi boundary. Match logical edges
 * to physical fragments using the first/last covered scalar's box, then the shaped caret. */
type MeasuredBox = { -readonly [Field in keyof LocalRangeBox]: LocalRangeBox[Field] };

/** Open one browser read phase. A missing or non-axis-aligned coordinate system declines
 * exact geometry. Ordinary scrolling or translation moves both text and SVG together. */
export function openBrowserGeometryRead(
  host: BrowserGeometryHost,
  countRead: () => void,
  fontFamilies: Set<string>,
) {
  const { surface, overlay, projection } = host;
  const view = surface.ownerDocument.defaultView;
  if (!view || !surface.isConnected || !overlay.isConnected) return;
  let left: number, top: number, scaleX: number, scaleY: number;
  if ('getScreenCTM' in overlay && typeof overlay.getScreenCTM === 'function') {
    countRead();
    const matrix = overlay.getScreenCTM();
    if (!matrix || matrix.b || matrix.c || matrix.a <= 0 || matrix.d <= 0) return;
    left = matrix.e;
    top = matrix.f;
    scaleX = matrix.a;
    scaleY = matrix.d;
  } else {
    countRead();
    const rect = overlay.getBoundingClientRect();
    if (!rect.width || !rect.height || !overlay.clientWidth || !overlay.clientHeight) return;
    left = rect.left;
    top = rect.top;
    scaleX = rect.width / overlay.clientWidth;
    scaleY = rect.height / overlay.clientHeight;
  }
  const ranges = new Map<string, readonly MeasuredBox[]>();
  const styles = new Map<Element, CSSStyleDeclaration>();
  /** Scratch native Range reused until the current read phase ends. */
  let nativeRange: Range | undefined;
  function readStyle(element: Element) {
    let style = styles.get(element);
    if (!style) {
      countRead();
      style = view!.getComputedStyle(element);
      styles.set(element, style);
      for (const family of style.fontFamily.split(','))
        fontFamilies.add(
          family
            .trim()
            .replace(/^['"]|['"]$/g, '')
            .toLowerCase(),
        );
    }
    return style;
  }
  const writingMode = readStyle(surface).writingMode;
  if (writingMode && writingMode !== 'horizontal-tb') return;

  /** Read the native shaped range once per pair of projected gaps in this phase.
   * Browser rectangles may repeat for fully covered inline elements; only text rectangles
   * participate. Projection providers may split the source into several mounted Text runs. */
  function readNativeBoxes(start: number, end: number, retain = true): readonly MeasuredBox[] {
    const key = start + ':' + end;
    const cached = ranges.get(key);
    if (cached) return cached;
    const a = projection.boundaryAt(start),
      b = projection.boundaryAt(end);
    if (
      !a ||
      !b ||
      !surface.contains(a.node) ||
      !surface.contains(b.node) ||
      !Number.isSafeInteger(a.offset) ||
      a.offset < 0 ||
      a.offset > a.node.length ||
      !Number.isSafeInteger(b.offset) ||
      b.offset < 0 ||
      b.offset > b.node.length
    )
      return [];
    const collected: MeasuredBox[] = [];
    const range = (nativeRange ??= surface.ownerDocument.createRange());
    if (typeof range.getClientRects !== 'function') return [];
    function readTextRun(node: Text, from: number, to: number) {
      if (node.parentElement) readStyle(node.parentElement);
      range.setStart(node, from);
      range.setEnd(node, to);
      countRead();
      for (const rect of range.getClientRects()) {
        if (!rect.height) continue;
        collected.push({
          x: (rect.left - left) / scaleX,
          y: (rect.top - top) / scaleY,
          width: rect.width / scaleX,
          height: rect.height / scaleY,
        });
      }
    }
    if (a.node === b.node) readTextRun(a.node, a.offset, b.offset);
    else {
      const walker = surface.ownerDocument.createTreeWalker(surface, 4 /* SHOW_TEXT */);
      walker.currentNode = a.node;
      let node: Text | null = a.node;
      while (node) {
        const from = node === a.node ? a.offset : 0;
        const to = node === b.node ? b.offset : node.length;
        if (from < to) readTextRun(node, from, to);
        if (node === b.node) break;
        node = walker.nextNode() as Text | null;
      }
      if (!node) return [];
    }
    if (!collected.length && start === 0 && end === 0 && projection.length() === 0) {
      // An empty editable has no ink to measure. Its CSS line box is still a real mounted
      // point target. Use the content edge and resolved line height in its own writing direction.
      const style = readStyle(surface);
      countRead();
      const rect = surface.getBoundingClientRect();
      // A hidden or collapsed passage has no mounted line box. Its computed font
      // metrics alone cannot establish exact coverage.
      if (rect.height <= 0) return [];
      const x0 =
        (rect.left - left) / scaleX +
        parseFloat(style.paddingLeft || '0') +
        parseFloat(style.borderLeftWidth || '0');
      const x1 =
        (rect.right - left) / scaleX -
        parseFloat(style.paddingRight || '0') -
        parseFloat(style.borderRightWidth || '0');
      const atRight =
        style.textAlign === 'right' ||
        ((style.textAlign === 'start' || !style.textAlign) && style.direction === 'rtl') ||
        (style.textAlign === 'end' && style.direction !== 'rtl');
      const x = style.textAlign === 'center' ? (x0 + x1) / 2 : atRight ? x1 : x0;
      const y =
        (rect.top - top) / scaleY +
        parseFloat(style.paddingTop || '0') +
        parseFloat(style.borderTopWidth || '0');
      const height =
        parseFloat(style.lineHeight) ||
        rect.height / scaleY -
          parseFloat(style.paddingTop || '0') -
          parseFloat(style.paddingBottom || '0') -
          parseFloat(style.borderTopWidth || '0') -
          parseFloat(style.borderBottomWidth || '0');
      if (height > 0) collected.push({ x, y, width: 0, height });
    }
    if (retain) ranges.set(key, collected);
    return collected;
  }
  /** Find the physical edge nearest the logical gap on its actual first/last text run.
   * Glyph and caret boxes distinguish the two sides of a bidi or wrapped-line boundary. */
  function markLogicalEdge(boxes: MeasuredBox[], start: number, end: number, first: boolean) {
    const unit = first ? start : end;
    // Never split a UTF-16 surrogate pair in a native sample. The renderer partitions
    // inline styles at scalar boundaries, so a supplementary scalar belongs to one run.
    function codeUnitAt(index: number) {
      const here = projection.boundaryAt(index);
      if (here && here.offset < here.node.length) return here.node.substringData(here.offset, 1);
      const next = projection.boundaryAt(index + 1);
      return next && next.offset > 0 ? next.node.substringData(next.offset - 1, 1) : '';
    }
    const firstWidth = /^[\uD800-\uDBFF]/.test(codeUnitAt(start)) ? 2 : 1;
    const lastWidth = /^[\uDC00-\uDFFF]/.test(codeUnitAt(end - 1)) ? 2 : 1;
    const oppositeUnit = first
      ? Math.min(start + firstWidth, end)
      : Math.max(start, end - lastWidth);
    const glyph = readNativeBoxes(first ? start : oppositeUnit, first ? oppositeUnit : end);
    const sample = first ? glyph[0] : glyph.at(-1);
    const candidates = readNativeBoxes(unit, unit);
    if (!sample) return;
    // The adjacent selected glyph disambiguates a boundary whose collapsed caret belongs
    // to another run. An interior caret at the opposite glyph edge selects the exterior edge.
    const opposite = readNativeBoxes(oppositeUnit, oppositeUnit);
    const gl = sample.x,
      gr = sample.x + sample.width;
    const onLine = (r: MeasuredBox) => Math.abs(r.y - sample.y) < Math.max(1, sample.height / 2);
    const closest = candidates
      .filter(onLine)
      .sort(
        (a, b) =>
          Math.min(Math.abs(a.x - gl), Math.abs(a.x - gr)) -
          Math.min(Math.abs(b.x - gl), Math.abs(b.x - gr)),
      )[0];
    let x = closest?.x;
    if (x === undefined || x < gl - 0.5 || x > gr + 0.5) {
      const inside = opposite.find(onLine);
      x = inside && Math.abs(inside.x - gl) < Math.abs(inside.x - gr) ? gr : gl;
    }
    // At a bidi transition Chromium can report the same collapsed caret for both
    // ends of one covered glyph. Ask its shaped hit tester about the two interior
    // edges, verifying the returned DOM node AND offset before interpreting the hit.
    // Hits outside this occurrence are inconclusive (for example when offscreen).
    const oppositeCaret = opposite.find(onLine);
    if (
      sample.width > 0 &&
      (!closest ||
        !oppositeCaret ||
        Math.abs(closest.x - oppositeCaret.x) < 0.5 ||
        closest.x < gl - 0.5 ||
        closest.x > gr + 0.5)
    ) {
      const boundary = projection.boundaryAt(unit),
        neighbour = projection.boundaryAt(oppositeUnit);
      const doc = surface.ownerDocument;
      function resolveEdge(probe: number) {
        const vx = left + probe * scaleX,
          vy = top + (sample!.y + sample!.height / 2) * scaleY;
        countRead();
        const caret = doc.caretRangeFromPoint?.(vx, vy);
        if (!caret) return;
        if (
          boundary &&
          caret.startContainer === boundary.node &&
          caret.startOffset === boundary.offset
        )
          return 'boundary';
        if (
          neighbour &&
          caret.startContainer === neighbour.node &&
          caret.startOffset === neighbour.offset
        )
          return 'neighbour';
      }
      // At a clipped seam both hit testing and the collapsed range can select the
      // neighbouring LTR embedding. A strong Hebrew/Arabic letter in a normal run
      // determines its own inline direction independently of that adjoining run.
      const firstUnit = first ? start : oppositeUnit;
      const symbol = codeUnitAt(firstUnit) + (firstUnit + 1 < end ? codeUnitAt(firstUnit + 1) : '');
      const run = boundary?.node.parentElement;
      const strongRTL =
        /^(?=\p{Letter})(?:\p{Script_Extensions=Hebrew}|\p{Script_Extensions=Arabic})/u.test(
          symbol,
        );
      if (strongRTL && run && !readStyle(run).unicodeBidi.includes('override')) {
        x = first ? gr : gl;
      } else {
        const nearLeft = resolveEdge(gl + sample.width * 0.2);
        const nearRight = resolveEdge(gr - sample.width * 0.2);
        if (
          (nearLeft === 'boundary' && nearRight !== 'boundary') ||
          (nearRight === 'neighbour' && nearLeft !== 'neighbour')
        )
          x = gl;
        else if (
          (nearRight === 'boundary' && nearLeft !== 'boundary') ||
          (nearLeft === 'neighbour' && nearRight !== 'neighbour')
        )
          x = gr;
      }
    }
    // Contiguous bidi fragments may share this exact edge. Prefer the fragment
    // containing the covered glyph's interior; edge equality alone is ambiguous.
    const interior = (gl + gr) / 2;
    const containsEdge = (box: MeasuredBox) =>
      onLine(box) && x! >= box.x - 0.5 && x! <= box.x + box.width + 0.5;
    let ix = boxes.findIndex(
      (box) => containsEdge(box) && interior >= box.x && interior <= box.x + box.width,
    );
    if (ix < 0) ix = boxes.findIndex(containsEdge);
    if (ix >= 0) boxes[ix][first ? 'startX' : 'endX'] = x;
  }
  return {
    /** Even an empty inventory belongs to a realised surface. Distinguish a
     * disconnected or hidden mount from a legitimate zero-width Cell. */
    hasCellRunLayout() {
      if (readStyle(surface).visibility === 'hidden') return false;
      countRead();
      return surface.getClientRects().length > 0;
    },
    /** Measure a covered logical character as an enclosing local rectangle.
     * Ordinary Cell reads need physical extents only, so skip the extra
     * logical-edge and caret samples used by annotation ranges. */
    readCellRectangle(start: number, end: number): LocalRangeBox | undefined {
      // A linguistic pass visits each admitted Cell once. Its output already
      // retains the enclosing rectangle, so skip another map of Cell fragments.
      const boxes = readNativeBoxes(start, end, false);
      const first = boxes[0];
      if (!first) return;
      let left = first.x, top = first.y, right = first.x + first.width, bottom = first.y + first.height;
      for (const box of boxes) {
        left = Math.min(left, box.x);
        top = Math.min(top, box.y);
        right = Math.max(right, box.x + box.width);
        bottom = Math.max(bottom, box.y + box.height);
      }
      return { x: left, y: top, width: right - left, height: bottom - top };
    },
    readSpan(start: number, end: number): readonly LocalRangeBox[] {
      const boxes = readNativeBoxes(start, end).map((box) => ({ ...box }));
      if (!boxes.length) return boxes;
      if (start === end) {
        const point = boxes[0];
        point.startX = point.x;
        point.endX = point.x;
        return [point];
      }
      markLogicalEdge(boxes, start, end, true);
      markLogicalEdge(boxes, start, end, false);
      return boxes;
    },
    /** Read initial typography only for a demand requiring extra underline clearance.
     * CSS normal has no numeric line-height. Use the measured font size ratio as a
     * presentation policy in that case; it does not enter reported fragment geometry. */
    preservesHardBreaks() {
      return ['pre', 'pre-wrap', 'pre-line', 'break-spaces'].includes(
        readStyle(surface).whiteSpace,
      );
    },
    fontSizePx() {
      return parseFloat(readStyle(surface).fontSize);
    },
    readContentWidth() {
      const style = readStyle(surface);
      const cssWidth = parseFloat(style.width);
      return style.boxSizing === 'border-box'
        ? cssWidth -
            parseFloat(style.paddingLeft || '0') -
            parseFloat(style.paddingRight || '0') -
            parseFloat(style.borderLeftWidth || '0') -
            parseFloat(style.borderRightWidth || '0')
        : cssWidth;
    },
    readLineHeightRatio() {
      const style = readStyle(surface);
      return (
        (parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2) /
        parseFloat(style.fontSize)
      );
    },
    viewportRect(box: LocalRangeBox) {
      return new view.DOMRect(
        left + box.x * scaleX,
        top + box.y * scaleY,
        box.width * scaleX,
        box.height * scaleY,
      );
    },
  };
}
