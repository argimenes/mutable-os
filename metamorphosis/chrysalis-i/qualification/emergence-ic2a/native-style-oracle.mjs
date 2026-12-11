/** Compare live SDK projection and geometry with independently shaped Chromium text.
 * A second oracle mounts the original Speedy size decorator over archived text.
 * Every browser, runtime and occurrence in this diagnostic belongs to this process.
 *
 * Glossary
 * [Property](../../../ontology/glossary.md#term-property) — an authored instruction with its own stable identity.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted projection and geometry cache.
 * [UTF-16 gap](../../../ontology/glossary.md#term-utf16-unit) — offset from the mounted passage start for a native browser selection.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(
  new URL('../../../../atlas-viewer/package.json', import.meta.url),
)('playwright-core');
const bundle = await build({
  stdin: {
    contents: [
      "export { createRegistry, createRuntime } from './index.ts'",
      "export { installFoundation, trialGraph, refs, types } from './extensions/foundation.ts'",
      "export { createViews, mountText, createRenderingEnvironments } from './html.ts'",
      "export { createTypographyThemes, mountReadingTypography } from './extensions/reading-typography.mts'",
    ].join('\n'),
    resolveDir: root,
  },
  bundle: true,
  format: 'iife',
  globalName: 'sdk',
  write: false,
});
const decorator = await readFile(
  new URL('../../../../src/library/original/tags/style.js', import.meta.url),
  'utf8',
);
const pairs = JSON.parse(
  await readFile(
    new URL('../../../verification/emergence-ic2a/evidence/historical-size.json', import.meta.url),
  ),
);
const specimen = pairs.find(
  (row) => row.identity === 'different IDs' && row.history.startsWith('traced'),
).example;
const fontBytes = await readFile(
  new URL('../../../../src/assets/fonts/ibm-plex-mono/IBMPlexMono-Regular.woff2', import.meta.url),
);
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.setContent(
    '<style>.flow,#reference,#original{font:20px/1.4 Georgia,serif;white-space:pre-wrap;overflow-wrap:anywhere;width:183px}.passage{width:183px}</style><main></main><article id="reference"></article><article id="original"></article>',
  );
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.addScriptTag({
    content:
      'window.define = (_name, _uses, make) => window.oldSize = make(null, null, {}, {getWindowManager(){}}, null).size;',
  });
  await page.addScriptTag({ content: decorator });
  const result = await page.evaluate(
    async ({ original, font }) => {
      const assert = (ok, why) => {
        if (!ok) throw Error(why);
      };
      const drain = async () => {
        for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
      };
      const sample = document.getElementById('original');
      const cells = [...original.text].map(
        (char) =>
          sample
            .appendChild(document.createElement('span'))
            .appendChild(document.createTextNode(char)).parentElement,
      );
      window.oldSize.styleRenderer(
        cells.slice(original.mark.start, original.mark.end + 1),
        original.mark,
      );
      const legacySize = getComputedStyle(cells[0]).fontSize;
      window.oldSize.unstyleRenderer(cells, original.mark);
      assert(
        legacySize === '16px' && getComputedStyle(cells[0]).fontSize === '20px',
        'Original range did not apply and withdraw once',
      );

      const text = 'Letters אבגד from Florence reach the reader.';
      const reg = sdk.createRegistry();
      sdk.installFoundation(reg);
      reg.install({
        annotations: ['size', 'upper', 'ink'].map((k) => ({
          key: 'proof/' + k + '@1',
          label: k,
          includeStart: false,
          includeEnd: false,
        })),
      });
      const runtime = sdk.createRuntime(reg, sdk.trialGraph(text));
      const owner = runtime.documentAuthority(sdk.refs.document),
        editor = runtime.editor(sdk.refs.text);
      const apply = (command) => owner.semantics.dispatch(command, owner.revision);
      function mark(key, start, end, value) {
        return apply({
          kind: 'createProperty',
          type: 'proof/' + key + '@1',
          value,
          owner: { kind: 'document' },
          segments: [{ block: sdk.refs.text.id, anchor: { kind: 'range', start, end } }],
        }).property;
      }
      const size = mark('size', 0, 22, 0.8);
      // The suffix has no style of its own. Its position changes only via upstream reflow.
      const word = text.indexOf('reader'),
        ink = mark('ink', word, word + 6, 'red');
      const segment = owner.semantics.property(ink).segments[0].id;
      let resolveCalls = 0,
        port;
      const views = sdk.createViews();
      views.registerStandoffRenderer('proof/size@1', {
        resolveRunStyle: (h) => {
          resolveCalls++;
          return { fontScale: Number(h.value) };
        },
      });
      const withdrawUpper = views.registerStandoffRenderer('proof/upper@1', {
        resolveRunStyle: (h) => h.value === 'inactive' ? undefined : { fontScale: Number(h.value) },
      });
      views.registerStandoffRenderer('proof/ink@1', {
        placement: 'none',
        render(s, d) {
          for (const f of s.fragments)
            d.path(f.key, 'M ' + f.x + ' ' + f.y + ' h ' + f.width, s.header.value);
        },
      });
      views.register(sdk.types.text, (view) =>
        sdk.mountText({ ...view, navigation: { target() {}, remember() {}, move() { return false; } } }, [], {
          presentation: (p) => {
            port = p;
          },
        }),
      );
      const close = views.mount(runtime, sdk.refs.text, document.querySelector('main'));
      await drain();
      const flow = document.querySelector('.flow'),
        reference = document.getElementById('reference');
      const wrapped = reference.appendChild(document.createElement('span'));
      wrapped.textContent = text.slice(0, 22);
      const suffix = reference.appendChild(document.createTextNode(text.slice(22)));
      const selection = getSelection();
      const node = flow.firstChild.firstChild;
      selection.setBaseAndExtent(node, 11, node, 2);
      const positions = [];
      /** Compare shared geometry with a fresh Range in the reference paragraph's local CSS pixels. */
      async function compareSuffix(label, scale) {
        wrapped.style.fontSize = scale + 'em';
        const native = document.createRange();
        native.setStart(suffix, word - 22);
        native.setEnd(suffix, word + 6 - 22);
        const expected = native.getBoundingClientRect(),
          origin = reference.getBoundingClientRect();
        const actual = port.slice(segment)?.fragments;
        assert(actual?.length === 1, label + ' missing exact downstream ink');
        const f = actual[0];
        for (const [a, b] of [
          [f.x, expected.x - origin.x],
          [f.y, expected.y - origin.y],
          [f.width, expected.width],
          [f.height, expected.height],
        ])
          assert(Math.abs(a - b) < 0.15, label + ' stale downstream geometry ' + [a, b]);
        assert(
          getComputedStyle(node.parentElement).fontSize === 20 * scale + 'px',
          label + ' native size',
        );
        assert(
          flow.firstChild.firstChild === node &&
            selection.anchorNode === node &&
            selection.focusNode === node &&
            selection.anchorOffset === 11 &&
            selection.focusOffset === 2,
          label + ' moved directed selection',
        );
        // An exact point inside the LTR word has one independently shaped caret.
        // Pin after checking the retained ink so a new demand cannot repair stale ink for the oracle.
        const gap = word + 2;
        const lease = port.requestFragments(port.frame, { start: gap, end: gap });
        await drain();
        native.setStart(suffix, gap - 22);
        native.collapse(true);
        const caret = native.getBoundingClientRect();
        const point = lease.read()?.fragments[0];
        assert(
          point &&
            Math.abs(point.x - (caret.x - origin.x)) < 0.15 &&
            Math.abs(point.y - (caret.y - origin.y)) < 0.15 &&
            Math.abs(point.height - caret.height) < 0.15,
          label + ' stale point geometry',
        );
        lease.release();
        positions.push({
          label,
          scale,
          x: f.x,
          y: f.y,
          width: f.width,
          caretX: point.x,
          caretY: point.y,
        });
      }
      await compareSuffix('mount', 0.8);
      const before = port.metrics().layoutReads;
      apply({ kind: 'updateProperty', property: size, value: '0.80' });
      await drain();
      assert(port.metrics().layoutReads === before, 'Equivalent scale measured native geometry');
      apply({ kind: 'updateProperty', property: ink, value: 'blue' });
      await drain();
      assert(port.metrics().layoutReads === before, 'Paint measured native geometry');
      const afterPaint = port.metrics().layoutReads;
      apply({ kind: 'updateProperty', property: size, value: 2 });
      assert(!port.slice(segment), 'Published stale downstream geometry before Layout');
      await drain();
      await compareSuffix('same-extent change', 2);
      assert(positions[0].y !== positions[1].y, 'Reflow control failed to wrap differently');
      editor.dispatch({ kind: 'undo' }, editor.revision);
      await drain();
      await compareSuffix('undo', 0.8);
      editor.dispatch({ kind: 'redo' }, editor.revision);
      await drain();
      await compareSuffix('redo', 2);
      // Both declarations begin at 2em. Each isolated replacement can appear
      // masked even though their collective outcome moves the independent suffix.
      const upper = mark('upper', 0, 22, 2);
      const update = (property, value) => apply({ kind: 'updateProperty', property, value });
      await drain();
      for (const reverse of [false, true]) {
        if (reverse) update(size, 1);
        update(upper, 'inactive');
        if (!reverse) update(size, 1);
        const exposedStaleSlice = !!port.slice(segment);
        if (reverse) {
          // ArrowDown asks the gateway for an exact shaped caret while Layout is pending.
          selection.collapse(flow.lastChild, word - 22);
          flow.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
          assert(getComputedStyle(node.parentElement).fontSize === '20px', 'Exact caret skipped pending Layout');
          selection.setBaseAndExtent(node, 11, node, 2);
        }
        await drain();
        await compareSuffix('collective, reversed=' + reverse, 1);
        assert(!exposedStaleSlice, 'Collective update exposed old geometry before Layout');
        update(size, 2);
        update(upper, 2);
        await drain();
      }
      const sameMetrics = port.metrics().layoutReads;
      update(upper, 1);
      update(size, 0.8);
      update(upper, 2);
      editor.dispatch({ kind: 'undo' }, editor.revision);
      editor.dispatch({ kind: 'redo' }, editor.revision);
      await drain();
      assert(port.metrics().layoutReads === sameMetrics, 'Transient winner forced measurement');
      update(size, 1);
      withdrawUpper();
      await drain();
      await compareSuffix('provider withdrawal reveals pending declaration', 1);
      update(size, 2);
      await drain();
      // Inherit a family whose network-equivalent bytes are still unavailable.
      // After its asynchronous load, the previous rectangles can coincidentally
      // remain inside the same lines. Glyph width discriminates the real change.
      flow.style.fontFamily = reference.style.fontFamily = 'IC2AProbe,Georgia,serif';
      port.invalidateLayout();
      await drain();
      await compareSuffix('font pending', 2);
      const pendingReads = port.metrics().layoutReads;
      const face = new FontFace('IC2AProbe', 'url(data:font/woff2;base64,' + font + ')');
      document.fonts.add(face);
      await face.load();
      await document.fonts.ready;
      await drain();
      await compareSuffix('font available', 2);
      assert(
        positions.at(-1).width !== positions.at(-2).width &&
          port.metrics().layoutReads > pendingReads,
        'Font completion failed to refresh actual glyph widths',
      );
      const trials = [];
      const themes = sdk.createTypographyThemes();
      themes.register({ id: 'probe/local@1', scope: 'typography', rules: '.flow {letter-spacing:1px}' });
      const policy = sdk.mountReadingTypography(document.querySelector('main'),
        sdk.createRenderingEnvironments(), themes, {}, port.invalidateLayout);
      for (const population of [1, 64]) {
        for (let i = 1; i < population; i++) mark('size', 1, 3, 0.8);
        await drain();
        const initial = resolveCalls;
        for (let i = 0; i < 12; i++) {
          const end = editor.length;
          editor.dispatch({ kind: 'replace', start: end, end, text: '!' }, editor.revision);
        }
        await drain();
        assert(
          resolveCalls === initial,
          'Typing entered an unrelated resolver at density ' + population,
        );
        const beforeSwitch = port.metrics();
        policy.select('probe/local@1');
        await drain();
        const switched = port.metrics();
        await drain();
        assert(port.metrics().framesFlushed === switched.framesFlushed, 'Idle layout repeated');
        assert(resolveCalls === initial, 'A reading switch re-resolved authored headers');
        policy.select();
        await drain();
        trials.push({
          switchDemandVisits: switched.demandVisits - beforeSwitch.demandVisits,
          switchLayoutReads: switched.layoutReads - beforeSwitch.layoutReads,
          idleLayoutFrames: 0,
          sizeProperties: population,
          committedCharacters: 12,
          unrelatedResolutions: resolveCalls - initial,
        });
      }
      policy.close();
      close();
      runtime.dispose();
      return {
        legacySize,
        legacyWithdrawal: getComputedStyle(cells[0]).fontSize,
        positions,
        equivalentAndPaintLayoutReads: afterPaint - before,
        trials,
      };
    },
    { original: specimen.original[0], font: fontBytes.toString('base64') },
  );
  console.log(JSON.stringify({ browser: browser.version(), ...result }, null, 2));
} finally {
  await browser.close();
}
