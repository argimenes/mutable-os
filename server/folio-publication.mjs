import { LiteParse } from '@llamaindex/liteparse';
import { reconstruct } from '../experiments/folio/reconstruct.mjs';

export function publicationParser(options = {}) {
  return new LiteParse({
    ocrEnabled: false,
    extractImages: true,
    extractBlocks: true,
    extractVectorGraphics: true,
    extractTextMetadata: true,
    keepHeadersFooters: true,
    preserveVerySmallText: true,
    quiet: true,
    dpi: 96,
    ...options,
  });
}

// Desktop PDF admission reuses the original investigation's reconstruction.
// Retain the page geometry as a projection over canonical Blocks. The native
// tree owns text and managed image references after this conversion.
export async function extractPublication(parser, source, paper, image, documentId) {
  const start = performance.now();
  const parsed = await parser.parse(source);
  if (!parsed.pages.length || parsed.pageErrors.length || parsed.pages.length !== parsed.totalPages)
    throw Error('Folio could not read every page of this PDF.');
  const assetsByImageName = new Map();
  for (const imageRecord of parsed.images)
    assetsByImageName.set(imageRecord.name, await image(imageRecord.bytes));
  const { doc, counts, evidence } = reconstruct(paper, parsed, new Map(), {
    retainHyphens: true,
    documentId,
  });
  const children = [];
  const pages = doc.children.map((page, pageIndex) => {
    const pageInfo = { ...page.metadata.folio, frames: [] };
    for (const block of page.children) {
      const frame = block.metadata.folio;
      pageInfo.frames.push({
        ...frame,
        kind: frame.kind === 'table' ? 'reading-text' : frame.kind,
        id: block.id,
        start: 0,
      });
      if (block.type === 'image-block') {
        const placement = evidence.pages[pageIndex].images.find(
          (im) => block.id === page.id + '-' + im.imageId,
        );
        block.asset = assetsByImageName.get(placement.name);
        block.metadata = { alt: 'Imported figure' };
      } else {
        // The source-run geometry now lives on the page. Preserve semantic
        // Properties without duplicating those private reconstruction records.
        block.standoffProperties = block.standoffProperties.filter(
          (p) => p.type !== 'spatial/source-run',
        );
        delete block.metadata;
      }
      children.push(block);
    }
    return pageInfo;
  });
  const metrics = {
    ...counts,
    ms: Math.round(performance.now() - start),
    captions: pages.flatMap((p) => p.frames).filter((f) => f.kind === 'caption').length,
    footnoteCandidates: pages.flatMap((p) =>
      p.frames.filter((f) => f.frame.y > p.height * 0.8 && f.fontSize < 9),
    ).length,
  };
  return { children, pages, metrics };
}

export function publicationDocument(id, paper, original, pages, children) {
  const sourceId = id + '-pdf',
    reader = id + '-composition';
  const sourceBlock = {
    id: sourceId,
    type: 'folio-original-block',
    asset: original,
    metadata: { original, pagination: paper.sha256, pages: pages.length },
  };
  const content = {
    id: reader,
    type: 'folio-publication-block',
    metadata: { publicationId: id, pagination: paper.sha256, pages: pages.length },
    children,
  };
  return {
    type: 'document-block',
    id,
    metadata: {
      name: paper.title,
      title: paper.title,
      folio: { version: 3, source: paper, original, pages },
    },
    children: [
      {
        id: id + '-spread',
        type: 'spread-block',
        metadata: { spread: { version: 3, continuousLeafId: id + '-b', ratio: 0.5, bindings: [] } },
        children: [
          {
            id: id + '-a',
            type: 'leaf-block',
            placement: 'verso',
            collapsedByDefault: true,
            children: [sourceBlock],
          },
          { id: id + '-b', type: 'leaf-block', placement: 'recto', children: [content] },
        ],
      },
    ],
  };
}

export function encodePublication(
  dto,
  { decodeBlockTree, nativeEnvelope, captureNative, decodeNative },
) {
  const { state } = decodeBlockTree(dto);
  for (const placement of Object.values(state.placements))
    placement.placementId = 'placement-' + state.contents[placement.contentKey].payload.id;
  const wire = JSON.stringify(nativeEnvelope(captureNative(state, dto.id)));
  decodeNative(new TextEncoder().encode(wire), undefined, true);
  return wire;
}
