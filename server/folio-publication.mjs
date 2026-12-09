/**
 * Convert a parsed PDF into a native Folio publication for both desktop import and the edition III corpus builder.
 * The document owns the managed original, semantic blocks and page/frame metadata.
 * Parser item evidence is used at import and does not become a live text dependency.
 *
 * Glossary
 * [Document DTO](../metamorphosis/ontology/glossary.md#term-document-dto) — The in-memory block tree passed to the native codec before serialization.
 * [Native wire](../metamorphosis/ontology/glossary.md#term-native-wire) — The serialized document envelope loaded or saved by Mutable’s persistence codec.
 * [Managed asset](../metamorphosis/ontology/glossary.md#term-managed-asset) — Bytes retained by the asset store and referenced by cavern identity and content digest.
 * [Frame](../metamorphosis/ontology/glossary.md#term-layout-frame) — One placed image, text slice or rule within an imported page layout.
 */
import { LiteParse } from '@llamaindex/liteparse';
import { reconstruct as reconstructPageDocument } from '../experiments/folio/reconstruct.mjs';
/**
 * Configure extraction of images, geometry and text needed by reconstruction.
 * Callers may override parser options and own the returned parser’s lifetime.
 */
function createPublicationParser(options = {}) {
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
/**
 * Require a complete parse, register embedded images through the supplied asynchronous image writer, then project page children into a flat canonical reading order plus per-page frame descriptors.
 * The returned metrics include import heuristics, not audited semantic classifications.
 */
async function extractPublicationContentAndFrames(parser, source, paper, image, documentId) {
  const start = performance.now();
  const parsed = await parser.parse(source);
  if (
    !parsed.pages.length ||
    parsed.pageErrors.length ||
    parsed.pages.length !== parsed.totalPages
  ) {
    throw Error('Folio could not read every page of this PDF.');
  }
  const assetsByImageName = new Map();
  for (const imageRecord of parsed.images) {
    assetsByImageName.set(imageRecord.name, await image(imageRecord.bytes));
  }
  const { doc, counts, evidence } = reconstructPageDocument(paper, parsed, new Map(), {
    retainHyphens: true,
    documentId,
  });
  const children = [];
  const pages = doc.children.map((page, pageIndex) => {
    const pageInfo = {
      ...page.metadata.folio,
      frames: [],
    };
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
        block.metadata = {
          alt: 'Imported figure',
        };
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
    /** Elapsed wall-clock milliseconds including parsing, image writes and frame construction. */
    ms: Math.round(performance.now() - start),
    /** Frames whose import classifier assigned the caption kind. */
    captions: pages.flatMap((p) => p.frames).filter((f) => f.kind === 'caption').length,
    /** Frames whose top is below 80% of page height and whose font size is under nine PDF points. */
    footnoteCandidates: pages.flatMap((p) =>
      p.frames.filter((f) => f.frame.y > p.height * 0.8 && f.fontSize < 9),
    ).length,
  };
  return {
    children,
    pages,
    metrics,
  };
}
/**
 * Wrap the managed original and reading blocks in opposite leaves of one spread.
 * Pagination identity is the PDF digest, shared by both leaves; the collapsed original remains available on demand.
 */
function createPublicationDocument(id, paper, original, pages, children) {
  const originalBlockId = id + '-pdf';
  const compositionId = id + '-composition';
  const sourceBlock = {
    id: originalBlockId,
    type: 'folio-original-block',
    asset: original,
    metadata: {
      /** Managed reference to the original PDF bytes in this Cavern. */
      original,
      /** SHA-256 of the source PDF. Only leaves sharing this domain can exchange page numbers. */
      pagination: paper.sha256,
      /** Number of pages in the source; page navigation is one-based. */
      pages: pages.length,
    },
  };
  const content = {
    id: compositionId,
    type: 'folio-publication-block',
    metadata: {
      publicationId: id,
      pagination: paper.sha256,
      pages: pages.length,
    },
    children,
  };
  return {
    type: 'document-block',
    id,
    metadata: {
      name: paper.title,
      title: paper.title,
      folio: {
        version: 3,
        source: paper,
        original,
        pages,
      },
    },
    children: [
      {
        id: id + '-spread',
        type: 'spread-block',
        metadata: {
          spread: {
            version: 3,
            /** Durable id of the composed leaf traversed by the continuous projection. */
            continuousLeafId: id + '-b',
            /** Initial share of available spread space allocated to the first leaf, from zero to one. */
            ratio: 0.5,
            /** Saved navigation bindings, initially empty for this imported spread. */
            bindings: [],
          },
        },
        children: [
          {
            id: id + '-a',
            type: 'leaf-block',
            placement: 'verso',
            collapsedByDefault: true,
            children: [sourceBlock],
          },
          {
            id: id + '-b',
            type: 'leaf-block',
            placement: 'recto',
            children: [content],
          },
        ],
      },
    ],
  };
}
/**
 * Decode the DTO with the supplied native codecs, assign deterministic placement identities and validate the exact UTF-8 bytes before returning the serialized wire string.
 */
function encodeAndValidatePublication(
  dto,
  { decodeBlockTree, nativeEnvelope, captureNative, decodeNative },
) {
  const { state } = decodeBlockTree(dto);
  for (const placement of Object.values(state.placements)) {
    placement.placementId = 'placement-' + state.contents[placement.contentKey].payload.id;
  }
  const wire = JSON.stringify(nativeEnvelope(captureNative(state, dto.id)));
  decodeNative(new TextEncoder().encode(wire), undefined, true);
  return wire;
}

// Retain the established module names used by external consumers.
export {
  createPublicationParser as publicationParser,
  extractPublicationContentAndFrames as extractPublication,
  createPublicationDocument as publicationDocument,
  encodeAndValidatePublication as encodePublication,
};
