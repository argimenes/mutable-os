/**
 * Public runtime entry point. Import contracts and constructors here to create a registry,
 * admit a graph and optionally request lazy Cell access. Application persistence and HTML
 * projection have separate package entry points.
 *
 * Glossary
 * [Registry](../ontology/glossary.md#term-registry) — installed provider definitions.
 * [Runtime](../ontology/glossary.md#term-runtime) — admitted graph and owner writers.
 * [Cell](../ontology/glossary.md#term-cell) — lazily materialised scalar identity in a Text Block.
 * [SDK](../ontology/glossary.md#term-sdk) — public contracts shared by the runtime and independent providers.
 */
export type * from './sdk.ts';
export { createIndependentGraph } from './core/independent-graph.ts';
export { createRegistry } from './core/registry.ts';
export { createIndependentBlock, createRuntime } from './core/graph.ts';
export { createCellProjection, createCellProjection as materialiseCells } from './core/cells.ts';
export { readCharacterStandoff } from './sdk.ts';
export { resolveBlockProperties, selectInheritableBlockProperties } from './core/block-property-resolution.ts';
export { admitBlockProperties, prepareBlockPropertyChange } from './core/block-properties.ts';

export { equalSemanticValues } from './core/semantic-json.ts';
