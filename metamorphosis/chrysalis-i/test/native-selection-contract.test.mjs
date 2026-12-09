/** Check the occurrence selection adapter against real DOM boundary points.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — A mounted presentation borrowing one canonical Text node.
 * [Selection](../../ontology/glossary.md#concept-selection) — Native anchor and head measured in UTF-16 within that node.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
test('a provisional descendant and its parent offsets have no canonical Block selection', async () => {
  const { bindOccurrenceSelection } = await import('../html/occurrence-selection.ts');
  const dom = new JSDOM('<div>abc</div>');
  try {
    const document = dom.window.document;
    const host = document.querySelector('div');
    const text = host.firstChild;
    const port = bindOccurrenceSelection(host, text);
    const selection = document.getSelection();
    selection.setBaseAndExtent(text, 3, text, 1);
    assert.deepEqual(port.readDirectedUtf16Selection(), { anchor: 3, head: 1 });
    const provisional = host.appendChild(document.createElement('span'));
    provisional.textContent = 'draft';
    selection.setBaseAndExtent(provisional.firstChild, 0, provisional.firstChild, 1);
    assert.equal(port.readDirectedUtf16Selection(), undefined);
    selection.setBaseAndExtent(host, 1, host, 2);
    assert.equal(port.readDirectedUtf16Selection(), undefined);
    assert.throws(() => port.convertDomBoundaryToTextOffset(host, 1));
    provisional.remove();
    assert.equal(port.convertDomBoundaryToTextOffset(host, 1), 3);
  } finally {
    dom.window.close();
  }
});
