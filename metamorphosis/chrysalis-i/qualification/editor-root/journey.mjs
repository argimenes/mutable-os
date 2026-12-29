/** Focused independent Text browser witness.
 * Glossary. [Gap](../../../ontology/glossary.md#term-text-gap) counts scalars in
 * one Text. The supplied DOM selector takes UTF-16 gaps. */
import assert from 'node:assert/strict';

/** Exercise native ports while the ordinary Flint page remains open. */
export async function inspectIndependentEditors(page, url, select) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const read = () => page.evaluate(() => window.inspectNativeTexts());
  const first = page.locator('#first'),
    second = page.locator('#second');
  const field = first.locator('.flow');
  const click = (label) => first.getByRole('button', { name: label, exact: true }).click();
  try {
    await page.goto(url + '?observe');
    await field.waitFor();
    const [initial, peer] = await read();
    assert.equal(initial.address.owner, null);
    assert.equal(peer.address.owner, null);
    assert.notEqual(initial.address.id, peer.address.id);
    assert.equal(await page.locator('textarea').count(), 0);
    assert.equal(await field.evaluate((n) => getComputedStyle(n).color), 'rgb(38, 62, 54)');
    await select(field, 0, initial.value.length);
    const wording = '  André 🙂 Ω  ';
    await page.keyboard.insertText(wording);
    assert.equal((await read())[0].value, wording);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Backspace');
    assert.equal((await read())[0].value, wording.slice(0, -1));
    await page.keyboard.press('ControlOrMeta+z');
    assert.equal((await read())[0].value, wording);
    await select(field, 10, 8);
    await page.keyboard.insertText('界');
    assert.equal((await read())[0].value, '  André 界 Ω  ');
    await click('Undo');
    assert.equal((await read())[0].value, wording);
    await click('Redo');
    assert.equal((await read())[0].value, '  André 界 Ω  ');
    await click('Undo');
    console.log('PASS native null-owner Texts, descriptor, Unicode selection, delete, insert and history');
    await select(field, 8, 10);
    await click('Mark Bold');
    const [marked] = await read();
    assert.equal(marked.marks[0].document, null);
    assert.equal(marked.marks[0].owner.kind, 'block');
    const anchor = marked.marks[0].segments[0].anchor;
    assert.deepEqual(anchor, { kind: 'range', start: 8, end: 9 });
    await first.locator('li').filter({ hasText: 'Bold' }).waitFor();
    await page.waitForFunction(() =>
      [...document.querySelectorAll('#first .flow *')].some(
        (el) => el.textContent === '🙂' && Number(getComputedStyle(el).fontWeight) >= 600,
      ),
    );
    assert.deepEqual((await read())[1], peer);
    const other = second.locator('.flow');
    await select(other, 0);
    await page.keyboard.insertText('Other ');
    assert.deepEqual((await read())[0], marked);
    await second.getByRole('button', { name: 'Undo', exact: true }).click();
    assert.equal((await read())[1].value, peer.value);
    console.log('PASS native Block-owned bold range, measured run style and isolated second history');
    await select(field, wording.length);
    await field.evaluate((n) => {
      n.dispatchEvent(new CompositionEvent('compositionstart', { data: '' }));
      n.dispatchEvent(new CompositionEvent('compositionend', { data: '語' }));
    });
    const [composed] = await read();
    assert.equal(composed.value, wording + '語');
    const detached = await field.elementHandle();
    await click('Close view');
    assert.equal(await field.count(), 0);
    await detached.evaluate((n) => {
      n.dispatchEvent(
        new InputEvent('beforeinput', { inputType: 'insertText', data: 'leak', cancelable: true }),
      );
      n.dispatchEvent(new CompositionEvent('compositionend', { data: 'leak' }));
    });
    await click('Reopen');
    assert.deepEqual((await read())[0], composed);
    assert.ok(await field.evaluate((n) => n === document.activeElement));
    await click('Undo');
    assert.equal((await read())[0].value, wording);
    await click('Redo');
    assert.equal((await read())[0].value, composed.value);
    await click('Read only');
    assert.equal(await field.getAttribute('contenteditable'), 'false');
    assert.equal(await first.locator('article button').count(), 0);
    const before = await read();
    await field.focus();
    await page.keyboard.type('ignored');
    assert.deepEqual(await read(), before);
    await click('Edit');
    page.once('dialog', (d) => d.accept());
    await click('Dispose');
    assert.equal(await field.count(), 0);
    assert.equal((await read())[0], undefined);
    await click('New Text');
    assert.notEqual((await read())[0].address.id, initial.address.id);
    assert.equal((await read())[0].revision, 0);
    assert.deepEqual(errors, []);
    console.log(
      'PASS synthetic composition, withdrawal, retained remount, read-only, disposal and fresh individual',
    );
  } catch (error) {
    console.error(errors, await page.locator('body').innerText());
    throw error;
  }
}
