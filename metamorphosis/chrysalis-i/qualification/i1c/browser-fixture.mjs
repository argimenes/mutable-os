// Bundled in memory by the qualification runner. Uses published package entries only.
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, refs, types, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
export function fixture(n, marks, clients) {
  const reg = createRegistry();
  installFoundation(reg);
  const runtime = createRuntime(reg, trialGraph('word '.repeat(n / 5))),
    editor = runtime.editor(refs.text);
  for (let i = 0; i < marks; i++) {
    const start =
      marks === 10000
        ? n / 2 + Math.floor((i * (n / 2 - 30)) / marks)
        : Math.floor((i * (n - 30)) / marks);
    editor.dispatch({ kind: 'annotate', type: types.red, start, end: start + 30 }, editor.revision);
  }
  const views = createViews();
  installFoundationViews(views, reg);
  const cleanup = [],
    hosts = [];
  const begin = performance.now();
  for (let i = 0; i < clients; i++) {
    const host = document.createElement('div');
    document.body.append(host);
    hosts.push(host);
    cleanup.push(views.mount(runtime, refs.text, host));
  }
  const mountMs = performance.now() - begin,
    flow = hosts[0]?.querySelector('.flow'),
    mid = marks === 10000 ? 0 : n / 2;
  if (flow) {
    flow.focus();
    getSelection().setBaseAndExtent(flow.firstChild, mid, flow.firstChild, mid);
  }
  return {
    mountMs,
    async measure() {
      const samples = {},
        count = {},
        totals = {};
      const beforeLookups = runtime.diagnostics().propertyLookups;
      let eligible = 0;
      const undo = [];
      function wrap(target, key, label) {
        const original = target[key];
        target[key] = function (...args) {
          const t = performance.now();
          try {
            return original.apply(this, args);
          } finally {
            totals[label] += performance.now() - t;
            count[label]++;
          }
        };
        undo.push(() => (target[key] = original));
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
      const desc = Object.getOwnPropertyDescriptor(CharacterData.prototype, 'data');
      Object.defineProperty(CharacterData.prototype, 'data', {
        ...desc,
        set(value) {
          if (this.parentNode?.parentNode?.nodeName === 'LI') count.captionWrites++;
          desc.set.call(this, value);
        },
      });
      undo.push(() => Object.defineProperty(CharacterData.prototype, 'data', desc));
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (fn) =>
        raf((time) => {
          const t = performance.now();
          try {
            fn(time);
          } finally {
            totals.frame += performance.now() - t;
            count.frame++;
          }
        });
      const frame = () => new Promise(raf);
      const off = editor.subscribe((d) => {
        eligible += d.properties ? d.properties.length : d.marks.length + d.touched.length;
      });
      try {
        for (let i = 0; i < (marks === 10000 ? 6 : 30); i++) {
          const text = i % 2 ? '' : 'x',
            t = performance.now();
          editor.dispatch(
            { kind: 'replace', start: mid, end: mid + (i % 2), text },
            editor.revision,
          );
          (samples.sync ??= []).push(performance.now() - t);
          await frame();
        }
        const sorted = samples.sync.slice(marks === 10000 ? 0 : 6).sort((a, b) => a - b);
        return {
          n,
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
          eligibleMarkUpdates: eligible * clients,
          detail: runtime.diagnostics(),
          coherent: hosts.every((h) => h.querySelector('.flow').textContent === editor.read()),
        };
      } finally {
        off();
        window.requestAnimationFrame = raf;
        for (const restore of undo.reverse()) restore();
      }
    },
    close() {
      for (const off of cleanup) off();
      runtime.dispose();
      for (const host of hosts) host.remove();
    },
  };
}
