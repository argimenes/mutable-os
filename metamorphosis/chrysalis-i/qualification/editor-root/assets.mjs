/** Chrome witness using the installed registry, native CSS scope and real writer.
 * Glossary. Each [occurrence](../../../ontology/glossary.md#term-occurrence)
 * contributes its own stylesheet lease to the host Document. */
import { createRegistry, createRuntime, createIndependentBlock } from '../../index.ts';
import { createViews } from '../../html.ts';
import { installFoundation, types } from '../../extensions/foundation.ts';
import { installFoundationViews } from '../../extensions/foundation-html.ts';

const registry = createRegistry();
installFoundation(registry);
const root = { owner: 'control', id: 'D' };
const text = { owner: root.owner, id: 'T' };
const runtime = createRuntime(registry, {
  blocks: [{ ...root, type: types.document }, { ...text, type: types.text, text: 'Owned' }],
  edges: [{ from: root, to: text, role: 'content' }],
});
const source = createIndependentBlock(registry,
  { owner: null, id: 'one', type: types.text, text: 'Independent' });
const asset = { id: 'witness/component@1', scope: 'component', rules: '.flow { --test-ink: saffron }' };
const count = () => document.querySelectorAll('style[data-mutable-asset="' + asset.id + '"]').length;
const colour = node => getComputedStyle(node).getPropertyValue('--test-ink').trim();
function check(ok, reason) {
  if (!ok) throw Error(reason);
}
function surface() {
  return document.body.appendChild(document.createElement('section'));
}
const views = createViews();
installFoundationViews(views, registry);
views.registerComponentStylesheet(asset);
const owned = surface(), shared = surface(), other = surface();
const unrelated = shared.appendChild(document.createElement('div'));
unrelated.className = 'flow';
const releaseOwned = views.mount(runtime, text, owned);
check(colour(owned.querySelector('.flow')) === 'saffron', 'owned effect missing');
const foreign = createViews();
installFoundationViews(foreign, registry);
const releaseForeign = foreign.mountIndependentText(source, other);
const release = views.mountIndependentText(source, shared);
views.mountIndependentText(source, shared, true);
const [first, second] = [...shared.children].slice(1).map(host => host.querySelector('.flow'));
console.log('computed CSS', JSON.stringify([owned.querySelector('.flow'), first, second,
  unrelated, other.querySelector('.flow')].map(colour)));
check(colour(first) === 'saffron' && colour(second) === 'saffron', 'independent effect missing');
check(!colour(unrelated) && !colour(other.querySelector('.flow')), 'style escaped occurrence');
check(count() === 1, 'duplicate style');
release();
releaseOwned();
check(count() === 1 && colour(second) === 'saffron', 'early shared withdrawal');
source.dispose();
check(count() === 0 && shared.childElementCount === 1 && !other.childElementCount, 'terminal leak');
releaseForeign();
runtime.dispose();

const remaining = createIndependentBlock(registry,
  { owner: null, id: 'two', type: types.text, text: 'Still here' });
const custom = createViews();
custom.registerComponentStylesheet(asset);
custom.registerIndependentText(types.text, port => {
  // A scoped .flow is a descendant of the lease root, as in mountText.
  const flow = port.host.appendChild(document.createElement('div'));
  flow.className = 'flow';
  check(colour(flow) === 'saffron', 'style missing before presentation');
  throw Error('refuse presentation');
});
function refuseMount(provider, reason) {
  let message;
  try { provider.mountIndependentText(remaining, other); } catch (error) { message = error.message; }
  check(message === reason && count() === 0 && !other.childElementCount, 'failed unwind ' + message);
}
refuseMount(custom, 'refuse presentation');
custom.registerComponentStylesheet({ ...asset, rules: '.flow { --test-ink: collision }' });
refuseMount(custom, 'Conflicting presentation stylesheet ' + asset.id);
const close = views.mountIndependentText(remaining, other);
check(count() === 1 && remaining.editor.read() === 'Still here', 'source damaged');
close();
close();
check(!document.querySelector('style[data-mutable-asset]'), 'retained style');
remaining.dispose();
