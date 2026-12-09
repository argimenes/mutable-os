/**
 * Public contracts for application providers and desktop hosts. Storage keys name files,
 * Ref values name semantic Blocks, epochs distinguish resident instances and Window client
 * IDs distinguish presentations. Command providers receive a read context and produce
 * candidate primitives; the resource lease controls admission and ownership.
 *
 * Glossary
 * [Resource](../../ontology/glossary.md#term-resource) — actor’s lease on a resident Document.
 * [Epoch](../../ontology/glossary.md#term-epoch) — identity of one load.
 * [Revision](../../ontology/glossary.md#term-revision) — owner-wide version.
 * [Grant](../../ontology/glossary.md#term-grant) — permitted command action family.
 * [Binding](../../ontology/glossary.md#term-binding) — filename and token for compare-and-replace storage.
 * [Placement](../../ontology/glossary.md#term-placement) — Window, Application or Document occurrence in the shell.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Block-local position between Unicode scalars.
 */
export * from './public.mts';
