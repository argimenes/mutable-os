/** Charge actual head insertions as independently mounted copies of an extension
 * increase. The Chrome oracle checks the resulting CSS. This test counts ownership
 * transitions independent of style computation.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one separately releasable saved view.
 */
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { createViews, createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';

const dom = new JSDOM('<main></main>', { virtualConsole: new VirtualConsole() });
const document = dom.window.document;
const environment = createRenderingEnvironments();
const changes = new dom.window.MutationObserver(() => {});
changes.observe(document.head, { childList: true });
const snapshot = {
  ref: { owner: 'reading', id: 'passage' },
  type: 'test/panel@1',
  settings: {},
  blockProperties: [],
  inheritedBlockProperties: [],
  blockPropertiesEnabled: false,
  revision: 1,
  interval: { start: 0, end: 1 },
  text: 'x',
  segments: [],
};
const release = [];
for (let i = 0; i < 256; i++) {
  const views = createViews(undefined, undefined, { environments: environment });
  views.registerDrawingStylesheet({
    id: 'test/shared-ink@1',
    scope: 'drawing',
    rules: 'path {stroke:teal}',
  });
  views.register(snapshot.type, () => {});
  const root = document.createElement('div');
  document.body.append(root);
  release.push(views.mountRetrieved(snapshot, root));
}
const installed = changes.takeRecords().flatMap((record) => [...record.addedNodes]).length;
assert.equal(installed, 1);
for (const close of release.slice(1)) close();
assert.equal(changes.takeRecords().length, 0);
assert.equal(document.head.querySelectorAll('style').length, 1);
release[0]();
const removed = changes.takeRecords().flatMap((record) => [...record.removedNodes]).length;
assert.equal(removed, 1);
console.log(
  JSON.stringify(
    {
      mountedConsumers: release.length,
      headInsertions: installed,
      intermediateHeadMutations: 0,
      finalHeadRemovals: removed,
    },
    null,
    2,
  ),
);
dom.window.close();
