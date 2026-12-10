/** Exercise actual keyboard focus across independently installed applications using
 * the public browser shell. The driver observes DOM focus and host snapshots separately.
 *
 * Glossary
 * [Window](../../../ontology/glossary.md#term-window-pane) — optional frame around an application's native input.
 * [Scope](../../../ontology/glossary.md#term-input-scope) — owner of a translated keyboard action.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const packageRoot = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(
  new URL('../../../../atlas-viewer/package.json', import.meta.url),
)('playwright-core');
const { outputFiles } = await build({
  absWorkingDir: packageRoot,
  bundle: true,
  write: false,
  format: 'esm',
  stdin: {
    sourcefile: 'independent-focus.mjs',
    resolveDir: packageRoot,
    contents: `
    import {startDesktop} from '@metamorphosis/chrysalis-i1/desktop/browser';
    import {inputGateway} from '@metamorphosis/chrysalis-i1/application';
    const windows=new Map(),contexts=new Map(),receivers=[];
    const role='review/physical-source';
    function application(key,publishes,x){
      return {key,title:key,start(ctx){
        const win=ctx.window({x,y:20,width:265,height:180,z:0});
        const input=document.createElement('input');input.setAttribute('aria-label',key);
        win.body.append(input);windows.set(key,win);contexts.set(key,ctx);
        if(key==='writing'){
          const component=inputGateway();
          component.bind('Mod+j',()=>{receivers.push('component');return 'consume';});
          input.addEventListener('keydown',event=>{
            if((event.metaKey||event.ctrlKey)&&event.key==='j'&&component.route({gesture:'Mod+j'},'primary')==='consume')event.preventDefault();
          });
          const footnote=document.createElement('input');footnote.setAttribute('aria-label','Footnote');
          win.body.append(footnote);
          ctx.bind({key:'review/shelf-advance',gesture:'Mod+j',run:()=>receivers.push('application')});
        }
        if(publishes)ctx.publish(new Map([[role,key]]));
        return {};
      }};
    }
    const {host}=await startDesktop({definitions:[
      application('writing',true,5),application('reading',true,320),application('index',false,650)
    ]});
    for(const key of ['writing','reading','index'])await host.launch(key,{id:key});
    window.focusReview={host,contexts,windows,role,receivers};
  `,
  },
});
const html = await readFile(new URL('../../mutable/index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../../mutable/style.css', import.meta.url), 'utf8');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 820 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('http://localhost:32451/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    const asset = {
      '/': ['text/html', html],
      '/app.js': ['text/javascript', outputFiles[0].text],
      '/style.css': ['text/css', css],
    }[path];
    return route.fulfill(
      asset ? { contentType: asset[0], body: asset[1] } : { status: 404, body: '' },
    );
  });
  await page.goto('http://localhost:32451/');
  await page.waitForFunction(() => !!window.focusReview);
  /** Compare the browser's focused pane with the independently saved logical IDs.
   * Asking the host for physical focus may restore an inner control or focus the frame. */
  async function observeFocus() {
    return page.evaluate(() => {
      const active = document.activeElement?.closest('.pane');
      const { focused, sourceId } = window.focusReview.host.snapshot();
      return {
        physical: active?.querySelector('input')?.getAttribute('aria-label'),
        focused,
        sourceId,
      };
    });
  }
  await page.getByRole('textbox', { name: 'writing' }).click();
  assert.deepEqual(await observeFocus(), {
    physical: 'writing',
    focused: 'writing',
    sourceId: 'writing',
  });
  await page.evaluate(() => window.focusReview.host.focus('reading'));
  const explicit = await observeFocus();
  await page.getByRole('textbox', { name: 'index' }).click();
  await page.keyboard.type('shelf');
  await page.evaluate(async () => {
    const { contexts, role } = window.focusReview;
    await Promise.resolve();
    contexts.get('writing').publish(new Map([[role, 'late writing metadata']]));
  });
  const background = await observeFocus();
  assert.equal(await page.getByRole('textbox', { name: 'index' }).inputValue(), 'shelf');
  // Stacking, activation, source selection and physical focus are four independent
  // requests. The historical control predates these three explicit authority APIs.
  let transitions;
  if (await page.evaluate(() => typeof window.focusReview.host.raise === 'function')) {
    await page.evaluate(() => window.focusReview.host.raise('writing'));
    const raised = await observeFocus();
    await page.evaluate(() => window.focusReview.host.activate('writing'));
    const activated = await observeFocus();
    await page.evaluate(() => window.focusReview.host.selectContext('reading'));
    const selected = await observeFocus();
    await page.keyboard.type('!');
    assert.equal(await page.getByRole('textbox', { name: 'index' }).inputValue(), 'shelf!');
    transitions = { raised, activated, selected };
    assert.deepEqual(raised, { physical: 'index', focused: 'index', sourceId: 'reading' });
    assert.deepEqual(activated, { physical: 'index', focused: 'index', sourceId: 'writing' });
    assert.deepEqual(selected, { physical: 'index', focused: 'index', sourceId: 'reading' });
  }
  await page.getByRole('textbox', { name: 'writing', exact: true }).click();
  await page.keyboard.press('Control+j');
  let withinWindow;
  if (await page.evaluate(() => typeof window.focusReview.host.selectContext === 'function')) {
    await page.evaluate(() => window.focusReview.host.selectContext('reading'));
  }
  await page.keyboard.press('Tab');
  assert.equal(
    await page.evaluate(() => document.activeElement?.getAttribute('aria-label')),
    'Footnote',
  );
  const movedByKeyboard = await observeFocus();
  await page.keyboard.press('Control+j');
  await page.getByRole('textbox', { name: 'writing', exact: true }).click();
  const movedByPointer = await observeFocus();
  const receivers = await page.evaluate(() => window.focusReview.receivers);
  if (transitions) withinWindow = { movedByKeyboard, movedByPointer };
  const expected = {
    explicit: { physical: 'reading', focused: 'reading', sourceId: 'reading' },
    background: { physical: 'index', focused: 'index', sourceId: 'reading' },
  };
  const observed = { explicit, background };
  console.log(
    JSON.stringify(
      {
        browser: browser.version(),
        expected,
        observed,
        transitions,
        withinWindow,
        receivers,
        errors,
      },
      null,
      2,
    ),
  );
  assert.deepEqual(observed, expected);
  assert.deepEqual(receivers, ['component', 'application']);
  if (withinWindow) {
    assert.equal(withinWindow.movedByKeyboard.sourceId, 'reading');
    assert.equal(withinWindow.movedByPointer.sourceId, 'reading');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
