import { afterEach, expect, it, vi } from 'vitest';
import { render } from 'solid-js/web';
import { ReactiveEditor } from '../../reactive-editor/editor';
import { registerCoreViews } from '../../rendering/register-core-views';
import { ReactiveTreeView } from '../../rendering/reactive-tree-view';
import { captureNative, decodeNative, nativeText } from '../../persistence/native-resource';
import { resourceToRepository } from '../../history/durable-core';
import { encodeDocument } from '../../block-tree/codecs';
import { noteActions } from './presentation';
import { packageFragment } from '../../interchange/package/native';
import { materializeFragment } from '../../interchange/materialize';
import { exportFragment } from '../../interchange/export-plan';
import { publicProjection } from '../../publication/projection';
import { scopeNodes, resolveSearchScope } from '../../runtime/text-search';
import { revealMatch } from '../../runtime/reveal-match';
import { workingState } from './working-state';
import { edges, edgeTitles, spaceSlot } from './model';

const disposers: (() => void)[] = [];
afterEach(() => { while (disposers.length) disposers.pop()!(); document.body.replaceChildren(); });
function setup(compact: boolean) {
  const editor = new ReactiveEditor({id: 'doc', type: 'document-block', children: [{id: 'page', type: 'page-block', children: [
    {id: 'p', type: 'standoff-editor-block', text: 'a😀bc'},
    {id: 'other', type: 'standoff-editor-block', text: 'Other'},
  ]}]}, { features: { compactCanonicalText: compact, liminalSpaces: true } });
  registerCoreViews(editor);
  const projection = editor.createView('liminal-test');
  const root = document.body.appendChild(document.createElement('div'));
  const dispose = render(() => <ReactiveTreeView editor={editor} projection={projection}/>, root);
  disposers.push(() => { dispose(); editor.dispose(); });
  const node = (id: string) => Object.values(projection.state.nodes).find(n => n.payload.id === id)!;
  return {editor, root, projection, node};
}
it.each([false, true])('creates an anchored page note atomically, navigates, edits and reopens it (compact=%s)', async compact => {
  const { editor, root, node } = setup(compact);
  const source = node('p'), page = node('page'), principal = editor.mounts.get(source.key)!.root;
  const snapshots = vi.spyOn(editor.repository, 'snapshot');
  const captured = noteActions(editor, source.key, { anchor: 3, head: 1 });
  captured[0].children.find(x => x.label === 'Footnotes')!.run();
  await Promise.resolve();
  expect(editor.mounts.get(source.key)?.root).toBe(principal);
  expect(source.payload.standoffProperties).toMatchObject([{start:1,end:2,type:'liminal/note-anchor'}]);
  const note = root.querySelector<HTMLElement>('[data-liminal-note]')!;
  const paragraph = note.querySelector<HTMLElement>('[data-block-type="standoff-editor-block"]')!;
  const textKey = paragraph.dataset.runtimeKey!;
  expect(editor.focus.state.focusedKey).toBe(textKey);
  editor.commands.replaceInlineRange(textKey, 0, 0, 'Letter');
  const fold = root.querySelector<HTMLButtonElement>('[aria-label="Collapse Footnotes"]')!;
  fold.click();
  expect(root.querySelector('.liminal-south')).toBeNull();
  root.querySelector<HTMLButtonElement>('.liminal-marker')!.click();
  await Promise.resolve();
  expect(root.querySelector('.liminal-south')!.textContent).toContain('Letter');
  root.querySelector<HTMLButtonElement>('.liminal-item header button')!.click();
  await new Promise(r => setTimeout(r, 10));
  expect(editor.focus.state.focusedKey).toBe(source.key);
  expect(editor.decorations.nodes[source.key]?.[0].range).toMatchObject({start:1,end:3});
  editor.commands.replaceInlineRange(source.key, 0, 0, 'x');
  expect((editor.repository.readState().contents[source.contentKey].payload.standoffProperties as any[])[0].start).toBe(2);
  editor.repository.undo();
  const saved = nativeText(captureNative(editor.repository.readState(), 'doc'));
  const restored = encodeDocument(resourceToRepository(decodeNative(new TextEncoder().encode(saved))));
  expect((restored.children![0].relation![spaceSlot('south')] as any).children[0].children[0].text).toBe('Letter');
  editor.repository.undo(); editor.repository.undo();
  expect(page.ownedRelations[spaceSlot('south')]).toBeUndefined();
  expect(source.payload.standoffProperties ?? []).toHaveLength(0);
  editor.repository.redo();
  expect(page.ownedRelations[spaceSlot('south')]).toBeTruthy();
  expect(snapshots).not.toHaveBeenCalled();
});
it('opens four independent empty surfaces with zero commits and preserves the principal mount', () => {
  const {editor, root, node} = setup(false);
  const mount = editor.mounts.get(node('p').key);
  const revision = editor.repository.state.revision;
  for (const edge of edges) Array.from(root.querySelectorAll<HTMLButtonElement>('details button')).find(b => b.textContent === edgeTitles[edge])!.click();
  expect(root.querySelectorAll('.liminal-panel')).toHaveLength(4);
  expect(editor.repository.state.revision).toBe(revision);
  expect(editor.mounts.get(node('p').key)).toBe(mount);
});

it('renumbers by passage order, moves the same note and restores its placement on undo', async () => {
  const {editor, root, node} = setup(true);
  const source = node('p');
  const create = (at: number) => noteActions(editor, source.key, {anchor:at, head:at})[1].children[3].run();
  create(3); create(0); await Promise.resolve();
  const saved = (source.payload.standoffProperties as any[]).map(p => ({...p}));
  expect(saved).toMatchObject([{start:3,end:3,isZeroWidth:true},{start:0,end:0,isZeroWidth:true}]);
  const row = root.querySelector<HTMLElement>('[data-liminal-note="' + saved[0].value + '"]')!;
  expect(row.querySelector('header span')!.textContent).toBe('Note 2');
  const initial = node(saved[0].value);
  const move = row.querySelector('select')!;
  move.value = 'east'; move.dispatchEvent(new Event('change', {bubbles:true}));
  await Promise.resolve();
  const moved = root.querySelector<HTMLElement>('.liminal-east [data-liminal-note]')!;
  expect(moved.dataset.liminalNote).toBe(saved[0].value);
  expect(node(saved[0].value).placementKey).toBe(initial.placementKey);
  expect(source.payload.standoffProperties).toEqual(saved);
  const layout = root.querySelector<HTMLSelectElement>('[aria-label="Layout of Right notes"]')!;
  const paragraph = moved.querySelector<HTMLElement>('[data-block-type="standoff-editor-block"]')!;
  layout.value = 'anchored'; layout.dispatchEvent(new Event('change',{bubbles:true}));
  expect(moved.querySelector('[data-block-type="standoff-editor-block"]')).toBe(paragraph);
  editor.repository.undo();
  expect(root.querySelector('.liminal-south [data-liminal-note="' + saved[0].value + '"]')).toBeTruthy();
});

it('exposes every segment of a cross-block note and leaves its rich content after deleting both referents', async () => {
  const {editor, node, root} = setup(false);
  const a = node('p'), b = node('other');
  editor.crossText.enable(true);
  editor.crossText.set(editor.crossText.position(a.key, 2), editor.crossText.position(b.key, 3));
  noteActions(editor, a.key)[0].children[2].run(); await Promise.resolve();
  const note = root.querySelector<HTMLElement>('.liminal-east [data-liminal-note]')!;
  expect(note.querySelectorAll('header button')).toHaveLength(2);
  expect(root.querySelectorAll('.liminal-marker')).toHaveLength(2);
  expect(editor.crossText.range()).toBeUndefined();
  editor.commands.replaceInlineRange(a.key, 0, 4, '');
  editor.commands.replaceInlineRange(b.key, 0, 5, '');
  expect(note.isConnected).toBe(true);
  expect(root.querySelectorAll('.liminal-marker')).toHaveLength(0);
  expect(note.querySelector('header button')).toBeNull();
});

it('offers only the shared Document for a selection across two Pages', () => {
  const {editor, node} = setup(true);
  editor.commands.insert({id:'second-page', type:'page-block', children:[
    {id:'next-page-text', type:'standoff-editor-block', text:'Another page'},
  ]}, {kind:'at', parentKey:node('doc').key, index:1});
  const first = node('p'), last = node('next-page-text');
  editor.crossText.enable(true);
  expect(editor.crossText.selectDocument(first.key)).toBe(true);
  expect(editor.crossText.segments[last.key]).toBeDefined();
  const actions = noteActions(editor, first.key);
  expect(actions.map(action => action.label)).toEqual(['Add note to document']);
  actions[0].children[3].run();
  expect(node('doc').ownedRelations[spaceSlot('south')]).toBeDefined();
  expect(node('page').ownedRelations[spaceSlot('south')]).toBeUndefined();
});

it('does no full planning, snapshots, principal remounts or unrelated annotation reads while editing a note', async () => {
  const {editor, root, node, projection} = setup(false), source = node('p');
  const unrelated = node('other');
  const unrelatedPayload = vi.spyOn(editor.repository.readState().contents[unrelated.contentKey], 'payload', 'get');
  const rebuild = vi.spyOn(editor.repository as any, 'rebuildReferences');
  const snapshot = vi.spyOn(editor.repository, 'snapshot'), build = vi.spyOn(projection as any, 'build');
  noteActions(editor, source.key, {anchor:0, head:1})[0].children[3].run(); await Promise.resolve();
  const reads = vi.spyOn(editor.repository, 'residentAnnotations');
  const note = root.querySelector<HTMLElement>('.liminal-body [data-block-type="standoff-editor-block"]')!;
  editor.commands.replaceInlineRange(note.dataset.runtimeKey!, 0, 0, 'x');
  editor.repository.undo();
  expect(reads.mock.calls.filter(([key]) => key === unrelated.contentKey)).toHaveLength(0);
  editor.repository.undo(); editor.repository.redo();
  expect(snapshot).not.toHaveBeenCalled(); expect(rebuild).not.toHaveBeenCalled(); expect(build).not.toHaveBeenCalled();
  expect(unrelatedPayload).not.toHaveBeenCalled(); unrelatedPayload.mockRestore();
});

it('reopens a folded Find result, exports a renamed appendix and remaps copied note targets', async () => {
  const {editor, node, root} = setup(false);
  const source = node('p');
  noteActions(editor, source.key, {anchor: 1, head: 4})[1].children[3].run();
  await Promise.resolve();
  const panel = root.querySelector<HTMLElement>('.liminal-south')!;
  const para = panel.querySelector<HTMLElement>('[data-block-type="standoff-editor-block"]')!.dataset.runtimeKey!;
  editor.commands.replaceInlineRange(para, 0, 0, 'Supplementary evidence');
  const field = panel.querySelector('header input') as HTMLInputElement;
  field.value = 'Evidence & sources'; field.dispatchEvent(new Event('change', {bubbles:true}));
  panel.querySelector<HTMLButtonElement>('[aria-label="Collapse Evidence & sources"]')!.click();
  expect(panel.isConnected).toBe(false);
  const scope = resolveSearchScope(editor, source.key, 'document');
  const result = scopeNodes(editor, scope).found.find(r => r.node.key === para)!;
  expect(scopeNodes(editor, {...scope, region:'main'}).found.some(r => r.node.key === para)).toBe(false);
  expect(await revealMatch(editor, {path:result.path, ranges:[{nodeKey:para,start:0,coordinate:'cell'}]} as any)).toBe(true);
  const snapshot = captureNative(editor.repository.readState(), 'doc'), fragment = packageFragment(snapshot, 'vault');
  for (const format of ['html','markdown','text'] as const) {
    const {text} = exportFragment(fragment, format);
    expect(text).toContain('Supplementary evidence');
    expect(text).toContain(format === 'html' ? 'Evidence &amp; sources' : format === 'markdown' ? 'Evidence \\& sources' : 'Evidence & sources');
  }
  const copy = materializeFragment(fragment);
  const copied = Object.values(copy.state.contents);
  const note = copied.find(c => (c.payload.metadata as any)?.liminalNote)!;
  const anchor = copied.flatMap(c => c.payload.standoffProperties as any[] ?? []).find(p => p.type === 'liminal/note-anchor');
  expect(anchor.value).toBe(note.payload.id);
  expect(anchor.value).not.toBe((source.payload.standoffProperties as any[])[0].value);
  const bytes = new TextEncoder().encode(nativeText(snapshot));
  const profile = {title:'Essay',route:'index.html',images:false,outboundLinks:false,includeMargins:true};
  expect(publicProjection(bytes, {...profile,includeNoteSpaces:true}, 'vault').html).toContain('Supplementary evidence');
  const excluded = publicProjection(bytes, profile, 'vault');
  expect(excluded.html).not.toContain('Supplementary evidence');
  expect(excluded.diagnostics.join(' ')).toContain('Note spaces');
  const disabled = new ReactiveEditor(encodeDocument(resourceToRepository(decodeNative(bytes))), {features:{liminalSpaces:false}});
  registerCoreViews(disabled);
  const view = disabled.createView(), host = document.body.appendChild(document.createElement('div'));
  const dispose = render(() => <ReactiveTreeView editor={disabled} projection={view}/>, host);
  disposers.push(() => {dispose(); disabled.dispose();});
  expect(host.querySelector('.liminal-controls')).toBeNull();
  expect(host.textContent).toContain('Supplementary evidence');
  expect(disabled.encodeDocument().relation?.[spaceSlot('south')]).toMatchObject({metadata:{title:'Evidence & sources'}});
});

it('restores independent dimensions, fold and scroll state across native document sessions', () => {
  const {projection, node} = setup(false), key = node('page').key;
  const state = workingState(projection, key, 'persistence-test');
  state.initial.east = {open:true,extent:345,scroll:72,anchored:true,focus:'transient-occurrence'};
  state.save(state.initial);
  try {
    const fresh = setup(false);
    expect(workingState(fresh.projection, fresh.node('page').key, 'persistence-test').initial.east)
      .toEqual({open:true,extent:345,scroll:72,anchored:true});
  } finally { localStorage.removeItem('mutable.liminal.v1.' + JSON.stringify(['persistence-test','page'])); }
});
