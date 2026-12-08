// A third-party Solid host. Its textbox and range handles belong to the native
// view. Only its surrounding controls and committed status are reactive.
import { createComponent, createSignal, createEffect, onMount, onCleanup } from 'solid-js';
import { render } from 'solid-js/web';
import { createRuntime, createRegistry } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';

export function mountHybrid(host) {
  const registry = createRegistry();
  installFoundation(registry);
  const name = { key: 'example/name@1', label: 'Name', includeStart: false, includeEnd: false };
  registry.install({ annotations: [name] });
  const views = createViews();
  installFoundationViews(views, registry);
  views.registerMark({ type: registry.annotation(name.key), highlight: 'example-name' });
  const runtime = createRuntime(registry, trialGraph('Leonardo da Vinci'));
  const editor = runtime.editor(refs.text);
  editor.dispatch({ kind: 'annotate', type: name.key, start: 0, end: 8 }, editor.revision);
  function Hybrid() {
    const section = document.createElement('section');
    section.innerHTML =
      '<button class="toggle"></button> <button class="append">Append punctuation</button><p class="revision"></p><div class="native"></div>';
    const native = section.querySelector('.native'),
      toggle = section.querySelector('.toggle');
    const [visible, setVisible] = createSignal(true),
      [revision, setRevision] = createSignal(editor.revision);
    const [open, setOpen] = createSignal(true);
    const release = editor.subscribeOwner(
      'revision',
      (s) => setRevision(s.revision),
      () => setOpen(false),
    );
    onCleanup(release);
    toggle.onclick = () => setVisible((v) => !v);
    section.querySelector('.append').onclick = () =>
      editor.dispatch(
        { kind: 'replace', start: editor.length, end: editor.length, text: '.' },
        editor.revision,
      );
    createEffect(() => {
      section.querySelector('.revision').textContent = open()
        ? 'Committed revision ' + revision()
        : 'Document closed';
      toggle.disabled = !open();
      section.querySelector('.append').disabled = !open();
    });
    onMount(() =>
      createEffect(() => {
        toggle.textContent = visible() ? 'Close editor' : 'Open editor';
        if (visible()) onCleanup(views.mount(runtime, refs.text, native));
      }),
    );
    return section;
  }
  const close = render(() => createComponent(Hybrid, {}), host);
  return {
    runtime,
    editor,
    dispose() {
      runtime.dispose();
      close();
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
