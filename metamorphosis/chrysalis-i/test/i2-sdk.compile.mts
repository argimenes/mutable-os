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
