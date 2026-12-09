/** Compare shared occurrence-local geometry with freshly measured Chromium ranges. Source
 * UTF-16 offsets stay inside scalar boundaries. The original independent source survives
 * scroll, affine presentation transforms, wrapping and a second occurrence's font changes.
 *
 * Glossary
 * [Fragment](../../ontology/glossary.md#term-fragment) — one native shaped text rectangle.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — unit offset into the test Text node.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted and separately measured text surface.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const { chromium } = createRequire(new URL('../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const bundle = await build({
  absWorkingDir: packageRoot,
  entryPoints: ['html/occurrence-geometry.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'coordinates',
});
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 650 } });
  await page.setContent(
    '<style>.wrap{position:relative;margin:20px;width:180px}.surface{font:20px/1.7 Georgia,serif;white-space:pre-wrap;overflow-wrap:anywhere}svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}</style><main></main>',
  );
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const report = await page.evaluate(async () => {
    const drain = () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
    function check(ok, reason) {
      if (!ok) throw Error(reason);
    }
    const close = (a, b) => Math.abs(a - b) < 0.15;
    function mount(value, width) {
      const container = document.createElement('section');
      container.className = 'wrap';
      container.style.width = width + 'px';
      const surface = document.createElement('div');
      surface.className = 'surface';
      surface.contentEditable = 'true';
      const node = document.createTextNode(value);
      surface.append(node);
      const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      container.append(surface, overlay);
      document.querySelector('main').append(container);
      const changes = [];
      const g = coordinates.createOccurrenceGeometry({
        surface,
        overlay,
        projection: { length: () => node.length, boundaryAt: (offset) => ({ node, offset }) },
        present: (keys, gen) => changes.push([keys, gen]),
      });
      return { container, surface, node, overlay, changes, g };
    }
    /** Compare each returned local rectangle in the current viewport with an independent
     * native Range, reading neither the coordinator cache nor its conversion functions. */
    function compare(m, key, a, b) {
      const result = m.g.read(key);
      check(result.status === 'exact', 'missing exact ' + key);
      const oracle = document.createRange();
      oracle.setStart(m.node, a);
      oracle.setEnd(m.node, b);
      const rects = [...oracle.getClientRects()].filter((r) => r.height);
      if (a === b && rects.length > 1) rects.length = 1;
      const transform = m.overlay.getScreenCTM();
      check(rects.length === result.fragments.length, 'rectangle count ' + key);
      for (const [i, r] of rects.entries()) {
        const f = result.fragments[i];
        check(
          close(transform.e + transform.a * f.x, r.left) &&
            close(transform.f + transform.d * f.y, r.top) &&
            close(f.width * transform.a, r.width) &&
            close(f.height * transform.d, r.height),
          'native rectangle ' + key + ' ' + i,
        );
      }
      return result.fragments;
    }
    const value = 'Mixed A🌿e\u0301 אבגד Latin words for several soft lines.\nNext line.';
    const left = mount(value, 177),
      right = mount(value, 310);
    const rtl = value.indexOf('א'),
      after = value.indexOf(' Latin');
    for (const m of [left, right]) {
      m.g.stage('wrapped', () => ({ start: 1, end: value.length - 3 }));
      m.g.stage('same', () => ({ start: 1, end: value.length - 3 }));
      m.g.stage('bidi', () => ({ start: rtl, end: after }));
      m.g.stage('unicode', () => ({ start: value.indexOf('🌿'), end: rtl - 1 }));
      m.g.stage('point', () => ({ start: value.length, end: value.length }));
    }
    await drain();
    await drain();
    const oracleCounts = [];
    for (const m of [left, right]) {
      const wrapped = compare(m, 'wrapped', 1, value.length - 3);
      compare(m, 'same', 1, value.length - 3);
      compare(m, 'point', value.length, value.length);
      compare(m, 'unicode', value.indexOf('🌿'), rtl - 1);
      const bidi = compare(m, 'bidi', rtl, after);
      check(
        close(bidi[0].startX, bidi[0].x + bidi[0].width) && close(bidi.at(-1).endX, bidi.at(-1).x),
        'RTL logical hooks on physical edges ' + JSON.stringify(bidi),
      );
      oracleCounts.push(wrapped.length);
    }
    check(oracleCounts[0] > oracleCounts[1], 'widths must produce different wraps');
    const beforeRight = right.g.work().layoutReads;
    left.surface.style.fontSize = '27px';
    left.g.invalidateLayout();
    await drain();
    compare(left, 'wrapped', 1, value.length - 3);
    check(right.g.work().layoutReads === beforeRight, 'peer measured for local font');
    left.container.style.width = '240px';
    await drain();
    await drain();
    compare(left, 'wrapped', 1, value.length - 3);
    const beforeTransform = left.g.work().layoutReads;
    left.container.style.transform = 'translate(21px,13px) scale(1.3)';
    left.container.style.transformOrigin = '0 0';
    document.body.style.height = '1500px';
    scrollTo(0, 45);
    await drain();
    compare(left, 'wrapped', 1, value.length - 3);
    check(
      left.g.work().layoutReads === beforeTransform,
      'translation or compatible scale measured',
    );
    const empty = mount('', 140);
    empty.g.stage('empty', () => ({ start: 0, end: 0 }));
    await drain();
    const emptyResult = empty.g.read('empty');
    check(
      emptyResult.status === 'exact' && emptyResult.fragments[0].height > 0,
      'empty editable line box',
    );
    const results = {
      oracleCounts,
      measuredCases: [
        'wrapped',
        'coincident',
        'supplementary',
        'combining',
        'RTL',
        'point',
        'empty',
        'font',
        'resize',
        'translate',
        'scale',
        'scroll',
      ],
      left: left.g.work(),
      right: right.g.work(),
    };
    for (const m of [left, right, empty]) {
      m.g.dispose();
      m.container.remove();
    }
    return results;
  });
  assert.equal(report.measuredCases.length, 12);
  console.log(JSON.stringify({ browser: await browser.version(), ...report }, null, 2));
} finally {
  await browser.close();
}
