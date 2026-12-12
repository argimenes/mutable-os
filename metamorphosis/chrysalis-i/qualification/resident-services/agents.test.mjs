/** Exercise the independently installed agent Gateway with a controllable local
 * provider. The adverse provider tries forged choices and late publication.
 * Glossary. [Agent execution](../../../ontology/glossary.md#concept-agent-execution) is a single bounded interaction.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { createAgentsGateway, agentExecution } from '@metamorphosis/chrysalis-i1/desktop/agent-execution';
import { createEntityReferenceProposalSchema } from '../../mutable/agent-entity-choice.mts';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';

test('Agent.NoImplicitAcquisition refuses a Gateway without an explicit policy', () => {
  assert.throws(() => createAgentsGateway([]),
    /explicit acquisition policy/);
});

test('agent execution only reads eligible choices and rejects late or ungranted proposals', async () => {
  const cabinet = 'b6850bc3-715c-4317-a0be-3da0cd37c024';
  const id = '671ee7e7-ae1b-4a5a-9591-b40203d5108f';
  const pending = [];
  const host = createApplicationHost();
  let searches = 0;
  const knowledge = {
    async search(kind, query, signal) {
      searches++;
      assert.deepEqual([kind, query], ['entities', { term:'Florence', limit:8 }]);
      signal.throwIfAborted();
      return { rows:[{ id, name:'Florence', target:cabinetKnowledgeTarget(cabinet,'entities',id) }] };
    },
  };
  const withdraw = host.register(createAgentsGateway([{
    identity: Symbol('fixture'),
    id: 'fixture',
    name: 'Local fixture',
    schema: createEntityReferenceProposalSchema(() => knowledge),
    async execute(port, reads) {
      assert.deepEqual(Object.keys(port).sort(), ['facts','signal','text']);
      assert.deepEqual(Object.keys(reads), ['searchEntities']);
      assert.equal(Object.isFrozen(port), true);
      assert.equal(port.text, 'Florence');
      const evidence = await reads.searchEntities('Florence');
      assert.deepEqual(evidence, [{ choice:0, name:'Florence' }]);
      return new Promise(resolve => pending.push({ port: { ...port, ...reads }, resolve }));
    },
  }], grant => host.authenticate(grant)?.definition === 'reviewer'));
  let context;
  host.register({key:'reviewer', title:'Reviewer', start(ctx) { context = ctx; return {}; }});
  await host.startServices();
  await host.launch('reviewer');
  const agent = context.service(agentExecution);
  const request = {
    provider:'fixture', passage:{ text:'Florence', facts: { existingEntityReferences: 0 } },
    signal: new AbortController().signal,
  };
  await assert.rejects(agent.run({ ...request, provider:'ambient' }), /Unknown agent provider/);
  const first = agent.run(request);
  await nextTurn();
  await pending[0].port.searchEntities('Florence');
  await pending[0].port.searchEntities('Florence');
  await assert.rejects(pending[0].port.searchEntities('Florence'), /exceeds this execution grant/);
  const second = agent.run(request);
  await nextTurn();
  assert.equal(pending[0].port.signal.aborted, true);
  pending[0].resolve({ choice:0, explanation:'late' });
  await assert.rejects(first, { name:'AbortError' });
  pending[1].resolve({ choice:1, explanation:'forged' });
  await assert.rejects(second, /Invalid agent proposal/);

  const third = agent.run(request);
  await nextTurn();
  pending[2].resolve({ choice:0, explanation:'Exact label' });
  const proposal = await third;
  assert.equal(proposal.origin.id, 'fixture');
  assert.equal(proposal.record.id, id);
  assert.equal(proposal.execution.length, 36);
  assert.equal(searches, 5);
  await assert.rejects(pending[2].port.searchEntities('Florence'), { name:'AbortError' });
  await withdraw();
  assert.throws(() => agent.run(request), { name: 'AbortError' });
  await host.shutdown();
});

test('Agent.RegisteredSchemaAndApproval accepts an independent native-style proposal without Graph', async t => {
  const host = createApplicationHost();
  t.after(() => host.shutdown());
  const id = 'witness/italic@1';
  let context;
  let unrelated;
  host.register(createAgentsGateway([{
    identity: Symbol('style witness'),
    id: 'witness',
    name: 'Deterministic local witness',
    schema: {
      id,
      decode(result) {
        if (result.value !== true) throw Error('Unrecognised style result');
        return { value: true };
      },
    },
    async execute({ text }, reads) {
      assert.deepEqual(reads, {});
      return { value: text === 'Latin', explanation: 'Selected scholarly emphasis' };
    },
  }], grant => host.authenticate(grant)?.definition === 'reviewer'));
  host.register({ key: 'reviewer', title: 'Reviewer', start(ctx) { context = ctx; return {}; } });
  host.register({ key: 'other', title: 'Other', start(ctx) { unrelated = ctx; return {}; } });
  await host.startServices();
  await host.launch('reviewer');
  const agent = context.service(agentExecution);
  await host.launch('other');
  assert.throws(() => unrelated.service(agentExecution), /execution acquisition refused/);
  const passage = { text: 'Latin' };
  const proposal = await agent.run({ provider: 'witness', passage, signal: new AbortController().signal });
  assert.equal(proposal.schema, id);
  assert.equal(proposal.value, true);
  await assert.rejects(agent.run({ provider: 'witness', passage, schema: 'witness/impostor@1',
    signal: new AbortController().signal }), /Unknown agent proposal schema/);
  await assert.rejects(agent.run({ provider: 'witness', passage, source: {
    document: 'Detached', revision: 0, extent: { block: 'Text', start: 1, end: 6 }, quote: 'Greek',
  }, signal: new AbortController().signal }), /Invalid agent source evidence/);
  await assert.rejects(agent.run({ provider: 'witness', passage: { ...passage, text: 'other' },
    signal: new AbortController().signal }), /Unrecognised style result/);
});

test('Agent.ExecutionVersusReviewLifetime keeps an independent peer after task retirement', async t => {
  const host = createApplicationHost();
  t.after(() => host.shutdown());
  const calls = [];
  const callers = new Map();
  const schema = 'witness/detached-style@1';
  host.register(createAgentsGateway([{
    identity: Symbol('paired witness'),
    id: 'paired-witness', name: 'Paired local witness',
    schema: { id: schema, decode: result => ({ value: result.value }) },
    async execute({ signal, text }) {
      const completion = Promise.withResolvers();
      calls.push({ signal, text, completion });
      return completion.promise;
    },
  }], grant => ['left-reviewer', 'right-reviewer'].includes(host.authenticate(grant)?.definition)));
  for (const key of ['left-reviewer', 'right-reviewer']) {
    host.register({ key, title: key, start(context) { callers.set(key, context); return {}; } });
  }
  await host.startServices();
  // Registering an Application does not mount it. Start both separate borrowers.
  await host.launch('left-reviewer');
  await host.launch('right-reviewer');

  const run = (key, text, signal) => callers.get(key).service(agentExecution).run({
    provider: 'paired-witness', schema, passage: { text }, signal,
  });
  const leftScope = new AbortController();
  const rightScope = new AbortController();
  const left = run('left-reviewer', 'Cancelled', leftScope.signal);
  const right = run('right-reviewer', 'Retained', rightScope.signal);
  assert.equal(calls.length, 2);
  leftScope.abort();
  assert.equal(calls[0].signal.aborted, true);
  assert.equal(calls[1].signal.aborted, false);
  const value = { style: 'italic' };
  calls[1].completion.resolve({ value, explanation: 'Locally offered' });
  const detached = await right;
  value.style = 'altered';
  assert.equal(detached.value.style, 'italic');
  assert.equal(calls[1].signal.aborted, true);
  assert.equal(rightScope.signal.aborted, false);

  calls[0].completion.resolve({ value: { style: 'late' }, explanation: 'Retired' });
  await assert.rejects(left, { name: 'AbortError' });
});

/** Each remount issues a new set of proposals even when keys and portable evidence match. */
test('Agent.RegistrationSubstitutionAndRetirement pins the original borrow and registration', async t => {
  const host = createApplicationHost();
  t.after(() => host.shutdown());
  let context;
  const signal = new AbortController().signal;
  const source = { document: 'native', revision: 1, extent: { block: 'text', start: 1, end: 5 }, quote: 'word' };
  const request = { provider: 'style', source, signal, passage: { text: source.quote } };
  const registerProvider = () => {
    const identity = Symbol('style');
    const provider = {
      identity, id: 'style', name: 'Local Style',
      schema: { id: 'example/style@1', decode: result => ({ value: result.value }) },
      async execute() { return { explanation: 'Example', value: true }; },
    };
    const unregister = host.register(createAgentsGateway([provider],
      grant => host.authenticate(grant)?.definition === 'reviewer'));
    return { identity, unregister };
  };
  const first = registerProvider();
  host.register({ key: 'reviewer', title: 'Reviewer', start(ctx) { context = ctx; return {}; } });
  await host.startServices();
  await host.launch('reviewer');
  const port = context.service(agentExecution, signal);
  const presented = await port.run(request);
  assert.equal(port.matches(presented, first.identity, source), true);
  assert.equal(port.matches(presented, Symbol('style'), source), false);
  assert.equal(port.matches({ ...presented }, first.identity, source), false);
  assert.equal(port.matches(presented, first.identity, { ...source, revision: 2 }), false);
  await first.unregister();
  assert.throws(() => port.matches(presented, first.identity, source), { name: 'AbortError' });

  const second = registerProvider();
  await host.startServices();
  const renewed = context.service(agentExecution, signal);
  const current = await renewed.run(request);
  assert.equal(renewed.matches(presented, second.identity, source), false);
  assert.equal(renewed.matches(current, second.identity, source), true);
});
