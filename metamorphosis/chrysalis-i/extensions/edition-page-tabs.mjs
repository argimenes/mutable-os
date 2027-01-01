/** Edition-local selectors for consecutive native Pages. No Block creation,
 * selection persistence or clipping logic belongs to this presentation.
 * Glossary. [Occurrence](../../ontology/glossary.md#term-occurrence) is
 * one pane. [Role](../../ontology/glossary.md#term-role) is one parent's
 * ordered sequence. Page ordinals count native Pages from one, including
 * those hidden or already presented through authored Tabs. */
import { inkBlocks as ink } from './ink-repertoire.mts';

/** Keep the numbering dependencies of this Edition, including offscreen
 * parents. Only structural publications reread a role. Propagate its Page
 * subsequence to the root, updating only labels whose ordinal changed. */
function pageOrder(lease, roles, signal, changed) {
  const parents = new Map(); // owned parent ID → subscribed role sequences
  const byType = new Map(); // registry role order is stable for this lease
  const numbers = new Map(); // native Page ID → current one-based ordinal
  let sequence = [];
  function publish(list) {
    // The caller may have inserted a Text between Pages. Do not write
    // labels on a stable prefix, even when later ordinals have shifted.
    let first = 0;
    while (first < list.length && list[first] === sequence[first]) first++;
    const next = new Set(list);
    for (const id of sequence) if (!next.has(id)) numbers.delete(id);
    sequence = list;
    for (let index = first; index < list.length; index++) {
      const id = list[index];
      if (numbers.get(id) !== index + 1) {
        numbers.set(id, index + 1);
        changed(id);
      }
    }
  }
  function release(node) {
    if (!node || parents.get(node.ref.id) !== node) return;
    parents.delete(node.ref.id);
    node.off?.();
    for (const children of node.children.values()) for (const child of children) release(child);
  }
  function collect(node) {
    const pages = node.page ? [node.ref.id] : [];
    for (const children of node.children.values())
      for (const child of children) for (const id of child.pages) pages.push(id);
    node.pages = pages;
  }
  /** Reuse live children by native ID. A Text with no owned roles
   * needs no retained record or observer after classification. */
  function readRole(node, role) {
    const old = new Map((node.children.get(role) ?? []).map((child) => [child.ref.id, child]));
    const next = [];
    for (const ref of lease.targets(node.ref, role)) {
      const child = old.get(ref.id) ?? observe(ref, node);
      old.delete(ref.id);
      if (child) next.push(child);
    }
    node.children.set(role, next);
    for (const child of old.values()) release(child);
  }
  /** Build order dependencies for a newly owned subtree once. Only
   * structural notifications can change its contribution to numbering. */
  function observe(ref, parent) {
    const type = lease.type(ref);
    if (!byType.has(type)) byType.set(type, roles(type));
    const names = byType.get(type);
    if (!names.length && type !== ink.page) return;
    const node = {
      ref, // owner-qualified Block whose child lists are observed
      parent, // propagate changed Page order only along this ancestry
      page: type === ink.page, // count self before owned descendants
      children: new Map(), // registered role → ordered child dependencies
      pages: [], // Page IDs from this subtree in logical order
    };
    parents.set(ref.id, node);
    for (const role of names) readRole(node, role);
    collect(node);
    if (names.length)
      node.off = lease.subscribeStructure(ref, (event) => {
        if (signal.aborted || parents.get(ref.id) !== node || event.phase === 'release') return;
        const affected = event.phase
          ? event.roles
          : [event.from, event.to].filter((x) => x.parent.id === ref.id).map((x) => x.role);
        const dirty = [...new Set(affected)].filter((role) => node.children.has(role));
        if (!dirty.length) return;
        const before = node.pages;
        for (const role of dirty) readRole(node, role);
        collect(node);
        if (before.length === node.pages.length && before.every((id, i) => node.pages[i] === id)) return;
        for (let n = node.parent; n; n = n.parent) collect(n);
        publish(root.pages);
      });
    return node;
  }
  const root = observe(lease.root);
  if (root) publish(root.pages);
  signal.addEventListener(
    'abort',
    () => {
      release(root);
      numbers.clear();
    },
    { once: true },
  );
  return numbers;
}

/** Bind one occurrence's choices to its lease. Role bindings and buttons
 * disappear on eviction. Only the native member choices survive remount. */
export function createPageTabs(lease, scroll, signal, roles, reader) {
  const doc = scroll.ownerDocument;
  const chosen = new Map(); // parent ID → selected IDs for its disjoint runs
  const routes = new Map(); // mounted member ID → exact group and authoring route
  const panels = new Map(); // displayed Page ID → current native or cue panel
  const labels = new Map(); // mounted selector by native member ID
  const numbers = pageOrder(lease, roles, signal, (id) => updateLabel(id));
  let composing; // live IME target until compositionend
  let drag; // Text drag origin until pointerup or cancellation
  let restoreFocus; // outgoing tab identity for same-turn cue replacement
  const listen = (target, type, fn) => target.addEventListener(type, fn, { capture: true, signal });
  listen(scroll, 'compositionstart', (e) => (composing = e.target));
  listen(scroll, 'compositionend', () => (composing = undefined));
  listen(scroll, 'pointerdown', (e) => {
    if (e.target.closest('.flow')) drag = e.target;
  });
  for (const type of ['pointerup', 'pointercancel']) listen(doc, type, () => (drag = undefined));
  signal.addEventListener(
    'abort',
    () => {
      chosen.clear();
      routes.clear();
      panels.clear();
      labels.clear();
    },
    { once: true },
  );

  function updateLabel(id) {
    const tab = labels.get(id);
    if (!tab) return;
    const text = 'Page ' + numbers.get(id);
    if (tab.textContent !== text) {
      tab.textContent = text;
      // Omission is a changing description, never part of the stable name.
      tab.setAttribute('aria-label', text);
    }
    const omitted = !!reader.omitted(id);
    tab.toggleAttribute('data-omitted', omitted);
    if (omitted) tab.setAttribute('aria-description', 'Omitted. Select to expand.');
    else tab.removeAttribute('aria-description');
  }
  function protectedInput(id) {
    const panel = panels.get(id)?.body;
    return !!panel && [composing, drag].some((el) => el && panel.contains(el));
  }
  function busy(id) {
    const group = routes.get(id);
    return !!group && group.active.id !== id && protectedInput(group.active.id);
  }

  /** Keep controls outside the native foldable body. Replace only the
   * selector on structural changes. A stale detached button cannot act. */
  function decorate(ref, body) {
    const shell = body.parentElement;
    const key = 'pages-' + crypto.randomUUID();
    let bar,
      buttons = [],
      feedback;
    function clear() {
      for (const b of buttons) if (labels.get(b.dataset.page) === b) labels.delete(b.dataset.page);
      buttons = [];
      bar?.remove();
      feedback?.remove();
      body.removeAttribute('aria-labelledby');
      body.removeAttribute('role');
      body.removeAttribute('id');
    }
    function render() {
      const focus = bar?.contains(doc.activeElement) ? doc.activeElement.dataset.page : undefined;
      clear();
      const group = routes.get(ref.id);
      if (!group || group.active.id !== ref.id) return;
      bar = doc.createElement('div');
      bar.className = 'edition-page-tabs';
      bar.setAttribute('role', 'tablist');
      bar.setAttribute('aria-label', 'Pages');
      shell.insertBefore(bar, body);
      body.id = key;
      body.setAttribute('role', 'tabpanel');
      /** A busy switch keeps the original input live. Retry checks the
       * same bound group again and never replays the original gesture. */
      function choose(member) {
        if (!bar.isConnected || routes.get(member.id) !== group || signal.aborted) return;
        const result = group.select(member, true);
        if (result === 'busy') {
          feedback?.remove();
          feedback = doc.createElement('div');
          feedback.setAttribute('role', 'status');
          feedback.textContent = 'Finish input to change Page. ';
          const retry = doc.createElement('button');
          retry.type = 'button';
          retry.textContent = 'Retry';
          retry.onclick = () => choose(member);
          feedback.append(retry);
          bar.after(feedback);
          return;
        }
        feedback?.remove();
        if (result === 'applied') labels.get(member.id)?.focus({ preventScroll: true });
      }
      for (const [index, member] of group.members.entries()) {
        const selected = member.id === ref.id;
        const button = doc.createElement('button');
        button.type = 'button';
        button.id = key + '-' + index;
        button.dataset.page = member.id;
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', key);
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        if (selected) body.setAttribute('aria-labelledby', button.id);
        button.onclick = () => choose(member);
        button.onkeydown = (e) => {
          const count = buttons.length;
          const next = {
            ArrowLeft: (index + count - 1) % count,
            ArrowRight: (index + 1) % count,
            Home: 0,
            End: count - 1,
          }[e.key];
          if (next === undefined) return;
          e.preventDefault();
          buttons.forEach((b, i) => (b.tabIndex = i === next ? 0 : -1));
          buttons[next].focus({ preventScroll: true });
        };
        button.onfocus = () => {
          const left = button.offsetLeft,
            right = left + button.offsetWidth;
          if (left < bar.scrollLeft) bar.scrollLeft = left;
          else if (right > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = right - bar.clientWidth;
        };
        buttons.push(button);
        bar.append(button);
        labels.set(member.id, button);
        updateLabel(member.id);
      }
      if (focus || restoreFocus === ref.id) {
        restoreFocus = undefined;
        const equivalent = buttons.find((b) => b.dataset.page === focus) ?? labels.get(ref.id);
        equivalent?.focus({ preventScroll: true });
      }
    }
    const panel = { body, render };
    panels.set(ref.id, panel);
    render();
    return () => {
      if (bar?.contains(doc.activeElement)) {
        restoreFocus = ref.id;
        queueMicrotask(() => {
          if (restoreFocus === ref.id) restoreFocus = undefined;
        });
      }
      clear();
      if (panels.get(ref.id) === panel) panels.delete(ref.id);
    };
  }

  /** Partition the complete native sequence for one live parent only.
   * Preserve protected input before surviving selections, then choose the
   * old position's successor or the last predecessor on deletion. */
  function bind(parent, replace) {
    const epoch = lease.epoch;
    const previous = chosen.get(parent.id) ?? new Set();
    let groups = [];
    function detach() {
      for (const group of groups)
        for (const ref of group.members) if (routes.get(ref.id) === group) routes.delete(ref.id);
    }
    function project(all) {
      const old = groups;
      const selected = new Set(previous);
      // Refs are value identities. An explicit navigation path may carry
      // a different Ref object from the parent's current role publication.
      const liveIds = new Set(all.map((r) => r.id));
      const fallbackIndex = new Map();
      for (const group of old) {
        if (liveIds.has(group.active.id)) continue;
        const index = group.members.findIndex((r) => r.id === group.active.id);
        for (const member of group.members) fallbackIndex.set(member.id, index);
      }
      detach();
      groups = [];
      previous.clear();
      const displayed = [];
      for (let i = 0; i < all.length; ) {
        const start = i;
        while (i < all.length && lease.type(all[i]) === ink.page) i++;
        if (start === i) {
          displayed.push(all[i++]);
          continue;
        }
        if (i === start + 1) {
          displayed.push(all[start]);
          continue;
        }
        const members = all.slice(start, i);
        const survivor = members.find((r) => fallbackIndex.has(r.id));
        const fallback = survivor ? Math.min(fallbackIndex.get(survivor.id), members.length - 1) : 0;
        const active =
          members.find((r) => protectedInput(r.id)) ??
          members.find((r) => selected.has(r.id)) ??
          members[fallback];
        const group = { members, active, select };
        /** Exchange one member of this exact live group. Only a manual
         * choice can request a reader transfer independent of navigation. */
        function select(next, manual) {
          if (
            signal.aborted ||
            lease.closed ||
            lease.epoch !== epoch ||
            next.owner !== parent.owner ||
            routes.get(next.id) !== group ||
            lease.parent(next)?.parent.id !== parent.id
          )
            return 'stale';
          if (busy(next.id)) return 'busy';
          const from = group.active;
          if (from.id !== next.id) {
            group.active = next;
            const outcome = replace(from, next);
            if (outcome !== 'applied') {
              group.active = from;
              return outcome;
            }
            previous.delete(from.id);
            previous.add(next.id);
          }
          if (manual) reader.manual(next.id);
          return 'applied';
        }
        groups.push(group);
        previous.add(active.id);
        for (const ref of members) routes.set(ref.id, group);
        displayed.push(active);
      }
      if (previous.size) chosen.set(parent.id, previous);
      else chosen.delete(parent.id);
      for (const child of displayed) panels.get(child.id)?.render();
      return displayed;
    }
    return { project, enter, decorate, panel: (child) => lease.type(child) === ink.page, close: detach };
  }
  function enter(ref) {
    return routes.get(ref.id)?.select(ref, false) ?? 'applied';
  }
  return {
    bind,
    enter,
    busy,
    decorate,
    refresh(id) {
      if (id !== undefined) updateLabel(id);
      else for (const key of labels.keys()) updateLabel(key);
    },
  };
}
