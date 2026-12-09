/**
 * Generate the edition I publications, source evidence and import measurements for the pinned PDF corpus.
 * The offline writer exercises the application codec and checks every item and inserted space before persisting the native document.
 *
 * Glossary
 * [Source run](../../metamorphosis/ontology/glossary.md#term-source-run) — A standoff Property connecting reconstructed text to one item in the PDF extraction evidence.
 * [PDF point](../../metamorphosis/ontology/glossary.md#term-pdf-point) — A page geometry unit equal to one seventy-second of an inch.
 * [Native wire](../../metamorphosis/ontology/glossary.md#term-native-wire) — The serialized document envelope loaded or saved by Mutable’s persistence codec.
 * [SHA-256 digest](../../metamorphosis/ontology/glossary.md#term-digest) — An identifier computed from exact bytes. A changed PDF or evidence file has a different identity.
 */
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { LiteParse } from '@llamaindex/liteparse';
import { corpus } from './corpus.mjs';
import { reconstruct as reconstructPageDocument } from './reconstruct.mjs';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
await Promise.all(
  ['generated', 'evidence', 'work', 'sources'].map((dir) =>
    mkdir(dir, {
      recursive: true,
    }),
  ),
);
const computeSha256 = (b) => createHash('sha256').update(b).digest('hex');
const encodeEvidenceJson = (data) => JSON.stringify(data, null, 2) + '\n';
// Bundle the repository's actual native writer and validator for this offline Node process.
await build({
  stdin: {
    contents: `export {decodeBlockTree} from './src/block-tree/codecs';
  export {nativeEnvelope,decodeNative,captureNative} from './src/persistence/native-resource';`,
    resolveDir: fileURLToPath(new URL('../../', import.meta.url)),
  },
  outfile: 'work/native.mjs',
  bundle: true,
  format: 'esm',
  platform: 'node',
  logLevel: 'silent',
});
const { decodeBlockTree, nativeEnvelope, decodeNative, captureNative } = await import(
  './work/native.mjs'
);
const parser = new LiteParse({
  ocrEnabled: false,
  extractImages: true,
  extractBlocks: true,
  extractVectorGraphics: true,
  extractTextMetadata: true,
  extractStructureTree: true,
  preserveVerySmallText: true,
  keepHeadersFooters: true,
  outputFormat: 'markdown',
  dpi: 96,
  quiet: true,
});
const results = [];
for (const paper of corpus) {
  const sourcePath = 'sources/' + paper.id + '.pdf';
  let bytes;
  try {
    bytes = await readFile(sourcePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
    const response = await fetch(paper.url);
    if (!response.ok) {
      throw Error(response.status + ' ' + paper.url);
    }
    bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(computeSha256(bytes), paper.sha256);
    await writeFile(sourcePath, bytes);
  }
  assert.equal(computeSha256(bytes), paper.sha256, 'Source PDF version changed');
  const start = performance.now();
  const parsedPublication = await parser.parse(bytes);
  const parseFinishedAt = performance.now();
  assert.equal(parsedPublication.pageErrors.length, 0);
  const imageUrls = new Map();
  for (const image of parsedPublication.images) {
    const name = computeSha256(image.bytes) + '.' + image.format;
    await mkdir('generated/images', {
      recursive: true,
    });
    await writeFile('generated/images/' + name, image.bytes);
    imageUrls.set(image.name, '/experiments/folio/generated/images/' + name);
  }
  const { doc, evidence, counts } = reconstructPageDocument(paper, parsedPublication, imageUrls);
  // Prove source item coverage and the unit conversion at the actual output boundary.
  for (const [p, page] of evidence.pages.entries()) {
    const nonemptyItemIndices = page.items.flatMap((v, i) => (v.text.trim() ? [i] : []));
    const mappedItemIndices = page.bindings
      .flatMap((b) => b.mappings.map((m) => m.item))
      .sort((a, b) => a - b);
    assert.deepEqual(mappedItemIndices, nonemptyItemIndices);
    const byId = new Map(doc.children[p].children.map((b) => [b.id, b]));
    for (const binding of page.bindings) {
      const block = byId.get(binding.blockId);
      const blockScalars = [...block.inlineAtoms[0].text];
      const sourceCoverage = Array(blockScalars.length).fill(0);
      for (const gap of binding.joins) {
        assert.equal(blockScalars[gap], ' ');
        sourceCoverage[gap]++;
      }
      for (const m of binding.mappings) {
        assert.equal(
          blockScalars.slice(m.start, m.end).join(''),
          m.normalized ?? page.items[m.item].text,
        );
        for (let i = m.start; i < m.end; i++) {
          sourceCoverage[i]++;
        }
        const anchor = block.standoffProperties.find(
          (s) => s.type === 'spatial/source-run' && s.value === 'p' + page.number + '-i' + m.item,
        );
        assert.ok(anchor && anchor.start === m.start && anchor.end === m.end - 1);
      }
      assert.ok(
        sourceCoverage.every((n) => n === 1),
        'Every logical point must have exactly one source or synthetic origin',
      );
    }
  }
  const evidenceJson = JSON.stringify(evidence);
  const compressed = gzipSync(evidenceJson, {
    level: 9,
  });
  doc.metadata.folio.evidenceSha256 = computeSha256(evidenceJson);
  await writeFile('generated/' + doc.metadata.folio.evidence, compressed);
  const { state } = decodeBlockTree(doc);
  for (const placement of Object.values(state.placements)) {
    placement.placementId = 'folio-placement-' + state.contents[placement.contentKey].payload.id;
  }
  const wire = nativeEnvelope(captureNative(state, doc.id));
  const serializedDocument = JSON.stringify(wire);
  const resource = decodeNative(new TextEncoder().encode(serializedDocument), undefined, true);
  assert.deepEqual(nativeEnvelope(resource), wire);
  await writeFile('generated/' + paper.id + '.ink', serializedDocument + '\n');
  const finished = performance.now();
  const [shot] = await parser.screenshot(bytes, [paper.samplePage]);
  await writeFile('evidence/' + paper.id + '-source.png', shot.imageBuffer);
  const example = evidence.pages[0].bindings.find((b) => b.mappings.length > 2);
  const page = evidence.pages[0];
  await writeFile(
    'evidence/' + paper.id + '-sample.json',
    encodeEvidenceJson({
      pdfSha256: paper.sha256,
      page: page.number,
      classified: page.blocks[example.group],
      items: example.mappings.map((m) => ({
        index: m.item,
        ...page.items[m.item],
      })),
      binding: example,
      native: wire.document.blocks.find((b) => b.id === example.blockId),
    }),
  );
  results.push({
    paper: paper.id,
    ...counts,
    imageErrors: parsedPublication.imageErrorCount,
    nativeBytes: Buffer.byteLength(serializedDocument) + 1,
    evidenceBytes: compressed.length,
    parseMs: Math.round(parseFinishedAt - start),
    conversionValidationAndWriteMs: Math.round(finished - parseFinishedAt),
  });
}
parser.close();
await writeFile(
  'evidence/import.json',
  encodeEvidenceJson({
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    results,
  }),
);
console.table(results);
