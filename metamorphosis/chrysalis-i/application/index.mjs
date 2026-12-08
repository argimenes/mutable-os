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
