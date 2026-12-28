/** Flint owns this short-lived authoring surface. Native lease records are
 * authoritative. Closing the surface releases its local inventory, captured
 * occurrence, preview and callbacks without writing a Document.
 * Glossary. [Gap](../../../ontology/glossary.md#term-text-gap) counts preceding
 * Unicode scalars in one Block. A [use](../../../ontology/glossary.md#term-property)
 * has a stable identity across its distinct parts. */
import type { Resource } from '../../application/resource-contracts.mts';
import { segmentLogicalWords } from '../../html/cell-runs.ts';
import {
  gloss,
  articulation,
  confirmGlossDeletion,
  previewGlossDeletion,
  type Articulation,
  type GlossCapture,
} from '../../extensions/gloss.mts';
import type { FlintTabs } from './flint-tabs.mts';
import { prepareCharacterPlacement } from './flint-ink-authoring.mts';

const guidance = 'Select editable text or place the caret in a word.';

/** Read just the active Block on an explicit word request. Convert both
 * UTF-16 boundaries back to scalar gaps, including astral letters. */
function captureWord(lease: Resource, block: string, at: number) {
  const editor = lease.editor({ owner: lease.owner, id: block });
  const text = editor.read(),
    words = segmentLogicalWords(text);
  const unit = editor.unitAt(at);
  let word = words.containing(unit);
  if (!word?.isWordLike && unit) word = words.containing(unit - 1);
  if (!word?.isWordLike) throw Error(guidance);
  const start = Array.from(text.slice(0, word.index)).length;
  return { block, start, end: start + Array.from(word.segment).length };
}

/** A textarea displays LF. Preserve untouched CR or CRLF separators on
 * both sides of the changed interval instead of normalising saved prose. */
export function preserveSeparators(raw: string, display: string) {
  const units = raw.match(/\r\n|[\s\S]/g) ?? [];
  const prior = raw.replace(/\r\n?/g, '\n');
  let left = 0,
    right = 0;
  while (left < prior.length && prior[left] === display[left]) left++;
  while (
    right < Math.min(prior.length, display.length) - left &&
    prior[prior.length - 1 - right] === display[display.length - 1 - right]
  )
    right++;
  return (
    units.slice(0, left).join('') +
    display.slice(left, display.length - right) +
    units.slice(units.length - right).join('')
  );
}

/** Mount only three entry points. Each invocation takes a synchronous,
 * revision-bound inventory on demand. Nothing subscribes to ordinary typing. */
export function mountFlintGloss(toolbar: HTMLElement, tabs: FlintTabs, lifetime: AbortSignal) {
  const doc = toolbar.ownerDocument;
  let dismiss: (() => void) | undefined;
  const withdrawPanel = () => dismiss?.();
  lifetime.addEventListener('abort', withdrawPanel, { once: true });
  const notice = doc.createElement('output');
  notice.setAttribute('aria-live', 'polite');
  toolbar.append(notice);

  for (const action of ['Gloss', 'Inspect Gloss', 'Unattached Glosses']) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = action;
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.onclick = () => {
      if (dismiss) {
        notice.textContent = 'Finish or cancel the open Gloss first.';
        return;
      }
      notice.textContent = '';
      try {
        openPanel(action, button);
      } catch (error) {
        withdrawPanel();
        notice.textContent = error instanceof Error ? error.message : guidance;
      }
    };
    toolbar.append(button);
  }

  /** Pin the actual selection before moving focus. A detached inspection
   * needs only owner membership. All text gestures refuse ambiguous sources. */
  function openPanel(action: string, button: HTMLButtonElement) {
    if (!tabs.hasSelection()) throw Error('Open an editable Document first.');
    const lease = tabs.currentFile().client.lease;
    const view = tabs.currentEdition()!;
    const revision = lease.revision;
    const session = new AbortController();
    const panel = doc.createElement('div');
    panel.className = 'gloss-compact';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', action);
    panel.setAttribute('popover', 'manual');
    const body = doc.createElement('div'),
      status = doc.createElement('output');
    status.setAttribute('role', 'status');
    panel.append(body, status);
    toolbar.append(panel);
    let releasePreview: (() => void) | undefined;
    let restore = () => button.focus();
    let composing = false;
    let committed = false;
    let cancel: () => void;
    const close = () => {
      if (session.signal.aborted) return;
      session.abort();
      releasePreview?.();
      panel.remove();
      notice.textContent = '';
      dismiss = undefined;
    };
    dismiss = close;
    // A lease can end without the toolbar being destroyed. Release inventory
    // then, even when no further input arrives. Dirty delivery does no work.
    session.signal.addEventListener(
      'abort',
      lease.subscribeOwner('dirty', () => {}, close),
      { once: true },
    );
    const finish = () => {
      close();
      if (!lifetime.aborted && tabs.currentEdition() === view) restore();
    };
    const success = () => {
      committed = true;
      finish();
    };
    cancel = finish;
    const check = () => {
      session.signal.throwIfAborted();
      if (tabs.currentEdition() !== view || lease.closed || lease.revision !== revision)
        throw Error('Source changed. Copy your draft and select again.');
    };
    function showError(error: unknown) {
      status.textContent = error instanceof Error ? error.message : 'Action unavailable';
    }
    function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', parent: HTMLElement = body) {
      const node = doc.createElement(tag);
      node.textContent = text;
      parent.append(node);
      return node;
    }
    function control(label: string, invoke: () => void, parent: HTMLElement = body) {
      const b = element('button', label, parent);
      b.type = 'button';
      b.onclick = () => {
        if (!composing)
          try {
            invoke();
          } catch (error) {
            showError(error);
          }
      };
      return b;
    }
    function reset(title: string) {
      body.replaceChildren();
      status.textContent = '';
      element('strong', title);
      cancel = finish;
    }
    panel.addEventListener('keydown', (event) => {
      if (composing || event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        cancel();
      }
    });
    const definitions = lease.targets(lease.root, gloss.definitions);
    const headers = lease.semantics.headers(gloss.attachment);
    const counts = new Map<string, number>();
    for (const h of headers) counts.set(String(h.value), (counts.get(String(h.value)) ?? 0) + 1);
    const rows = definitions.map((ref) => ({
      ref,
      value: articulation(lease, ref),
      count: counts.get(ref.id) ?? 0,
    }));
    check();
    type Row = (typeof rows)[number];
    let capture: GlossCapture | undefined;
    let sourceSignal = session.signal;
    panel.showPopover();

    /** The deletion screen describes every native participant. Renewed
     * evidence requires a new confirmation. A self-link appears once. */
    function reviewDelete(row: Row, back: () => void) {
      check();
      const proof = previewGlossDeletion(lease, row.ref);
      reset('Delete Gloss?');
      element('p', row.value.raw + ' · ' + row.ref.id);
      element(
        'p',
        proof.uses.length +
          ' uses · ' +
          proof.edges.length +
          ' relationships. Other Glosses and source text survive.',
      );
      for (const p of proof.uses)
        element(
          'div',
          'Use ' +
            lease.semantics.authoredId(p.id) +
            ' · ' +
            p.segments
              .map((part) => {
                const a = part.anchor;
                return part.block + ' ' + (a.kind === 'range' ? a.start + '–' + a.end : a.at);
              })
              .join(', '),
        );
      for (const peer of rows)
        if (
          peer.ref.id !== row.ref.id &&
          proof.edges.some((edge) => edge.source === peer.ref.id || edge.target === peer.ref.id)
        )
          element('div', 'Kept ' + peer.value.raw + ' · ' + peer.ref.id);
      for (const edge of proof.edges)
        element('div', edge.id + ' · ' + edge.source + ' → ' + edge.predicate + ' → ' + edge.target);
      cancel = back;
      control('Cancel', back).focus();
      control('Delete Gloss', () => {
        check();
        confirmGlossDeletion(lease, proof, sourceSignal);
        success();
      });
    }

    /** Preserve the same input node and unsent text across reuse and
     * deletion previews. Explicit controls choose meaning independently
     * of the visible list of reusable labels. */
    function edit(row?: Row, use?: number) {
      reset(row ? 'Edit Gloss' : 'New Gloss');
      const initial = row?.value;
      if (row) element('p', 'Shared by ' + row.count + ' uses · ' + row.ref.id);
      const input = element('textarea');
      input.setAttribute('aria-label', 'Gloss wording');
      let raw = initial?.raw ?? '';
      input.value = raw;
      input.rows = 3;
      let reading: Articulation['interpretation'] = initial?.interpretation ?? 'plain';
      const choices = element('div');
      const matches = element('div');
      const labels = new Set(['motif', 'evidence', 'question', 'entity', 'for-ai']);
      for (const { value } of rows)
        if (value.interpretation === 'prefix') labels.add(value.raw.slice(0, value.raw.indexOf(':')));
      // Only keyboard movement or an explicit click selects a candidate.
      // The prefix scan stops at six visible options to fit this small panel.
      let selected = -1;
      function refresh() {
        selected = -1;
        input.removeAttribute('aria-activedescendant');
        const colon = raw.indexOf(':');
        if (colon <= 0) reading = 'plain';
        choices.replaceChildren();
        if (colon > 0)
          for (const kind of ['plain', 'prefix'] as const) {
            const choice = control(
              kind === 'plain' ? 'Plain text' : 'Type and wording',
              () => {
                reading = kind;
                refresh();
                input.focus();
              },
              choices,
            );
            choice.setAttribute('aria-pressed', String(reading === kind));
          }
        matches.replaceChildren();
        const query = raw.slice(0, colon < 0 ? raw.length : colon).toLowerCase();
        for (const label of labels) {
          if (!label.toLowerCase().startsWith(query)) continue;
          const match = control(
            label,
            () => {
              raw = label + ':' + (colon >= 0 ? raw.slice(colon + 1) : raw);
              input.value = raw;
              reading = 'prefix';
              refresh();
              input.focus();
            },
            matches,
          );
          match.id = 'gloss-choice-' + matches.childElementCount;
          if (matches.childElementCount === 6) break;
        }
      }
      input.addEventListener('compositionstart', () => {
        composing = true;
      });
      input.addEventListener('compositionend', () => {
        composing = false;
      });
      input.oninput = () => {
        const priorPrefix = raw.slice(0, raw.indexOf(':'));
        raw = preserveSeparators(raw, input.value);
        if (priorPrefix !== raw.slice(0, raw.indexOf(':'))) reading = 'plain';
        refresh();
      };
      refresh();
      const commit = control('Commit', () => {
        check();
        sourceSignal.throwIfAborted();
        const value = { ...initial, raw, interpretation: reading };
        if (row)
          lease.changeBlockProperty(row.ref, { kind: 'set', type: gloss.articulation, value }, revision);
        else
          lease.dispatch(
            { owner: lease.owner, id: capture!.block },
            'gloss/create@1',
            { ...capture, ...value },
            { epoch: lease.epoch, revision },
            undefined,
            undefined,
            sourceSignal,
          );
        success();
      });
      input.onkeydown = (event) => {
        if (event.isComposing || composing || event.keyCode === 229) return;
        const options = Array.from(matches.querySelectorAll('button'));
        if (
          options.length &&
          !event.shiftKey &&
          !input.value.includes('\n') &&
          (event.key === 'ArrowDown' || event.key === 'ArrowUp')
        ) {
          event.preventDefault();
          const step = event.key === 'ArrowDown' ? 1 : -1;
          selected =
            selected < 0
              ? step === 1
                ? 0
                : options.length - 1
              : (selected + step + options.length) % options.length;
          options.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)));
          input.setAttribute('aria-activedescendant', options[selected].id);
          return;
        }
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault();
          event.stopPropagation();
          (options[selected] ?? commit).click();
        }
      };
      control('Cancel', finish);
      const back = () => {
        const nodes = [...body.childNodes];
        return () => {
          body.replaceChildren(...nodes);
          cancel = finish;
          input.focus();
        };
      };
      if (row) {
        const requireSettled = () => {
          check();
          if (initial?.raw !== raw || initial.interpretation !== reading)
            throw Error('Commit or cancel your wording change first.');
        };
        if (use !== undefined)
          control('Detach this use', () => {
            requireSettled();
            const resume = back();
            const parts = lease.semantics.property(use)?.segments.length;
            reset('Detach ' + parts + ' part(s)? Keep this Gloss and its links.');
            cancel = resume;
            control('Cancel', resume).focus();
            control('Detach', () => {
              check();
              lease.semantics.dispatch({ kind: 'removeProperty', property: use }, revision, sourceSignal);
              success();
            });
          });
        control('Delete Gloss', () => {
          requireSettled();
          reviewDelete(row, back());
        });
      } else {
        const list = element('details');
        element('summary', 'Use existing Gloss', list);
        for (const other of rows)
          control(
            (other.value.raw || 'Untitled') + ' · ' + other.count + ' uses · ' + other.ref.id,
            () => {
              check();
              const resume = back();
              reset('Reuse this Gloss?');
              element('p', other.value.raw + ' · ' + other.count + ' existing uses · ' + other.ref.id);
              for (const h of headers)
                if (h.value === other.ref.id)
                  element(
                    'div',
                    'Use ' +
                      lease.semantics.authoredId(h.id) +
                      ' · ' +
                      lease.semantics
                        .property(h.id)!
                        .segments.map((p) => p.block)
                        .join(', '),
                  );
              if (raw) element('p', 'Reuse will discard this draft. Cancel to keep writing.');
              cancel = resume;
              control('Cancel', resume).focus();
              control('Reuse Gloss', () => {
                check();
                const { block, start, end } = capture!;
                lease.semantics.dispatch(
                  {
                    kind: 'createProperty',
                    owner: { kind: 'document' },
                    type: gloss.attachment,
                    value: other.ref.id,
                    segments: [{ block, anchor: { kind: 'range', start, end } }],
                  },
                  revision,
                  sourceSignal,
                );
                success();
              });
            },
            list,
          );
      }
      element('small', 'Save excludes this draft. Shift-Enter adds a line.');
      input.focus();
    }

    if (action === 'Unattached Glosses') {
      reset(action);
      for (const row of rows)
        if (!row.count) control((row.value.raw || 'Untitled') + ' · ' + row.ref.id, () => edit(row));
      if (!rows.some((r) => !r.count)) element('p', 'No unattached Glosses.');
      control('Close', finish);
      body.querySelector('button')?.focus();
      return;
    }
    const passage = view.captureSelection(session.signal);
    const block = passage.selection?.block ?? passage.caret?.block;
    const surface = block && view.surfaceFor(block);
    if (!block || !surface || !passage.current?.() || surface.composing()) throw Error(guidance);
    // Choose the side opposite the invocation. This single layout read
    // happens on explicit opening only, never on scroll or text input.
    const origin = doc.getSelection();
    if (
      origin?.rangeCount &&
      origin.getRangeAt(0).getBoundingClientRect().left > doc.documentElement.clientWidth / 2
    )
      panel.style.inset = '15vh auto auto 4vw';
    const direction = surface.selection();
    if (!direction) throw Error(guidance);
    sourceSignal = AbortSignal.any([session.signal, surface.signal]);
    restore = () => {
      if (!surface.signal.aborted && !lease.closed && lease.revision === revision + Number(committed))
        surface.restore(direction.anchor, direction.head, true);
      else button.focus();
    };
    if (action === 'Gloss') {
      const range = passage.selection ?? captureWord(lease, block, passage.caret!.at);
      const anchor = { kind: 'range' as const, start: range.start, end: range.end };
      prepareCharacterPlacement(lease, block, anchor);
      capture = {
        ...range,
        epoch: lease.epoch,
        revision,
        wording: lease.editor({ owner: lease.owner, id: block }).readRange(range.start, range.end),
      };
      releasePreview = passage.preview([range]);
      edit();
    } else {
      const hits = lease.semantics.query(
        block,
        passage.selection
          ? { kind: 'intersect', start: passage.selection.start, end: passage.selection.end }
          : { kind: 'at', at: passage.caret!.at },
      );
      const ids = new Set(hits.filter((h) => h.header.type === gloss.attachment).map((h) => h.header.id));
      reset('Glosses here');
      for (const id of ids) {
        const row = rows.find((r) => r.ref.id === lease.semantics.property(id)?.value);
        if (!row) throw Error('Gloss unavailable');
        control((row.value.raw || 'Untitled') + ' · ' + lease.semantics.authoredId(id), () => edit(row, id));
      }
      if (!ids.size) element('p', 'No Gloss here.');
      control('Close', finish);
      body.querySelector('button')?.focus();
    }
  }
}
