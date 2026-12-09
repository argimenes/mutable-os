/**
 * Public application entry point for hosts and extension providers. The resolver and
 * storage adapter manage resident Documents, the Workspace stores shell placements and the
 * command/input registries mediate editor access. Re-exports below preserve the package
 * boundary.
 *
 * Glossary
 * [Resolver](../../ontology/glossary.md#term-resolver) — acquires live Document leases by storage key.
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — separate owner of desktop placement and locations.
 * [Invocation](../../ontology/glossary.md#term-invocation) — versioned command request tied to one occurrence.
 * [Gateway](../../ontology/glossary.md#term-gateway) — synchronous router for translated input.
 */
export { createResolver } from './resolver.mjs';
export { openWorkspace } from './workspace.mjs';
export {
  commandRegistry,
  installCommands,
  installMoveCommand,
  commandKey,
  argumentsOf,
} from './commands.mjs';
export { memoryStorage } from './storage.mjs';

export { applicationRegistry, installEditorApplication } from './applications.mjs';

export { newDocument, makeBlock, relation } from './profile.mjs';
export { inputGateway, lookupRegistry } from './input.ts';
export { captureInvocation } from './invocation.mjs';
