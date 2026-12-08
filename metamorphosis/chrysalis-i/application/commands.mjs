import Ajv from 'ajv/dist/2020.js';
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

export function commandRegistry() {
  const definitions = new Map();
  return {
    register({ key, args, action, applicable = () => true, prepare }) {
      if (
        definitions.has(key) ||
        !/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(key) ||
        !['edit', 'save', 'history'].includes(action) ||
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
      return [...definitions.values()].map(({ descriptor, applicable }) => ({
        ...structuredClone(descriptor),
        available:
          (descriptor.action !== 'edit' || context.textTarget) &&
          context.permits(descriptor.action) &&
          applicable(context.state()),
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
      if (!cmd.validate(args)) throw refusal('invalid', 'Invalid arguments for ' + key);
      if (!context.permits(cmd.descriptor.action))
        throw refusal('forbidden', 'Action unavailable to this caller');
      if (expected.epoch !== context.epoch || expected.revision !== context.editor.revision)
        throw refusal('stale', 'Target epoch or revision has changed');
      if (!cmd.applicable(context.state()))
        throw refusal('inapplicable', 'Command unavailable at this target');
      const plan = cmd.prepare(args);
      // An extension can translate arguments, but cannot elevate the primitive grant.
      const action =
        plan.kind === 'save' ? 'save' : ['undo', 'redo'].includes(plan.kind) ? 'history' : 'edit';
      if (action === 'edit' && !context.textTarget)
        throw refusal('inapplicable', 'Primitive requires a Text Block');
      if (!context.permits(action)) throw refusal('forbidden', 'Primitive action unavailable');
      if (expected.epoch !== context.epoch || expected.revision !== context.editor.revision)
        throw refusal('stale', 'Target changed during command preparation');
      if (action === 'save') return context.save();
      try {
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
    const action = kind === 'save' ? 'save' : ['undo', 'redo'].includes(kind) ? 'history' : 'edit';
    commands.register({
      key: commandKey(kind),
      args: argumentsOf(props),
      action,
      applicable: (ctx) => (kind === 'undo' ? ctx.canUndo : kind === 'redo' ? ctx.canRedo : true),
      prepare: (args) => ({ ...args, kind }),
    });
  }
}
