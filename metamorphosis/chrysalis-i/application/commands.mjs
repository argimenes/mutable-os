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
import { vocabulary as createCommandVocabulary } from './vocabulary.mjs';
import Ajv from 'ajv/dist/2020.js';
const primitiveActions = new Map([
  ['replace', 'edit'],
  ['annotate', 'edit'],
  ['remove', 'edit'],
  ['undo', 'history'],
  ['redo', 'history'],
  ['save', 'save'],
  ['move', 'structure'],
  ['assemble', 'structure'],
  ['annotateMany', 'edit'],
]);
const argumentCompiler = new Ajv({ strict: true });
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
export function argumentsOf(properties = {}) {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}
export function refusal(code, message) {
  return Object.assign(new Error(message), { code });
}
export const commandKey = (kind) => 'core/' + kind + '@1';

/** Determine whether this candidate can execute on the current target. Read owner state only for history actions or a provider predicate. A prepared undo
 * or redo must also be possible in that specific direction. */
function canExecutePreparedCommand(command, context, kind, input) {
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
export function commandRegistry() {
  const definitions = new Map();
  const catalog = createCommandVocabulary(definitions);
  /** Classify a candidate for discovery. Hide irrelevant target kinds, distinguish denied
   * authority and preserve a descriptive refusal from the provider. */
  function classifyCommandAvailability(command, context, input) {
    if (
      (command.descriptor.targetKind === 'standoff.text' && !context.textTarget) ||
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
    /** Return detached descriptors and choices for this request. Choice enumeration may query
     * the Document and runs only for available commands. */
    discover(context, filters, input) {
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
          { ...structuredClone(command.descriptor), ...metadata, status: availability, choices },
        ];
      });
    },
    /** Validate the provider contract and compile its argument schema before installing the
     * definition. Return a withdrawal bound to this exact installation. */
    register({
      key,
      args,
      action,
      applicable,
      prepare,
      title = key,
      targetKind,
      contextual = false,
      choices,
    }) {
      if (
        definitions.has(key) ||
        !/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(key) ||
        !['edit', 'save', 'history', 'structure'].includes(action) ||
        (applicable !== undefined && typeof applicable !== 'function') ||
        (targetKind !== undefined &&
          !['document', 'standoff.text', 'block'].includes(targetKind)) ||
        (action === 'edit' && targetKind !== undefined && targetKind !== 'standoff.text') ||
        typeof title !== 'string' ||
        typeof prepare !== 'function'
      ) {
        throw Error('Invalid or duplicate command registration');
      }
      const descriptor = structuredClone({
        key,
        args,
        result: receiptSchema,
        title,
        targetKind: targetKind ?? (action === 'edit' ? 'standoff.text' : 'document'),
        action,
      });
      definitions.set(key, {
        descriptor,
        validate: argumentCompiler.compile(descriptor.args),
        applicable,
        contextual,
        choices,
        prepare,
      });
      const registration = definitions.get(key);
      return () => {
        if (definitions.get(key) !== registration) {
          return;
        }
        catalog.remove(key);
        definitions.delete(key);
      };
    },
    describe(context) {
      return [...definitions.values()].map((command) => ({
        ...structuredClone(command.descriptor),
        available: classifyCommandAvailability(command, context) === 'available',
      }));
    },
    /** Dispatch a validated command for the captured owner epoch, revision and declared grant. Prepare without
     * exposing a writer. Copy mutable compound plans before rechecking the registration and
     * routing the primitive. Save may continue asynchronously. */
    dispatch(key, args, expected, context, origin, input, current) {
      const command = definitions.get(key);
      if (!command) {
        throw refusal('unsupported', 'Unknown command: ' + key);
      }
      if (
        !expected ||
        typeof expected.epoch !== 'string' ||
        !Number.isSafeInteger(expected.revision)
      ) {
        throw refusal('invalid', 'Expected target epoch and integer revision');
      }
      if (command.descriptor.targetKind === 'standoff.text' && !context.textTarget) {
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
      if (expected.epoch !== context.epoch || expected.revision !== context.editor.revision) {
        throw refusal('stale', 'Target epoch or revision has changed');
      }
      if (!canExecutePreparedCommand(command, context, undefined, input)) {
        throw refusal('inapplicable', 'Command unavailable at this target');
      }
      const prepared = command.prepare(
        args,
        command.contextual ? context.state() : undefined,
        input,
      );
      const plan =
        prepared.kind === 'assemble' || prepared.kind === 'annotateMany'
          ? structuredClone(prepared)
          : { ...prepared };
      const action = primitiveActions.get(plan.kind);
      if (action !== command.descriptor.action) {
        throw refusal('invalid', 'Prepared primitive must match the declared action of ' + key);
      }
      if (
        definitions.get(key) !== command ||
        !canExecutePreparedCommand(command, context, plan.kind, input)
      ) {
        throw refusal('inapplicable', 'Prepared command is unavailable at this target');
      }
      // Extension preparation can call other code. Check the same registration,
      // authority and version again at the writer boundary.
      /** Revalidate authority, target version, registration and optional source lifetime immediately before installing a candidate. */
      function requireCurrentCommandAdmission() {
        if (!context.permits(action)) {
          throw refusal('forbidden', 'Primitive action unavailable');
        }
        if (expected.epoch !== context.epoch || expected.revision !== context.editor.revision) {
          throw refusal('stale', 'Target changed during command preparation');
        }
        if (definitions.get(key) !== command) {
          throw refusal('unsupported', 'Command withdrawn');
        }
        current?.();
      }
      requireCurrentCommandAdmission();
      if (action === 'save') {
        return context.save();
      }
      try {
        if (plan.kind === 'assemble') {
          return context.assemble(plan, expected.revision, origin, requireCurrentCommandAdmission);
        }
        if (action === 'structure') {
          return context.move(plan, expected.revision);
        }
        return context.editor.dispatch(plan, expected.revision, origin);
      } catch (e) {
        if (e.code) {
          throw e;
        }
        throw refusal('inapplicable', e.message);
      }
    },
  };
}
/** Install the standard text, history and manual save vocabulary. The collective flag
 * controls the optional multiple-range annotation primitive. */
export function installCommands(commands, collective = true) {
  const fields = {
    replace: { start: nonnegativeInteger, end: nonnegativeInteger, text: { type: 'string' } },
    ...(collective
      ? {
          annotateMany: {
            ranges: {
              type: 'array',
              minItems: 1,
              items: argumentsOf({ start: nonnegativeInteger, end: nonnegativeInteger }),
            },
            type: { type: 'string' },
          },
        }
      : {}),
    annotate: { start: nonnegativeInteger, end: nonnegativeInteger, type: { type: 'string' } },
    remove: { id: nonnegativeInteger },
    undo: {},
    redo: {},
    save: {},
  };
  for (const [kind, argumentFields] of Object.entries(fields)) {
    const action = primitiveActions.get(kind);
    commands.register({
      key: commandKey(kind),
      args: argumentsOf(argumentFields),
      action,
      applicable:
        kind === 'undo'
          ? (state) => state.canUndo
          : kind === 'redo'
            ? (state) => state.canRedo
            : undefined,
      prepare: (args) => ({ ...args, kind }),
    });
  }
}

/** Expose a single owned-child placement under the structure grant. Its index is the
 * desired final sibling index. */
export function installMoveCommand(commands) {
  const id = { type: 'string', minLength: 1 };
  commands.register({
    key: commandKey('move'),
    action: 'structure',
    args: argumentsOf({ child: id, parent: id, role: id, index: nonnegativeInteger }),
    prepare: (args) => ({ ...args, kind: 'move' }),
  });
}
