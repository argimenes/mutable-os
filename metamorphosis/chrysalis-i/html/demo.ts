/**
 * Wire the in-memory I1 trial to the public runtime and HTML ports. All mounts share one
 * Document writer and its initial overlapping annotations. Each mount has a separate
 * disposal handle and its own browser selection.
 *
 * Glossary
 * [Trial graph](../../ontology/glossary.md#term-trial-graph) — in-memory Workspace and Document joined through the Application.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one independently mounted editor for that graph.
 * [Standoff](../../ontology/glossary.md#term-standoff) — annotation ranges stored separately from text.
 * [Persisted pagehide](../../ontology/glossary.md#term-persisted-pagehide) — page entering browser back/forward cache.
 */
import { createRegistry, createRuntime } from '../index.ts';
import { installFoundation, refs, trialGraph, types } from '../extensions/foundation.ts';
import { createViews } from '../html.ts';
import { installFoundationViews } from '../extensions/foundation-html.ts';

/** Create the trial runtime and mount the initial surface. Return the editor, an additional
 * mount function, and a disposer owning all occurrences and the runtime. */
export function start(surface: HTMLElement) {
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph('The marginal note crosses the fold.'));
  const editor = runtime.editor(refs.text);
  editor.dispatch({ kind: 'annotate', start: 4, end: 17, type: types.red }, editor.revision);
  editor.dispatch({ kind: 'annotate', start: 13, end: 25, type: types.blue }, editor.revision);
  const views = createViews();
  installFoundationViews(views, registry);
  const mountedOccurrences = new Set<() => void>();
  /** Attach one presentation to the shared runtime and remove its handle from the session
   * when manually closed. */
  function mountTrialSurface(host: HTMLElement) {
    const release = views.mount(runtime, refs.workspace, host);
    const close = () => {
      release();
      mountedOccurrences.delete(close);
    };
    mountedOccurrences.add(close);
    return close;
  }
  mountTrialSurface(surface);
  return {
    editor,
    runtime,
    mount: mountTrialSurface,
    dispose() {
      runtime.dispose();
      for (const close of mountedOccurrences) {
        close();
      }
    },
  };
}
const surface = document.querySelector<HTMLElement>('#workspace');
if (surface) {
  if (new URLSearchParams(location.search).get('i1') === '0') {
    surface.textContent = 'Chrysalis I1 is disabled.';
  } else {
    const demoSession = start(surface);
    window.addEventListener('pagehide', (event) => {
      if (!event.persisted) {
        demoSession.dispose();
      }
    });
  }
}
