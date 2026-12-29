/** Disposable authorial review. Only independent handles live here.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) means one
 * live view. A [Block](../../../ontology/glossary.md#concept-block) survives closing it. */
import { createIndependentBlock, createRegistry } from '../../index.ts';
import { createViews } from '../../html.ts';
import { installFoundation, types } from '../../extensions/foundation.ts';
import { installFoundationViews } from '../../extensions/foundation-html.ts';

const registry = createRegistry(),
  views = createViews();
installFoundation(registry);
installFoundationViews(views, registry);

/** Each section owns a separate individual. Only deliberate disposal or
 * leaving the disposable page gives up its history. */
function installReviewSection(section, wording) {
  const host = section.querySelector('article'),
    controls = section.querySelector('nav');
  const notice = section.querySelector('small');
  let block,
    release,
    readOnly = false;
  function action(label, apply) {
    const button = document.createElement('button');
    button.textContent = label;
    button.onclick = apply;
    controls.append(button);
  }
  function refreshControls() {
    controls.replaceChildren();
    if (!block) {
      notice.textContent = 'Disposed';
      action('New Text', () => create(''));
      return;
    }
    if (release) {
      notice.textContent = readOnly ? 'Read only' : 'Editable';
      action(readOnly ? 'Edit' : 'Read only', () => present(!readOnly));
      action('Close view', () => {
        release();
        release = undefined;
        refreshControls();
      });
    } else {
      notice.textContent = 'View closed · history retained';
      action('Reopen', () => present(readOnly));
    }
    action('Dispose', () => {
      if (!confirm('Discard this Text and its history?')) return;
      // Exercise provider-initiated closure, including an active occurrence.
      block.dispose();
      block = release = undefined;
      refreshControls();
    });
  }
  function present(locked, focus = true) {
    release?.();
    release = undefined;
    readOnly = locked;
    release = views.mountIndependentText(block, host, readOnly);
    refreshControls();
    if (focus) host.querySelector('.flow').focus();
  }
  function create(text) {
    block = createIndependentBlock(registry, {
      owner: null,
      id: crypto.randomUUID(),
      type: types.text,
      text,
      properties: [{ id: crypto.randomUUID(), type: types.textColour, value: '#263e36' }],
    });
    present(false, !text);
  }
  create(wording);
  return {
    inspect() {
      if (!block) return;
      const editor = block.editor;
      return {
        address: editor.target,
        revision: editor.revision,
        value: editor.read(),
        marks: block.semantics.properties(),
      };
    },
    release() {
      block?.dispose();
    },
  };
}

const examples = [
  installReviewSection(document.querySelector('#first'), 'The river passes through Florence.'),
  installReviewSection(document.querySelector('#second'), 'An independent observation.'),
];
// Only the automated fixture requests these local readbacks. No writer
// or dispatch method is available through the observation function.
if (location.search === '?observe') window.inspectNativeTexts = () => examples.map((e) => e.inspect());
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) for (const entry of examples) entry.release();
});
