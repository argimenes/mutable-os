import { createRegistry, createRuntime } from '../index.ts';
import { installFoundation, refs, trialGraph, types } from '../extensions/foundation.ts';
import { createViews } from '../html.ts';
import { installFoundationViews } from '../extensions/foundation-html.ts';

export function start(surface: HTMLElement) {
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph('The marginal note crosses the fold.'));
  const editor = runtime.editor(refs.text);
  editor.dispatch({ kind: 'annotate', start: 4, end: 17, type: types.red }, editor.revision);
  editor.dispatch({ kind: 'annotate', start: 13, end: 25, type: types.blue }, editor.revision);
  const views = createViews();
  installFoundationViews(views, registry);
  const mounts = new Set<() => void>();
  function mount(host: HTMLElement) {
    const release = views.mount(runtime, refs.workspace, host);
    const close = () => {
      release();
      mounts.delete(close);
    };
    mounts.add(close);
    return close;
  }
  mount(surface);
  return {
    editor,
    runtime,
    mount,
    dispose() {
      for (const close of mounts) close();
      runtime.dispose();
    },
  };
}
const surface = document.querySelector<HTMLElement>('#workspace');
if (surface) {
  if (new URLSearchParams(location.search).get('i1') === '0')
    surface.textContent = 'Chrysalis I1 is disabled.';
  else {
    const trial = start(surface);
    window.addEventListener('pagehide', (event) => {
      if (!event.persisted) trial.dispose();
    });
  }
}
