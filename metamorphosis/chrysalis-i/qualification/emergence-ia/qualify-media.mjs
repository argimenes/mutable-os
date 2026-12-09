/** Convert immutable scholarly witnesses through the trusted Cabinet host and exercise
 * their saved native copies through the browser's standard document and view registries.
 * The browser receives a storage capability for one disposable binding.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — directory owning the adopted copy.
 * [Segment](../../../ontology/glossary.md#term-segment) — identified, Block-local scalar extent.
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createCabinetHost } from '@metamorphosis/chrysalis-i1/cabinet';
import { localFolder } from '@metamorphosis/chrysalis-i1/folder';
const pkg = fileURLToPath(new URL('../../', import.meta.url)),
  repo = path.resolve(pkg, '../..');
const output = process.argv[2] ?? path.join(repo, 'metamorphosis/verification/emergence-ia/specimens');
const { chromium } = createRequire(path.join(repo, 'atlas-viewer/package.json'))('playwright-core');
const sources = {
  michelangelo: 'michelangelo-letters/1524-01-[dede44d6].ink',
  landucci: 'luca-landucci_diary/1515-11-30-[6b33649b].ink',
};
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
/** Compare the source's explicit placements, text, authored field presence and ranked
 * headers against the cold wire image independently of converter implementation. */
function compareSourceToNative(original, native) {
  const gate = original.document,
    root = gate.blocks.find((b) => b.id === original.resourceId);
  assert.equal(native.owner, original.resourceId);
  assert.equal(native.root, root.id);
  const nativeRoot = native.blocks.find((b) => b.id === native.root);
  assert.equal(nativeRoot.data.legacyRootType, root.type);
  assert.equal(nativeRoot.data.legacyRootPlacement, gate.root.placementId);
  assert.equal(nativeRoot.data.title, root.properties.title);
  assert.deepEqual(
    native.relations.map((e) => [e.id, e.order, e.subject, e.object.owner, e.object.id]),
    root.children.map((e, i) => [e.placementId, i, root.id, original.resourceId, e.target.blockId]),
  );
  assert.deepEqual(native.blocks.map((b) => b.id).sort(), gate.blocks.map((b) => b.id).sort());
  const headers = new Map(native.standoff.map((mark) => [mark.id, mark]));
  let scalars = 0,
    points = 0,
    ranges = 0,
    precedence = 0;
  for (const block of gate.blocks.filter((b) => b !== root)) {
    const text = block.inline.map((a) => a.text).join('');
    assert.equal(native.blocks.find((b) => b.id === block.id).data.text, text);
    scalars += [...text].length;
    for (const mark of block.properties.standoffProperties ?? []) {
      const h = headers.get(mark.id),
        { id, type, start, end, value, ...authored } = mark;
      assert.equal(h.order, precedence++);
      assert.equal(h.owner.block, block.id);
      assert.equal(h.meta.legacyType, type);
      assert.deepEqual(h.meta.authored, authored);
      assert.equal(h.meta.valuePresent, Object.hasOwn(mark, 'value'));
      assert.deepEqual(h.value, value ?? null);
      const [seg] = h.segments;
      assert.equal(seg.block, block.id);
      assert.equal(seg.id, 'segment/' + id);
      if (mark.isZeroWidth) {
        points++;
        assert.equal(seg.anchor.at, start);
        assert.equal(seg.anchor.kind, 'point');
      } else {
        ranges++;
        assert.deepEqual(seg.anchor, { kind: 'range', start, end: end + 1 });
      }
    }
  }
  assert.equal(headers.size, points + ranges);
  return { textScalars: scalars, orderedChildren: root.children.length, points, ranges };
}
const browserCode = await build({
  stdin: {
    resolveDir: pkg,
    contents: `
import {createRegistry} from '@metamorphosis/chrysalis-i1';
import {createResolver,commandRegistry,installCommands,commandKey} from '@metamorphosis/chrysalis-i1/application';
import {createViews} from '@metamorphosis/chrysalis-i1/html';
import {installFoundation} from '@metamorphosis/chrysalis-i1/foundation';
import {installFoundationViews} from '@metamorphosis/chrysalis-i1/foundation/html';
import {installLegacyMediaProviders,installLegacyMediaViews} from '@metamorphosis/chrysalis-i1/media/providers';
const registry=createRegistry(),commands=commandRegistry(),views=createViews();
installFoundation(registry);installCommands(commands);installLegacyMediaProviders(registry);
installFoundationViews(views,registry,{showOwnerStatus:false});installLegacyMediaViews(views);
const resolver=createResolver({registry,commands,storage:{read:window.readWitness,replace:window.saveWitness}});
window.showWitness=async id=>{
  const lease=await resolver.open('review.ink'),ref={owner:lease.owner,id},editor=lease.editor(ref);
  const release=views.mount(lease,lease.root,document.querySelector('main'));
  window.witnessText=()=>editor.read();
  window.historyAction=kind=>{lease.dispatch(ref,commandKey(kind),{},{epoch:lease.epoch,revision:lease.revision});};
  window.saveAndClose=async()=>{await lease.save();release();lease.close();};
};
`,
  },
  write: false,
  bundle: true,
  platform: 'browser',
  format: 'iife',
  logLevel: 'silent',
});
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'emergence-witness-'));
try {
  for (const [name, relative] of Object.entries(sources)) {
    const dest = path.join(output, name);
    await fs.mkdir(dest, { recursive: true });
    const source = path.join(repo, 'vaults/imported/documents', relative),
      bytes = await fs.readFile(source);
    const original = JSON.parse(bytes),
      host = createCabinetHost(),
      root = await host.create(path.join(scratch, name));
    const grant = await host.selectFile(source),
      media = await host.openMedia(grant);
    assert.equal(media.kind, 'external');
    const adopted = await host.adopt(media, 'review.ink');
    adopted.close();
    media.resource.close();
    grant.release();
    host.close();
    const filename = path.join(root, 'review.ink'),
      converted = await fs.readFile(filename),
      native = JSON.parse(converted);
    const fidelity = compareSourceToNative(original, native);
    await fs.writeFile(path.join(dest, 'source.ink'), bytes);
    await fs.writeFile(path.join(dest, 'converted.ink'), converted);
    const disk = await localFolder(root),
      first = native.relations[0].object.id,
      oldText = native.blocks.find((b) => b.id === first).data.text;
    /** Each browser page reopens the one selected file with a fresh resolver and occurrence. */
    async function mountReviewPage() {
      const page = await browser.newPage({ viewport: { width: 1080, height: 820 } });
      await page.exposeFunction('readWitness', (key) => {
        assert.equal(key, 'review.ink');
        return disk.read(key);
      });
      await page.exposeFunction('saveWitness', (key, token, data) => {
        assert.equal(key, 'review.ink');
        return disk.replace(key, token, data);
      });
      await page.route('https://witness.invalid/', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<main></main>' }),
      );
      await page.goto('https://witness.invalid/');
      await page.setContent(
        '<main></main><style>body{max-width:850px;margin:28px auto;color:#182621;font:18px/1.5 Georgia,serif}.tools,aside,output{display:none}.flow{white-space:pre-wrap;min-height:1em;margin:.45em 0}</style>',
      );
      await page.addScriptTag({ content: browserCode.outputFiles[0].text });
      await page.evaluate((id) => window.showWitness(id), first);
      return page;
    }
    const page = await mountReviewPage();
    const flow = page.locator('.flow').first();
    assert.equal(await page.locator('.flow').count(), fidelity.orderedChildren);
    assert.equal(await flow.textContent(), oldText);
    await page.screenshot({ path: path.join(dest, 'chrysalis.png') });
    await flow.evaluate((el) => {
      el.focus();
      const r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(true);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.insertText('𝄞');
    assert.equal(await page.evaluate(() => window.witnessText()), '𝄞' + oldText);
    await page.evaluate(() => window.historyAction('undo'));
    assert.equal(await page.evaluate(() => window.witnessText()), oldText);
    await page.evaluate(() => window.historyAction('redo'));
    await page.evaluate(() => window.saveAndClose());
    await page.close();
    const reopened = await mountReviewPage();
    assert.equal(await reopened.evaluate(() => window.witnessText()), '𝄞' + oldText);
    await reopened.close();
    const edited = await fs.readFile(filename),
      after = JSON.parse(edited);
    for (const b of native.blocks) {
      const now = after.blocks.find((x) => x.id === b.id);
      assert.deepEqual(now.data, b.id === first ? { ...b.data, text: '𝄞' + oldText } : b.data);
    }
    assert.deepEqual(after.relations, native.relations);
    for (const h of native.standoff) {
      const expected = structuredClone(h),
        s = expected.segments[0];
      if (s.block === first) {
        const a = s.anchor;
        if (a.kind === 'range') {
          a.start++;
          a.end++;
        } else if (a.at > 0 || a.affinity === 'after') a.at++;
      }
      assert.deepEqual(
        after.standoff.find((m) => m.id === h.id),
        expected,
      );
    }
    await fs.writeFile(path.join(dest, 'edited.ink'), edited);
    assert.deepEqual(await fs.readFile(source), bytes);
    await fs.writeFile(
      path.join(dest, 'report.json'),
      JSON.stringify(
        {
          source: 'vaults/imported/documents/' + relative,
          sourceSha256: digest(bytes),
          convertedSha256: digest(converted),
          editedSha256: digest(edited),
          fidelity,
          conversion: media.report,
          workflow: {
            chrome: browser.version(),
            editedBlock: first,
            action:
              'Insert supplementary scalar U+1D11E at gap zero; undo, redo, manual Save, close and reopen in a fresh page',
            verifiedEveryEditedHeader: true,
            sourceUnmodified: true,
          },
          assets:
            'No file dependencies on these two witnesses. Semantic target IDs preserved without knowledge lookup.',
          visual:
            'Native text and registered italic/bold runs. Semantic badges, scholarly markers and original Flint layout remain unrendered.',
        },
        null,
        2,
      ) + '\n',
    );
    console.log(name, fidelity);
  }
} finally {
  await browser.close();
  await fs.rm(scratch, { recursive: true, force: true });
}
