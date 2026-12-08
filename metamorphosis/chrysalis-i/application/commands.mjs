import Ajv from 'ajv/dist/2020.js';
const primitiveActions = new Map([
  ['replace', 'edit'],
  ['annotate', 'edit'],
  ['remove', 'edit'],
  ['undo', 'history'],
  ['redo', 'history'],
  ['save', 'save'],
  ['move', 'structure'],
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

function applicable(cmd, context, kind) {
  if (!cmd.applicable && cmd.descriptor.action !== 'history') return true;
  const state = context.state();
  if (cmd.descriptor.action === 'history') {
    if (!state.canUndo && !state.canRedo) return false;
    if (kind === 'undo' && !state.canUndo) return false;
    if (kind === 'redo' && !state.canRedo) return false;
  }
  return !cmd.applicable || cmd.applicable(state);
}

export function commandRegistry() {
  const definitions = new Map();
  return {
    register({ key, args, action, applicable, prepare }) {
      if (
        definitions.has(key) ||
        !/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(key) ||
        !['edit', 'save', 'history', 'structure'].includes(action) ||
        (applicable !== undefined && typeof applicable !== 'function') ||
        typeof prepare !== 'function'
      )
        throw Error('Invalid or duplicate command registration');
      const descriptor = structuredClone({
        key,
        args,
        result: receiptSchema,
        targetKind: action === 'edit' ? 'standoff.text' : 'document',
        action,
      });
      definitions.set(key, {
        descriptor,
        validate: schema.compile(descriptor.args),
        applicable,
        prepare,
      });
    },
    describe(context) {
      return [...definitions.values()].map((cmd) => ({
        ...structuredClone(cmd.descriptor),
        available:
          (cmd.descriptor.action !== 'edit' || context.textTarget) &&
          (cmd.descriptor.action !== 'structure' || !context.textTarget) &&
          context.permits(cmd.descriptor.action) &&
          applicable(cmd, context),
      }));
    },
    dispatch(key, args, expected, context, origin) {
      const cmd = definitions.get(key);
      if (!cmd) throw refusal('unsupported', 'Unknown command: ' + key);
      if (
        !expected ||
        typeof expected.epoch !== 'string' ||
        !Number.isSafeInteger(expected.revision)
      )
        throw refusal('invalid', 'Expected target epoch and integer revision');
      if (cmd.descriptor.action === 'edit' && !context.textTarget)
        throw refusal('inapplicable', 'Command requires a Text Block');
      if (cmd.descriptor.action === 'structure' && context.textTarget)
        throw refusal('inapplicable', 'Structure requires a Document target');
      if (!cmd.validate(args)) throw refusal('invalid', 'Invalid arguments for ' + key);
      if (!context.permits(cmd.descriptor.action))
        throw refusal('forbidden', 'Action unavailable to this caller');
      if (expected.epoch !== context.epoch || expected.revision !== context.editor.revision)
        throw refusal('stale', 'Target epoch or revision has changed');
      if (!applicable(cmd, context))
        throw refusal('inapplicable', 'Command unavailable at this target');
      const plan = { ...cmd.prepare(args) };
      const action = primitiveActions.get(plan.kind);
      if (action !== cmd.descriptor.action)
        throw refusal('invalid', 'Prepared primitive must match the declared action of ' + key);
      if (!applicable(cmd, context, plan.kind))
        throw refusal('inapplicable', 'Prepared command is unavailable at this target');
      if (!context.permits(action)) throw refusal('forbidden', 'Primitive action unavailable');
      if (expected.epoch !== context.epoch || expected.revision !== context.editor.revision)
        throw refusal('stale', 'Target changed during command preparation');
      if (action === 'save') return context.save();
      try {
        if (action === 'structure') return context.move(plan, expected.revision);
        return context.editor.dispatch(plan, expected.revision, origin);
      } catch (e) {
        throw refusal('inapplicable', e.message);
      }
    },
  };
}
export function installCommands(commands) {
  const fields = {
    replace: { start: gap, end: gap, text: { type: 'string' } },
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
