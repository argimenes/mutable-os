import { afterEach, expect, it, vi } from 'vitest';
import { render } from 'solid-js/web';
import { ReactiveEditor } from '../reactive-editor/editor';
import { ReactiveTreeView } from './reactive-tree-view';
import { registerCoreViews } from './register-core-views';
import { unwrite, detach } from '../features/ghosts/commands';
import { ghostMetadata } from '../features/ghosts/model';
import { edges } from '../features/liminal/model';
import type { ExistingBlockDto, JsonObject } from '../block-tree/types';

const cleanups: (() => void)[] = [];
afterEach(() => { cleanups.splice(0).reverse().forEach(f => f()); document.body.replaceChildren(); localStorage.clear(); });
const paragraph = (id: string, text: string) => ({ id, type: 'standoff-editor-block', text });
function fixture(tabs = false) {
  const pages = ['a','b'].map(id => ({id, type:'page-block', children:[paragraph(id + '-text', id + ' passage')],
    relation: Object.fromEntries(edges.map(edge => ['liminal:' + edge, {type:'container-block', children:[paragraph(id + edge, id + ' ' + edge)]}]))}));
  const doc: ExistingBlockDto = {id:'doc',type:'document-block',children:tabs?[{id:'tabs',type:'document-tab-row-block',children:pages.map(p=>({
    id:p.id+'-tab',type:'document-tab-block',metadata:{name:p.id,active:p.id==='a'},children:[p]}))}]:pages};
  const editor = new ReactiveEditor({type:'document-window-block',children:[doc]});
  registerCoreViews(editor);
  const projection = editor.createView('drawer-test'), host = document.body.appendChild(document.createElement('div'));
  const dispose = render(() => <ReactiveTreeView editor={editor} projection={projection}/>, host);
  cleanups.push(() => { dispose(); editor.dispose(); });
  const node = (id: string) => Object.values(projection.state.nodes).find(n => n.payload.id === id)!;
  const picker = host.querySelector<HTMLSelectElement>('select[aria-label=Drawers]')!;
  const choose = (kind: string) => { picker.value = kind; picker.dispatchEvent(new Event('change', {bubbles:true})); };
  const layer = () => host.querySelector<HTMLElement>('.page-drawer-layer');
  return {editor,host,node,picker,choose,layer};
}

it('opens one page-owned overlay at the chosen edge without a content edit or a second note mount', async () => {
  const {editor,host,node,picker,choose,layer} = fixture();
  expect([...picker.options].map(o=>o.text)).toEqual(['','Ghosts','Footnotes','Header','Left','Right']);
  expect(picker.value).toBe('');
  editor.focus.request(node('b-text').key);
  const principal = editor.mounts.get(node('b-text').key);
  const revision = editor.repository.state.revision;
  const snapshot = vi.spyOn(editor.repository,'snapshot');
  for (const edge of edges) {
    choose(edge);
    expect(layer()?.dataset.edge).toBe(edge);
    expect(layer()?.querySelector('.liminal-panel')?.textContent).toContain('b ' + edge);
    expect(layer()?.querySelector('.liminal-panel')?.textContent).not.toContain('a ' + edge);
    expect(host.querySelectorAll('.page-drawer-panel')).toHaveLength(1);
    expect(host.querySelectorAll('[data-block-id="b'+edge+'"]')).toHaveLength(1);
    expect(host.querySelector('.liminal-frame.liminal-open')).toBeNull();
    expect(editor.mounts.get(node('b-text').key)).toBe(principal);
  }
  expect(editor.repository.state.revision).toBe(revision);
  expect(snapshot).not.toHaveBeenCalled();
  choose('');
  await vi.waitFor(() => expect(layer()).toBeNull());
  choose('south'); editor.focus.request(node('a-text').key);
  expect(layer()).toBeNull();
  choose('south'); expect(layer()?.textContent).toContain('a south');
});

it('switches to the visible page tab even when its editor has not been focused', () => {
  const {editor,host,node,choose,layer,picker} = fixture(true);
  editor.focus.request(node('a-text').key); choose('west');
  const tab = [...host.querySelectorAll<HTMLButtonElement>('[role=tab]')].find(t=>t.textContent?.trim()==='b')!;
  tab.click();
  expect(picker.value).toBe('');
  choose('west'); expect(layer()?.textContent).toContain('b west');
});

it('limits Ghosts to this page, including detached and nested passages, with bounded work on typing', () => {
  const {editor,node,choose,layer} = fixture();
  const a = node('a-text'), b = node('b-text');
  const first = unwrite(editor,a.key,{anchor:2,head:4});
  const outer = unwrite(editor,a.key,{anchor:0,head:4});
  const second = unwrite(editor,b.key,{anchor:1,head:3});
  const anchor = (b.payload.standoffProperties as JsonObject[]).find(p=>p.value===second)!;
  detach(editor,b.key,String(anchor.id));
  expect(ghostMetadata(node(second).payload)?.sourcePageId).toBe('b');
  const ids = () => [...layer()!.querySelectorAll<HTMLElement>('.ghost-card')].map(el=>el.dataset.ghostId);
  editor.focus.request(a.key); choose('ghosts');
  expect(ids()).toEqual([first,outer]);
  const firstCard = layer()!.querySelector('.ghost-card');
  const snapshot = vi.spyOn(editor.repository,'snapshot');
  const read = vi.spyOn(editor.repository.readState().contents[node(second).contentKey], 'payload', 'get');
  editor.commands.replaceInlineRange(a.key,1,1,'x');
  expect(snapshot).not.toHaveBeenCalled(); expect(read).not.toHaveBeenCalled();
  expect(layer()!.querySelector('.ghost-card')).toBe(firstCard);
  read.mockRestore(); snapshot.mockRestore();
  editor.focus.request(b.key); choose('ghosts'); expect(ids()).toEqual([second]);
});

it('edits the selected page through its existing note commands and can undo the edit', async () => {
  const {editor,node,choose,layer} = fixture();
  editor.focus.request(node('b-text').key); choose('south');
  const aNotes = node('a').ownedRelations['liminal:south'];
  const bNotes = node('b').ownedRelations['liminal:south'];
  layer()!.querySelector<HTMLButtonElement>('[aria-label="Add note to Footnotes"]')!.click();
  await Promise.resolve();
  expect(editor.node(aNotes)?.children).toHaveLength(1);
  expect(editor.node(bNotes)?.children).toHaveLength(2);
  expect(layer()!.contains(editor.mounts.get(editor.focus.state.focusedKey!)!.root)).toBe(true);
  editor.repository.undo();
  expect(editor.node(bNotes)?.children).toHaveLength(1);
});
