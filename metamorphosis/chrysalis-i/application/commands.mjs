import { vocabulary } from './vocabulary.mjs';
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
const schema = new Ajv({ strict: true });
const gap = { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER };
export const receiptSchema = {
  type: 'object',
  required: ['revision', 'changed'],
  properties: {
    revision: gap,
    changed: { type: 'boolean' },
    selection: { type: 'array', items: gap },
    durability: { type: 'string' },
  },
};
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

function applicable(cmd, context, kind, input) {
  if (!cmd.applicable && cmd.descriptor.action !== 'history') return true;
  const state = context.state();
  if (cmd.descriptor.action === 'history') {
    if (!state.canUndo && !state.canRedo) return false;
    if (kind === 'undo' && !state.canUndo) return false;
    if (kind === 'redo' && !state.canRedo) return false;
  }
  return !cmd.applicable || cmd.applicable(state, input) === true;
}

export function commandRegistry() {
  const definitions = new Map();
  const catalog = vocabulary(definitions);
  function status(cmd, context, input) {
    if (
      (cmd.descriptor.targetKind === 'standoff.text' && !context.textTarget) ||
      (cmd.descriptor.action === 'structure' &&
        cmd.descriptor.targetKind === 'document' &&
        !context.rootTarget)
    )
      return 'irrelevant';
    if (!context.permits(cmd.descriptor.action)) return 'forbidden';
    if (!cmd.applicable && !applicable(cmd, context, undefined, input)) return 'unavailable';
    if (cmd.applicable) {
      const result = cmd.applicable(context.state(), input);
      if (result !== true) return typeof result === 'string' ? result : 'unavailable';
    }
    return 'available';
  }
  return {
    contribute: catalog.contribute,
    discover(context, filters, input) {
      return catalog.entries(filters).flatMap(({ cmd, meta }) => {
        const availability = status(cmd, context, input);
        if (availability === 'irrelevant') return [];
        const choices =
          availability === 'available' && cmd.choices
            ? structuredClone(cmd.choices(context.state(), input))
            : undefined;
        return [{ ...structuredClone(cmd.descriptor), ...meta, status: availability, choices }];
      });
    },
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
      )
        throw Error('Invalid or duplicate command registration');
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
        validate: schema.compile(descriptor.args),
        applicable,
        contextual,
        choices,
        prepare,
      });
      const registration = definitions.get(key);
      return () => {
        if (definitions.get(key) !== registration) return;
        catalog.remove(key);
        definitions.delete(key);
      };
    },
    describe(context) {
      return [...definitions.values()].map((cmd) => ({
        ...structuredClone(cmd.descriptor),
        available: status(cmd, context) === 'available',
      }));
    },
    dispatch(key, args, expected, context, origin, input, current) {
      const cmd = definitions.get(key);
      if (!cmd) throw refusal('unsupported', 'Unknown command: ' + key);
      if (
        !expected ||
        typeof expected.epoch !== 'string' ||
        !Number.isSafeInteger(expected.revision)
      )
        throw refusal('invalid', 'Expected target epoch and integer revision');
      if (cmd.descriptor.targetKind === 'standoff.text' && !context.textTarget)
        throw refusal('inapplicable', 'Command requires a Text Block');
      if (
        cmd.descriptor.action === 'structure' &&
        cmd.descriptor.targetKind === 'document' &&
        !context.rootTarget
      )
        throw refusal('inapplicable', 'Structure requires a Document target');
      if (!cmd.validate(args)) throw refusal('invalid', 'Invalid arguments for ' + key);
      if (!context.permits(cmd.descriptor.action))
        throw refusal('forbidden', 'Action unavailable to this caller');
      if (expected.epoch !== context.epoch || expected.revision !== context.editor.revision)
        throw refusal('stale', 'Target epoch or revision has changed');
      if (!applicable(cmd, context, undefined, input))
        throw refusal('inapplicable', 'Command unavailable at this target');
      const prepared = cmd.prepare(args, cmd.contextual ? context.state() : undefined, input);
      const plan =
        prepared.kind === 'assemble' || prepared.kind === 'annotateMany'
          ? structuredClone(prepared)
          : { ...prepared };
      const action = primitiveActions.get(plan.kind);
      if (action !== cmd.descriptor.action)
        throw refusal('invalid', 'Prepared primitive must match the declared action of ' + key);
      if (definitions.get(key) !== cmd || !applicable(cmd, context, plan.kind, input))
        throw refusal('inapplicable', 'Prepared command is unavailable at this target');
      // Extension preparation can call other code. Check the same registration,
      // authority and version again at the writer boundary.
      function revalidate() {
        if (!context.permits(action)) throw refusal('forbidden', 'Primitive action unavailable');
        if (expected.epoch !== context.epoch || expected.revision !== context.editor.revision)
          throw refusal('stale', 'Target changed during command preparation');
        if (definitions.get(key) !== cmd) throw refusal('unsupported', 'Command withdrawn');
        current?.();
      }
      revalidate();
      if (action === 'save') return context.save();
      try {
        if (plan.kind === 'assemble')
          return context.assemble(plan, expected.revision, origin, revalidate);
        if (action === 'structure') return context.move(plan, expected.revision);
        return context.editor.dispatch(plan, expected.revision, origin);
      } catch (e) {
        if (e.code) throw e;
        throw refusal('inapplicable', e.message);
      }
    },
  };
}
export function installCommands(commands, collective = true) {
  const fields = {
    replace: { start: gap, end: gap, text: { type: 'string' } },
    ...(collective
      ? {
          annotateMany: {
            ranges: { type: 'array', minItems: 1, items: argumentsOf({ start: gap, end: gap }) },
            type: { type: 'string' },
          },
        }
      : {}),
    annotate: { start: gap, end: gap, type: { type: 'string' } },
    remove: { id: gap },
    undo: {},
    redo: {},
    save: {},
  };
  for (const [kind, props] of Object.entries(fields)) {
    const action = primitiveActions.get(kind);
    commands.register({
      key: commandKey(kind),
      args: argumentsOf(props),
      action,
      applicable:
        kind === 'undo' ? (ctx) => ctx.canUndo : kind === 'redo' ? (ctx) => ctx.canRedo : undefined,
      prepare: (args) => ({ ...args, kind }),
    });
  }
}

export function installMoveCommand(commands) {
  const id = { type: 'string', minLength: 1 };
  commands.register({
    key: commandKey('move'),
    action: 'structure',
    args: argumentsOf({ child: id, parent: id, role: id, index: gap }),
    prepare: (args) => ({ ...args, kind: 'move' }),
  });
}
