/**
 * Bridge a selection on an edition I frame to the canonical block and, on demand, its integrity-checked PDF evidence.
 * Browser offsets are UTF-16; public selection endpoints count Unicode scalars.
 *
 * Glossary
 * [UTF-16 offset](../../metamorphosis/ontology/glossary.md#term-utf16-unit) — A JavaScript string or DOM text position measured in 16-bit code units. A supplementary character advances it by two.
 * [Scalar gap](../../metamorphosis/ontology/glossary.md#term-text-gap) — A text position between Unicode scalar values. A supplementary character advances it by one.
 * [Source run](../../metamorphosis/ontology/glossary.md#term-source-run) — A standoff Property connecting reconstructed text to one item in the PDF extraction evidence.
 */
/**
 * Snapshot one noncollapsed DOM selection wholly inside one mounted frame as a half-open scalar interval, including the selected text for subsequent freshness checks.
 */
// DOM Range offsets are UTF-16 code units. Native annotation endpoints count code points.
function captureFrameSelection(selection) {
  if (!selection || selection.isCollapsed || selection.rangeCount !== 1) {
    return;
  }
  const range = selection.getRangeAt(0);
  const findSelectionFrame = (node) =>
    (node.nodeType === 1 ? node : node.parentElement)?.closest('[data-frame]');
  const frame = findSelectionFrame(range.startContainer);
  if (!frame || frame !== findSelectionFrame(range.endContainer)) {
    return;
  }
  const precedingTextRange = range.cloneRange();
  precedingTextRange.selectNodeContents(frame);
  precedingTextRange.setEnd(range.startContainer, range.startOffset);
  const startScalar = [...precedingTextRange.toString()].length;
  return {
    /** Durable block id carried by the selected frame. */
    id: frame.dataset.frame,
    /** Live content key used by this mounted projection. */
    key: frame.dataset.content,
    /** Inclusive scalar gap from the start of this frame. */
    start: startScalar,
    /** Exclusive scalar gap immediately after the selected text. */
    end: startScalar + [...range.toString()].length,
    /** Browser selection text retained for stale-range verification. */
    text: range.toString(),
  };
}
/**
 * Load the evidence bytes on demand, unpack gzip when present and check the SHA-256 of the uncompressed JSON before decoding its contents.
 */
async function loadVerifiedSourceEvidence(url, expectedHash) {
  const response = await fetch(url);
  if (!response.ok) {
    throw Error('Source evidence unavailable');
  }
  let bytes = await response.arrayBuffer();
  const compressionSignature = new Uint8Array(bytes, 0, 2);
  if (compressionSignature[0] === 0x1f && compressionSignature[1] === 0x8b) {
    bytes = await new Response(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer();
  }
  const digestBytes = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (Array.from(digestBytes, (b) => b.toString(16).padStart(2, '0')).join('') !== expectedHash) {
    throw Error('Source evidence version mismatch');
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

// Retain the established module names used by external consumers.
export { captureFrameSelection as selectionInFrame, loadVerifiedSourceEvidence as readSource };
