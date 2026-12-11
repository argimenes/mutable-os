/** Lose a Profile-selection acknowledgement and observe the independent readback.
 * Glossary. [Participation Session](../../../ontology/glossary.md#concept-participation-session) — interval retired when selection changes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { connectProfileControls } from '../../mutable/profile-controls.mjs';

test('Profile acknowledgement loss reads back once and retires isolated preference registrations', async t => {
  const dom = new JSDOM('<details id="local-profile"></details><select id="interface-theme"><option value=""></option></select><output id="notice"></output>');
  const original = { document: globalThis.document, Option: globalThis.Option };
  Object.assign(globalThis, { document: dom.window.document, Option: dom.window.Option });
  const connection = new AbortController();
  t.after(() => { connection.abort(); Object.assign(globalThis, original); dom.window.close(); });
  const first = { id: 'first', name: 'First', actor: { id: 'actor-one', name: 'One' }, preferences: { typography: 'edition/first@1' } };
  const second = { id: 'second', name: 'Second', actor: { id: 'actor-two', name: 'Two' }, preferences: { typography: 'edition/second@1' } };
  let state = { profileId: 'first', participation: 'initial', profiles: [first, second] };
  let lose = true;
  const calls = [];
  const controls = await connectProfileControls({
    signal: connection.signal,
    async call(op, request) {
      calls.push(op);
      if (op === 'identity-select') {
        state = { ...state, profileId: request.profileId, participation: request.profileId + '-interval' };
        if (lose) { lose = false; throw Object.assign(Error('Lost acknowledgement'), { code: 'uncertain' }); }
      }
      return structuredClone(state);
    },
  }, { discover: () => [], resolve() {} }, { select() {} });
  const originalInterval = controls.participationSignal();
  let healthy = 0, failed = 0, withdrawn = 0;
  const stop = controls.typography.observePreferences(() => { withdrawn++; });
  controls.typography.observePreferences(() => { failed++; throw Error('Independent preference observer failed'); });
  const stopHealthy = controls.typography.observePreferences(() => { healthy++; });
  stop();
  const select = document.querySelector('[aria-label="Active Profile"]');
  select.value = 'second';
  await select.onchange();
  assert.deepEqual(calls, ['identity-read', 'identity-select', 'identity-read']);
  assert.equal(originalInterval.aborted, true);
  assert.equal(controls.participation(), 'second-interval');
  assert.equal(controls.typography.readPreferences().theme, 'edition/second@1');
  assert.deepEqual([healthy, failed, withdrawn], [1, 1, 0]);
  select.value = 'first';
  await select.onchange();
  assert.deepEqual([healthy, failed, withdrawn], [2, 1, 0]);
  stopHealthy();
  select.value = 'second';
  await select.onchange();
  assert.deepEqual([healthy, failed, withdrawn], [2, 1, 0]);
});
