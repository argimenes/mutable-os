/** A compile-time consumer of the exported application and presentation APIs. Positive
 * calls exercise extension authors’ types; expected diagnostics enforce rejection of an
 * unowned resource and an incompatible command primitive. The type checker runs this
 * fixture without executing its deliberately invalid calls. */

/**
 * Glossary
 * [Descriptor](../../ontology/glossary.md#term-descriptor) — A registered command’s argument and action contract.
 * [Primitive](../../ontology/glossary.md#term-primitive) — The operation returned by prepare for admission by the writer.
 * [Session](../../ontology/glossary.md#term-session) — An instantiated Application using a resource.
 * [Invocation](../../ontology/glossary.md#term-invocation) — A captured target, selection and cancellation lifetime used for command
 * discovery.
 */

import { createViews } from '@metamorphosis/chrysalis-i1/html';
import {
  argumentsOf,
  bindConditionalFileWriter,
  captureInvocation,
  inputGateway,
  lookupRegistry,
  type CommandRegistry,
  type Resource,
  type ApplicationSession,
  type StorageProvider,
  type StoredReceipt,
  type Workspace,
} from '@metamorphosis/chrysalis-i1/application';

/** An independent storage client may publish its own captured image and read its
 * receipt. Its filename writer exposes no mechanism to advance a Document checkpoint. */
export function saveCapturedLayout(storage: StorageProvider, captured: string): Promise<StoredReceipt> {
  const write = bindConditionalFileWriter(storage, 'layout.json', null);
  // @ts-expect-error A client cannot inject a Document checkpoint through this writer.
  write(captured, () => {});
  return write(captured);
}

/** Register an edit whose validated argument schema supplies the string used in a
 * replacement primitive. */
export function registerInsertTextCommand(commands: CommandRegistry) {
  commands.register<{
    /** Incoming text validated by the command schema and inserted at the start of the Block. */
    value: string;
  }>({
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
  // The capture binds the target, directed anchor/head scalar gaps and cancellation signal.
  // The returned disposer ends the tool scope, unregisters the handler and withdraws the
  // independent contributions.
  const menuInvocation = captureInvocation(
    resource,
    resource.target,
    { anchor: 0, head: 0 },
    signal,
  );
  const candidates = menuInvocation.discover({ modality: 'menu', tag: 'hierarchy' });
  const input = inputGateway<
    {
      /** Caller-defined gesture label delivered to the active tool handler. */
      gesture: string;
    },
    string
  >();
  const removeHandler = input.register('results', () => 'native');
  const leaveResultsScope = input.enter('tool', 'results', {});
  const providers = lookupRegistry<{
    /** Display label returned by the example provider for a matching query. */
    name: string;
  }>();
  const withdrawLookup = providers.register('names', async (query) => [{ name: query }]);
  return {
    /** Menu candidates discovered at the captured first Block, filtered by the hierarchy tag. */
    candidates,

    /** Leave the example tool scope, remove its handler, and withdraw both the external menu contribution and the lookup provider. */
    dispose() {
      leaveResultsScope();
      removeHandler();
      withdrawContribution();
      withdrawLookup();
    },
  };
}

/** Register a semantic edit using the actor's contextual command port. The explicit
 * Property ID permits two coincident Properties to remain independently selectable. */
export function registerRetireProperty(commands: CommandRegistry) {
  return commands.register<{
    /** Authored Property identity to retire in the actor's Document. */
    property: number
  }>({
    key: 'example/retire-proof@1',
    action: 'edit',
    args: argumentsOf({ property: { type: 'integer', minimum: 1 } }),
    prepare: ({ property }) => ({ kind: 'standoff', command: { kind: 'removeProperty', property } }),
  });
}

/** A Resource actor can supply an edit at a revision. Overriding the writer's final
 * participant admission from an application client must fail type checking. */
export function checkActorSemanticAdmission(resource: Resource, property: number) {
  const edit = { kind: 'updateProperty', property, value: 'revised' } as const;
  resource.semantics.dispatch(edit, resource.revision);
  // @ts-expect-error Only the lease, acting for the host, supplies final participant grants.
  resource.semantics.dispatch(edit, resource.revision, () => true);
}

/** Exercise callback declarations at the public scheduling boundary without running them. */
export function checkSynchronousReactions(scope: import('@metamorphosis/chrysalis-i1/html').FrameScope) {
  const namedVoid = (): void => {};
  const namedNumber = () => 3;
  scope.enqueue('layout', {}, namedVoid);
  scope.enqueue('measure', {}, namedNumber);
  // @ts-expect-error An async function cannot install a synchronous layout reaction.
  scope.enqueue('layout', {}, async () => {});
  const sometimesAsync = (): number | Promise<number> => Promise.resolve(1);
  // @ts-expect-error A possibly deferred result also requires a separate acquisition step.
  scope.enqueue('paint', {}, sometimesAsync);
}
