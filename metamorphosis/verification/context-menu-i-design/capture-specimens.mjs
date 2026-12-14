/** Translate the design-local Semantex catalogue and capture its rendered evidence.
 * The accepted compiler, Classic assets, and browser tools are reused. It builds
 * in memory and writes only this review's preview, trace, and screenshots.
 * Glossary. [Witness](../../ontology/glossary.md#term-witness) — the recorded design observation.
 */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const runtime = path.resolve(here, '../../chrysalis-i');
const repo = path.resolve(runtime, '../..');
const require = createRequire(path.join(repo, 'package.json'));
const runtimeRequire = createRequire(path.join(runtime, 'package.json'));
const { build, transform } = runtimeRequire('esbuild');
const { transformAsync } = require('@babel/core');
const solid = require('babel-preset-solid');
const { chromium } = createRequire(path.join(repo, 'atlas-viewer/package.json'))('playwright-core');

// Validate candidate IDs and links in memory. No standing inventory is written.
const generated = JSON.parse(execFileSync('python3', ['-B', '-c', `
import json, sys, xml.etree.ElementTree as ET
from pathlib import Path
sys.path.insert(0, sys.argv[1])
from compiler import InstrumentCompiler, read_markup
here = Path(sys.argv[2])
source = here / 'ContextMenuSpecimens.stx'
compiler = InstrumentCompiler(source.name, json.loads((here / 'specimen.catalogue.json').read_text()))
meaning = ET.parse(here / 'candidate.xml').getroot()
assert meaning.get('baseline') == 'ede572fb38d17f03c10ab765df1f889ce9e0c960'
assert all(node.tag in {'assertion', 'scenario'} for node in meaning)
identities = {node.tag + ':' + node.attrib['id'] for node in meaning}
assert len(identities) == len(meaning) and not identities & compiler.references
for node in meaning:
    fields = ('concerns', 'bearer') if node.tag == 'assertion' else ('exercises',)
    for field in fields:
        prefix = 'concept:' if node.tag == 'assertion' else 'assertion:'
        assert all(ref.startswith(prefix) and ref in (compiler.references | identities) for ref in node.attrib[field].split())
    if node.tag == 'scenario':
        assert node.attrib['boundary'] in {'authority', 'identity', 'lifetime', 'coherence', 'persistence'}
compiler.references |= identities
compiler.scenarios.extend(meaning.findall('scenario'))
view, trace = compiler.compile(read_markup(source.name, source.read_text()))
print(json.dumps({'tsx': view, 'trace': trace}))
`, path.join(runtime, 'experiments/semantex-i'), here], { encoding: 'utf8' }));

const entry = generated.tsx + `
import { render } from 'solid-js/web';
import { classicInterface } from '../../chrysalis-i/extensions/typography/classic.mts';
for (const [name, value] of Object.entries(classicInterface.asset.colors)) {
  document.documentElement.style.setProperty('--' + name, value);
}
render(() => <ContextMenuSpecimens controller={{}}/>, document.body);
`;

/** Translate one design component with the same Solid DOM target as stock. */
async function compileSpecimen(source, filename) {
  const typed = await transform(source, { loader: 'tsx', jsx: 'preserve', target: 'esnext' });
  const rendered = await transformAsync(typed.code, {
    filename, configFile: false, babelrc: false, presets: [[solid, { generate: 'dom' }]],
  });
  if (!rendered?.code) throw Error('Missing Solid design output: ' + filename);
  return rendered.code;
}

const runtimeBundle = await build({
  stdin: { contents: await compileSpecimen(entry, 'ContextMenuSpecimens.tsx'), resolveDir: here },
  bundle: true, write: false, platform: 'browser', conditions: ['browser'],
  nodePaths: [path.join(runtime, 'node_modules')],
  plugins: [{
    name: 'context-menu-specimen-view',
    setup(builder) {
      builder.onLoad({ filter: /specimen-views\.tsx$/ }, async ({ path: filename }) => ({
        contents: await compileSpecimen(await readFile(filename, 'utf8'), filename),
        loader: 'js', resolveDir: path.dirname(filename),
      }));
    },
  }],
});

const css = await readFile(path.join(here, 'specimen.css'), 'utf8');
const licence = await readFile(path.resolve(path.dirname(runtimeRequire.resolve('lucide')), '../../LICENSE'), 'utf8');
const heading = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Context Menu I · Design specimens</title><style>' + css + '</style>';
/** Capture the whole laid-out sheet at one width. A tall viewport avoids tiled
 * Chrome captures after resizing. The specimen has no height-dependent rules. */
async function captureLaidOutSheet(page, filename) {
  const contentHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: page.viewportSize().width, height: contentHeight });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.screenshot({ path: path.join(here, filename), animations: 'disabled' });
  return contentHeight;
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });
  await page.setContent(heading);
  const script = await page.addScriptTag({ content: runtimeBundle.outputFiles[0].text });
  await page.getByRole('heading', { name: 'Context Menu I' }).waitFor();
  const segmentCount = await page.locator('[data-segment="text-formatting"]').count();
  if (segmentCount !== 2) throw Error('Expected two independent views of the formatting segment');
  const segmentLabels = await page.locator('[data-segment="text-formatting"]').evaluateAll(segments =>
    segments.map(segment => [...segment.querySelectorAll('button')].map(button => button.getAttribute('aria-label'))));
  if (JSON.stringify(segmentLabels[0]) !== JSON.stringify(segmentLabels[1]))
    throw Error('The same segment must reproduce its control names in both views');
  await script.evaluate(node => node.remove());
  await page.locator('input').evaluateAll(fields => {
    // Solid sets the value property. Preserve those draft examples in static HTML.
    for (const field of fields) field.defaultValue = field.value;
  });
  const preview = '<!doctype html>\n<!-- Generated design specimen. Lucide icons.\n' + licence + '-->\n' +
    (await page.content()).replace(/^<!DOCTYPE html>/i, '').replace('<html ', '<html lang="en" ').replace('<html>', '<html lang="en">');
  const previewPath = path.join(here, 'preview.html');
  await writeFile(previewPath, preview);
  const desktopHeight = await captureLaidOutSheet(page, 'desktop.png');
  const narrow = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await narrow.goto(pathToFileURL(previewPath).href);
  if (await narrow.getByLabel('Filename').inputValue() !== 'Florence correspondence.ink')
    throw Error('Static preview lost the filename draft');
  if (await narrow.getByLabel('Columns', { exact: true }).inputValue() !== '3')
    throw Error('Static preview lost the grid dimensions');
  const fits = await narrow.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  if (!fits) throw Error('Constrained specimen overflows the viewport');
  const visibleSurfaces = await narrow.getByRole('region', { name: 'Document actions' }).locator('.surface:visible').count();
  if (visibleSurfaces !== 1) throw Error('Show the nested page by itself on a constrained viewport');
  const narrowHeight = await captureLaidOutSheet(narrow, 'constrained.png');
  const reported = { ...generated.trace, browser: browser.version(), viewports: [[1440, 940], [390, 844]],
    captures: [[1440, desktopHeight], [390, narrowHeight]] };
  await writeFile(path.join(here, 'specimen.trace.json'), JSON.stringify(reported, null, 2) + '\n');
  console.log(JSON.stringify({ browser: reported.browser, size: reported.sites.length, cases: await page.locator('.design-case').count(), duplicateSegmentViews: segmentCount, fits }));
} finally {
  await browser.close();
}
