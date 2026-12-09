/** Independent scholarly proof-mark provider. The same render function receives live
 * and saved extents, including disjoint parts of one Property. It owns no SVG element,
 * browser Range, layout observer, scheduling or document-editing capability.
 *
 * Glossary
 * [Segment](../../../ontology/glossary.md#term-segment) — identified extent within one source Block.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one geometry context, identified by this acquired binding.
 */
export const proofBracket = 'scholar/proof-bracket@1';
/** Register both the semantic declaration and its ordinary, occurrence-local renderer.
 * The drawing port is already scoped to this binding. Reusing a fragment key updates
 * its existing path; the host retires omitted keys or all paths when the binding ends. */
export function installProofBracket(registry, views) {
  registry.install({
    annotations: [
      {
        key: proofBracket,
        label: 'Proof bracket',
        includeStart: false,
        includeEnd: false,
        anchorKinds: ['range', 'point'],
        validateValue: (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value),
      },
    ],
  });
  views.registerStandoffRenderer(proofBracket, {
    render(slice, drawing) {
      const stroke = slice.header.value;
      for (const fragment of slice.fragments) {
        const { x, width, laneY, startX, endX, key } = fragment;
        if (slice.segment.anchor.kind === 'point') {
          // A four-pixel diamond distinguishes an intentional insertion gap from a clipped range.
          drawing.path(key, `M ${x} ${laneY - 3} l 3 3 l -3 3 l -3 -3 Z`, stroke);
          continue;
        }
        let outline = `M ${x} ${laneY} H ${x + width}`;
        // Cap only the true logical endpoints. In bidirectional text either endpoint may
        // be on the opposite physical edge. Interior lines and clipping edges stay open.
        for (const cap of [startX, endX]) {
          if (cap !== undefined) outline += ` M ${cap} ${laneY} v -4`;
        }
        drawing.path(key, outline, stroke);
      }
    },
  });
}
