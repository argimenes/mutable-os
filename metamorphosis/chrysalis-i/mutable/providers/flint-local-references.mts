/** Local References borrows the active Flint panel. All paths, page
 * offsets, choices and listeners die with that invocation.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) means one mounted source.
 * [Segment](../../../ontology/glossary.md#term-segment) identifies a part of a use. */
import type { Ref } from '../../sdk.ts';
import type { FlintTabs } from './flint-tabs.mts';
import { gloss } from '../../extensions/gloss.mts';
import {
  previewRelation,
  confirmRelation,
  type Triple,
  type RelationOperation,
} from '../../extensions/gloss-relations.mts';
import {
  observeLocalReferences,
  type LocalEdge,
  type Direction,
} from '../../extensions/local-references.mts';
import { drawLocalGraph } from './flint-local-graph.mts';

type Panel = {
  /** Existing panel body and live announcements. */ host: HTMLElement;
  /** Existing polite status region. */ message: HTMLElement;
  /** Withdraw on lease or panel replacement. */ signal: AbortSignal;
  /** Lend the single panel slot to the native editor or R preview. */
  open: (
    g: Ref,
    action: 'edit' | 'delete',
    passage?: () => { block: string; start: number; end: number },
  ) => void;
  /** Return from a native editor to the chosen thought. */ initial?: string;
  /** Reopen on explicit recovery from failed observation. */ openAgain: () => void;
};
const excerpt = (value: string) => {
  let result = '',
    count = 0;
  for (const scalar of value) {
    if (count++ === 48) return result + '…';
    result += scalar;
  }
  return result;
};
const directions: Direction[] = ['Incoming', 'Outgoing', 'Both'];

/** Bind once to this Open. A revision alone invalidates a pending review
 * or source list in constant time. Only actual membership, caption or
 * descriptor evidence schedules a refreshed projection. */
export function mountLocalReferences(tabs: FlintTabs, panel: Panel) {
  const { host, message, signal } = panel,
    doc = host.ownerDocument;
  const lease = tabs.currentFile().client.lease,
    edition = tabs.currentEdition()!;
  const local = (id: string) => ({ owner: lease.owner, id });
  let selected = panel.initial,
    tab = 'Register',
    search = '',
    registerDirection: Direction = 'Both';
  const structure = { root: '', direction: 'Incoming' as Direction, predicate: '' };
  const graph = { root: '', direction: 'Both' as Direction, predicate: '', mode: 'Selected' };
  // Keys encode each path as root followed by edge, traversal and endpoint IDs.
  const expanded = new Map<string, string[]>(),
    pages = new Map<string, number>();
  let child: AbortController | undefined,
    generation = 0,
    stale = false;
  const fail = (error: unknown) => {
    message.textContent = error instanceof Error ? error.message : String(error);
  };
  function unavailable(error: unknown) {
    if (signal.aborted) return;
    child?.abort();
    dispose();
    host.replaceChildren();
    fail(error);
    button(host, 'Refresh', () => {
      panel.openAgain();
    });
  }
  const model = observeLocalReferences(
    lease,
    tabs.registry,
    (changed) => {
      for (const [key, path] of expanded)
        if (path.some((id) => changed.has(id))) {
          expanded.delete(key);
          pages.delete(key);
        }
      if (child) {
        message.textContent = 'Evidence changed. Review again or cancel.';
        return;
      }
      render();
    },
    unavailable,
  );
  function invalidateRelationshipReview() {
    if (child && !stale) {
      stale = true;
      message.textContent = 'Source changed. Refresh passages or review again.';
    }
  }
  const stop = lease.subscribeOwner('revision', invalidateRelationshipReview);
  const resize = new ResizeObserver(() => {
    if (tab === 'Graph' && !child && wide !== host.clientWidth >= 490) attempt(render);
  });
  let wide = host.clientWidth >= 490;
  resize.observe(host);
  function dispose() {
    generation++;
    child?.abort();
    stop();
    resize.disconnect();
    model.close();
    signal.removeEventListener('abort', dispose);
  }
  signal.addEventListener('abort', dispose, { once: true });
  function attempt(run: () => void) {
    try {
      if (
        signal.aborted ||
        lease.closed ||
        tabs.currentFile().client.lease !== lease ||
        tabs.currentEdition() !== edition
      )
        throw Error('Open unavailable');
      run();
    } catch (error) {
      fail(error);
    }
  }
  function element<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '') {
    const el = doc.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function button(parent: HTMLElement, text: string, click: () => void) {
    const b = element(parent, 'button', text),
      version = generation;
    b.type = 'button';
    b.onclick = () => {
      if (version === generation && b.isConnected) attempt(click);
    };
    return b;
  }
  function choices(
    parent: HTMLElement,
    label: string,
    values: string[],
    value: string,
    pick: (v: string) => void,
  ) {
    const field = element(parent, 'label', label + ' '),
      select = element(field, 'select');
    for (const v of values) {
      const opt = element(select, 'option', v || 'All');
      opt.value = v;
    }
    select.value = value;
    select.onchange = () => attempt(() => pick(select.value));
    return select;
  }
  function input(parent: HTMLElement, label: string, value = '') {
    const el = element(element(parent, 'label', label + ' '), 'input');
    el.value = value;
    return el;
  }
  function page<T>(parent: HTMLElement, key: string, items: T[], limit = 24) {
    const offset = Math.min(
      pages.get(key) ?? 0,
      Math.floor(Math.max(0, items.length - 1) / limit) * limit,
    );
    const end = Math.min(offset + limit, items.length);
    if (items.length > limit) {
      element(
        parent,
        'small',
        `${offset + 1}–${end} of ${items.length} · ${items.length - (end - offset)} omitted on this page`,
      );
      for (const [label, start] of [
        ['Previous', offset - limit],
        ['Next', end],
      ] as const)
        if (start >= 0 && start < items.length)
          button(parent, label, () => {
            pages.set(key, start);
            collapseBelow(key);
            render();
          });
    }
    return items.slice(offset, end);
  }
  const captions = new Map<string, string>();
  const visible = new Set<string>();
  function caption(id: string) {
    if (!captions.has(id)) captions.set(id, excerpt(model.caption(id).join(' · ')) || 'Empty Gloss');
    return captions.get(id)!;
  }
  function identity(id: string) {
    return caption(id) + ' · ' + id;
  }
  function choose(id: string) {
    if (!model.nodes.has(id)) throw Error('Gloss unavailable');
    selected = id;
    pages.delete('incident');
    render();
  }
  function node(parent: HTMLElement, id: string) {
    visible.add(id);
    const b = button(parent, identity(id), () => choose(id));
    b.dataset.gloss = id;
    b.setAttribute('aria-pressed', String(selected === id));
    return b;
  }
  function matches(query: string) {
    return [...model.nodes.keys()].filter(
      (id) => !query || model.caption(id).some((text) => text.includes(query)),
    );
  }
  /** Search exact choices without making names into keys. The chooser
   * pages independently so that navigating cannot discard predicate input. */
  function picker(parent: HTMLElement, label: string, initial: string, accept: (id: string) => void) {
    const field = input(parent, label + ' search'),
      list = element(parent, 'select');
    list.setAttribute('aria-label', label);
    const nav = element(parent, 'span');
    let offset = 0;
    function fill() {
      const ids = matches(field.value);
      list.replaceChildren();
      nav.replaceChildren();
      const placeholder = element(list, 'option', ids.length ? 'Choose ' + label : 'No matches');
      placeholder.value = '';
      for (const id of ids.slice(offset, offset + 24)) {
        const option = element(list, 'option', identity(id));
        option.value = id;
      }
      if (
        initial &&
        ids.includes(initial) &&
        !Array.from(list.options).some((o) => o.value === initial)
      ) {
        const option = element(list, 'option', identity(initial));
        option.value = initial;
      }
      list.value = initial;
      if (offset)
        button(nav, 'Previous ' + label, () => {
          offset -= 24;
          fill();
        });
      if (offset + 24 < ids.length)
        button(nav, 'Next ' + label, () => {
          offset += 24;
          fill();
        });
    }
    field.oninput = () =>
      attempt(() => {
        offset = 0;
        fill();
      });
    list.onchange = () =>
      attempt(() => {
        if (list.value) {
          initial = list.value;
          accept(list.value);
        }
      });
    fill();
    return list;
  }
  function beginChild() {
    child?.abort();
    child = new AbortController();
    stale = false;
    generation++;
    host.replaceChildren();
    message.textContent = '';
    return child.signal;
  }
  function cancelChild() {
    child?.abort();
    child = undefined;
    message.textContent = '';
    render();
  }
  function directed(v: Triple) {
    return identity(v.source) + ' → ' + JSON.stringify(v.predicate) + ' → ' + identity(v.target);
  }
  function review(op: RelationOperation, action: string) {
    const invocation = beginChild();
    button(host, 'Cancel', cancelChild).focus();
    element(host, 'h3', 'Review relationship · ' + action);
    if (op.kind !== 'remove')
      button(host, 'Back to edit', () => form(op.value, op.kind === 'change' ? op.id : undefined));
    const proof = previewRelation(lease, op, invocation);
    if (proof.id) element(host, 'small', 'Relationship ' + proof.id);
    if (proof.before) element(host, 'p', 'Before · ' + directed(proof.before.value as Triple));
    if (proof.value) element(host, 'p', 'Proposed · ' + directed(proof.value));
    const duplicate = proof.matches.length > 0;
    if (duplicate) element(host, 'p', 'This relationship already exists · ' + proof.matches.join(', '));
    button(host, duplicate ? 'Allow duplicate' : action, () => {
      confirmRelation(lease, proof, invocation, duplicate);
      child?.abort();
      child = undefined;
      message.textContent = 'Updated · Undo available';
      // The coherent role or descriptor delivery owns the next refresh.
    });
  }
  function form(value: Triple, id?: string) {
    beginChild();
    button(host, 'Cancel', cancelChild);
    element(host, 'h3', id ? 'Edit relationship' : 'Add relationship');
    const draft = { source: value.source, predicate: value.predicate, target: value.target };
    if (id) picker(host, 'Source', draft.source, (key) => (draft.source = key));
    else element(host, 'p', 'From · ' + identity(draft.source));
    const predicate = input(host, 'Predicate', draft.predicate);
    const suggestions = element(host, 'datalist');
    suggestions.id = 'predicates-' + crypto.randomUUID();
    predicate.setAttribute('list', suggestions.id);
    for (const p of predicates()) element(suggestions, 'option').value = p;
    const target = picker(host, 'Target', draft.target, (key) => (draft.target = key));
    button(host, 'Review relationship', () => {
      if (!target.value) throw Error('Choose a target Gloss.');
      draft.predicate = predicate.value;
      review(
        id ? { kind: 'change', id, value: draft } : { kind: 'create', value: draft },
        id ? 'Apply changes' : 'Create',
      );
    });
    predicate.focus();
  }
  /** Re-resolve the authored use and its live segment before every reveal,
   * including after hoisting a principal occurrence or mounting a Gloss. */
  function passages(id: string) {
    beginChild();
    button(host, 'Cancel', cancelChild);
    button(host, 'Refresh passages', () => passages(id));
    let count = 0;
    for (const header of lease.semantics.headers(gloss.use)) {
      if (header.value !== id) continue;
      const authored = lease.semantics.authoredId(header.id),
        property = lease.semantics.property(header.id);
      if (!authored || !property) throw Error('Incomplete passage evidence');
      for (const part of property.segments) {
        count++;
        const resolve = () => {
          const handle = lease.semantics.handleForAuthoredId(authored);
          const current = handle === undefined ? undefined : lease.semantics.property(handle);
          const live = current?.segments.find((p) => p.id === part.id);
          if (
            current?.value !== id ||
            current.type !== gloss.use ||
            !live ||
            live.block !== part.block ||
            live.anchor.kind !== 'range'
          )
            throw Error('Passage changed or unavailable');
          return { block: live.block, start: live.anchor.start, end: live.anchor.end };
        };
        const { block, start, end } = resolve();
        element(
          host,
          'p',
          authored +
            ' · part ' +
            part.id +
            ' · ' +
            block +
            ' · ' +
            lease.editor(local(block)).readRange(start, Math.min(start + 48, end)),
        );
        button(host, 'Reveal passage', () => {
          const target = local(resolve().block);
          let ancestor = lease.parent(target)?.parent;
          while (ancestor && ancestor.id !== lease.root.id) {
            if (lease.type(ancestor) === gloss.container) return panel.open(ancestor, 'edit', resolve);
            ancestor = lease.parent(ancestor)?.parent;
          }
          if (!edition.surfaceFor(block)) edition.focusBlock(target);
          const surface = edition.surfaceFor(block),
            range = resolve();
          if (!surface || surface.composing()) throw Error('Passage unavailable');
          surface.restore(range.start, range.end, true);
          surface.element?.scrollIntoView?.({ block: 'nearest' });
        });
      }
    }
    if (!count) element(host, 'p', 'No surviving passage');
  }
  function edgeRow(parent: HTMLElement, edge: LocalEdge, editable = false) {
    const row = element(parent, 'div');
    row.className = 'local-edge';
    row.dataset.edge = edge.id;
    node(row, edge.source);
    element(row, 'strong', ' → ' + JSON.stringify(edge.predicate) + ' → ');
    node(row, edge.target);
    element(row, 'small', edge.id);
    if (editable) {
      button(row, 'Edit relationship', () => form(edge, edge.id));
      button(row, 'Reverse', () =>
        review(
          {
            kind: 'change',
            id: edge.id,
            value: { source: edge.target, target: edge.source, predicate: edge.predicate },
          },
          'Reverse',
        ),
      );
      button(row, 'Remove relationship', () => review({ kind: 'remove', id: edge.id }, 'Remove'));
    }
  }
  function register() {
    const field = input(host, 'Find by text or Type', search);
    function find() {
      search = field.value;
      pages.delete('glosses');
      render();
    }
    field.onkeydown = (e) => {
      if (e.key === 'Enter') attempt(find);
    };
    button(host, 'Find', find);
    button(host, 'Clear', () => {
      field.value = '';
      find();
    });
    const list = matches(search);
    if (!list.length) element(host, 'p', 'No matches');
    for (const id of page(host, 'glosses', list)) node(host, id);
    if (!selected) return;
    const id = selected,
      g = model.nodes.get(id)!;
    const detail = element(host, 'section');
    element(detail, 'strong', identity(id));
    const full = element(detail, 'details');
    element(full, 'summary', 'Full wording');
    element(full, 'p', model.caption(id).join('\n'));
    button(detail, 'Edit Gloss', () => panel.open(g, 'edit'));
    button(detail, 'Delete Gloss', () => panel.open(g, 'delete'));
    button(detail, 'Passages', () => passages(id));
    button(detail, 'Add relationship', () => form({ source: id, target: '', predicate: '' }));
    choices(detail, 'Direction', directions, registerDirection, (v) => {
      registerDirection = v as Direction;
      pages.delete('incident');
      render();
    });
    const incident = model.adjacent(id, registerDirection);
    element(detail, 'small', incident.length + ' relationships');
    for (const edge of page(detail, 'incident', incident)) edgeRow(detail, edge, true);
  }
  function predicates() {
    return [...new Set(model.ordered().map((e) => e.predicate))];
  }
  function collapseBelow(key: string) {
    const path = expanded.get(key);
    if (!path) return;
    for (const [sub, steps] of expanded)
      if (steps.length > path.length && path.every((id, i) => steps[i] === id)) {
        expanded.delete(sub);
        pages.delete(sub);
      }
  }
  function controls(state: typeof structure, documentMode = false) {
    const reset = () => {
      pages.clear();
      if (state === structure) expanded.clear();
      render();
    };
    if (!documentMode) {
      picker(host, 'Root', state.root, (id) => {
        state.root = id;
        reset();
      });
      choices(host, 'Direction', directions, state.direction, (v) => {
        state.direction = v as Direction;
        reset();
      });
    }
    choices(host, 'Predicate', ['', ...predicates()], state.predicate, (v) => {
      state.predicate = v;
      reset();
    });
  }
  /** Bound requested expansion by this branch's own ancestors. Two paths
   * to the same endpoint remain independent. A loop has no recursive control. */
  function tree() {
    controls(structure);
    const { root, direction, predicate } = structure;
    if (!root) return;
    node(host, root);
    let remaining = 96;
    function branch(parent: HTMLElement, path: string[], ancestors: string[]) {
      const id = ancestors.at(-1)!,
        key = JSON.stringify(path);
      const adjacent = model
        .adjacent(id, direction)
        .filter((e) => !predicate || e.predicate === predicate);
      if (!adjacent.length) {
        element(parent, 'small', 'No matching neighbours');
        return;
      }
      if (ancestors.length > 12 || !remaining) {
        element(
          parent,
          'small',
          adjacent.length + ' omitted at limit · collapse a branch or change root',
        );
        return;
      }
      const rows = page(parent, key, adjacent);
      for (const [index, edge] of rows.entries()) {
        if (!remaining) {
          element(parent, 'small', rows.length - index + ' omitted · collapse a branch');
          break;
        }
        remaining--;
        const row = element(parent, 'div');
        row.className = 'local-step';
        row.dataset.edge = edge.id;
        const forward = edge.source === id,
          next = forward ? edge.target : edge.source;
        element(row, 'span', (forward ? '→ ' : '← ') + JSON.stringify(edge.predicate) + ' ');
        node(row, next);
        element(row, 'small', edge.id);
        const cycle = ancestors.indexOf(next);
        if (cycle >= 0) {
          element(row, 'strong', 'Cycle to step ' + cycle + ' · ' + next);
          continue;
        }
        const steps = [...path, edge.id, forward ? 'out' : 'in', next],
          childKey = JSON.stringify(steps);
        const open = expanded.has(childKey);
        button(row, open ? 'Collapse' : 'Expand', () => {
          if (open) {
            collapseBelow(childKey);
            expanded.delete(childKey);
            pages.delete(childKey);
          } else expanded.set(childKey, steps);
          render();
        });
        if (open) branch(row, steps, [...ancestors, next]);
      }
    }
    const path = [root];
    expanded.set(JSON.stringify(path), path);
    branch(host, path, path);
  }
  function diagram() {
    choices(host, 'Extent', ['Selected', 'Document'], graph.mode, (v) => {
      graph.mode = v;
      pages.clear();
      render();
    });
    const all = graph.mode === 'Document';
    controls(graph, all);
    if (!all && !graph.root) return;
    const edges = (all ? model.ordered() : model.adjacent(graph.root, graph.direction)).filter(
      (e) => !graph.predicate || e.predicate === graph.predicate,
    );
    const ids = all
      ? [...model.nodes.keys()]
      : [...new Set([graph.root, ...edges.flatMap((e) => [e.source, e.target])])];
    const version = generation;
    const drawing = element(host, 'div');
    try {
      drawLocalGraph(drawing, ids, edges, {
        selected,
        focus: all ? undefined : graph.root,
        caption,
        choose: (id) => {
          if (version === generation && drawing.isConnected) attempt(() => choose(id));
        },
      });
    } catch {
      drawing.textContent = 'Diagram unavailable. Use the complete lists below.';
    }
    element(host, 'h3', 'Glosses · ' + ids.length);
    for (const id of page(host, 'nodes', ids)) node(host, id);
    element(host, 'h3', 'Relationships · ' + edges.length);
    for (const edge of page(host, 'edges', edges)) edgeRow(host, edge);
  }
  function render() {
    if (signal.aborted || child) return;
    host.dataset.revision = String(lease.revision);
    const previous = doc.activeElement as HTMLElement | null;
    const focusKey = previous && host.contains(previous) ? previous.dataset.gloss : undefined;
    generation++;
    wide = host.clientWidth >= 490;
    host.replaceChildren();
    captions.clear();
    visible.clear();
    if (selected && !model.nodes.has(selected)) {
      selected = undefined;
      message.textContent = 'Selected Gloss no longer available.';
    }
    for (const state of [structure, graph]) {
      if (!model.nodes.has(state.root)) state.root = '';
      if (state.predicate && !predicates().includes(state.predicate)) state.predicate = '';
    }
    const bar = element(host, 'div');
    bar.setAttribute('role', 'tablist');
    const names = ['Register', 'Structure', 'Graph'];
    function switchTo(name: string) {
      tab = name;
      if (tab === 'Structure' && !structure.root) structure.root = selected ?? '';
      if (tab === 'Graph' && !graph.root) graph.root = selected ?? '';
      render();
      host.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true });
    }
    for (const name of names) {
      const control = button(bar, name, () => switchTo(name));
      control.setAttribute('role', 'tab');
      control.setAttribute('aria-selected', String(name === tab));
      control.onkeydown = (event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          switchTo(names[(names.indexOf(name) + (event.key === 'ArrowRight' ? 1 : 2)) % 3]);
        }
      };
    }
    const note = element(host, 'small');
    note.dataset.selection = selected ?? '';
    if (!model.nodes.size) element(host, 'p', 'No Glosses');
    else if (tab === 'Register') register();
    else if (tab === 'Structure') tree();
    else diagram();
    if (selected) {
      note.textContent =
        'Selected · ' + identity(selected) + (visible.has(selected) ? '' : ' · outside current results');
      if (tab !== 'Register' || !visible.has(selected))
        button(note, 'Show in Register', () => {
          search = '';
          pages.set('glosses', Math.floor([...model.nodes.keys()].indexOf(selected!) / 24) * 24);
          switchTo('Register');
        });
    }
    model.finishPage();
    if (focusKey)
      Array.from(host.querySelectorAll<HTMLElement>('[data-gloss]'))
        .find((el) => el.dataset.gloss === focusKey)
        ?.focus({ preventScroll: true });
  }
  attempt(render);
  return () => {
    if (!child) return false;
    cancelChild();
    return true;
  };
}
