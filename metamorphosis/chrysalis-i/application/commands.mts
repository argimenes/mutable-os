/**
 * Admission boundary between versioned extension commands and the Document writer. The
 * registry owns executable definitions, compiled argument validators and discovery
 * metadata. Discovery is advisory. Dispatch repeats authority, applicability and freshness
 * checks around extension preparation before a primitive reaches the writer.
 *
 * Glossary
 * [Grant](../../ontology/glossary.md#term-grant) — permission for an action family.
 * [Primitive](../../ontology/glossary.md#term-primitive) — concrete writer or storage operation returned by a command provider.
 * [Epoch](../../ontology/glossary.md#term-epoch) — identity of this resident Document.
 * [Revision](../../ontology/glossary.md#term-revision) — version within its writer.
 * [Receipt](../../ontology/glossary.md#term-receipt) — outcome of an admitted command.
 */
import { detachLocalIntent } from '../core/local-references.ts';
import { vocabulary as createCommandVocabulary } from './vocabulary.mts';
import { Ajv2020 } from 'ajv/dist/2020.js';
import type { AnySchema } from 'ajv';
import { detachPassage } from '../core/retained-passage.ts';
import type { Assembly, Command, EditOrigin, Editor, Move, Receipt } from '../sdk.ts';
import type {
  ApplicationOperation,
  BlockPropertyPlan,
  CommandDefinition,
  CommandDescription,
  CommandRegistry,
  CommandState,
  DiscoveryQuery,
  Grant,
  InvocationInput,
  SavedReceipt,
  StandoffPlan,
  Version,
} from './command-contracts.mts';

// A retained copy uses the owner guard without asking for structure authority.
type AssemblyPlan = Assembly & ({ kind: 'assemble' } | { kind: 'restoreCopy' }) & {
  /** Optional scalar caret destination for the initiating occurrence after assembly. */
  focus?: {
    /** Owner-local Text Block to focus after installation. */
    id: string;
    /** Collapsed caret boundary in Unicode scalars from the start of that Block. */
    gap: number;
  };
};
type PreparedPlan =
  | StandoffPlan
  | BlockPropertyPlan
  | Command
  | (Move & {
      /** Request one validated ownership move. */
      kind: 'move';
    })
  | AssemblyPlan
  | {
      /** Request manual persistence of the resolved owner. */
      kind: 'save';
    };

/** A versioned user request. Its target is resolved by the lease separately; UI provenance
 * can expire independently of the Document revision. */
export interface CommandRequest {
  /** Registered versioned action. */
  key: string;
  /** Provider arguments validated with this definition's schema. */
  args: object;
  /** Epoch and revision captured by the caller. */
  expected: Version;
  /** A restricted SDK operation may name exactly one permitted result primitive. Generic provider commands omit it. */
  primitive?: PreparedPlan['kind'];
}
export interface InvocationSource {
  /** Optional writer-owned undo focus/selection metadata. */
  origin?: EditOrigin;
  /** Detached provider input from the invoking occurrence. */
  input?: InvocationInput;
  /** A caller callback may refuse before the final grant. A captured invocation instead
   * lends a platform signal whose cancellation remains observable after the grant. */
  current?: (() => void) | AbortSignal;
}
/** Capabilities for one resolved target. A command provider only receives state(), never this port. */
export interface ResolvedCommandTarget {
  /** Identity of this resident load. A reopened resource requires new invocations. */
  readonly epoch: string;

  /** Current owner revision, read again immediately before mutation. */
  readonly revision: number;

  /** Bound semantic port for a text target. A structural target can omit it. */
  readonly editor?: Editor;

  /** Whether the resolved reference identifies this Document root. */
  readonly rootTarget: boolean;

  /** Create the scoped read view used for provider applicability and planning. */
  state(): CommandState;

  /** Ask the live host policy whether this actor may exercise the requested grant. */
  permits(grant: Grant): boolean;

  /** Traverse owner history, carrying native selection only for a matching editor occurrence. */
  replay(direction: 'undo' | 'redo', revision: number, origin?: EditOrigin): Receipt;

  /** Submit one mixed structural plan under the owner guard, rechecking the invocation before installation. */
  assemble(
    plan: AssemblyPlan,
    revision: number,
    origin: EditOrigin | undefined,
    revalidate: () => void,
  ): Receipt;

  /** Submit a semantic plan, checking the concrete participants and captured invocation
   * once the owner has prepared the complete atomic edit. */
  applyStandoff(
    command: StandoffPlan['command'],
    revision: number,
    revalidate: () => void,
  ): Receipt;

  /** Submit a descriptor change for the invocation target and revalidate after provider callbacks. */
  applyBlockProperty(
    command: BlockPropertyPlan['command'],
    revision: number,
    revalidate: () => void,
  ): Receipt;

  /** Install an admitted ownership move at the supplied owner revision. */
  move(plan: Move, revision: number): Receipt;

  /** Pin and capture this resource for a manual storage replacement. */
  save(): Promise<SavedReceipt>;
}
interface InstalledCommand<A extends object = object> {
  /** Released by this registration, independently of a replacement at the same key. */
  lifetime: AbortController;
  /** Installation-owned discovery metadata shared across callers. Availability is resolved per target. */
  descriptor: Omit<CommandDescription, 'available'>;

  /** Validate untrusted arguments with the schema compiled for this particular definition. */
  validate(args: unknown): args is A;

  /** Optional provider predicate over a scoped read view and current input. */
  applicable?: CommandDefinition<A>['applicable'];

  /** Optional argument choices for discovery surfaces using this provider. */
  choices?: CommandDefinition<A>['choices'];
  /** Paired with the schema guard from this installation, before heterogeneous entries share the catalogue. */
  prepare(args: A, context: ResolvedCommandTarget, input?: InvocationInput): PreparedPlan;
}
const primitiveActions: Record<PreparedPlan['kind'], Grant> = {
  replace: 'edit',
  surroundRange: 'edit',
  annotate: 'edit',
  remove: 'edit',
  undo: 'history',
  redo: 'history',
  save: 'save',
  move: 'structure',
  assemble: 'structure',
  restoreCopy: 'edit',
  annotateMany: 'edit',
  standoff: 'edit',
  blockProperty: 'edit',
};
const argumentCompiler = new Ajv2020({ strict: true });
const nonnegativeInteger = { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER };
export const receiptSchema = {
  type: 'object',
  required: ['revision', 'changed'],
  properties: {
    revision: nonnegativeInteger,
    changed: { type: 'boolean' },
    selection: { type: 'array', items: nonnegativeInteger },
    durability: { type: 'string' },
  },
};
/** Build a closed JSON object schema. Every supplied field is required until a command
 * explicitly overrides required. */
export function argumentsOf(properties: Record<string, AnySchema> = {}) {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}
export function refusal(code: string, message: string) {
  return Object.assign(new Error(message), { code });
}
export const commandKey = (kind: PreparedPlan['kind']) => 'core/' + kind + '@1';

/** Copy the caller's origin without invoking its getters inside an already-authorized writer
 * operation. Retain the opaque identities that govern history grouping and focus restoration. */
function snapshotInvocationOrigin(origin?: EditOrigin): EditOrigin | undefined {
  if (!origin) return;
  const { scope, occurrence, typingGroup, before, after, beforeFocus, afterFocus } = origin;
  return {
    scope,
    occurrence,
    typingGroup,
    before: before && [before[0], before[1]],
    after: after && [after[0], after[1]],
    beforeFocus: beforeFocus && { ...beforeFocus },
    afterFocus: afterFocus && { ...afterFocus },
  };
}
/** Determine whether this candidate can execute on the current target. Read owner state only for history actions or a provider predicate. A prepared undo
 * or redo must also be possible in that specific direction. */
function canExecutePreparedCommand(
  command: InstalledCommand,
  context: ResolvedCommandTarget,
  kind?: PreparedPlan['kind'],
  input?: InvocationInput,
) {
  if (!command.applicable && command.descriptor.action !== 'history') {
    return true;
  }
  const state = context.state();
  if (command.descriptor.action === 'history') {
    if (!state.canUndo && !state.canRedo) {
      return false;
    }
    if (kind === 'undo' && !state.canUndo) {
      return false;
    }
    if (kind === 'redo' && !state.canRedo) {
      return false;
    }
  }
  return !command.applicable || command.applicable(state, input) === true;
}

/** Create isolated command and vocabulary tables. A withdrawal removes contributions only
 * if the same registration still occupies its key. */
function createCommandCatalogue() {
  const definitions = new Map<string, InstalledCommand>();
  const catalog = createCommandVocabulary(definitions);
  /** Classify a candidate for discovery. Hide irrelevant target kinds, distinguish denied
   * authority and preserve a descriptive refusal from the provider. */
  function classifyCommandAvailability(
    command: InstalledCommand,
    context: ResolvedCommandTarget,
    input?: InvocationInput,
  ) {
    if (
      (command.descriptor.targetKind === 'standoff.text' && !context.editor) ||
      (command.descriptor.action === 'structure' &&
        command.descriptor.targetKind === 'document' &&
        !context.rootTarget)
    ) {
      return 'irrelevant';
    }
    if (!context.permits(command.descriptor.action)) {
      return 'forbidden';
    }
    if (!command.applicable && !canExecutePreparedCommand(command, context, undefined, input)) {
      return 'unavailable';
    }
    if (command.applicable) {
      const result = command.applicable(context.state(), input);
      if (result !== true) {
        return typeof result === 'string' ? result : 'unavailable';
      }
    }
    return 'available';
  }
  return {
    contribute: catalog.contribute,
    registration: (key: string) => definitions.get(key)?.lifetime.signal,
    /** Return detached descriptors and choices for this request. Choice enumeration may query
     * the Document and runs only for available commands. */
    discover(context: ResolvedCommandTarget, filters?: DiscoveryQuery, input?: InvocationInput) {
      return catalog.entries(filters).flatMap(({ command, metadata }) => {
        const availability = classifyCommandAvailability(command, context, input);
        if (availability === 'irrelevant') {
          return [];
        }
        const choices =
          availability === 'available' && command.choices
            ? structuredClone(command.choices(context.state(), input))
            : undefined;
        return [
          { ...structuredClone(command.descriptor), ...metadata, status: availability, choices,
            ...(filters?.bindRegistration && { registration: command.lifetime.signal }) },
        ];
      });
    },
    /** Validate the provider contract and compile its argument schema before installing the
     * definition. Return a withdrawal bound to this exact installation. */
    register<A extends object>(definition: CommandDefinition<A>) {
      const { key, args, action, applicable, title = key, targetKind, choices } = definition;
      if (
        definitions.has(key) ||
        !/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(key) ||
        !['edit', 'save', 'history', 'structure'].includes(action) ||
        (applicable !== undefined && typeof applicable !== 'function') ||
        (targetKind !== undefined &&
          !['document', 'standoff.text', 'block'].includes(targetKind)) ||
        (action === 'edit' && targetKind === 'document') ||
        typeof title !== 'string' ||
        typeof definition.prepare !== 'function'
      ) {
        throw Error('Invalid or duplicate command registration');
      }
      const descriptor: InstalledCommand['descriptor'] = structuredClone({
        key,
        args,
        result: receiptSchema,
        title,
        targetKind: targetKind ?? (action === 'edit' ? 'standoff.text' : 'document'),
        action,
      });
      const { prepare, contextual } = definition;
      const registration: InstalledCommand<A> = {
        descriptor,
        lifetime: new AbortController(),
        validate: argumentCompiler.compile<A>(descriptor.args),
        applicable,
        choices,
        prepare(args, target, input) {
          return contextual ? prepare(args, target.state(), input) : prepare(args);
        },
      };
      definitions.set(key, registration);
      /* <site id="commands.withdraw-registration" contributes="assertion:ContextMenuInvocationIdentity"/> */
      return () => {
        if (definitions.get(key) !== registration) {
          return;
        }
        catalog.remove(key);
        definitions.delete(key);
        registration.lifetime.abort();
      };
    },
    describe(context: ResolvedCommandTarget) {
      return [...definitions.values()].map((command) => ({
        ...structuredClone(command.descriptor),
        available: classifyCommandAvailability(command, context) === 'available',
      }));
    },
    /** Dispatch a validated command for the captured owner epoch, revision and declared grant. Prepare without
     * exposing a writer. Copy mutable compound plans before rechecking the registration and
     * routing the primitive. Save may continue asynchronously. */
    dispatch(
      { key, args, expected, primitive }: CommandRequest,
      context: ResolvedCommandTarget,
      source?: InvocationSource,
    ) {
      const { origin: suppliedOrigin, input, current } = source ?? {};
      // Own the signal we inspect after authorization. Its state follows the source
      // synchronously without calling a provider-supplied check at that boundary.
      const lifetime =
        current && typeof current !== 'function' ? AbortSignal.any([current]) : undefined;
      const command = definitions.get(key);
      if (!command) {
        throw refusal('unsupported', 'Unknown command: ' + key);
      }
      const expectedEpoch = expected?.epoch;
      const expectedRevision = expected?.revision;
      if (typeof expectedEpoch !== 'string' || !Number.isSafeInteger(expectedRevision)) {
        throw refusal('invalid', 'Expected target epoch and integer revision');
      }
      if (command.descriptor.targetKind === 'standoff.text' && !context.editor) {
        throw refusal('inapplicable', 'Command requires a Text Block');
      }
      if (
        command.descriptor.action === 'structure' &&
        command.descriptor.targetKind === 'document' &&
        !context.rootTarget
      ) {
        throw refusal('inapplicable', 'Structure requires a Document target');
      }
      if (!command.validate(args)) {
        throw refusal('invalid', 'Invalid arguments for ' + key);
      }
      if (!context.permits(command.descriptor.action)) {
        throw refusal('forbidden', 'Action unavailable to this caller');
      }
      if (expectedEpoch !== context.epoch || expectedRevision !== context.revision) {
        throw refusal('stale', 'Target epoch or revision has changed');
      }
      if (!canExecutePreparedCommand(command, context, undefined, input)) {
        throw refusal('inapplicable', 'Command unavailable at this target');
      }
      const prepared = command.prepare(args, context, input);
      const plan =
        prepared.kind === 'blockProperty' ||
        prepared.kind === 'assemble' || prepared.kind === 'restoreCopy' ||
        prepared.kind === 'annotateMany' ||
        prepared.kind === 'standoff'
          ? structuredClone(prepared)
          : { ...prepared };
      if (plan.kind==='assemble' || plan.kind==='restoreCopy') detachPassage(prepared,plan);
      if (plan.kind==='assemble') detachLocalIntent(prepared,plan);
      // The writer receives only the inner property command. Transfer private
      // intent to that detached object, never to reusable caller arguments.
      if (plan.kind==='blockProperty') detachLocalIntent(prepared,plan.command);
      const action = primitiveActions[plan.kind];
      if (
        action === 'edit' &&
        command.descriptor.targetKind === 'block' &&
        plan.kind !== 'blockProperty'
      )
        throw refusal('invalid', 'Block-targeted edit must prepare a Block Property operation');
      if (primitive !== undefined && plan.kind !== primitive) {
        throw refusal('invalid', 'Restricted operation requires ' + primitive);
      }
      if (action !== command.descriptor.action) {
        throw refusal('invalid', 'Prepared primitive must match the declared action of ' + key);
      }
      if (
        definitions.get(key) !== command ||
        !canExecutePreparedCommand(command, context, plan.kind, input)
      ) {
        throw refusal('inapplicable', 'Prepared command is unavailable at this target');
      }
      // Read hostile source accessors before final authorization. Scope, occurrence and
      // typing group are identity tokens; the endpoints are bounded value images.
      const origin = snapshotInvocationOrigin(suppliedOrigin);
      // Extension preparation can call other code. Check the same registration,
      // authority and version again at the writer boundary.
      /** Revalidate authority, target version, registration and optional source lifetime immediately before installing a candidate. */
      function requireCurrentCommandAdmission() {
        if (!context.permits(action)) {
          throw refusal('forbidden', 'Primitive action unavailable');
        }
        // The external authorizer can advance an independently owned source.
        // Revalidate the source after that callback and before installation.
        if (typeof current === 'function') current();
        if (lifetime?.aborted) {
          throw refusal('stale', 'Invoking occurrence closed or preparation expired');
        }
        if (expectedEpoch !== context.epoch || expectedRevision !== context.revision) {
          throw refusal('stale', 'Target changed during command preparation');
        }
        if (definitions.get(key) !== command) {
          throw refusal('unsupported', 'Command withdrawn');
        }
      }
      requireCurrentCommandAdmission();
      if (plan.kind === 'save') {
        return context.save();
      }
      try {
        if (plan.kind === 'blockProperty') {
          return context.applyBlockProperty(
            plan.command,
            expectedRevision,
            requireCurrentCommandAdmission,
          );
        }
        if (plan.kind === 'standoff') {
          return context.applyStandoff(
            plan.command,
            expectedRevision,
            requireCurrentCommandAdmission,
          );
        }
        if (plan.kind === 'assemble' || plan.kind === 'restoreCopy') {
          return context.assemble(plan, expectedRevision, origin, requireCurrentCommandAdmission);
        }
        if (plan.kind === 'move') {
          return context.move(plan, expectedRevision);
        }
        if (plan.kind === 'undo' || plan.kind === 'redo') {
          return context.replay(plan.kind, expectedRevision, origin);
        }
        if (!context.editor) throw refusal('inapplicable', 'Command requires a Text Block');
        if (plan.kind === 'annotate' || plan.kind === 'annotateMany') {
          // A registered value schema can run external code for the legacy
          // implicit value. Revalidate this captured invocation afterwards.
          return context.editor.dispatch(
            plan,
            expectedRevision,
            origin,
            requireCurrentCommandAdmission,
          );
        }
        return context.editor.dispatch(plan, expectedRevision, origin);
      } catch (e) {
        if (e && typeof e === 'object' && 'code' in e) {
          throw e;
        }
        throw refusal('inapplicable', e instanceof Error ? e.message : String(e));
      }
    },
  };
}
/** Provider handles expose registration and vocabulary. Only the resolver may obtain the
 * corresponding admission service, which accepts authority ports assembled by a live lease. */
type CommandAdmission = Pick<
  ReturnType<typeof createCommandCatalogue>,
  'discover' | 'describe' | 'dispatch' | 'registration'
>;
const admissionByRegistry = new WeakMap<CommandRegistry, CommandAdmission>();

/** Give providers only the registration capabilities of an isolated executable catalogue. */
export function commandRegistry(): CommandRegistry {
  const { register, contribute, ...admission } = createCommandCatalogue();
  // Application operations have no Document target or primitive. Give each instance
  // its own executable scope in this catalogue. Resource commands retain writer admission.
  function applicationScope() {
    const actions = new Map<string, ApplicationOperation>();
    return {
      register(key: string, action: ApplicationOperation) {
        if (!key || actions.has(key)) throw Error('Duplicate application command: ' + key);
        actions.set(key, action);
        return () => {
          if (actions.get(key) === action) actions.delete(key);
        };
      },
      available(key: string) {
        const action = actions.get(key);
        return !!action && (action.available?.() ?? true);
      },
      execute(key: string) {
        const action = actions.get(key);
        if (!action || action.available?.() === false) throw Error('Unavailable command: ' + key);
        return action.run();
      },
    };
  }
  const registry = Object.freeze({ register, contribute, applicationScope });
  admissionByRegistry.set(registry, admission);
  return registry;
}

/** Resolve the host-side admission service for an installed catalogue. A registration-only
 * lookalike has no verified dispatcher and fails at resolver construction. */
export function commandAdmission(registry: CommandRegistry): CommandAdmission {
  const admission = admissionByRegistry.get(registry);
  if (!admission) throw refusal('invalid', 'Resolver requires an executable command registry');
  return admission;
}
/** Install the standard text, history and manual save vocabulary. The collective flag
 * controls the optional multiple-range annotation primitive. */
export function installCommands(commands: CommandRegistry, collective = true) {
  type Edit = Exclude<
    Command,
    {
      /** Select the writer primitive whose argument schema and preparation callback agree. */
      kind: 'undo' | 'redo';
    }
  >;
  // The key fixes the primitive and its argument type; each caller provides the matching
  // schema. Registration allocates one closure. Ordinary dispatch uses the same admission.
  function registerEdit<K extends Edit['kind']>(
    kind: K,
    fields: Record<string, AnySchema>,
    prepare: (
      args: Omit<
        Extract<
          Edit,
          {
            /** Select the writer primitive whose argument schema and preparation callback agree. */
            kind: K;
          }
        >,
        'kind'
      >,
    ) => Edit,
  ) {
    commands.register({
      key: commandKey(kind),
      args: argumentsOf(fields),
      action: 'edit',
      prepare,
    });
  }
  registerEdit(
    'replace',
    { start: nonnegativeInteger, end: nonnegativeInteger, text: { type: 'string' } },
    (args) => ({ ...args, kind: 'replace' }),
  );
  registerEdit(
    'surroundRange',
    { start: nonnegativeInteger, end: nonnegativeInteger, prefix: { type: 'string' }, suffix: { type: 'string' } },
    (args) => ({ ...args, kind: 'surroundRange' }),
  );
  if (collective) {
    registerEdit(
      'annotateMany',
      {
        ranges: {
          type: 'array',
          minItems: 1,
          items: argumentsOf({ start: nonnegativeInteger, end: nonnegativeInteger }),
        },
        type: { type: 'string' },
      },
      (args) => ({ ...args, kind: 'annotateMany' }),
    );
  }
  registerEdit(
    'annotate',
    { start: nonnegativeInteger, end: nonnegativeInteger, type: { type: 'string' } },
    (args) => ({ ...args, kind: 'annotate' }),
  );
  registerEdit('remove', { id: nonnegativeInteger }, (args) => ({ ...args, kind: 'remove' }));
  for (const kind of ['undo', 'redo'] as const) {
    commands.register({
      key: commandKey(kind),
      args: argumentsOf(),
      action: 'history',
      applicable: (state) => (kind === 'undo' ? state.canUndo : state.canRedo),
      prepare: () => ({ kind }),
    });
  }
  commands.register({
    key: commandKey('save'),
    args: argumentsOf(),
    action: 'save',
    prepare: () => ({ kind: 'save' }),
  });
}

/** Offer generic, discoverable authoring on structural and text Blocks. Registered
 * types validate their own values and target capabilities inside the owner guard. */
export function installBlockPropertyCommands(commands: CommandRegistry) {
  const name = { type: 'string', minLength: 1 };
  commands.register<{
    /** Registered whole-Block Property type. */
    type: string;
    /** Proposed authored JSON value, checked by that type. */
    value: import('../sdk.ts').JsonValue;
  }>({
    key: 'core/set-block-property@1',
    targetKind: 'block',
    action: 'edit',
    args: argumentsOf({ type: name, value: {} }),
    prepare: ({ type, value }) => ({
      kind: 'blockProperty',
      command: { kind: 'set', type, value },
    }),
  });
  commands.register<{
    /** Durable direct descriptor to remove from this Block. */
    id: string
  }>({
    key: 'core/remove-block-property@1',
    targetKind: 'block',
    action: 'edit',
    args: argumentsOf({ id: name }),
    prepare: ({ id }) => ({ kind: 'blockProperty', command: { kind: 'remove', id } }),
  });
}

/** Expose a single owned-child placement under the structure grant. Its index is the
 * desired final sibling index. */
export function installMoveCommand(commands: CommandRegistry) {
  const id = { type: 'string', minLength: 1 };
  commands.register<Move>({
    key: commandKey('move'),
    action: 'structure',
    args: argumentsOf({ child: id, parent: id, role: id, index: nonnegativeInteger }),
    prepare: (args) => ({ ...args, kind: 'move' }),
  });
}
