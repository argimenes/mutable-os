/** Provide a disposable mounted editor workload for the browser comparison. The fixture
 * uses only published entry points. A dense suffix distribution isolates edits disjoint
 * from all marks; smaller cases distribute marks across the text. Instrumentation observes
 * DOM work inside the actual browser. */

/**
 * Glossary
 * Occurrence — One mounted native view of the shared TextBlock.
 * Eligible update — A published explicit property change or touch eligible for delivery to
 * each mounted client.
 * Caption write — A CharacterData.data write under an LI in this fixture.
 * Range write — A native Range.setStart or setEnd call recorded by the probe.
 */

import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, refs, types, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
/** Create one scalarLength-sized ASCII Block with marks annotations and clients
 * independently mounted hosts. Return measure and close; the caller owns final release of
 * hosts, views and runtime. */
export function fixture(scalarLength, marks, clients) {
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph('word '.repeat(scalarLength / 5)));
  const editor = runtime.editor(refs.text);
  for (let i = 0; i < marks; i++) {
    const start =
      marks === 10000
        ? scalarLength / 2 + Math.floor((i * (scalarLength / 2 - 30)) / marks)
        : Math.floor((i * (scalarLength - 30)) / marks);
    editor.dispatch({ kind: 'annotate', type: types.red, start, end: start + 30 }, editor.revision);
  }
  const views = createViews();
  installFoundationViews(views, registry);
  const cleanup = [];
  const hosts = [];
  const begin = performance.now();
  for (let i = 0; i < clients; i++) {
    const host = document.createElement('div');
    document.body.append(host);
    hosts.push(host);
    cleanup.push(views.mount(runtime, refs.text, host));
  }
  const mountMs = performance.now() - begin;
  const flow = hosts[0]?.querySelector('.flow');
  const editGap = marks === 10000 ? 0 : scalarLength / 2;
  if (flow) {
    flow.focus();
    getSelection().setBaseAndExtent(flow.firstChild, editGap, flow.firstChild, editGap);
  }
  return {
    mountMs,
    /** Alternate insertion and deletion at a fixed scalar gap and allow one frame after
     * each dispatch. Return synchronous latency in milliseconds, separate DOM-call counts,
     * and a coherence check across mounted text. Restore global instrumentation on exit. */
    async measure() {
      const samples = {};
      const count = {};
      const totals = {};
      const beforeLookups = runtime.diagnostics().propertyLookups;
      let eligibleChanges = 0;
      const restoreInstrumentation = [];
      /** Interpose a timing counter on one native method and enqueue its restoration.
       * Preserve receiver, arguments, return value and thrown errors so observation
       * follows the same browser path. */
      function wrap(target, key, label) {
        const original = target[key];
        target[key] = function (...args) {
          const startedAt = performance.now();
          try {
            return original.apply(this, args);
          } finally {
            totals[label] += performance.now() - startedAt;
            count[label]++;
          }
        };
        restoreInstrumentation.push(() => (target[key] = original));
      }
      for (const label of ['nativeText', 'selection', 'rangeWrites', 'frame']) {
        totals[label] = 0;
        count[label] = 0;
      }
      wrap(CharacterData.prototype, 'replaceData', 'nativeText');
      wrap(Selection.prototype, 'setBaseAndExtent', 'selection');
      wrap(Range.prototype, 'setStart', 'rangeWrites');
      wrap(Range.prototype, 'setEnd', 'rangeWrites');
      count.captionWrites = 0;
      const dataDescriptor = Object.getOwnPropertyDescriptor(CharacterData.prototype, 'data');
      Object.defineProperty(CharacterData.prototype, 'data', {
        ...dataDescriptor,
        set(value) {
          if (this.parentNode?.parentNode?.nodeName === 'LI') count.captionWrites++;
          dataDescriptor.set.call(this, value);
        },
      });
      restoreInstrumentation.push(() =>
        Object.defineProperty(CharacterData.prototype, 'data', dataDescriptor),
      );
      const nativeFrame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (fn) =>
        nativeFrame((time) => {
          const startedAt = performance.now();
          try {
            fn(time);
          } finally {
            totals.frame += performance.now() - startedAt;
            count.frame++;
          }
        });
      const frame = () => new Promise(nativeFrame);
      const unsubscribe = editor.subscribe((d) => {
        eligibleChanges += d.properties ? d.properties.length : d.marks.length + d.touched.length;
      });
      try {
        for (let i = 0; i < (marks === 10000 ? 6 : 30); i++) {
          const text = i % 2 ? '' : 'x';
          const startedAt = performance.now();
          editor.dispatch(
            { kind: 'replace', start: editGap, end: editGap + (i % 2), text },
            editor.revision,
          );
          (samples.sync ??= []).push(performance.now() - startedAt);
          await frame();
        }
        const sorted = samples.sync.slice(marks === 10000 ? 0 : 6).sort((a, b) => a - b);
        return {
          n: scalarLength,
          marks,
          clients,
          mountMs,
          samples: sorted.length,
          median: sorted[Math.ceil(sorted.length * 0.5) - 1],
          p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
          max: sorted.at(-1),
          totals,
          count,
          propertyLookups: runtime.diagnostics().propertyLookups - beforeLookups,
          eligibleMarkUpdates: eligibleChanges * clients,
          detail: runtime.diagnostics(),
          coherent: hosts.every((h) => h.querySelector('.flow').textContent === editor.read()),
        };
      } finally {
        unsubscribe();
        window.requestAnimationFrame = nativeFrame;
        for (const restore of restoreInstrumentation.reverse()) restore();
      }
    },
    /** Release view subscriptions before disposing the writer and removing the fixture’s
     * host elements. */
    close() {
      for (const unsubscribe of cleanup) unsubscribe();
      runtime.dispose();
      for (const host of hosts) host.remove();
    },
  };
}
