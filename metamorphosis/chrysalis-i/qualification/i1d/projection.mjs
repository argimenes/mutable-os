// Exercise two native occurrences solely through public registration and ports.
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';

export async function projection() {
  const reg = createRegistry(),
    views = createViews();
  installFoundation(reg);
  installFoundationViews(views, reg);
  const rt = createRuntime(reg, trialGraph('ab🦋defghijkl')),
    e = rt.editor(refs.text);
  const send = (c) => e.dispatch(c, e.revision);
  const replace = (start, end, text) => send({ kind: 'replace', start, end, text });
  for (let i = 0; i < 4; i++) {
    const key = 'outside/affinity' + i + '@1';
    reg.install({
      annotations: [{ key, label: 'Witness', includeStart: !!(i & 1), includeEnd: !!(i & 2) }],
    });
    views.registerMark({ type: reg.annotation(key), highlight: 'affinity' + i });
    send({ kind: 'annotate', start: 2, end: 7, type: key });
  }
  const hosts = Array.from({ length: 2 }, () =>
    document.body.appendChild(document.createElement('div')),
  );
  const close = hosts.map((h) => views.mount(rt, refs.text, h));
  let checks = 0;
  async function verify() {
    await new Promise(requestAnimationFrame);
    const marks = e.marks();
    for (let i = 0; i < 4; i++) {
      const mark = marks.find((m) => m.id === i + 1),
        ranges = [...CSS.highlights.get('affinity' + i)];
      if (ranges.length !== (mark ? 2 : 0)) throw Error('Wrong live range count');
      if (mark)
        for (const host of hosts) {
          const node = host.querySelector('.flow').firstChild;
          const range = ranges.find((r) => r.startContainer === node);
          if (
            range?.endContainer !== node ||
            range.startOffset !== e.unitAt(mark.start) ||
            range.endOffset !== e.unitAt(mark.end)
          )
            throw Error('Stale native endpoints at revision ' + e.revision);
          checks++;
        }
    }
  }
  try {
    await verify();
    const node = hosts[0].querySelector('.flow').firstChild;
    getSelection().setBaseAndExtent(node, 9, node, 4);
    replace(2, 2, 'Q');
    if (getSelection().anchorOffset !== 10 || getSelection().focusOffset !== 5)
      throw Error('Backward selection lost');
    await verify();
    replace(8, 8, '🦋');
    await verify();
    // Shift twice before the adapter can paint an endpoint repair.
    replace(2, 5, 'xx');
    replace(0, 0, 'Z');
    replace(0, 0, 'Z');
    await verify();
    replace(0, e.length, '');
    await verify();
    send({ kind: 'undo' });
    await verify();
    send({ kind: 'redo' });
    send({ kind: 'undo' });
    await verify();
    return { occurrences: hosts.length, endpointPairsChecked: checks };
  } finally {
    for (const release of close) release();
    for (const host of hosts) host.remove();
    rt.dispose();
  }
}
