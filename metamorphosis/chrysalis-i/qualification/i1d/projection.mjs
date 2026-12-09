/** Check native highlights in two occurrences of one editor. The browser runner supplies a
 * live DOM. Public numeric marks are the expected state for both occurrences; their Range
 * objects must point into different text nodes and use UTF-16 offsets. */

/**
 * Glossary
 * [Projection](../../../ontology/glossary.md#term-projection) — Native Range objects representing the semantic marks in one mounted view.
 * [Affinity](../../../ontology/glossary.md#term-affinity) — Whether text inserted at the start or end joins a mark.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — One mount with its own text node and Range objects.
 * [DOM offset](../../../ontology/glossary.md#term-utf16-unit) — A UTF-16 code-unit gap in a native text node.
 */

import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';

/** Exercise four boundary-affinity combinations, a backward selection, consecutive edits
 * before paint and history. Return the number of endpoint pairs compared, then unmount
 * both occurrences and dispose the runtime. */
export async function verifyIndependentNativeHighlights() {
  const registry = createRegistry();
  const views = createViews();
  installFoundation(registry);
  installFoundationViews(views, registry);
  const runtime = createRuntime(registry, trialGraph('ab🦋defghijkl'));
  const editor = runtime.editor(refs.text);
  const dispatchAtCurrentRevision = (command) => editor.dispatch(command, editor.revision);
  const replaceEditorText = (start, end, text) =>
    dispatchAtCurrentRevision({ kind: 'replace', start, end, text });
  for (let i = 0; i < 4; i++) {
    const key = 'outside/affinity' + i + '@1';
    registry.install({
      annotations: [{ key, label: 'Witness', includeStart: !!(i & 1), includeEnd: !!(i & 2) }],
    });
    views.registerMark({ type: registry.annotation(key), highlight: 'affinity' + i });
    dispatchAtCurrentRevision({ kind: 'annotate', start: 2, end: 7, type: key });
  }
  const hosts = Array.from({ length: 2 }, () =>
    document.body.appendChild(document.createElement('div')),
  );
  const unmountOccurrences = hosts.map((host) => views.mount(runtime, refs.text, host));
  let checks = 0;
  /** Wait for queued repairs, then inspect the native Range for every live mark in each
   * occurrence. Retired marks must have zero registered ranges; a stale endpoint
   * identifies the editor revision. */
  async function verifyNativeRanges() {
    await new Promise(requestAnimationFrame);
    const marks = editor.marks();
    for (let i = 0; i < 4; i++) {
      const mark = marks.find((m) => m.id === i + 1);
      const ranges = [...CSS.highlights.get('affinity' + i)];
      if (ranges.length !== (mark ? 2 : 0)) throw Error('Wrong live range count');
      if (mark)
        for (const host of hosts) {
          const occurrenceTextNode = host.querySelector('.flow').firstChild;
          const range = ranges.find((r) => r.startContainer === occurrenceTextNode);
          if (
            range?.endContainer !== occurrenceTextNode ||
            range.startOffset !== editor.unitAt(mark.start) ||
            range.endOffset !== editor.unitAt(mark.end)
          )
            throw Error('Stale native endpoints at revision ' + editor.revision);
          checks++;
        }
    }
  }
  try {
    await verifyNativeRanges();
    const firstOccurrenceText = hosts[0].querySelector('.flow').firstChild;
    getSelection().setBaseAndExtent(firstOccurrenceText, 9, firstOccurrenceText, 4);
    replaceEditorText(2, 2, 'Q');
    if (getSelection().anchorOffset !== 10 || getSelection().focusOffset !== 5)
      throw Error('Backward selection lost');
    await verifyNativeRanges();
    replaceEditorText(8, 8, '🦋');
    await verifyNativeRanges();
    // Shift twice before the adapter can paint an endpoint repair.
    replaceEditorText(2, 5, 'xx');
    replaceEditorText(0, 0, 'Z');
    replaceEditorText(0, 0, 'Z');
    await verifyNativeRanges();
    replaceEditorText(0, editor.length, '');
    await verifyNativeRanges();
    dispatchAtCurrentRevision({ kind: 'undo' });
    await verifyNativeRanges();
    dispatchAtCurrentRevision({ kind: 'redo' });
    dispatchAtCurrentRevision({ kind: 'undo' });
    await verifyNativeRanges();
    return {
      /** Independently mounted views checked against the same Block. */
      occurrences: hosts.length,
      /** Matching native start/end pairs verified for individual live marks in each mount across checked frames. Retired marks add zero. */
      endpointPairsChecked: checks,
    };
  } finally {
    for (const release of unmountOccurrences) release();
    for (const host of hosts) host.remove();
    runtime.dispose();
  }
}
