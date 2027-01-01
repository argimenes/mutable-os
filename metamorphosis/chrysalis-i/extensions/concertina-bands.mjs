/** Clip intact native Text sections. Own one shared fragment demand per
 * represented Text, no copied content, drawing layer or editor selection.
 * Glossary
 * [Fragment](../../ontology/glossary.md#term-fragment) is a native range box.
 * [Gap](../../ontology/glossary.md#term-text-gap) counts Text scalars. */
export function mountConcertinaBands(scroll, signal, publish, edges, preserveTextEdge) {
  const visible = new Map(); // Text node → its current fragment demand and cleanup
  const pending = new Set(); // only requests waiting for their first valid image
  const unavailable = new Set();
  let movement;
  function cancelMovement() {
    movement = undefined;
  }
  /** Return the original wrapper to natural flow. When editing, compensate
   * for the inner scroll Chrome already used to place the live caret. */
  function clear(node, preserve = false) {
    const active = visible.get(node);
    if (!active) return;
    visible.delete(node);
    pending.delete(active);
    unavailable.delete(active);
    active.dispose(preserve);
  }

  /** Measure a representative in the native shared frame, then change only
   * its outer section in Paint. For a second distant Segment in the same
   * Block this replaces the demand while leaving the DOM Text in place. */
  function show(node, hit) {
    const { inspection, surface } = node;
    const revision = surface.editor.revision;
    const current = visible.get(node);
    if (current?.revision === revision && current.segment === hit.segment) return;
    clear(node);
    const article = surface.element.closest('section');
    if (!article || !inspection || surface.signal.aborted) return;
    const frame = inspection.frame.reactions();
    const start = hit.anchor.start ?? hit.anchor.at;
    const interval = { start, end: hit.anchor.end ?? start };
    // Edge choices refer to one placement and representative. Temporary
    // natural layout during editing or Page transfer keeps the intention,
    // never its pixel values. A different representative starts closed.
    if (edges.get(node.identity)?.segment !== hit.segment) edges.delete(node.identity);
    const intent = edges.get(node.identity) ?? { segment: hit.segment, above: false, below: false };
    const controls = new Map();
    let preserveLine = false; // only the next paint requested by an edge gesture
    function edgeButton(side, eligible) {
      if (!eligible) {
        controls.get(side)?.remove();
        controls.delete(side);
        intent[side] = false;
        return;
      }
      let button = controls.get(side);
      if (!button) {
        button = article.ownerDocument.createElement('button');
        button.type = 'button';
        button.className = 'concertina-edge';
        button.dataset.edge = side;
        article.parentElement.append(button);
        controls.set(side, button);
        button.onclick = () => {
          if (!live()) return;
          preserveLine = true;
          intent[side] = !intent[side];
          edges.set(node.identity, intent);
          schedule();
        };
      }
      button.setAttribute('aria-expanded', String(intent[side]));
      button.textContent = (intent[side] ? 'Collapse ' : 'Expand ') + side;
    }
    const before = article.scrollTop;
    const paintKey = {};
    const entry = { segment: hit.segment, revision, schedule, dispose, hit, node };
    visible.set(node, entry);
    pending.add(entry);
    const demand = inspection.requestFragments(frame, interval, schedule);
    const live = () => !signal.aborted && visible.get(node) === entry && !surface.signal.aborted;
    function schedule() {
      if (live()) frame.enqueue('measure', entry, measure);
    }
    function measure() {
      if (!live()) return;
      const snapshot = demand.read();
      if (!snapshot || snapshot.status === 'pending') return;
      const project = inspection.projectViewportBoxes();
      const boxes =
        snapshot.status === 'exact' && project ? snapshot.fragments.map((box) => project(box)) : [];
      const rect = article.getBoundingClientRect();
      const scale = article.offsetHeight ? rect.height / article.offsetHeight : 0;
      const style = getComputedStyle(surface.element);
      const line = parseFloat(style.lineHeight);
      const valid =
        boxes.length && scale > 0 && Number.isFinite(line) && style.writingMode === 'horizontal-tb';
      const top = (Math.min(...boxes.map((box) => box.top)) - rect.top) / scale + article.scrollTop;
      const bottom = (Math.max(...boxes.map((box) => box.bottom)) - rect.top) / scale + article.scrollTop;
      const natural = article.scrollHeight;
      const height = Math.min(natural, Math.ceil(bottom - top + 4 * line));
      const offset = Math.max(0, Math.min(Math.floor(top - 2 * line), natural - height));
      const canClip = valid && natural - height >= line;
      const upper = intent.above ? 0 : offset;
      const lower = intent.below ? natural : offset + height;
      // A Page can end with the long Text itself. Its last lines may
      // already be visible on return when the first crop would move the
      // entire excerpt above the pane. Keep the following content steady
      // just as when the whole Text is already above the reading edge.
      // Project only to choose the landmark. The viewport measures the
      // actual change, including margins and any browser scroll clamping.
      let preserveFollowingEdge = false;
      if (!movement && pending.has(entry) && canClip && lower - upper < natural) {
        const paneTop = scroll.getBoundingClientRect().top + scroll.clientTop;
        const croppedBottom = rect.top + (lower - upper) * scale;
        preserveFollowingEdge = rect.bottom <= paneTop ||
          (rect.bottom <= paneTop + scroll.clientHeight && croppedBottom <= paneTop);
      }
      frame.enqueue('paint', paintKey, () => {
        if (!live() || revision !== surface.editor.revision) return;
        if (preserveLine) {
          preserveLine = false;
          preserveTextEdge(surface.element);
        } else if (preserveFollowingEdge && !movement) preserveTextEdge(surface.element, node.ref);
        pending.delete(entry);
        if (valid) unavailable.delete(entry);
        else unavailable.add(entry);
        if (canClip) {
          edgeButton('above', offset > 0);
          edgeButton('below', offset + height < natural);
          if (intent.above && intent.below) {
            // The complete native section has its intrinsic height including
            // ordinary margin collapse. Keep both controls independently live.
            resetSection();
            publish();
            if (movement === node) reveal();
            return;
          }
          article.style.setProperty('--concertina-height', lower - upper + 'px');
          article.dataset.concertinaBand = '';
          article.scrollTop = upper;
          article.toggleAttribute('data-concertina-above', offset > 0);
          article.toggleAttribute('data-concertina-below', offset + height < natural);
        } else {
          if (valid) {
            edgeButton('above', false);
            edgeButton('below', false);
            edges.delete(node.identity);
          }
          resetSection();
        }
        publish();
        if (movement === node) reveal();
      });
    }
    function resetSection() {
      if (!article.hasAttribute('data-concertina-band')) return;
      article.removeAttribute('data-concertina-band');
      article.removeAttribute('data-concertina-above');
      article.removeAttribute('data-concertina-below');
      article.style.removeProperty('--concertina-height');
      article.scrollTop = before;
    }
    /** Reproject after the crop moves. Reveal only the owning pane, never
     * the Desktop or another Edition of this Document. */
    function reveal() {
      frame.enqueue('measure', paintKey, () => {
        if (!live() || movement !== node) return;
        const result = demand.read();
        const project = inspection.projectViewportBoxes();
        const box =
          result?.status === 'exact' && result.fragments.length && project
            ? project(result.fragments[0])
            : article.getBoundingClientRect();
        const pane = scroll.getBoundingClientRect();
        const distance =
          box.top < pane.top || box.height > pane.height
            ? box.top - pane.top
            : Math.max(0, box.bottom - pane.bottom);
        frame.enqueue('paint', entry, () => {
          if (live() && movement === node) {
            movement = undefined;
            if (distance) scroll.scrollTop += distance;
          }
        });
      });
    }
    entry.reveal = reveal;
    function dispose(preserve) {
      for (const control of controls.values()) control.remove();
      demand.release();
      frame.dispose();
      const shift = article.scrollTop - before;
      resetSection();
      if (preserve && shift) scroll.scrollTop += shift;
    }
    schedule();
  }
  return {
    show,
    clear,
    cancelMovement,
    navigate(node, hit) {
      movement = node;
      const entry = visible.get(node);
      if (!entry) return;
      if (entry.revision !== node.surface.editor.revision) show(node, hit);
      else if (!pending.has(entry)) entry.reveal();
    },
    resumePending() {
      for (const entry of [...pending])
        if (entry.revision !== entry.node.surface.editor.revision) show(entry.node, entry.hit);
    },
    status: () =>
      pending.size
        ? ' · positioning…'
        : unavailable.size
          ? ' · exact line unavailable, showing full Text'
          : '',
    invalidate(node) {
      const active = visible.get(node);
      if (active) {
        clear(node);
        show(node, active.hit);
      }
    },
    layout() {
      for (const entry of [...visible.values()]) {
        clear(entry.node);
        show(entry.node, entry.hit);
      }
    },
    reset() {
      cancelMovement();
      for (const node of visible.keys()) clear(node);
    },
  };
}
