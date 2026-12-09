/** Exercise the host’s nested menu with replaceable lookup and input providers.
 *
 * Glossary
 * [Candidate](../../ontology/glossary.md#term-candidate) — A detached row and the request lifetime under which its action is available.
 * [Tool scope](../../ontology/glossary.md#term-tool-scope) — The parent panel’s temporary keyboard routing scope.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { inputGateway, lookupRegistry } from '@metamorphosis/chrysalis-i1/application';
import { openLookupResultMenu } from '../host/lookup-result-menu.mjs';

test('withdrawal closes the result frame and DOM, resumes parent input and revokes retained buttons', async () => {
  const dom = new JSDOM('<section><input></section><input id="other">');
  const document = dom.window.document;
  const element = document.querySelector('section');
  const field = element.querySelector('input');
  const gateway = inputGateway();
  const providers = lookupRegistry();
  const scope = {};
  const panel = new AbortController();
  const session = providers.session(panel.signal);
  gateway.register('parent', () => 'delegate');
  gateway.register('result-menu', () => 'consume');
  const closeParent = gateway.enter(scope, 'parent', {});
  const route = () => gateway.route({ gesture: 'ArrowDown' }, scope, () => 'native');
  let accepted = 0;
  const invocation = {
    discover: () => [{ status: 'available', title: 'Mark matches', key: 'example/mark@1' }],
    invoke: () => { accepted++; },
  };
  try {
    for (const focusElsewhere of [false, true]) {
      const withdraw = providers.register('names', async () => [{ type: 'annotation/name@1' }]);
      await session.search('names', '', ([row], lifetime) => {
        openLookupResultMenu({ element, field, gateway, scope, report: assert.fail },
          { invocation, lifetime, type: row.type });
      }, (error) => assert.match(error.message, /withdrawn/));
      const button = element.querySelector('button');
      assert.equal(document.activeElement, button);
      assert.equal(route(), 'consume');
      if (focusElsewhere) document.querySelector('#other').focus();
      withdraw();
      assert.equal(element.querySelector('[role="menu"]'), null);
      assert.equal(route(), 'native');
      assert.equal(document.activeElement, focusElsewhere ? document.querySelector('#other') : field);
      button.click();
      assert.equal(accepted, 0);
    }
  } finally {
    closeParent();
    panel.abort();
    dom.window.close();
  }
});
