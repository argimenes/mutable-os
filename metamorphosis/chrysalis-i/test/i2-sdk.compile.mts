// Independent TypeScript caller, checked alongside the native public SDK.
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import {
  argumentsOf,
  type CommandRegistry,
  type Resource,
  type ApplicationSession,
  type Workspace,
} from '@metamorphosis/chrysalis-i1/application';

export function installInsert(commands: CommandRegistry) {
  commands.register<{ value: string }>({
    key: 'example/insert@1',
    action: 'edit',
    args: argumentsOf({ value: { type: 'string' } }),
    prepare: ({ value }) => ({ kind: 'replace', start: 0, end: 0, text: value }),
  });
}
export function present(
  resource: Resource,
  surface: HTMLElement,
  views: ReturnType<typeof createViews>,
) {
  return views.mount(resource, resource.root, surface);
}

export function checkApplicationAdmission(
  workspace: Workspace,
  session: ApplicationSession<HTMLElement>,
) {
  workspace.add(session);
  // @ts-expect-error A resource alone does not identify its consuming Application.
  workspace.add(session.resource);
}
export function checkCommandAction(commands: CommandRegistry) {
  // @ts-expect-error A Save descriptor must prepare a Save primitive.
  commands.register({
    key: 'example/mismatch@1',
    args: argumentsOf(),
    action: 'save',
    prepare: () => ({ kind: 'undo' }),
  });
}

import {
  captureInvocation,
  inputGateway,
  lookupRegistry,
} from '@metamorphosis/chrysalis-i1/application';
export function contributeMenu(commands: CommandRegistry, resource: Resource, signal: AbortSignal) {
  const release = commands.contribute('independent', 'list/outdent@1', {
    aliases: ['promote'],
    modalities: ['menu'],
  });
  const capture = captureInvocation(resource, resource.first, { anchor: 0, head: 0 }, signal);
  const candidates = capture.discover({ modality: 'menu', tag: 'hierarchy' });
  const input = inputGateway<{ gesture: string }, string>();
  const remove = input.register('results', () => 'native');
  const close = input.enter('tool', 'results', {});
  const providers = lookupRegistry<{ name: string }>();
  const withdraw = providers.register('names', async (query) => [{ name: query }]);
  return {
    candidates,
    dispose() {
      close();
      remove();
      release();
      withdraw();
    },
  };
}
