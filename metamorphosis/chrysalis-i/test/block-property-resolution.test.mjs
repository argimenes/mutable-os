/**
 * Qualify public registration and cascade decisions without a DOM or Document.
 * All source and visual-parent identities are supplied by this independent reader.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — the entity whose type admits a descriptor.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — a presentation with its own override.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — unrelated registered defaults never enter the target's schema.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, resolveBlockProperties } from '@metamorphosis/chrysalis-i1';
import { installFoundation, refs, types } from '@metamorphosis/chrysalis-i1/foundation';

const descriptor = (id, type, value) => ({ id, type, value });
const readSlot = (rows, group) => rows.find((row) => row.group === group);
const input = (entity = []) => ({ target: refs.text, blockType: types.text, entity });

test('headless cascade keeps heading identity independent of metrics through all five layers', () => {
  const registry = createRegistry();
  installFoundation(registry);
  const inherited = resolveBlockProperties(registry, {
    target: refs.document,
    blockType: types.document,
    entity: [
      descriptor('parent-size', types.fontSize, 20),
      descriptor('parent-background', types.background, '#DDEe77'),
    ],
  });
  const inspect = (entity, extras = {}) =>
    resolveBlockProperties(registry, {
      ...input(entity),
      defaults: [{ type: types.fontSize, value: 14 }],
      inherited,
      ...extras,
    });
  assert.equal(readSlot(inspect([], { inherited: [] }), 'size').provenance.layer, 'default');
  assert.deepEqual(readSlot(inspect([]), 'size').provenance, {
    layer: 'inherited',
    property: 'parent-size',
    block: refs.document,
  });
  assert.equal(readSlot(inspect([]), 'background'), undefined);
  const heading = descriptor('title', types.heading, 2);
  const explicit = descriptor('chosen-size', types.fontSize, 24);
  assert.equal(readSlot(inspect([heading]), 'size').value, 24);
  assert.equal(readSlot(inspect([heading]), 'size').provenance.layer, 'intrinsic');
  // Equal value but distinct provenance, independent of authored order.
  for (const authored of [
    [heading, explicit],
    [explicit, heading],
  ]) {
    assert.equal(readSlot(inspect(authored), 'size').provenance.property, 'chosen-size');
    const reduced = inspect(authored, {
      occurrence: {
        id: 'result',
        properties: [descriptor('small', types.fontSize, 10)],
      },
    });
    assert.equal(readSlot(reduced, 'size').value, 10);
    assert.equal(readSlot(reduced, 'size').provenance.occurrence, 'result');
    assert.equal(readSlot(reduced, 'heading').value, 2);
    assert.equal(readSlot(inspect(authored), 'size').value, 24);
  }
  assert.throws(
    () => inspect([], { occurrence: { id: 'result', properties: [heading] } }),
    /disallowed/,
  );
  assert.throws(
    () => inspect([explicit, descriptor('duplicate', types.fontSize, 12)]),
    /[Cc]onflicting.*group/,
  );
});

test('schemas, target capabilities and scopes govern each foundation registration', () => {
  const registry = createRegistry();
  installFoundation(registry);
  for (const [type, accepted, rejected] of [
    [types.heading, 1, 3],
    [types.background, '#00aaFF', 'url(x)'],
    [types.textColour, '#112233', '#abc'],
    [types.fontSize, 0.5, 0],
    [types.align, 'center', 'left'],
  ]) {
    const policy = registry.blockProperty(type);
    assert.equal(policy.validateValue(accepted), true);
    assert.equal(policy.validateValue(rejected), false);
    assert.throws(
      () => resolveBlockProperties(registry, input([descriptor('bad', type, rejected)])),
      /Invalid/,
    );
  }
  assert.throws(
    () =>
      resolveBlockProperties(registry, {
        target: refs.application,
        blockType: types.application,
        entity: [descriptor('bad', types.heading, 1)],
      }),
    /inapplicable/,
  );
});

test('unrelated registered defaults never invoke their schema during local resolution', () => {
  const registry = createRegistry();
  installFoundation(registry);
  let foreignValidations = 0;
  const base = {
    group: 'note',
    appliesTo: ['external.note'],
    scopes: ['entity'],
    inherit: true,
    defaultValue: { tone: 'quiet' },
    validateValue(value) {
      foreignValidations++;
      return Object.isFrozen(value) && value.tone === 'quiet';
    },
  };
  const offered = Array.from({ length: 512 }, (_, i) => ({
    ...base,
    key: 'sample/note-' + i + '@1',
  }));
  registry.install({ blockProperties: offered });
  foreignValidations = 0;
  assert.deepEqual(
    resolveBlockProperties(registry, input()).map((row) => row.group),
    ['alignment'],
  );
  assert.equal(foreignValidations, 0);
  const stored = registry.blockProperty(offered[0].key);
  base.defaultValue.tone = 'changed';
  base.appliesTo[0] = 'standoff.text';
  assert.deepEqual(stored.defaultValue, { tone: 'quiet' });
  assert.deepEqual(stored.appliesTo, ['external.note']);
  assert.throws(
    () =>
      registry.install({
        blockProperties: [
          { ...offered[0], key: 'sample/never@1', defaultValue: { tone: 'quiet' } },
          { ...offered[1], key: types.red, defaultValue: { tone: 'quiet' } },
        ],
      }),
    /duplicate/,
  );
  assert.equal(registry.blockProperty('sample/never@1'), undefined);
});

test('eligible defaults use versioned key order independent of provider installation order', () => {
  for (const order of [
    ['a', 'z'],
    ['z', 'a'],
  ]) {
    const registry = createRegistry();
    installFoundation(registry);
    for (const name of order) {
      registry.install({
        blockProperties: [
          {
            key: 'example/' + name + '@1',
            group: 'accent',
            appliesTo: ['standoff.text'],
            scopes: ['entity'],
            inherit: false,
            defaultValue: name,
            validateValue: (value) => typeof value === 'string',
          },
        ],
      });
    }
    const result = readSlot(resolveBlockProperties(registry, input()), 'accent');
    assert.equal(result.type, 'example/z@1');
    assert.equal(result.value, 'z');
  }
});

test('a default validator installing the same key cannot overwrite or duplicate its inner registration', () => {
  const registry = createRegistry();
  installFoundation(registry);
  const key = 'editorial/status@1';
  const inner = {
    key,
    group: 'status',
    appliesTo: ['standoff.text'],
    scopes: ['entity'],
    inherit: false,
    defaultValue: 'accepted',
    validateValue: (value) => typeof value === 'string',
  };
  const outer = {
    ...inner,
    defaultValue: 'superseded',
    validateValue(value) {
      registry.install({ blockProperties: [inner] });
      return typeof value === 'string';
    },
  };
  assert.throws(
    () =>
      registry.install({ blockProperties: [{ ...inner, key: 'editorial/abandoned@1' }, outer] }),
    /duplicate/,
  );
  assert.equal(registry.blockProperty('editorial/abandoned@1'), undefined);
  assert.equal(registry.blockProperty(key).defaultValue, 'accepted');
  assert.equal(
    registry.blockPropertyDefaults(['standoff.text']).filter((type) => type.key === key).length,
    1,
  );
  assert.equal(readSlot(resolveBlockProperties(registry, input()), 'status').value, 'accepted');
});
