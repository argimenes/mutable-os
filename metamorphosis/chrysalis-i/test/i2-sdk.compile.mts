// Independent TypeScript caller, checked alongside the native public SDK.
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import {
  argumentsOf,
  type CommandRegistry,
  type Resource,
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
