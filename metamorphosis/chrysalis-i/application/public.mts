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
export type * from './resource-contracts.mts';
export type * from './command-contracts.mts';
export type {
  EchoEditOrigin, EchoIntent, EchoSnapshot, OriginatorDelegation, OriginatorOffer, ResidentEcho,
  TransclusionGateway, WorkspaceTransclusionOptions,
} from './transclusion.mts';
export type { WireBlock, WireRelation } from './wire.mts';
export { createResolver } from './resolver.mts';
export { createLoom } from './loom.mts';
export type { Loom, LoomDocument } from './loom.mts';
export { openWorkspace } from './workspace.mts';
export {
  commandRegistry,
  installCommands,
  installBlockPropertyCommands,
  installMoveCommand,
  commandKey,
  argumentsOf,
} from './commands.mts';
export { bindConditionalFileWriter, memoryStorage } from './storage.mjs';

export { applicationRegistry, installEditorApplication } from './applications.mts';

export { newDocument, makeBlock, relation } from './profile.mts';
export { inputGateway, lookupRegistry } from './input.ts';
export { captureInvocation } from './invocation.mts';
export type { InputGateway, LookupRegistry, Disposition } from './input.ts';
export { indexSavedTextBlocks, indexSavedBlocks, retrieveSavedBlockDescriptor, retrieveAnnotatedBlock } from './block-index.mts';
export type { BlockIndexReader, BlockIndexWriter } from './block-index.mts';
