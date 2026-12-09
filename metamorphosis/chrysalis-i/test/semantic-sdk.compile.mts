/** Independent compile-time client of the package's semantic boundaries.
 *
 * Glossary
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Block-local boundary between Unicode scalars.
 * [Scalar index](../../ontology/glossary.md#term-scalar-index) — Position of an existing scalar in one projection.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — Code-unit boundary from the start of the Block's native Text.
 */
import { resolveBlockProperties } from '@metamorphosis/chrysalis-i1';
import type { Registry, BlockPropertyDescriptor, BlockScalarIndex, CellProjection, Editor, Runtime, BlockReference } from '@metamorphosis/chrysalis-i1';

/** Check that converted positions carry their units across package boundaries. No runtime call or allocation is emitted. */
export function qualifyScalarCoordinates(runtime: Runtime, ref: BlockReference, cells: CellProjection, index: BlockScalarIndex) {
  const editor: Editor = runtime.editor(ref);
  const nativeGap = editor.unitAt(1);
  const modelGap = editor.scalarAt(nativeGap);
  editor.readRange(0, modelGap);
  cells.at(index);
  // @ts-expect-error A native code-unit offset cannot be used as a scalar gap.
  editor.readRange(0, nativeGap);
  // @ts-expect-error A final scalar gap is valid for insertion and invalid as a Cell index.
  cells.at(modelGap);
  // @ts-expect-error Re-converting an already converted offset is a unit error.
  editor.unitAt(nativeGap);
  return runtime.documentAuthority(ref).history.canUndo;
}

/** Resolve a saved or mounted whole-Block descriptor without a Runtime, DOM type or
 * text coordinates. The optional provenance owner is the introducing Block. */
export function inspectBlockPresentation(registry: Registry, target: BlockReference, blockType: string,
  descriptor: BlockPropertyDescriptor): readonly (BlockReference | undefined)[] {
  const winners = resolveBlockProperties(registry, {target, blockType, entity: [descriptor]});
  return winners.map(winner => winner.provenance.block);
}
