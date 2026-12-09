/**
 * Public runtime entry point. Import contracts and constructors here to create a registry,
 * admit a graph and optionally request lazy Cell access. Application persistence and HTML
 * projection have separate package entry points.
 *
 * Glossary
 * Registry — installed provider definitions.
 * Runtime — admitted graph and owner writers.
 * Cell — lazily materialised scalar identity in a Text Block.
 * SDK — public contracts shared by the runtime and independent providers.
 */
export type * from './sdk.ts';
export { createRegistry } from './core/registry.ts';
export { createRuntime } from './core/graph.ts';
export { materialiseCells } from './core/cells.ts';
