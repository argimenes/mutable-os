import { afterEach, expect, it, vi } from 'vitest';
import { render } from 'solid-js/web';
import { ReactiveEditor } from '../../reactive-editor/editor';
import { registerCoreViews } from '../../rendering/register-core-views';
import { ReactiveTreeView } from '../../rendering/reactive-tree-view';
import { captureNative, decodeNative, nativeBytes } from '../../persistence/native-resource';
import { resourceToRepository } from '../../history/durable-core';
import { encodeDocument } from '../../block-tree/codecs';
import { collectFacts } from '../../knowledge/collect-facts';
import { ghostActions } from './presentation';
import { unwrite, ghostEntries, ghostAnchors, detach, attach, restore, deleteGhost } from './commands';
import type { ExistingBlockDto, JsonObject } from '../../block-tree/types';
import { ghostSlot } from './model';
import { packageFragment } from '../../interchange/package/native';
import { materializeFragment } from '../../interchange/materialize';
import { exportFragment } from '../../interchange/export-plan';

const dto: ExistingBlockDto = {
  type: 'document-block',
  id: 'doc',
  children: [
    {
      id: 'p',
      type: 'standoff-editor-block',
      text: 'a😀bcde',
      standoffProperties: [
        { id: 'e', type: 'codex/entity-reference', value: 'entity', start: 1, end: 2 },
        { id: 's', type: 'style/bold', start: 0, end: 1 },
      ],
    },
    { id: 'other', type: 'standoff-editor-block', text: 'other' },
  ],
};
const stops: (() => void)[] = [];
afterEach(() => {
  while (stops.length) stops.pop()!();
  document.body.replaceChildren();
});
function setup(compact: boolean, documentDto = dto, enabled = true) {
  const editor = new ReactiveEditor(documentDto, {
    features: { compactCanonicalText: compact, ghostBlocks: enabled },
  });
  registerCoreViews(editor);
  const view = editor.createView('ghost-test'),
    host = document.body.appendChild(document.createElement('div'));
  const dispose = render(() => <ReactiveTreeView editor={editor} projection={view} />, host);
  stops.push(() => {
    dispose();
    editor.dispose();
  });
  const find = (id: string) => Object.values(view.state.nodes).find((n) => n.payload.id === id)!;
  const props = (id: string) =>
    editor.repository.readState().contents[find(id).contentKey].payload.standoffProperties as JsonObject[];
  return { editor, view, host, find, props, doc: find('doc'), source: find('p') };
}

it.each([false, true])(
  'retires, annotates, nests, detaches and restores in one native Document (compact %s)',
  async (compact) => {
    const { editor, host, find, doc, source, props } = setup(compact);
    const snapshot = vi.spyOn(editor.repository, 'snapshot');
    ghostActions(editor, source.key, { anchor: 3, head: 1 })[0].run!();
    const g = ghostEntries(editor, doc)[0],
      id = String(g.payload.id);
    expect(props(id)).toMatchObject([
      { value: 'entity', start: 0, end: 1, ghostOrigin: { propertyId: 'e', clipped: false } },
      { start: 0, end: 0, ghostOrigin: { clipped: true } },
    ]);
    expect(host.querySelector('.ghost-marker')).toBeTruthy();
    expect(host.textContent).not.toContain('😀b');
    const marker = host.querySelector<HTMLButtonElement>('.ghost-marker')!;
    marker.click();
    host.querySelector<HTMLButtonElement>('.ghost-popover button')!.click();
    expect(editor.mounts.get(g.key)).toBeTruthy();
    expect(() => editor.commands.replaceInlineRange(g.key, 0, 1, 'x')).toThrow(/protected/);
    expect(() => editor.commands.editStandoffProperty(g.key, 0, props(id)[0], 'delete')).toThrow(/protected/);
    editor.rangeAnnotations.apply([editor.textRanges.snapshot(g.key, 0, 2)], 'style/italics');
    const originalAnchor = props('p').find((a) => a.type === 'text/ghost')!;
    const outerId = unwrite(editor, source.key, { anchor: 0, head: 2 });
    expect(ghostAnchors(editor, doc, id)[0].node.key).toBe(find(outerId).key);
    expect(props(outerId)).toContainEqual(expect.objectContaining({ id: originalAnchor.id, start: 1 }));
    expect((await collectFacts(editor.repository.readState(), 'doc')).mentions).toHaveLength(0);
    expect(deleteGhost(editor, find(outerId).key, () => false)).toBeUndefined();
    deleteGhost(editor, find(outerId).key, () => true);
    expect(ghostEntries(editor, doc).map((n) => n.payload.id)).toEqual([id]);
    expect(ghostAnchors(editor, doc, id)).toEqual([]);
    editor.repository.undo();
    expect(ghostAnchors(editor, doc, id)).toHaveLength(1);
    detach(editor, find(outerId).key, String(originalAnchor.id));
    attach(editor, g.key, source.key, 1);
    restore(editor, g.key, source.key, 1);
    expect(snapshot).not.toHaveBeenCalled();
    expect(editor.encodeDocument().children![0].text).toBe('d😀be');
    expect(props('p')).toContainEqual(
      expect.objectContaining({ type: 'codex/entity-reference', value: 'entity', start: 1, end: 2 }),
    );
    const bytes = nativeBytes(captureNative(editor.repository.readState(), 'doc'));
    const reloaded = setup(compact, encodeDocument(resourceToRepository(decodeNative(bytes))));
    expect(ghostEntries(reloaded.editor, reloaded.doc)).toHaveLength(2);
    expect(reloaded.props(id).at(-1)?.type).toBe('style/italics');
    editor.repository.undo();
    editor.repository.redo();
    expect(editor.encodeDocument().children![0].text).toBe('d😀be');
  },
);

it.each([false, true])(
  'keeps anchor identity through typing, split, merge and deletion with bounded work (compact %s)',
  (compact) => {
    const { editor, view, source, doc, props } = setup(compact);
    const id = unwrite(editor, source.key, { anchor: 1, head: 3 });
    const pk = () => props('p').find((a) => a.value === id)!;
    const anchorId = pk().id;
    const snapshot = vi.spyOn(editor.repository, 'snapshot'),
      build = vi.spyOn(view as any, 'build'),
      update = vi.spyOn(view.ghostSources!, 'update');
    const unrelated = editor.repository.readState().contents[view.node(doc.children[1])!.contentKey];
    const unrelatedPayload = vi.spyOn(unrelated, 'payload', 'get');
    const rebuild = vi.spyOn(editor.repository as any, 'rebuildReferences');
    editor.commands.replaceInlineRange(source.key, 1, 1, 'x');
    expect(pk()).toMatchObject({ start: 1, id: anchorId });
    editor.commands.replaceInlineRange(source.key, 0, 2, '');
    expect(pk()).toMatchObject({ start: 0, id: anchorId });
    expect(unrelatedPayload).not.toHaveBeenCalled();
    expect(rebuild).not.toHaveBeenCalled();
    expect(update.mock.calls.every(([ck]) => ck === source.contentKey)).toBe(true);
    expect(snapshot).not.toHaveBeenCalled();
    expect(build).not.toHaveBeenCalled();
    const right = editor.commands.splitStandoff(source.key, 1);
    expect(pk().id).toBe(anchorId);
    editor.commands.joinStandoff(source.key, right);
    expect(pk().id).toBe(anchorId);
    editor.commands.remove(source.key);
    expect(ghostEntries(editor, doc)).toHaveLength(1);
    expect(ghostAnchors(editor, doc, id)).toHaveLength(0);
  },
);

it.each([false, true])(
  'preserves both affinities across paragraph boundaries and reverses retirement (compact %s)',
  (compact) => {
    const { editor, doc, source, find, props } = setup(compact);
    const first = unwrite(editor, source.key, { anchor: 1, head: 3 });
    editor.repository.undo();
    expect(ghostEntries(editor, doc)).toEqual([]);
    expect(editor.encodeDocument().children![0].text).toBe('a😀bcde');
    editor.repository.redo();
    const second = unwrite(editor, find('other').key, { anchor: 1, head: 3 });
    const originalId = props('other')[0].id;
    editor.commands.updateGhostProperties(find('other').key, (p) =>
      p.map((a) => ({ ...a, affinity: 'after' })),
    );
    editor.commands.replaceAcrossBlocks(
      [
        { placementKey: source.placementKey, start: 0, end: 4 },
        { placementKey: find('other').placementKey, start: 0, end: 2 },
      ],
      'xy',
    );
    expect(props('p').filter((p) => p.type === 'text/ghost')).toMatchObject([
      { value: first, start: 0 },
      { id: originalId, value: second, start: 2 },
    ]);
    editor.commands.replaceInlineRange(source.key, 0, 2, '');
    expect(
      props('p')
        .filter((p) => p.type === 'text/ghost')
        .map((p) => p.start),
    ).toEqual([0, 0]);
    expect(editor.mounts.get(source.key)!.root.querySelectorAll('.ghost-marker')).toHaveLength(1);
    editor.commands.replaceInlineRange(source.key, 0, 0, 'x');
    expect(
      props('p')
        .filter((p) => p.type === 'text/ghost')
        .map((p) => p.start),
    ).toEqual([0, 1]);
  },
);

it('reopens historical data with the feature disabled and rejects cycles on import', () => {
  const { editor, source } = setup(true);
  const id = unwrite(editor, source.key, { anchor: 0, head: 2 }),
    wire = editor.encodeDocument();
  const disabled = setup(true, wire, false);
  expect(disabled.host.querySelector('.ghost-marker,.ghost-drawer')).toBeNull();
  expect(disabled.editor.commandRegistry.owner('ghost.unwrite')).toBeUndefined();
  expect(disabled.editor.encodeDocument()).toEqual(wire);
  const ghost = (wire.relation![ghostSlot] as ExistingBlockDto).children![0];
  (ghost.standoffProperties as JsonObject[]).push({
    id: 'self',
    type: 'text/ghost',
    isZeroWidth: true,
    start: 0,
    end: 0,
    value: id,
  });
  expect(() => new ReactiveEditor(wire)).toThrow(/cyclic ghost/i);
});

it('remaps local references on Document duplication and preserves the independent copy when the original Document is removed', () => {
  const { editor, source, doc, view } = setup(true, {
    id: 'workspace',
    type: 'workspace-block',
    children: [dto],
  });
  const id = unwrite(editor, source.key, { anchor: 1, head: 3 });
  const outer = unwrite(editor, source.key, { anchor: 0, head: 2 });
  const pk = editor.commands.copy(doc.key, { kind: 'after', anchorKey: doc.key });
  const copy = view.nodeForPlacement(pk)!;
  const entries = ghostEntries(editor, copy);
  expect(entries).toHaveLength(2);
  expect(entries.map((n) => n.payload.id)).not.toContain(id);
  const outerCopy = entries.find((n) =>
    (n.payload.standoffProperties as JsonObject[]).some((a) => a.type === 'text/ghost'),
  )!;
  expect(outerCopy.payload.id).not.toBe(outer);
  expect((outerCopy.payload.metadata as any).ghost.sourceDocumentId).toBe(copy.payload.id);
  expect(ghostAnchors(editor, copy, String(outerCopy.payload.id))).toHaveLength(1);
  expect(
    ghostAnchors(editor, copy, String(entries.find((n) => n !== outerCopy)!.payload.id))[0].node.key,
  ).toBe(outerCopy.key);
  editor.commands.remove(doc.key);
  expect(ghostEntries(editor, copy)).toHaveLength(2);
});

it('remaps the Ghost registry in portable interchange and leaves retired text out of reading exports', () => {
  const { editor, source } = setup(true);
  unwrite(editor, source.key, { anchor: 1, head: 3 });
  const fragment = packageFragment(captureNative(editor.repository.readState(), 'doc'), 'vault');
  for (const format of ['text', 'html', 'markdown'] as const)
    expect(exportFragment(fragment, format).text).not.toContain('😀b');
  const copy = materializeFragment(fragment, { cavernId: 'vault' }),
    root = copy.state.contents[copy.state.placements[copy.roots[0]].contentKey];
  const child = (pk: string) => copy.state.contents[copy.state.placements[pk].contentKey];
  const ghost = child(child(root.ownedRelations[ghostSlot]).children[0]);
  const p = child(root.children[0]);
  expect((ghost.payload.metadata as any).ghost).toMatchObject({
    sourceDocumentId: root.payload.id,
    sourceBlockId: p.payload.id,
  });
  expect(p.payload.standoffProperties).toContainEqual(
    expect.objectContaining({ type: 'text/ghost', value: ghost.payload.id }),
  );
});
