/** Start and replace independent headless Applications through their public host.
 * Glossary. [Application](../../../ontology/glossary.md#concept-application) owns one revocable instance.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApplicationHost, defineServiceCapability } from '@metamorphosis/chrysalis-i1/desktop';

function offer(key, open) {
  return defineServiceCapability(key, value => value !== undefined).provide(open);
}

test('ready service capabilities are independent of Workspace and consumer life', async () => {
  const events = [];
  const host = createApplicationHost({present() { assert.fail('Unexpected Window'); }});
  const make = (key, label) => ({
    key, title:label, resident: {provides:['reader']},
    start() {
      events.push('start ' + label);
      return { services:new Map([offer('reader', () => () => label)]), dispose() { events.push('stop ' + label); } };
    },
  });
  let acquired, context;
  const remove = host.register(make('first','Original'));
  host.register({
    key:'dependent',title:'Dependent',resident:{provides:['derived'],requires:['reader']},
    start(ctx) {
      assert.equal(ctx.service('reader')(), 'Original');
      events.push('start Dependent');
      return {services:new Map([offer('derived', () => () => 'derived')]),dispose() {events.push('stop Dependent');}};
    },
  });
  host.register({key:'consumer',title:'Consumer',start(ctx) {context=ctx; acquired=ctx.service('reader'); return {};}});
  await host.startServices();
  const id = await host.launch('consumer');
  assert.equal(acquired(),'Original');
  const firstBorrow=acquired;
  await host.close(id);
  assert.throws(firstBorrow, { name: 'AbortError' });
  await host.launch('consumer');
  assert.equal(acquired(),'Original');
  assert.equal(await host.retireWorkspace(),true);
  assert.throws(acquired, { name: 'AbortError' });
  assert.equal(host.snapshot().instances.length,0);
  assert.equal(host.running('first'),true);
  await host.launch('consumer');
  const removedBorrow=acquired;
  await remove();
  assert.throws(removedBorrow, { name: 'AbortError' });
  assert.equal(context.service('reader'),undefined);
  host.register(make('second','Replacement'));
  await host.startServices();
  assert.equal(context.service('reader')(),'Replacement');
  assert.equal(await host.shutdown(),true);
  assert.deepEqual(events,['start Original','start Dependent','stop Original','start Replacement','stop Dependent','stop Replacement']);
});

test('dependency cycle and failed startup do not enlist healthy services', async () => {
  const diagnostics = [];
  const host = createApplicationHost({report:error=>diagnostics.push(error.message)});
  const define = (key,requires) => ({
    key,title:key,resident:{provides:[key],requires},
    start() {return {services:new Map([offer(key, () => key)])};},
  });
  host.register(define('first',['second']));
  host.register(define('second',['first']));
  host.register({...define('broken',[]),start(){throw Error('Provider startup failed');}});
  host.register(define('healthy',[]));
  host.register({...define('requires-broken',['broken']),start(){assert.fail('Dependent of a failed provider started');}});
  await host.startServices();
  assert.equal(host.running('first'),false);
  assert.equal(host.running('second'),false);
  assert.equal(host.running('broken'),false);
  assert.equal(host.running('healthy'),true);
  assert.equal(host.running('requires-broken'),false);
  assert.equal(host.serviceStatus('healthy'),'ready');
  assert.equal(host.serviceStatus('requires-broken'),'blocked');
  assert.ok(diagnostics.some(message=>message.includes('cycle')));
  assert.ok(diagnostics.includes('Provider startup failed'));
  assert.ok(diagnostics.includes('Required Service unavailable: broken'));
  await host.shutdown();
});

test('runtime shutdown cancels a boot pass with a late provider', async () => {
  const diagnostics = [];
  const host = createApplicationHost({ report: reason => diagnostics.push(reason) });
  let releaseStartup;
  let enteredStartup;
  const entered = new Promise(resolve => { enteredStartup = resolve; });
  host.register({
    key:'first', title:'First', resident:{ provides:['first'] },
    async start(context) {
      enteredStartup(context.signal);
      await new Promise(resolve => { releaseStartup = resolve; });
      return { services:new Map([offer('first', () => 'first')]) };
    },
  });
  host.register({
    key:'second', title:'Second', resident:{ provides:['second'], requires:['first'] },
    start() { assert.fail('A retired boot pass started a dependant'); },
  });
  const boot = host.startServices();
  assert.equal(boot, host.startServices());
  const scope = await entered;
  assert.equal(await host.shutdown(), true);
  assert.equal(scope.aborted, true);
  releaseStartup();
  await boot;
  assert.equal(host.running('first'), false);
  assert.equal(host.running('second'), false);
  assert.deepEqual(diagnostics, []);
});
