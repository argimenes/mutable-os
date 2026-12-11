/** Independent publisher uses the package entry points to qualify discovery,
 * compatibility refusal and shared UI selection without an Application import.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — one independently leased presentation root.
 */
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { createThemeCatalogue, mountInterfaceTheme } from '@metamorphosis/chrysalis-i1/themes';
import { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';

const catalogue = createThemeCatalogue();
const offered = {
  id: 'reader/night@3', title: 'Night study', api: 1,
  asset: { id: 'reader/night-colours@1', scope: 'interface', colors: { ink: '#e1e1e1', paper: '#111111' } },
};
assert.throws(() => catalogue.registerPackage({ ...offered, api: 2 }), /compatib/i);
catalogue.registerPackage(offered);
assert.throws(() => catalogue.registerPackage(offered), /duplicate/i);
assert.equal(catalogue.discover('interface')[0].title, 'Night study');
assert.equal(catalogue.discover('typography').length, 0);
offered.asset.colors.ink = '#ff0000';
const { document } = new JSDOM('<main></main><aside></aside>', { virtualConsole: new VirtualConsole() }).window;
const env = createRenderingEnvironments();
const selections = Array.from(document.body.children, root => mountInterfaceTheme(root, env, catalogue));
for (const selection of selections) selection.select(offered.id);
assert.equal(document.head.childElementCount, 1);
assert.match(document.head.textContent, /#e1e1e1/);
selections[0].close();
assert.equal(document.head.childElementCount, 1);
const peer = document.querySelector('aside');
const before = peer.outerHTML;
catalogue.registerPackage({ ...offered, id: 'reader/conflict@1' });
assert.throws(() => selections[1].select('reader/conflict@1'), /conflict/i);
assert.equal(peer.outerHTML, before);
selections[1].close();
assert.equal(document.head.childElementCount, 0);
assert.throws(() => selections[1].select(offered.id), /retired/i);
console.log('PASS independent package discovery, compatibility, captured colour, conflicting asset and last release');
