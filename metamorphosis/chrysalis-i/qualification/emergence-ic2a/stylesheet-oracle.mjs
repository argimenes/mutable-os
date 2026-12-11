/** Exercise native CSS scope and lifetime at the registered SDK entry point.
 * Independent view registries, pinned views, native computed styles and deliberately
 * colliding class names distinguish true isolation from an installed style tag.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — a root with its own stylesheet eligibility.
 * [Registration](../../../ontology/glossary.md#term-registration) — a trusted provider declaring a versioned asset.
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const { chromium } = createRequire(
  new URL('../../../../atlas-viewer/package.json', import.meta.url),
)('playwright-core');
const bundle = await build({
  stdin: {
    contents: `export {createViews,createRenderingEnvironments} from "./html.ts";
export {createTypographyThemes,mountReadingTypography} from "./extensions/reading-typography.mts";`,
    resolveDir: fileURLToPath(new URL('../../', import.meta.url)),
  },
  bundle: true,
  format: 'iife',
  globalName: 'sdk',
  write: false,
});
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.setContent(
    '<main><section></section></main><aside></aside><footer class="annotation"></footer>',
  );
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const report = await page.evaluate(() => {
    const env = sdk.createRenderingEnvironments(),
      themes = sdk.createTypographyThemes();
    themes.register({
      id: 'oracle/theme@1',
      scope: 'typography',
      rules: '.annotation {color:rgb(11,22,33)}',
    });
    const asset = {
      id: 'oracle/ink@1',
      scope: 'drawing',
      rules: '.annotation {stroke:rgb(17,34,51)}',
    };
    const main = document.querySelector('main'),
      nested = main.firstChild,
      peer = document.querySelector('aside');
    const observations = {};
    const assert = (condition, detail) => {
      if (!condition) throw Error(detail);
    };
    const theme = sdk.mountReadingTypography(
      main,
      env,
      themes,
      { application: 'oracle/theme@1' },
      () => {},
    );
    /** Borrow the same asset from separate view registries. Only the mounted renderer
     * knows its drawing class and its unrelated text happens to use that class too. */
    function open(root) {
      const views = sdk.createViews(undefined, undefined, { environments: env });
      views.registerDrawingStylesheet(asset);
      views.register('oracle/text@1', (view) => {
        view.host.innerHTML =
          '<div class="annotation">reader</div><svg class="standoff-drawing"><path class="annotation"/></svg>';
      });
      return views.mountRetrieved(
        {
          ref: { owner: 'archived', id: 'block' },
          type: 'oracle/text@1',
          settings: {},
          blockPropertiesEnabled: false,
          blockProperties: [],
          inheritedBlockProperties: [],
          revision: 1,
          interval: { start: 0, end: 4 },
          text: 'test',
          segments: [],
        },
        root,
      );
    }
    const detach = open(nested),
      releasePeer = open(peer);
    const inkNodes = () =>
      document.querySelectorAll('style[data-mutable-asset="oracle/ink@1"]').length;
    const pathColor = (root) => getComputedStyle(root.querySelector('path')).stroke;
    assert(inkNodes() === 1, 'Duplicate shared style nodes');
    observations.savedDrawing = pathColor(nested);
    observations.peerDrawing = pathColor(peer);
    observations.nestedTheme = getComputedStyle(nested.querySelector('div.annotation')).color;
    observations.textStroke = getComputedStyle(nested.querySelector('div.annotation')).stroke;
    observations.outsideColor = getComputedStyle(document.querySelector('footer')).color;
    assert(
      observations.savedDrawing === 'rgb(17, 34, 51)' &&
        observations.peerDrawing === observations.savedDrawing,
      'Pinned view lacks its installed drawing',
    );
    assert(
      observations.textStroke === 'none' && observations.outsideColor !== 'rgb(11, 22, 33)',
      'Leak outside provider scope',
    );
    detach();
    assert(
      inkNodes() === 1 && pathColor(peer) === observations.peerDrawing,
      'Retirement affected independent peer',
    );
    releasePeer();
    theme.close();
    assert(
      inkNodes() === 0 &&
        !main.hasAttribute('data-mutable-typography-styles') &&
        !nested.hasAttribute('data-mutable-drawing-styles'),
      'Stylesheet lease leak',
    );
    assert(
      observations.nestedTheme === 'rgb(11, 22, 33)',
      'Drawing registration interrupted enclosing typography: ' + JSON.stringify(observations),
    );
    // A legitimate ID collision must reject a compound theme-and-scale change
    // before the old presentation or its geometry eligibility changes.
    const fixed = (id) => ({ id, scope: 'typography', rules: '.annotation {font-style:italic}' });
    const nextId = 'oracle/alternate@1';
    themes.register(fixed(nextId));
    const conflict = env.acquireStylesheet(peer, fixed('edition/personal-scale@1'));
    let invalidations = 0,
      preferenceReads = 0;
    const options = {
      application: 'oracle/theme@1',
      cabinet: nextId,
      readPreferences() {
        preferenceReads++;
        return { theme: nextId, scale: 1 };
      },
    };
    const chosen = sdk.mountReadingTypography(main, env, themes, options, () => invalidations++);
    const before = main.getAttribute('data-mutable-typography-styles');
    assert(before === 'oracle/theme@1', 'Contextual fallback precedence');
    const initial = invalidations;
    let refused = false;
    try {
      chosen.select(nextId, 1.25);
    } catch {
      refused = true;
    }
    assert(refused, 'Conflict control did not reject the colliding sheet');
    assert(
      main.getAttribute('data-mutable-typography-styles') === before && initial === invalidations,
      'Rejected compound update changed established typography',
    );
    chosen.close();
    let refusedMount = false;
    try {
      sdk.mountReadingTypography(
        main,
        env,
        themes,
        { application: nextId, readPreferences: () => ({ scale: 1.25 }) },
        () => {},
      );
    } catch {
      refusedMount = true;
    }
    assert(
      refusedMount && !main.hasAttribute('data-mutable-typography-styles'),
      'Failed mount left its new theme installed',
    );
    conflict();
    observations.preferenceReads = preferenceReads;
    observations.refusedUpdates = Number(refused) + Number(refusedMount);
    // Read a provider-owned field once. A getter can announce another registration
    // before returning, so uniqueness belongs after all external reads.
    let drawingScopeReads = 0;
    const registry = sdk.createViews();
    registry.registerDrawingStylesheet({
      id: 'oracle/once@1',
      get scope() {
        drawingScopeReads++;
        return 'drawing';
      },
      rules: '',
    });
    assert(drawingScopeReads === 1, 'Drawing registration read its provider scope more than once');
    const shared = 'oracle/reentrant@1';
    const inner = { id: shared, scope: 'typography', rules: 'p {color:blue}' };
    let duplicateRefused = false;
    try {
      themes.register({
        id: shared,
        scope: 'typography',
        get rules() {
          themes.register(inner);
          return 'p {color:red}';
        },
      });
    } catch {
      duplicateRefused = true;
    }
    assert(
      duplicateRefused && themes.find(shared).rules === inner.rules,
      'An outer registration replaced the already installed theme',
    );
    observations.drawingScopeReads = drawingScopeReads;
    observations.duplicateRefused = duplicateRefused;
    return observations;
  });
  console.log(JSON.stringify({ browser: browser.version(), ...report }, null, 2));
} finally {
  await browser.close();
}
