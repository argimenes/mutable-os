/** Project selected paths onto the invoking Edition's native hosts.
 * The logical union outlives every individual Page, cue and fragment demand.
 * Glossary. [Occurrence](../../ontology/glossary.md#term-occurrence) is a
 * mounted presentation. [Viewport](../../ontology/glossary.md#term-viewport)
 * measures pane-local CSS pixels, independently of authoring gaps. */
import { inkBlocks as ink } from './ink-repertoire.mts';
import { gloss } from './gloss.mts';
import { mountConcertinaBands } from './concertina-bands.mjs';

const shells = new Set([ink.tabRow, ink.tab, ink.cell, ink.tableCell, ink.face]);
const label = (node) =>
  node.type === ink.page
    ? 'Page'
    : node.type === ink.notes
      ? 'Notes'
      : node.type === ink.row || node.type === ink.tableRow
        ? 'row'
        : node.text
          ? 'passage'
          : 'section';

/** Keep one logical set of user reveals across evictions. Mounted decorations
 * and input holds are shorter lived and can never confer writer authority. */
export function createConcertinaPage(view, ports, owner) {
  const { scroll, lease } = view,
    doc = scroll.ownerDocument;
  const { signal, union, uniqueHost, live, publish } = owner;
  const expanded = new Set(),
    edges = new Map(); // qualified region, then edge intentions
  const controls = new Map(),
    leaves = new Map(); // only decorated mounted hosts
  const held = new Set(),
    arrivals = new Set();
  // Clip changes can move the visible line while its outer wrapper stays
  // put. Let the same viewport account for this displacement exactly once.
  function preserveTextEdge(element, clippedAbove) {
    if (clippedAbove) {
      // The first fragment can arrive after the Page's folds settled. Keep
      // the following content still through this separate native resize.
      const root = tree()?.nodes.get(clippedAbove.id)?.root;
      const row = element.closest('[data-viewport-row]');
      if (root && row && scroll.contains(row))
        rows?.change([root.ref], () => (scroll.contains(row) ? row.getBoundingClientRect().bottom : undefined));
      return;
    }
    rows?.change([], () => (element.isConnected ? element.getBoundingClientRect().top : undefined));
  }
  const bands = mountConcertinaBands(scroll, signal, publish, edges, preserveTextEdge);
  const layoutSubscriptions = new Map(); // Block ID → release while projecting an owned tree

  let hide = true,
    page,
    rows,
    ordinary,
    preview,
    glossMount,
    queued = false;
  let drag,
    composing,
    editing,
    move = -1,
    directed = false;
  const tree = () => owner.tree;
  const at = (target) => {
    const el = target?.nodeType === 1 ? target : target?.parentElement;
    if (!el || !scroll.contains(el) || el.closest('.concertina-edge,.concertina-region')) return;
    return tree()?.nodes.get(el.closest('[data-block]')?.dataset.block);
  };
  const heldBelow = (node) => {
    for (const id of held) {
      for (let n = tree()?.nodes.get(id); n; n = n.parent) if (n === node) return true;
    }
    return false;
  };
  function protectedBranch(node) {
    return heldBelow(node) || expanded.has(node.identity);
  }
  /** Pure lookup only. Real input pins and reveal demand are also checked by
   * the viewport before it substitutes a native root with a control. */
  function mode(ref) {
    const n = tree()?.nodes.get(ref.id);
    if (!n || !union.size) return 'ordinary';
    if (
      !union.count(n) &&
      !protectedBranch(n) &&
      !shells.has(n.type) &&
      (!tree().pages.length || (n.type === ink.page && hide))
    )
      return 'cue';
    if (n.type === ink.page && n !== page && union.count(n)) return 'ordinary';
    if (n.type === ink.page && !hide && !union.count(n)) return 'ordinary';
    if (n.type === ink.tabRow || union.count(n) || protectedBranch(n)) return 'temporary';
    return 'ordinary';
  }

  /** Store the gesture by placement rather than DOM node. A substituted
   * root may be remounted after the button which requested it is gone. */
  let focusRegion;
  function makeControl(node, host) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'concertina-region';
    function update() {
      const open = expanded.has(node.identity);
      button.textContent = (open ? 'Collapse ' : 'Expand ') + label(node);
      button.setAttribute('aria-expanded', String(open));
    }
    button.onclick = () => {
      const n = tree()?.nodes.get(node.ref.id);
      if (!live() || n?.identity !== node.identity || !union.size) return;
      if (expanded.has(n.identity)) expanded.delete(n.identity);
      else expanded.add(n.identity);
      focusRegion = n.identity;
      update();
      refresh([n.root]);
      if (button.isConnected && button.parentElement === uniqueHost(n.ref.id)) focusRegion = undefined;
    };
    update();
    host.prepend(button);
    if (focusRegion === node.identity) {
      focusRegion = undefined;
      button.focus({ preventScroll: true });
    }
    return { host, button, update };
  }
  function clearControl(id) {
    const control = controls.get(id);
    if (!control) return;
    control.button.remove();
    control.host.removeAttribute('data-concertina-fold');
    controls.delete(id);
  }
  function setFold(n, host, eligible) {
    if (!eligible) {
      clearControl(n.ref.id);
      return;
    }
    const id = n.ref.id;
    if (!controls.has(id)) controls.set(id, makeControl(n, host));
    controls.get(id).update();
    host.toggleAttribute('data-concertina-fold', !protectedBranch(n));
  }
  /** Materialise a single resident Gloss in a distinct host with the
   * original Edition's registered provider. No current-file lookup. */
  function closeGloss() {
    const previous = glossMount;
    if (!previous) return;
    glossMount = undefined;
    previous.release();
    previous.host.remove();
  }
  /** Admit only an owned resident root. Revocation still releases the
   * exact captured host, even after the lease can no longer be queried. */
  function openGloss(root) {
    const admitted = () =>
      live() &&
      root.ref.owner === lease.owner &&
      tree()?.nodes.get(root.ref.id)?.type === gloss.container &&
      lease.parent(root.ref)?.parent.id === lease.root.id &&
      lease.parent(root.ref)?.role === gloss.role;
    if (!admitted()) return;
    if (glossMount?.root.id === root.ref.id) return true;
    closeGloss();
    const host = doc.createElement('section');
    host.dataset.concertinaGloss = root.ref.id;
    host.setAttribute('aria-label', 'Gloss content');
    host.className = 'concertina-gloss';
    scroll.append(host);
    const lifetime = new AbortController();
    const guard = (event) => {
      if (!admitted() || glossMount?.host !== host) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    for (const type of [
      'beforeinput',
      'keydown',
      'pointerdown',
      'paste',
      'drop',
      'compositionstart',
      'input',
    ])
      host.addEventListener(type, guard, { capture: true, signal: lifetime.signal });
    try {
      const release = ports.mountGloss(host, root.ref);
      if (!admitted()) {
        lifetime.abort();
        release();
        host.remove();
        return false;
      }
      glossMount = {
        host,
        root: root.ref,
        release() {
          lifetime.abort();
          release();
        },
      };
      return true;
    } catch (error) {
      lifetime.abort();
      host.remove();
      throw error;
    }
  }

  function clearLeaf(id, preserve = false) {
    const leaf = leaves.get(id);
    if (!leaf) return;
    bands.clear(leaf, preserve);
    leaves.delete(id);
    if (preview?.id === id) {
      preview.release?.();
      preview = undefined;
    }
  }
  /** One representative per Text. A caret never substitutes for the reader. */
  function present(n, active) {
    const id = n.ref.id;
    const hit = active && union.representative(n);
    const surface = view.surfaces.get(id);
    if (!hit || !surface || ports.surfacePeers.get(id)?.size !== 1 || held.has(id)) {
      if (drag !== n) clearLeaf(id, held.has(id));
      return;
    }
    const inspection = ports.geometryBySurface.get(surface.element);
    if (!inspection) return;
    if (leaves.get(id)?.surface !== surface) clearLeaf(id);
    const leaf = leaves.get(id) ?? { surface, inspection, ref: n.ref, identity: n.identity };
    leaves.set(id, leaf);
    bands.show(leaf, hit);
    const cursor = union.current === hit;
    const key = cursor && JSON.stringify([hit.segment, hit.anchor]);
    if (preview?.id === id && preview.key !== key) {
      preview.release?.();
      preview = undefined;
    }
    if (cursor && hit.anchor.kind === 'range' && !preview)
      preview = { id, key, release: surface.preview([hit.anchor]) };
  }

  /** Omit only maximal unmatched units. Never destroy a grid cell, Tab
   * switch, Page edge or independent editing host to hide its contents. */
  function render(n, reducing = false, opened = false) {
    const host = uniqueHost(n.ref.id);
    if (!host?.isConnected || !scroll.contains(host)) return;
    const match = union.count(n) > 0;
    if (match) expanded.delete(n.identity);
    else edges.delete(n.identity);
    const isPage = n.type === ink.page;
    const isGloss = n.root.type === gloss.container;
    if (isPage) reducing = n === page && match;
    const eligible = !!union.size && !match && !opened && !shells.has(n.type) && (isPage ? hide : reducing);
    setFold(n, host, eligible);
    const folded = eligible && !protectedBranch(n);
    const unroll = opened || folded || (eligible && expanded.has(n.identity));
    if (n.text) present(n, !unroll && match && (reducing || !n.page || isGloss));
    for (const child of n.children) render(child, reducing, unroll);
  }
  function renderRoot(root) {
    if (!root || !union.size) return;
    render(root, !tree().pages.length || root.type === gloss.container);
  }
  /** A real scroll elects one leading matching Page. No reference changes
   * here. An old winner's expansion above the edge is compensated by the
   * viewport once, never by replaying an activation scroll offset. */
  function transfer(next, anchor) {
    if (page === next) return;
    const old = page;
    page = next;
    const roots = new Set([old?.root, next?.root]);
    roots.delete(undefined);
    const read = anchor && (() => (anchor.isConnected ? anchor.getBoundingClientRect().top : undefined));
    rows?.change(
      [...roots].map((n) => n.ref),
      read,
    );
    if (old) renderRoot(old.root);
    if (next && next.root !== old?.root) renderRoot(next.root);
    publish();
  }
  /** Elect the first matching visible Page for this actual movement.
   * A layout callback without a new movement cannot reverse that choice. */
  function onReading(sample) {
    if (!live() || !union.size || !tree()?.pages.length) return;
    if (move === sample.movement) return;
    move = sample.movement;
    if (directed) return;
    const top = scroll.getBoundingClientRect().top + scroll.clientTop;
    let next,
      anchor,
      selectedRow,
      edge = Infinity;
    for (const row of sample.rows) {
      const root = tree().nodes.get(JSON.parse(row.key)[1]);
      if (!root || !union.count(root)) continue;
      function visit(n) {
        if (n.type === ink.page) {
          const host = uniqueHost(n.ref.id);
          if (!host || !union.count(n)) return;
          const rect =
            n === root ? { top: top + row.edge, height: row.height } : host.getBoundingClientRect();
          const y = rect.top - top;
          if (y + rect.height <= 0 || y >= sample.height) return;
          // Prefer the nearest overlapping leading edge, then the first
          // visible edge below it. Iteration order breaks exact ties.
          if (edge === Infinity || (y <= 0 ? edge > 0 || y > edge : edge > 0 && y < edge)) {
            edge = y;
            next = n;
            selectedRow = row;
            anchor = host;
          }
          return;
        }
        for (const child of n.children) if (!child.text && union.count(child)) visit(child);
      }
      visit(root);
    }
    if (next === page) return;
    // At the end of a compressed Page the next visible row can be an
    // unmatched Tab Row or prose. Its leading edge survives expansion
    // above the pane even though there is no new matching Page to elect.
    // On the return crossing preserve that same visible boundary. The
    // returning Page's own top can be hundreds of pixels above the pane.
    if (!next) {
      for (const row of sample.rows)
        if (row.edge < edge) {
          edge = row.edge;
          anchor = row.element;
        }
    } else if (!page && edge < 0 && next === next.root) {
      anchor = sample.rows.find((row) => row.index === selectedRow.index + 1)?.element ?? anchor;
    }
    transfer(next, anchor);
  }
  const viewportOwner = {
    mode,
    onReading,
    onLoss() {
      rows = undefined;
    },
    mountCue(ref, host, lifetime) {
      const n = tree().nodes.get(ref.id);
      const body = host.ownerDocument.createElement('div');
      host.append(body);
      const release = ports.pageTabs?.decorate(ref, body);
      const control = makeControl(n, body);
      return () => {
        release?.();
        control.button.remove();
        body.remove();
      };
    },
  };
  /** A hidden Block can acquire new natural geometry without producing a
   * mounted ResizeObserver entry. Follow only authored descriptor changes
   * while reducing. Bind once on entry and reconcile only on topology. */
  function observeLayoutChanges() {
    if (!lease.blockPropertiesEnabled || !lease.subscribeBlockProperties) return;
    const { nodes } = tree();
    for (const [id, release] of layoutSubscriptions) {
      if (!nodes.has(id)) {
        release();
        layoutSubscriptions.delete(id);
      }
    }
    for (const [id, node] of nodes) {
      if (layoutSubscriptions.has(id)) continue;
      layoutSubscriptions.set(
        id,
        lease.subscribeBlockProperties(node.ref, () => {
          const changed = tree()?.nodes.get(id);
          if (!live() || !changed || !union.size) return;
          rows?.invalidateOrdinary(changed.root.ref);
          // Inherited typography affects only mounted descendants.
          for (const [key, leaf] of leaves) {
            for (let n = tree().nodes.get(key); n; n = n.parent) {
              if (n === changed) {
                bands.invalidate(leaf);
                break;
              }
            }
          }
        }),
      );
    }
  }
  /** Update affected native roots after a changed key or protection path.
   * Initial demand, topology and a Page preference can affect every root. */
  function refresh(changes, changedPage) {
    if (!live() || !tree() || !union.size) return;
    if (ordinary === undefined) observeLayoutChanges();
    ordinary ??= scroll.scrollTop;
    const vp = ports.viewport();
    if (vp && !rows) rows = vp.beginTransientRows(viewportOwner);
    if (vp && !rows) return;
    if (page && !union.count(page)) page = undefined;
    // A key can change while its Text is evicted. Consume stale choices
    // now, even if the same representative is selected again before mount.
    for (const [identity, choice] of edges) {
      const hit = union.bySegment.get(choice.segment);
      if (hit?.node.identity !== identity || union.representative(hit.node) !== hit) edges.delete(identity);
    }
    for (const identity of expanded) {
      const node = tree().nodes.get(JSON.parse(identity)[3]);
      if (!node || union.count(node)) expanded.delete(identity);
    }
    const roots = changes ?? tree().roots;
    const refs = [];
    for (const n of roots) {
      if (n.type !== gloss.container) refs.push(n.ref);
      renderRoot(n);
    }
    if (refs.length) rows?.change(refs);
    ports.pageTabs?.refresh(changedPage);
    if (glossMount && !union.count(tree().nodes.get(glossMount.root.id)) && !held.has(editing?.ref.id))
      closeGloss();
  }

  /** Hold only the real input path until Chrome places the caret. Do not
   * consume or replay a native gesture. Keep a selected span through reflow. */
  function hold(n) {
    if (!n?.text || held.has(n.ref.id)) return;
    held.add(n.ref.id);
    if (n !== drag) clearLeaf(n.ref.id, true);
    if (union.size && uniqueHost(n.ref.id)?.closest('[data-concertina-fold]')) refresh([n.root]);
  }
  /** Keep native selections safe through layout, including both endpoints
   * of a cross-Block range. A collapsed gap never expands unrelated roots. */
  function reconcileInput() {
    if (!live()) return;
    const selection = doc.getSelection();
    const focus = at(doc.activeElement);
    if (focus?.text) editing = focus;
    else if (!selection?.isCollapsed || !uniqueHost(editing?.ref.id)?.contains(selection?.focusNode ?? null))
      editing = undefined;
    const retain = new Set([editing, drag, composing]);
    if (selection && !selection.isCollapsed) {
      const from = at(selection.anchorNode),
        to = at(selection.focusNode);
      if (from && to && from !== to) {
        const lo = Math.min(from.rank, to.rank),
          hi = Math.max(from.rank, to.rank);
        for (const node of tree().nodes.values())
          if (node.rank >= lo && node.rank <= hi && node.text) retain.add(node);
      }
    }
    if (selection && !selection.isCollapsed) {
      retain.add(at(selection.anchorNode));
      retain.add(at(selection.focusNode));
    }
    const ids = new Set();
    for (const n of retain)
      if (n) {
        hold(n);
        ids.add(n.ref.id);
      }
    const released = new Set();
    for (const id of held)
      if (!ids.has(id)) {
        held.delete(id);
        const node = tree()?.nodes.get(id);
        if (node) released.add(node.root);
      }
    if (released.size) refresh(released);
  }
  const listen = (el, event, fn) => el.addEventListener(event, fn, { capture: true, signal });
  function manual() {
    directed = false;
    bands.cancelMovement();
    owner.cancel();
  }
  listen(scroll, 'pointerdown', (event) => {
    manual();
    const n = at(event.target);
    if (n?.text && event.target.closest('.flow')) {
      drag = n;
      hold(n);
    }
  });
  function finish() {
    if (!drag) return;
    const n = drag;
    drag = undefined;
    clearLeaf(n.ref.id, true);
    reconcileInput();
  }
  listen(doc, 'pointerup', finish);
  listen(doc, 'pointercancel', finish);
  listen(scroll, 'pointermove', (event) => {
    if (drag && event.buttons) {
      clearLeaf(drag.ref.id, true);
      hold(at(event.target));
    }
  });
  listen(scroll, 'compositionstart', (event) => {
    composing = at(event.target);
    hold(composing);
  });
  listen(scroll, 'compositionend', () => {
    composing = undefined;
    queueMicrotask(reconcileInput);
  });
  listen(doc, 'focusin', reconcileInput);
  listen(doc, 'selectionchange', reconcileInput);
  for (const type of ['keydown', 'beforeinput'])
    listen(scroll, type, (event) => {
      manual();
      hold(at(event.target));
    });
  for (const type of ['wheel', 'touchstart']) listen(scroll, type, manual);
  function layout() {
    if (!union.size) return;
    for (const root of tree().roots) rows?.invalidateOrdinary(root.ref);
    bands.layout();
  }
  let width = scroll.clientWidth;
  const resize = new ResizeObserver(() => {
    if (width !== scroll.clientWidth) {
      width = scroll.clientWidth;
      layout();
    }
  });
  resize.observe(scroll);
  if (doc.fonts) listen(doc.fonts, 'loadingdone', layout);
  /** Withdraw around the current native line, even when the reader has
   * moved far from the activation site. A flow's top includes its live
   * clipping displacement. Reject a vanished host instead of restoring a
   * guessed offset. Sample at most the edit host and one visible path. */
  function keepReadingPosition() {
    if (!rows || !scroll.isConnected || !scroll.clientHeight) return;
    const pane = scroll.getBoundingClientRect();
    const edit = editing && view.surfaces.get(editing.ref.id)?.element;
    const box = edit?.getBoundingClientRect();
    const visible = box && box.bottom > pane.top && box.top < pane.bottom;
    const target = visible ? edit : doc.elementFromPoint?.(pane.left + pane.width / 2, pane.top + 4);
    const edge = target?.closest('.flow,[data-block],[data-viewport-row]');
    if (!edge || !scroll.contains(edge) || edge.closest('[data-concertina-gloss]')) return;
    rows.change([], () =>
      edge.isConnected && scroll.contains(edge) ? edge.getBoundingClientRect().top : undefined,
    );
  }
  function reset() {
    keepReadingPosition();
    for (const release of layoutSubscriptions.values()) release();
    layoutSubscriptions.clear();
    directed = false;
    page = undefined;
    bands.reset();
    leaves.clear();
    preview?.release?.();
    preview = undefined;
    expanded.clear();
    edges.clear();
    focusRegion = undefined;
    for (const id of controls.keys()) clearControl(id);
    rows?.release();
    rows = undefined;
    ordinary = undefined;
    move = -1;
    closeGloss();
    ports.pageTabs?.refresh();
  }
  return {
    omitted(id) {
      const n = tree()?.nodes.get(id);
      return !!n && !!union.size && hide && !union.count(n) && !protectedBranch(n);
    },
    manualPage(id) {
      if (!live() || !union.size) return;
      let n = tree()?.nodes.get(id);
      if (n?.type === ink.tab)
        n = n.children.find((child) => child.type === ink.page && uniqueHost(child.ref.id));
      if (!n || n.type !== ink.page) return false;
      manual();
      if (union.count(n)) transfer(n);
      else if (hide) expanded.add(n.identity);
      refresh([n.root], n.ref.id);
      publish();
      return true;
    },
    reset,
    refresh,
    layout,
    openGloss,
    close() {
      resize.disconnect();
      reset();
    },
    get hide() {
      return hide;
    },
    preference(value) {
      hide = value;
      refresh();
    },
    status: () => bands.status() + (page ? ' · Page compressed' : union.size ? ' · Document' : ''),
    offset: () => ordinary,
    invalidate(root) {
      rows?.invalidateOrdinary(root.ref);
    },
    rebase(id) {
      const node = tree()?.nodes.get(id);
      if (node && leaves.has(id)) present(node, true);
    },
    resume() {
      bands.resumePending();
    },
    reveal(id) {
      hold(tree()?.nodes.get(id));
    },
    conflict(parent) {
      for (let node of [drag, composing]) for (; node; node = node.parent) if (node === parent) return true;
      return false;
    },
    direct(hit, old) {
      directed = true;
      const n = hit.node;
      transfer(n.page);
      if (old && old.block !== hit.block && leaves.has(old.block)) present(old.node, true);
      renderRoot(n.root);
      const host = uniqueHost(n.ref.id);
      if (host && scroll.clientHeight) {
        const pane = scroll.getBoundingClientRect(),
          box = host.getBoundingClientRect();
        if (box.bottom <= pane.top || box.top >= pane.bottom) scroll.scrollTop += box.top - pane.top;
      }
      const leaf = leaves.get(hit.block);
      if (leaf) bands.navigate(leaf, hit);
    },
    recheckStructure() {
      if (ordinary !== undefined) observeLayoutChanges();
      if (page) page = tree().nodes.get(page.ref.id);
      const valid = new Set([...tree().nodes.values()].map((n) => n.identity));
      for (const key of expanded) if (!valid.has(key)) expanded.delete(key);
      for (const key of edges.keys()) if (!valid.has(key)) edges.delete(key);
      if (glossMount && !tree().nodes.has(glossMount.root.id)) closeGloss();
    },
    arrival(id) {
      if (!union.size) return;
      arrivals.add(id);
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (!live()) return;
        const roots = new Set();
        for (const key of arrivals) {
          const n = tree()?.nodes.get(key);
          if (n) roots.add(n.root);
        }
        arrivals.clear();
        for (const n of roots) renderRoot(n);
      });
    },
    depart(id, host) {
      if (controls.get(id)?.host === host) clearControl(id);
      clearLeaf(id);
      if (page?.ref.id === id) {
        page = undefined;
        move = -1;
        directed = false;
      }
    },
  };
}
