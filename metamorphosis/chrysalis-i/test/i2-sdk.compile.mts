/** A compile-time consumer of the exported application and presentation APIs. Positive
 * calls exercise extension authors’ types; expected diagnostics enforce rejection of an
 * unowned resource and an incompatible command primitive. The type checker runs this
 * fixture without executing its deliberately invalid calls. */

/**
 * Glossary
 * Descriptor — A registered command’s argument and action contract.
 * Primitive — The operation returned by prepare for admission by the writer.
 * Session — An instantiated Application using a resource.
 * Invocation — A captured target, selection and cancellation lifetime used for command
 * discovery.
 */

import { createViews } from '@metamorphosis/chrysalis-i1/html';
import {
  argumentsOf,
  captureInvocation,
  inputGateway,
  lookupRegistry,
  type CommandRegistry,
  type Resource,
  type ApplicationSession,
  type Workspace,
} from '@metamorphosis/chrysalis-i1/application';

/** Register an edit whose validated argument schema supplies the string used in a
 * replacement primitive. */
export function installInsert(commands: CommandRegistry) {
  commands.register<{ value: string }>({
    key: 'example/insert@1',
    action: 'edit',
    args: argumentsOf({ value: { type: 'string' } }),
    prepare: ({ value }) => ({ kind: 'replace', start: 0, end: 0, text: value }),
  });
}
/** Mount the resource at its root and return the registry’s occurrence disposer to the
 * application. */
export function present(
  resource: Resource,
  surface: HTMLElement,
  views: ReturnType<typeof createViews>,
) {
  return views.mount(resource, resource.root, surface);
}

/** Exercise both sides of Workspace ownership: a consuming session identifies a placement;
 * a bare resource cannot. */
export function checkApplicationAdmission(
  workspace: Workspace,
  session: ApplicationSession<HTMLElement>,
) {
  workspace.add(session);
  // @ts-expect-error A resource alone does not identify its consuming Application.
  workspace.add(session.resource);
}
/** Keep the negative action-to-primitive pairing in the type suite so widening the
 * registration contract fails compilation. */
export function checkCommandAction(commands: CommandRegistry) {
  // @ts-expect-error A Save descriptor must prepare a Save primitive.
  commands.register({
    key: 'example/mismatch@1',
    args: argumentsOf(),
    action: 'save',
    prepare: () => ({ kind: 'undo' }),
  });
}

/** Register independent menu metadata, an input scope and a lookup provider. Return
 * discovered candidates plus a disposer that exercises the corresponding release
 * contracts. */
export function contributeMenu(commands: CommandRegistry, resource: Resource, signal: AbortSignal) {
  const withdrawContribution = commands.contribute('independent', 'list/outdent@1', {
    aliases: ['promote'],
    modalities: ['menu'],
  });
  const menuInvocation = captureInvocation(
    resource,
    resource.first,
    { anchor: 0, head: 0 },
    signal,
  );
  const candidates = menuInvocation.discover({ modality: 'menu', tag: 'hierarchy' });
  const input = inputGateway<{ gesture: string }, string>();
  const removeHandler = input.register('results', () => 'native');
  const leaveResultsScope = input.enter('tool', 'results', {});
  const providers = lookupRegistry<{ name: string }>();
  const withdrawLookup = providers.register('names', async (query) => [{ name: query }]);
  return {
    candidates,
    dispose() {
      leaveResultsScope();
      removeHandler();
      withdrawContribution();
      withdrawLookup();
    },
  };
}
