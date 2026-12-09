/** A third-party Solid fixture mounts an editor through the public view registry. Solid
 * owns controls and committed revision text. The native view owns the textbox, selection
 * and highlight handles; hiding it permits the writer and its independent owner
 * subscription to survive. */

/**
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — One mount of the registry-provided native view.
 * [Owner subscription](../../../ontology/glossary.md#term-owner-subscription) — A subscription to the writer’s revision and close events.
 * [Solid root](../../../ontology/glossary.md#term-solid-root) — The component lifetime that owns reactive effects and their disposal.
 * [Page cache](../../../ontology/glossary.md#term-page-cache) — A persisted pagehide event can mean a suspended page that will resume with
 * its runtime.
 */

import { createComponent, createSignal, createEffect, onMount, onCleanup } from 'solid-js';
import { render } from 'solid-js/web';
import { createRuntime, createRegistry } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';

/** Create a registry, runtime and reactive component under host. Return the editor for
 * independent edits and a disposer for the runtime and Solid root. */
export function mountHybrid(host) {
  const registry = createRegistry();
  installFoundation(registry);
  const nameAnnotationType = {
    key: 'example/name@1',
    label: 'Name',
    includeStart: false,
    includeEnd: false,
  };
  registry.install({ annotations: [nameAnnotationType] });
  const views = createViews();
  installFoundationViews(views, registry);
  views.registerMark({
    type: registry.annotation(nameAnnotationType.key),
    highlight: 'example-name',
  });
  const runtime = createRuntime(registry, trialGraph('Leonardo da Vinci'));
  const editor = runtime.editor(refs.text);
  editor.dispatch(
    { kind: 'annotate', type: nameAnnotationType.key, start: 0, end: 8 },
    editor.revision,
  );
  /** Subscribe to committed owner state while the component lives. The visibility effect
   * acquires a native occurrence only while shown and registers cleanup on that specific
   * effect. */
  function HybridEditorFixture() {
    const section = document.createElement('section');
    section.innerHTML =
      '<button class="toggle"></button> <button class="append">Append punctuation</button><p class="revision"></p><div class="native"></div>';
    const nativeHost = section.querySelector('.native');
    const visibilityButton = section.querySelector('.toggle');
    // visible requests a native textbox mount. open reflects the independent owner
    // subscription until Document disposal; hiding a textbox leaves that owner subscription
    // active. revision is the last published owner revision received by this component.
    const [visible, setVisible] = createSignal(true);
    const [revision, setRevision] = createSignal(editor.revision);
    const [open, setOpen] = createSignal(true);
    const unsubscribeOwner = editor.subscribeOwner(
      'revision',
      (state) => setRevision(state.revision),
      () => setOpen(false),
    );
    onCleanup(unsubscribeOwner);
    visibilityButton.onclick = () => setVisible((v) => !v);
    section.querySelector('.append').onclick = () =>
      editor.dispatch(
        { kind: 'replace', start: editor.length, end: editor.length, text: '.' },
        editor.revision,
      );
    createEffect(() => {
      section.querySelector('.revision').textContent = open()
        ? 'Committed revision ' + revision()
        : 'Document closed';
      visibilityButton.disabled = !open();
      section.querySelector('.append').disabled = !open();
    });
    onMount(() =>
      createEffect(() => {
        visibilityButton.textContent = visible() ? 'Close editor' : 'Open editor';
        if (visible()) onCleanup(views.mount(runtime, refs.text, nativeHost));
      }),
    );
    return section;
  }
  const disposeComponent = render(() => createComponent(HybridEditorFixture, {}), host);
  return {
    /** Runtime owned by this mount, available to the qualification caller for counter snapshots. */
    runtime,
    /** Writer for the fixture’s text Block, valid until the mount is disposed. */
    editor,
    /** Release the runtime and Solid root, including mounted view subscriptions and host content. */
    dispose() {
      runtime.dispose();
      disposeComponent();
    },
  };
}
const host = document.querySelector('#solid-host');
if (host && new URLSearchParams(location.search).get('i1') === '0') {
  host.textContent = 'Chrysalis I1 is disabled.';
} else if (host) {
  const trial = mountHybrid(host);
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) trial.dispose();
  });
}
