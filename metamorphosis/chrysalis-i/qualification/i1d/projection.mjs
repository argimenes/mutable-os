/** Check native highlights in two occurrences of one editor. The browser runner supplies a
 * live DOM. Public numeric marks are the expected state for both occurrences; their Range
 * objects must point into different text nodes and use UTF-16 offsets. */

/**
 * Glossary
 * Projection — Native Range objects representing the semantic marks in one mounted view.
 * Affinity — Whether text inserted at the start or end joins a mark.
 * Occurrence — One mount with its own text node and Range objects.
 * DOM offset — A UTF-16 code-unit gap in a native text node.
 */

import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';

/** Exercise four boundary-affinity combinations, a backward selection, consecutive edits
 * before paint and history. Return the number of endpoint pairs compared, then unmount
 * both occurrences and dispose the runtime. */
export async function projection() {
  const registry = createRegistry();
  const views = createViews();
  installFoundation(registry);
  installFoundationViews(views, registry);
  const runtime = createRuntime(registry, trialGraph('ab🦋defghijkl'));
  const editor = runtime.editor(refs.text);
  const send = (command) => editor.dispatch(command, editor.revision);
  const replace = (start, end, text) => send({ kind: 'replace', start, end, text });
  for (let i = 0; i < 4; i++) {
    const key = 'outside/affinity' + i + '@1';
    registry.install({
      annotations: [{ key, label: 'Witness', includeStart: !!(i & 1), includeEnd: !!(i & 2) }],
    });
    views.registerMark({ type: registry.annotation(key), highlight: 'affinity' + i });
    send({ kind: 'annotate', start: 2, end: 7, type: key });
  }
  const hosts = Array.from({ length: 2 }, () =>
    document.body.appendChild(document.createElement('div')),
  );
  const unmountOccurrences = hosts.map((h) => views.mount(runtime, refs.text, h));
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
          const node = host.querySelector('.flow').firstChild;
          const range = ranges.find((r) => r.startContainer === node);
          if (
            range?.endContainer !== node ||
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
    const node = hosts[0].querySelector('.flow').firstChild;
    getSelection().setBaseAndExtent(node, 9, node, 4);
    replace(2, 2, 'Q');
    if (getSelection().anchorOffset !== 10 || getSelection().focusOffset !== 5)
      throw Error('Backward selection lost');
    await verifyNativeRanges();
    replace(8, 8, '🦋');
    await verifyNativeRanges();
    // Shift twice before the adapter can paint an endpoint repair.
    replace(2, 5, 'xx');
    replace(0, 0, 'Z');
    replace(0, 0, 'Z');
    await verifyNativeRanges();
    replace(0, editor.length, '');
    await verifyNativeRanges();
    send({ kind: 'undo' });
    await verifyNativeRanges();
    send({ kind: 'redo' });
    send({ kind: 'undo' });
    await verifyNativeRanges();
    return { occurrences: hosts.length, endpointPairsChecked: checks };
  } finally {
    for (const release of unmountOccurrences) release();
    for (const host of hosts) host.remove();
    runtime.dispose();
  }
}
