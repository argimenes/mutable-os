/**
 * Build the original Folio page tree and its separately stored provenance from a LiteParse result.
 * Frame geometry is in top-left PDF points.
 * The native text owns scalar-indexed Properties; the evidence maps each reconstructed span back to its original page item.
 *
 * Glossary
 * [Source run](../../metamorphosis/ontology/glossary.md#term-source-run) — A standoff Property connecting reconstructed text to one item in the PDF extraction evidence.
 * [PDF point](../../metamorphosis/ontology/glossary.md#term-pdf-point) — A page geometry unit equal to one seventy-second of an inch.
 * [Standoff Property](../../metamorphosis/ontology/glossary.md#term-property) — A typed annotation stored apart from inline text. The native imported range includes its final scalar.
 * [Half-open range](../../metamorphosis/ontology/glossary.md#term-half-open-range) — Two gap positions bounding content, including the start and excluding the end.
 */
// All geometry here is import-time PDFium viewport geometry in points. The
// renderer receives a separate initial frame and is free to compose it differently.
const roundPoints = (n) => Math.round(n * 100) / 100;
const scalarCount = (text) => Array.from(text).length;
const upperMedian = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
/**
 * Compute an enclosing rectangle in PDF points for a nonempty list of source items.
 */
function enclosingFrame(items) {
  const x = Math.min(...items.map((i) => i.x));
  const y = Math.min(...items.map((i) => i.y));
  return {
    x,
    y,
    width: Math.max(...items.map((i) => i.x + i.width)) - x,
    height: Math.max(...items.map((i) => i.y + i.height)) - y,
  };
}
/**
 * Group items by their top coordinate and font-relative line tolerance, then order each line left to right.
 * Sorting copies the input array so parser order remains available as evidence.
 */
function groupPhysicalLines(items) {
  const lines = [];
  for (const item of [...items].sort((a, b) => a.y - b.y || a.x - b.x)) {
    let line = lines.at(-1);
    if (!line || item.y - line.y > Math.max(2, item.fontSize * 0.48)) {
      line = {
        y: item.y,
        items: [],
      };
      lines.push(line);
    }
    line.items.push(item);
  }
  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
  }
  return lines;
}
/**
 * Test a source item centre against a candidate table rectangle with one point of edge tolerance.
 * This is a recovery heuristic for unclaimed items.
 */
function tableContainsItemCentre(box, item) {
  if (!box) {
    return false;
  }
  const x = item.x + item.width / 2;
  const y = item.y + item.height / 2;
  return (
    x >= box.x - 1 && x <= box.x + box.width + 1 && y >= box.y - 1 && y <= box.y + box.height + 1
  );
}
// First honour parser membership, assigning each source item only once.
// Recover an unclaimed item into a table only when exactly one table contains
// its centre. Keep ambiguous items separate so their origin stays inspectable.
/**
 * Test a candidate line group against its immediate predecessor. These are layout
 * heuristics for this corpus measured in PDF points and local font sizes. Each
 * positive test is required; punctuation and alignment guard against crossing
 * paragraph or column boundaries.
 */
function continuesPreviousParagraph(previous, candidate, sourceItems) {
  if (previous?.block.kind !== 'paragraph' || candidate.block.kind !== 'paragraph') return false;
  const firstItem = sourceItems[candidate.items[0]];
  const lastItem = sourceItems[previous.items.at(-1)];
  if (!firstItem || !lastItem) return false;
  const lineStep = firstItem.y - lastItem.y;
  const sameColumn = Math.abs(previous.block.bbox.x - candidate.block.bbox.x) < 3;
  const ordinaryLeading =
    lineStep > 0.65 * firstItem.fontSize && lineStep < 1.6 * firstItem.fontSize;
  const similarType = Math.abs(firstItem.fontSize - lastItem.fontSize) < 1;
  return sameColumn && ordinaryLeading && !/[.!?:]$/.test(lastItem.text.trim()) && similarType;
}

/**
 * Give each item to its first parser block.
 * Recover unique table matches and retain ambiguous ink separately.
 * Merge consecutive prose groups only when horizontal alignment, baseline step, size and punctuation agree.
 */
function assignPageItems(page) {
  const claimed = new Set();
  const groups = page.blocks.map((block, index) => {
    const items = [];
    for (const i of block.textItemIndices) {
      if (!page.textItems[i]) {
        throw Error('Invalid LiteParse item index');
      }
      if (!claimed.has(i)) {
        items.push(i);
        claimed.add(i);
      }
    }
    return {
      block,
      index,
      items,
      recovered: [],
    };
  });
  for (let i = 0; i < page.textItems.length; i++) {
    if (claimed.has(i)) {
      continue;
    }
    const item = page.textItems[i];
    const candidates = groups.filter(
      (g) => g.block.kind === 'table' && tableContainsItemCentre(g.block.bbox, item),
    );
    if (candidates.length === 1) {
      candidates[0].items.push(i);
      candidates[0].recovered.push(i);
    } else {
      // Keep ambiguous ink separately. Never copy a guessed table transcription
      // on top of the same source text.
      groups.push({
        block: {
          kind: 'unclassified',
        },
        index: groups.length,
        items: [i],
        recovered: [i],
      });
    }
  }
  // Consecutive prose fragments often represent lines of one sentence. Require
  // the same column, a normal baseline step and an unfinished prior sentence.
  const joined = [];
  for (const group of groups) {
    const prev = joined.at(-1);
    if (continuesPreviousParagraph(prev, group, page.textItems)) {
      prev.items.push(...group.items);
      prev.recovered.push(...group.recovered);
      prev.groups.push(group.index);
      prev.block = {
        ...prev.block,
        text: prev.block.text + ' ' + group.block.text,
      };
    } else {
      joined.push({
        ...group,
        groups: [group.index],
      });
    }
  }
  return joined;
}
const ligatures = {
  ﬀ: 'ff',
  ﬁ: 'fi',
  ﬂ: 'fl',
  ﬃ: 'ffi',
  ﬄ: 'ffl',
};
/**
 * Compose one logical text block from ordered physical lines.
 * Track normalized item text and synthetic spaces in half-open scalar offsets.
 * Native Properties use an inclusive final scalar, so their end is one less than the evidence end.
 */
function composeParagraph(lines, id, page, region, options) {
  let text = '';
  let scalarOffset = 0;
  const itemMappings = [];
  const nativeProperties = [];
  const insertedSpaceOffsets = [];
  /**
   * Advance the canonical text and its scalar cursor together.
   * Supplementary characters occupy two UTF-16 units but only one scalar.
   */
  function appendCanonicalText(value) {
    text += value;
    scalarOffset += scalarCount(value);
  }
  for (const [row, line] of lines.entries()) {
    for (const [column, item] of line.items.entries()) {
      // Preserve literal hyphens unless the next fragment and the parser's
      // independent joined reading both support the unhyphenated word.
      const raw = item.text.trim();
      if (!raw) {
        continue;
      }
      const last = column === line.items.length - 1;
      let value = raw.replace(/[ﬀﬁﬂﬃﬄ]/gu, (c) => ligatures[c]).normalize('NFC');
      const left = value.match(/(\p{L}+)-$/u)?.[1];
      const right = lines[row + 1]?.items[0].text.trim().match(/^([\p{Ll}]+)/u)?.[1];
      const removeHyphen =
        !options.retainHyphens &&
        last &&
        left &&
        right &&
        (region.text ?? '').includes(left + right);
      if (removeHyphen) {
        value = value.slice(0, -1);
      }
      const prev = itemMappings.at(-1);
      const adjacent =
        column > 0 &&
        item.x - (line.items[column - 1].x + line.items[column - 1].width) < item.fontSize * 0.12;
      if (scalarOffset && !prev.noSpaceAfter && !adjacent) {
        insertedSpaceOffsets.push(scalarOffset);
        appendCanonicalText(' ');
      }
      const start = scalarOffset;
      appendCanonicalText(value);
      const key = 'p' + page + '-i' + item.index;
      const noSpaceAfter = !!(
        last &&
        /[-\u2010]$/u.test(raw) &&
        /^\p{L}/u.test(lines[row + 1]?.items[0].text.trim() ?? '')
      );
      itemMappings.push({
        item: item.index,
        start,
        end: scalarOffset,
        noSpaceAfter,
        ...(value !== item.text
          ? {
              normalized: value,
            }
          : {}),
      });
      if (scalarOffset === start) {
        continue;
      }
      const range = {
        start,
        end: scalarOffset - 1,
      };
      nativeProperties.push({
        id: id + '-' + key,
        type: 'spatial/source-run',
        value: key,
        ...range,
      });
      if ((item.fontWeight ?? 0) >= 600 || /bold|medi/i.test(item.fontName)) {
        nativeProperties.push({
          id: id + '-bold-' + key,
          type: 'style/bold',
          ...range,
        });
      }
      if (/italic|obli|ital/i.test(item.fontName)) {
        nativeProperties.push({
          id: id + '-italics-' + key,
          type: 'style/italics',
          ...range,
        });
      }
    }
  }
  return {
    text,
    props: nativeProperties,
    joins: insertedSpaceOffsets,
    mappings: itemMappings,
  };
}
/**
 * Return a new document DTO, per-page source evidence and coverage counters.
 * Classify frames and pictures in source order before moving bottom-margin furniture after body text.
 * This conversion runs only at import.
 */
function reconstructPageDocument(paper, result, imageUrls, options = {}) {
  const docId = options.documentId ?? 'folio-' + paper.sha256.slice(0, 20);
  const doc = {
    type: 'document-block',
    id: docId,
    metadata: {
      name: paper.title,
      folio: {
        version: 1,
        source: {
          ...paper,
          license: 'CC BY 4.0',
        },
        coordinateSystem: 'top-left-72dpi',
        evidence: paper.id + '.source.json.gz',
      },
    },
    children: [],
  };
  const evidence = {
    /** Evidence format revision; capture offsets and page records use this schema. */
    version: 1,
    /** Lowercase SHA-256 of the original PDF bytes. */
    source: paper.sha256,
    /** Pinned extractor package and version that produced source item indices. */
    parser: '@llamaindex/liteparse@2.21.3',
    /** Indexing convention at import; later text edits do not rewrite the evidence. */
    offsets: 'Unicode code points, half-open at import',
    /** Source-order original-page evidence records, independent of editable text. */
    pages: [],
  };
  const counts = {
    /** Source pages visited by reconstruction. */
    pages: 0,
    /** All parser text items reported across visited pages, including empty items. */
    items: 0,
    /** Emitted source-item-to-text mappings across accepted canonical text blocks. */
    mapped: 0,
    /** Assigned items discarded from text composition because they contain no ink. */
    empty: 0,
    /** Previously unassigned parser items associated with a reconstructed source block. */
    recovered: 0,
    /** Items assigned to the unclassified fallback group. */
    unclassified: 0,
    /** Canonical text blocks appended after composition. */
    textBlocks: 0,
    /** Figure blocks appended with a source placement. */
    images: 0,
    /** Reconstructed source groups classified as tables. */
    tables: 0,
    /** Parser cells reported by reconstructed tables. */
    tableCells: 0,
    /** Table cells with at least one source text-item index. */
    tableCellsWithLinks: 0,
    /** Structure-tree roots summed across source pages. */
    tagRoots: 0,
    /** Vector shape records reported across source pages. */
    shapes: 0,
    /** Vector line records reported across source pages. */
    lines: 0,
  };
  for (const page of result.pages) {
    const { pageNum: number, width, height } = page;
    const id = docId + '-p' + number;
    const pageDto = {
      type: 'page-block',
      id,
      metadata: {
        folio: {
          /** One-based source page number. */
          number,
          /** Original page width in PDF points. */
          width,
          /** Original page height in PDF points. */
          height,
          /** Horizontal/vertical rule placements retained in page coordinates. */
          rules: [],
        },
      },
      children: [],
    };
    doc.children.push(pageDto);
    const snapshot = {
      number,
      width,
      height,
      items: page.textItems.map(
        ({ text, x, y, width, height, fontName, fontSize, fontWeight, rotation, mcid }) => ({
          text,
          x,
          y,
          width,
          height,
          fontName,
          fontSize,
          fontWeight,
          rotation,
          mcid,
        }),
      ),
      blocks: page.blocks,
      bindings: [],
      images: [],
      structureTree: page.structureTree,
      vectorGraphics: page.vectorGraphics,
    };
    evidence.pages.push(snapshot);
    counts.pages++;
    counts.items += page.textItems.length;
    counts.tagRoots += page.structureTree?.roots.length ?? 0;
    counts.shapes += page.vectorGraphics?.shapes.length ?? 0;
    counts.lines += page.vectorGraphics?.lines.length ?? 0;
    const images = result.images.filter((i) => i.page === number);
    const pendingImages = new Map(images.map((i) => [i.id, i]));
    /**
     * Install a figure and its independent source placement once; deleting the pending entry prevents the trailing unplaced-image pass from duplicating it.
     */
    function appendFigureBlockAndFrame(image) {
      const { bbox, rotation, name, id: imageId } = image;
      snapshot.images.push({
        imageId,
        bbox,
        rotation,
        name,
      });
      pageDto.children.push({
        type: 'image-block',
        id: id + '-' + imageId,
        blockProperties: [
          {
            type: 'block/size',
            metadata: {
              width: Math.round((bbox.width * 4) / 3) + 'px',
            },
          },
        ],
        metadata: {
          url: imageUrls.get(name),
          alt: 'Extracted image ' + imageId,
          folio: {
            frame: {
              ...bbox,
            },
            kind: 'figure',
            rotation,
          },
        },
      });
      counts.images++;
      pendingImages.delete(imageId);
    }
    for (const group of assignPageItems(page)) {
      const { block, items, index, recovered } = group;
      if (block.kind === 'figure' && pendingImages.has(block.id)) {
        appendFigureBlockAndFrame(pendingImages.get(block.id));
      }
      if (block.kind === 'rule' && block.bbox) {
        pageDto.metadata.folio.rules.push({
          ...block.bbox,
        });
      }
      if (block.kind === 'table') {
        counts.tables++;
        const cells = [...(block.header ?? []), ...(block.rows ?? []).flat()];
        counts.tableCells += cells.length;
        counts.tableCellsWithLinks += cells.filter((c) => c.textItemIndices.length).length;
      }
      counts.recovered += recovered.length;
      if (block.kind === 'unclassified') {
        counts.unclassified += items.length;
      }
      const ink = items
        .map((i) => ({
          ...page.textItems[i],
          index: i,
        }))
        .filter((i) => i.text.trim());
      counts.empty += items.length - ink.length;
      if (!ink.length) {
        continue;
      }
      const lines = groupPhysicalLines(ink);
      // A classified heading sometimes absorbs an affiliation and email at
      // different sizes on different lines. Split on strong size/vertical breaks.
      const chunks = [];
      for (const line of lines) {
        const previous = chunks.at(-1)?.at(-1);
        const size = upperMedian(line.items.map((i) => i.fontSize));
        if (
          !previous ||
          line.y - previous.y > 1.65 * size ||
          (block.kind === 'heading' && Math.abs(previous.items[0].fontSize - size) > 1)
        ) {
          chunks.push([]);
        }
        chunks.at(-1).push(line);
      }
      for (const [part, chunk] of chunks.entries()) {
        const blockId = id + '-b' + index + '-' + part;
        const members = chunk.flatMap((l) => l.items);
        const frame = enclosingFrame(members);
        const fontSize = upperMedian(members.map((i) => i.fontSize));
        const leading =
          upperMedian(chunk.slice(1).map((l, i) => l.y - chunk[i].y)) || fontSize * 1.13;
        const {
          text,
          props: nativeProperties,
          joins: insertedSpaceOffsets,
          mappings: itemMappings,
        } = composeParagraph(chunk, blockId, number, block, options);
        const kind = /^(Figure|Fig\.|Table)\s+\d+[:.]/i.test(text) ? 'caption' : block.kind;
        const family = /sans/i.test(members[0].fontName)
          ? 'sans-serif'
          : /mono|typewriter/i.test(members[0].fontName)
            ? 'monospace'
            : 'serif';
        pageDto.children.push({
          id: blockId,
          type: 'standoff-editor-block',
          inlineAtoms: [
            {
              kind: 'text',
              text,
            },
          ],
          standoffProperties: nativeProperties,
          metadata: {
            folio: {
              kind,
              frame: Object.fromEntries(Object.entries(frame).map(([k, v]) => [k, roundPoints(v)])),
              fontSize: roundPoints(fontSize),
              lineCount: chunk.length,
              leading: roundPoints(Math.max(fontSize, leading)),
              family,
              align:
                block.kind === 'heading' && Math.abs(frame.x + frame.width / 2 - width / 2) < 12
                  ? 'center'
                  : 'left',
            },
          },
        });
        snapshot.bindings.push({
          blockId,
          group: index,
          groups: group.groups,
          part,
          lines: chunk.map((l) => l.items.map((i) => i.index)),
          joins: insertedSpaceOffsets,
          mappings: itemMappings,
          recovered: members.filter((i) => recovered.includes(i.index)).map((i) => i.index),
        });
        counts.textBlocks++;
        counts.mapped += itemMappings.length;
      }
    }
    for (const image of pendingImages.values()) {
      appendFigureBlockAndFrame(image);
    }
    // Put bottom-margin publication furniture after both columns in Flint.
    const isRunningFooter = (b) => b.metadata.folio.frame.y > height * 0.92;
    pageDto.children.sort((a, b) => Number(isRunningFooter(a)) - Number(isRunningFooter(b)));
  }
  return {
    doc,
    evidence,
    counts,
  };
}

// Retain the established module names used by external consumers.
export { reconstructPageDocument as reconstruct };
