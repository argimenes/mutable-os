/** Distinguish Block text units at SDK boundaries without allocating coordinate wrappers.
 *
 * Glossary
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Boundary between Unicode scalars from the beginning of one Block.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — Boundary measured in code units from the start of the native Text.
 * [Scalar index](../../ontology/glossary.md#term-scalar-index) — Zero-based index of an existing scalar, excluding the final gap.
 * [Logical character](../../ontology/domain-foundations.md#cell-and-character-positions) — One extended grapheme cluster under the runtime's default segmentation policy.
 */

/** Type-only marker. Raw numeric inputs retain source compatibility. Two annotated quantities with different units cannot be assigned to one another. */
declare const coordinateUnit: unique symbol;

type Coordinate<Unit extends string> = number & {
  /** Optional for existing numeric callers. Named SDK coordinates carry mutually exclusive units. */
  readonly [coordinateUnit]?: Unit;
};

/** A boundary in the current Block text, measured in Unicode scalars from zero through length. */
export type BlockScalarGap = Coordinate<'BlockScalarGap'>;
/** An existing scalar position in this Block, measured from zero through length minus one. */
export type BlockScalarIndex = Coordinate<'BlockScalarIndex'>;
/** Boundary between logical characters in one Block, measured from zero through character count. */
export type BlockCharacterGap = Coordinate<'BlockCharacterGap'>;
/** Position of an existing logical character in one Block, measured from zero through character count minus one. */
export type BlockCharacterIndex = Coordinate<'BlockCharacterIndex'>;
/** A boundary in native Text or a JS string, measured from the start of this Block in UTF-16 code units. Conversion rejects the middle of a surrogate pair. */
export type BlockUtf16Gap = Coordinate<'BlockUtf16Gap'>;
/** Ordered native anchor and moving head. A backward selection keeps the larger offset first. */
export type DirectedUtf16Selection = readonly [anchor: BlockUtf16Gap, head: BlockUtf16Gap];
