// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { render } from 'solid-js/web';
import { ReactiveEditor } from '../../reactive-editor/editor';
import { registerCoreViews } from '../../rendering/register-core-views';
import { ReactiveTreeView } from '../../rendering/reactive-tree-view';
import { registerStandaloneEntityService } from '../../application/entity-service';
import { resolveAnchor, sessionFor } from './model';
import { createPivotFeature } from './index';
import { pivotLayout } from './layout';
import type { EntityService } from '../../feature-api/entities';

const stops: (() => void)[] = [];
afterEach(() => {
  stops
    .splice(0)
    .reverse()
    .forEach((stop) => stop());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});
const tick = () => new Promise((r) => setTimeout(r, 45));
function setup() {
  const props = [
    { id: 'first', type: 'codex/entity-reference', value: 'a', start: 0, end: 2 },
    { id: 'second', type: 'codex/entity-reference', value: 'b', start: 4, end: 6 },
  ];
  const host = new ReactiveEditor({
    type: 'document-block',
    children: [
      { id: 'text', type: 'standoff-editor-block', text: 'Ada Bob', standoffProperties: props },
      { id: 'other', type: 'standoff-editor-block', text: 'Other' },
    ],
  });
  stops.push(() => host.dispose());
  registerCoreViews(host);
  host.featureHost.activate(createPivotFeature(host));
  const projection = host.createView('pivot'),
    key = projection.node(projection.state.rootKey)!.children[0],
    other = projection.node(projection.state.rootKey)!.children[1];
  const calls: any[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url, options) => {
      const request = JSON.parse(options.body).request;
      calls.push(request);
      const data =
        request.op === 'synopsis'
          ? { name: 'Ada', displayName: 'Ada', mentions: 2, documents: 1, claims: 3, relationships: 1 }
          : request.op === 'relationships'
            ? {
                rows: [
                  {
                    id: 'edge',
                    source: 'a',
                    target: 'b',
                    sourceName: 'Ada',
                    targetName: 'Bob',
                    type: 'knows',
                  },
                ],
              }
            : { rows: [] };
      return { ok: true, json: async () => ({ Success: true, Data: data }) };
    }),
  );
  stops.push(
    registerStandaloneEntityService(
      host,
      () => ({ historyScope: async () => 'fixture', dispose() {} }) as EntityService,
    ),
  );
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, 1000, 700));
  const geometry = vi
    .spyOn(host.measurements, 'retainedRangeRects')
    .mockReturnValue([new DOMRect(488, 336, 24, 18)]);
  const el = document.body.appendChild(document.createElement('main'));
  stops.push(render(() => <ReactiveTreeView editor={host} projection={projection} />, el));
  const session = sessionFor(host)!;
  const unfold = () => {
    const cell = host.mounts
      .get(key)!
      .focusElement.querySelector<HTMLElement>('[data-inline-key],[data-inline-index]')!;
    cell.dispatchEvent(new MouseEvent('click', { altKey: true, bubbles: true, cancelable: true }));
  };
  const panel = (name: string) =>
    [...document.querySelectorAll<HTMLElement>('.pivot-panel')].find(
      (el) => el.querySelector('strong')?.textContent === name,
    )!;
  return { host, key, other, session, calls, geometry, unfold, panel };
}
it('opens from a rendered reference, shares one synopsis, lazily loads panels and keeps the editing draft on both hinges', async () => {
  const f = setup();
  f.unfold();
  await tick();
  expect(f.session.anchor()?.entityId).toBe('a');
  expect(f.calls.map((r) => r.op)).toEqual(['synopsis']);
  const claims = f.panel('Claims'),
    relations = f.panel('Relations');
  const toggle = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.pivot-heading')!.click();
  toggle(claims);
  toggle(relations);
  await tick();
  expect(f.calls.map((r) => r.op)).toEqual(['synopsis', 'claims', 'relationships']);
  const button = [...claims.querySelectorAll('button')].find((b) => b.textContent === 'Create Claim')!;
  button.click();
  const input = claims.querySelector('textarea')!;
  input.value = 'A retained claim';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  toggle(claims);
  expect(relations.dataset.expanded).toBe('true');
  toggle(claims);
  f.session.fold();
  expect(f.session.drafts.has('Claims')).toBe(true);
  f.unfold();
  await tick();
  expect(claims.querySelector('textarea')).toBe(input);
  expect(input.value).toBe('A retained claim');
  expect(f.calls.filter((r) => r.op === 'claims')).toHaveLength(1);
});
it('keeps ordinary edits away from graph reads, global snapshots and unrelated geometry', async () => {
  const f = setup();
  const snapshot = vi.spyOn(f.host.repository, 'snapshot');
  f.host.commands.replaceInlineRange(f.other, 0, 0, 'x');
  await tick();
  expect(f.calls).toHaveLength(0);
  expect(f.geometry).not.toHaveBeenCalled();
  f.unfold();
  await tick();
  f.geometry.mockClear();
  f.host.commands.replaceInlineRange(f.other, 0, 0, 'y');
  await tick();
  expect(f.geometry).not.toHaveBeenCalled();
  expect(f.calls).toHaveLength(1);
  f.host.commands.replaceInlineRange(f.key, 0, 0, 'xx');
  await tick();
  expect(f.geometry.mock.calls.length).toBeLessThanOrEqual(1);
  expect(f.calls).toHaveLength(1);
  expect(snapshot).not.toHaveBeenCalled();
  const a = f.session.anchor()!;
  expect(resolveAnchor(f.host, a)?.end).toBe(5);
  const row = resolveAnchor(f.host, a)!;
  f.host.linkedAnnotations.edit(f.key, row.index, row.raw, 'delete');
  await tick();
  expect(resolveAnchor(f.host, a)).toBeUndefined();
  expect(document.querySelector<HTMLElement>('.pivot-layer')!.hidden).toBe(true);
  f.host.repository.undo();
  await tick();
  expect(resolveAnchor(f.host, a)).toBeTruthy();
});
it.each([
  [1450, 920, 280, 260, 210, 24],
  [680, 490, 250, 226, 180, 38],
  [320, 440, 123, 211, 74, 18],
  [320, 440, 4, 5, 104, 27],
  [320, 440, 202, 406, 112, 29],
  [660, 450, 26, 164, 600, 65],
])('keeps the entire passage editable across expansion states (%i×%i)', (width, height, left, top, w, h) => {
  const edges = ['north', 'east', 'south', 'west'] as const;
  const passage = { left, top, width: w, height: h };
  for (let mask = 0; mask < 16; mask++) {
    const expanded = new Set(edges.filter((_, i) => mask & (1 << i)));
    const { opening, boxes, dock } = pivotLayout(passage, width, height, expanded);
    expect(opening.left).toBeLessThanOrEqual(left);
    expect(opening.top).toBeLessThanOrEqual(top);
    expect(opening.left + opening.width).toBeGreaterThanOrEqual(left + w);
    expect(opening.top + opening.height).toBeGreaterThanOrEqual(top + h);
    if (!dock) {
      expect(boxes.size).toBe(4);
      expect(boxes.get('west')!.left + boxes.get('west')!.width).toBeCloseTo(opening.left);
      expect(boxes.get('east')!.left).toBeCloseTo(opening.left + opening.width);
      expect(boxes.get('north')!.top + boxes.get('north')!.height).toBeCloseTo(opening.top);
      expect(boxes.get('south')!.top).toBeCloseTo(opening.top + opening.height);
    }
    for (const box of dock ? [dock] : boxes.values()) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.left + box.width).toBeLessThanOrEqual(width + 0.01);
      expect(box.top + box.height).toBeLessThanOrEqual(height + 0.01);
      expect(
        box.left + box.width <= opening.left + 0.01 ||
          box.left >= opening.left + opening.width - 0.01 ||
          box.top + box.height <= opening.top + 0.01 ||
          box.top >= opening.top + opening.height - 0.01,
      ).toBe(true);
    }
  }
});

it('uses the touched mention when the caret belongs to another entity and keeps a pending draft with its original anchor', async () => {
  const f = setup(),
    handle = f.host.mounts.get(f.key)!;
  handle.restoreInlineSelection?.({ anchor: 0, head: 0 });
  const cell = handle.focusElement.children[5];
  const actions = handle.contextActions?.({ target: cell, point: { x: 10, y: 10 } }) ?? [];
  expect(actions[0]?.label).toBe('Unfold Pivot');
  actions[0].run?.();
  await tick();
  expect(f.session.anchor()?.entityId).toBe('b');
  f.session.work('draft', 'binding', true);
  vi.spyOn(window, 'confirm').mockReturnValue(false);
  f.unfold();
  expect(f.session.anchor()?.entityId).toBe('b');
  expect(f.session.drafts.has('binding')).toBe(true);
  f.session.fold();
  expect(document.querySelector<HTMLElement>('.pivot-layer')?.inert).toBe(true);
});

it('uses the document annotation transaction and Concertina with the original entity as context', async () => {
  const f = setup();
  f.unfold();
  await tick();
  const panel = f.panel('Mentions');
  panel.querySelector<HTMLButtonElement>('.pivot-heading')!.click();
  await tick();
  const button = (name: string) => [...panel.querySelectorAll('button')].find((b) => b.textContent === name)!;
  const selected = f.host.mounts.get(f.other)!;
  selected.focus();
  selected.restoreInlineSelection!({ anchor: 0, head: 5 });
  button('Link selected text').click();
  const properties = () => (f.host.node(f.other)!.payload.standoffProperties ?? []) as { value: string }[];
  expect(properties().some((p) => p.value === 'a')).toBe(true);
  button('Concertina').click();
  expect(f.host.concertina.state.owner).toContain('pivot-concertina');
  f.session.fold();
  expect(f.host.concertina.state.owner).toBeUndefined();
  f.host.repository.undo();
  expect(properties().some((p) => p.value === 'a')).toBe(false);
});

it('follows a relationship to its connected entity at a real mention in the document', async () => {
  const f = setup();
  f.unfold();
  await tick();
  const relations = f.panel('Relations');
  relations.querySelector<HTMLButtonElement>('.pivot-heading')!.click();
  await tick();
  [...relations.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Open Bob')!.click();
  await tick();
  expect(f.session.anchor()?.entityId).toBe('b');
  expect(f.session.anchor()?.propertyId).toBe('second');
});

it('leaves document focus in the opening and places actions on the visible panel', async () => {
  const f = setup();
  stops.push(f.host.installGateway(document));
  f.unfold();
  await tick();
  const menu = () => document.querySelector<HTMLButtonElement>('.pivot-actions-button')!;
  expect(menu().closest('.pivot-panel')).toBe(f.panel('Mentions'));
  const flow = f.host.mounts.get(f.key)!.focusElement;
  flow.focus();
  flow.children[1].dispatchEvent(
    new MouseEvent('pointerdown', { clientX: 500, clientY: 345, bubbles: true }),
  );
  expect(f.session.visible()).toBe(true);
  expect(document.activeElement).toBe(flow);
  const handle = f.host.mounts.get(f.key)!;
  handle.restoreInlineSelection?.({ anchor: 1, head: 2 });
  flow.dispatchEvent(
    new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: 'D' }),
  );
  expect(handle.captureText?.()).toBe('ADa Bob');
  expect(f.session.visible()).toBe(true);
  f.host.repository.undo();
  expect(handle.captureText?.()).toBe('Ada Bob');
  menu().click();
  const action = (label: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('.pivot-menu button')].find(
      (b) => b.textContent === label,
    )!;
  action('Inspect mention binding').click();
  expect(f.panel('Binding').hidden).toBe(false);
  expect(menu().getAttribute('aria-expanded')).toBe('false');
  menu().click();
  action('Fold away Pivot').click();
  expect(f.session.visible()).toBe(false);
});

it('applies an unfinished relation filter when its workspace reopens', async () => {
  const f = setup();
  f.unfold();
  await tick();
  const panel = f.panel('Relations'),
    heading = panel.querySelector<HTMLButtonElement>('.pivot-heading')!;
  heading.click();
  await tick();
  const input = panel.querySelector<HTMLInputElement>('input[type="search"]')!;
  input.value = 'tutor';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  heading.click();
  await new Promise((resolve) => setTimeout(resolve, 210));
  expect(f.calls.filter((r) => r.query === 'tutor')).toHaveLength(0);
  heading.click();
  await vi.waitFor(() => expect(f.calls.filter((r) => r.query === 'tutor')).toHaveLength(1));
});
