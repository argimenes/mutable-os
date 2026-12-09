/** Provide a disposable mounted editor workload for the browser comparison. The fixture
 * uses only published entry points. A dense suffix distribution isolates edits disjoint
 * from all marks; smaller cases distribute marks across the text. Instrumentation observes
 * DOM work inside the actual browser. */

/**
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — One mounted native view of the shared TextBlock.
 * [Eligible update](../../../ontology/glossary.md#term-eligible-update) — A published explicit property change or touch eligible for delivery to
 * each mounted client.
 * [Caption write](../../../ontology/glossary.md#term-caption-write) — A CharacterData.data write under an LI in this fixture.
 * [Range write](../../../ontology/glossary.md#term-range-write) — A native Range.setStart or setEnd call recorded by the probe.
 */

import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, refs, types, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
/** Create one scalarLength-sized ASCII Block with marks annotations and clients
 * independently mounted hosts. Return measure and close; the caller owns final release of
 * hosts, views and runtime. */
export function mountComparisonFixture(scalarLength, marks, clients) {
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
  const unmountOccurrences = [];
  const hosts = [];
  const mountStartedAt = performance.now();
  for (let i = 0; i < clients; i++) {
    const host = document.createElement('div');
    document.body.append(host);
    hosts.push(host);
    unmountOccurrences.push(views.mount(runtime, refs.text, host));
  }
  const mountMs = performance.now() - mountStartedAt;
  const flow = hosts[0]?.querySelector('.flow');
  const editGap = marks === 10000 ? 0 : scalarLength / 2;
  if (flow) {
    flow.focus();
    getSelection().setBaseAndExtent(flow.firstChild, editGap, flow.firstChild, editGap);
  }
  return {
    /** Milliseconds to create and attach all occurrence hosts and mount their views, after installing marks. */
    mountMs,
    /** Alternate insertion and deletion at a fixed scalar gap and allow one frame after
     * each dispatch. Return synchronous latency in milliseconds, separate DOM-call counts,
     * and a coherence check across mounted text. Restore global instrumentation on exit. */
    async measureProjectedEdits() {
      const dispatchDurationsMs = [];
      const domCallCounts = {
        /** Calls to CharacterData.replaceData during this measurement, including calls that throw. */
        nativeText: 0,
        /** Calls to Selection.setBaseAndExtent during this measurement, including calls that throw. */
        selection: 0,
        /** Calls to Range.setStart or Range.setEnd, counted separately for each endpoint. */
        rangeWrites: 0,
        /** Instrumented animation-frame callbacks that ran. The harness’s own wait bypasses the wrapper. */
        frame: 0,
        /** Assignments to CharacterData.data whose grandparent is an LI, counted before calling the native setter. */
        captionWrites: 0,
      };
      const domCallDurationsMs = {
        /** Milliseconds spent inside intercepted CharacterData.replaceData calls, including failed calls. */
        nativeText: 0,
        /** Milliseconds spent inside intercepted Selection.setBaseAndExtent calls, including failed calls. */
        selection: 0,
        /** Combined milliseconds inside intercepted Range.setStart and Range.setEnd calls. */
        rangeWrites: 0,
        /** Milliseconds inside wrapped frame callbacks, excluding time waiting for the frame. */
        frame: 0,
      };
      const beforeLookups = runtime.diagnostics().propertyLookups;
      let eligibleChanges = 0;
      const restoreInstrumentation = [];
      /** Interpose a timing counter on one native method and enqueue its restoration.
       * Preserve receiver, arguments, return value and thrown errors so observation
       * follows the same browser path. */
      function instrumentNativeMethod(target, key, label) {
        const original = target[key];
        target[key] = function (...args) {
          const startedAt = performance.now();
          try {
            return original.apply(this, args);
          } finally {
            domCallDurationsMs[label] += performance.now() - startedAt;
            domCallCounts[label]++;
          }
        };
        restoreInstrumentation.push(() => (target[key] = original));
      }
      instrumentNativeMethod(CharacterData.prototype, 'replaceData', 'nativeText');
      instrumentNativeMethod(Selection.prototype, 'setBaseAndExtent', 'selection');
      instrumentNativeMethod(Range.prototype, 'setStart', 'rangeWrites');
      instrumentNativeMethod(Range.prototype, 'setEnd', 'rangeWrites');
      const dataDescriptor = Object.getOwnPropertyDescriptor(CharacterData.prototype, 'data');
      Object.defineProperty(CharacterData.prototype, 'data', {
        ...dataDescriptor,
        set(value) {
          if (this.parentNode?.parentNode?.nodeName === 'LI') domCallCounts.captionWrites++;
          dataDescriptor.set.call(this, value);
        },
      });
      restoreInstrumentation.push(() =>
        Object.defineProperty(CharacterData.prototype, 'data', dataDescriptor),
      );
      const nativeFrame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (frameCallback) =>
        nativeFrame((time) => {
          const startedAt = performance.now();
          try {
            frameCallback(time);
          } finally {
            domCallDurationsMs.frame += performance.now() - startedAt;
            domCallCounts.frame++;
          }
        });
      const waitForNativeFrame = () => new Promise(nativeFrame);
      const unsubscribe = editor.subscribe((committedDelta) => {
        eligibleChanges += committedDelta.properties
          ? committedDelta.properties.length
          : committedDelta.marks.length + committedDelta.touched.length;
      });
      try {
        for (let i = 0; i < (marks === 10000 ? 6 : 30); i++) {
          const text = i % 2 ? '' : 'x';
          const startedAt = performance.now();
          editor.dispatch(
            { kind: 'replace', start: editGap, end: editGap + (i % 2), text },
            editor.revision,
          );
          dispatchDurationsMs.push(performance.now() - startedAt);
          await waitForNativeFrame();
        }
        const sorted = dispatchDurationsMs.slice(marks === 10000 ? 0 : 6).sort((a, b) => a - b);
        return {
          /** Initial ASCII Block length in Unicode scalars. */
          n: scalarLength,
          /** Number of annotations installed before mounting views. */
          marks,
          /** Number of independently mounted occurrences of the same Block. */
          clients,
          /** Milliseconds spent mounting all occurrence hosts before measuring edits. */
          mountMs,
          /** Count of retained dispatch timings. The dense fixture retains all six. Other fixtures retain the last 24 of 30. */
          samples: sorted.length,
          /** Nearest-rank 50th percentile of retained synchronous dispatch times in milliseconds. */
          median: sorted[Math.ceil(sorted.length * 0.5) - 1],
          /** Nearest-rank 95th percentile of retained synchronous dispatch times in milliseconds. */
          p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
          /** Largest retained synchronous dispatch time in milliseconds. */
          max: sorted.at(-1),
          /** Milliseconds accumulated by instrumented native methods and frame callbacks across all edits, including warmup. */
          totals: domCallDurationsMs,
          /** Calls observed for each instrumented operation across all edits, including warmup and caption assignments. */
          count: domCallCounts,
          /** Additional property-by-ID reads charged from instrumentation setup through the last drained frame. */
          propertyLookups: runtime.diagnostics().propertyLookups - beforeLookups,
          /** Delivered explicit changes, plus touched IDs in the predecessor format, multiplied by mounted clients. Counts candidates for per-view work. */
          eligibleMarkUpdates: eligibleChanges * clients,
          /** Runtime diagnostic counters and current gauges sampled after the final frame. */
          detail: runtime.diagnostics(),
          /** True when each mounted occurrence displays the current complete canonical text. Zero occurrences satisfy the check vacuously. */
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
      for (const unsubscribe of unmountOccurrences) unsubscribe();
      runtime.dispose();
      for (const host of hosts) host.remove();
    },
  };
}
