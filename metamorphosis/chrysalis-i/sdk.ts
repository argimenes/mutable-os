/**
 * Public contracts between the graph runtime, Block providers and editor projections. A
 * Ref identifies a semantic Block inside its owner. Mutation is versioned at Document
 * scope. Text commands use Block-local Unicode scalar gaps; native selection images use
 * UTF-16. The runtime owns mutable state and exposes read ports and subscription
 * lifetimes. For a semantic extension, install an AnnotationType in the registry
 * supplied to createRuntime. Use `readCharacterStandoff` to translate an ordinary
 * character range at a current editor revision before dispatching through the
 * native writer. Keep the unsubscribe function returned
 * by editor.subscribe when projecting subsequent changes. For a complete
 * separately registered text Block and HTML view, see [the provider qualification](./test/external.test.mjs).
 * See the [SDK guide](./SDK-GUIDE.md) for public entry points, authority and lifecycle.
 * [Topology providers](./extensions/topology.ts) demonstrate traversal policies.
 *
 * Glossary
 * [Ref](../ontology/glossary.md#term-ref) — owner and Block ID together.
 * [Role](../ontology/glossary.md#term-role) — declared relationship endpoint.
 * [Scalar gap](../ontology/glossary.md#term-text-gap) — position between Unicode scalars in one Block.
 * [UTF-16 gap](../ontology/glossary.md#term-utf16-unit) — DOM/string offset in code units.
 * [Delta](../ontology/glossary.md#term-delta) — changes published for one accepted revision.
 * [Standoff](../ontology/glossary.md#term-standoff) — annotations stored outside the text.
 * [History checkpoint](../ontology/glossary.md#term-checkpoint) — saved content identity captured before I/O.
 */
// Definitions live with their conceptual domains. Public consumers import from the package root.
export type * from './sdk/records.ts';
export type * from './sdk/registration.ts';
export type * from './sdk/editing.ts';
export type * from './sdk/runtime.ts';
export type * from './sdk/independent-block.ts';
export type * from './sdk/independent-graph.ts';
export type * from './sdk/diagnostics.ts';
export type * from './sdk/text-coordinates.ts';
export type * from './sdk/cell-projection.ts';
export type * from './sdk/standoff.ts';
export type * from './sdk/character-standoff.ts';
export { readCharacterStandoff } from './sdk/character-standoff.ts';
export type * from './sdk/retrieval.ts';
export type * from './sdk/block-properties.ts';
