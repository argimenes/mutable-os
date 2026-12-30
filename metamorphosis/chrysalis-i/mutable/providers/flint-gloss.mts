/** A single, on-demand Flint panel borrows one native occurrence. A draft
 * uses an independent writer until explicit Commit. Resident body editors
 * borrow the received container and its children from the original Open.
 *
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is one mounted view.
 * [Gap](../../../ontology/glossary.md#term-text-gap) counts scalars from this Block's start.
 * [Property](../../../ontology/glossary.md#term-property) identifies a complete association. */
import { mountLocalReferences } from './flint-local-references.mts';
import type { Ref, Editor } from '../../sdk.ts';
import { segmentLogicalWords } from '../../html/cell-runs.ts';
import {
  gloss,
  validType,
  beginGlossDraft,
  inspectGloss,
  previewRemoval,
  confirmRemoval,
} from '../../extensions/gloss.mts';
import type { FlintTabs } from './flint-tabs.mts';
import { prepareCharacterPlacement } from './flint-ink-authoring.mts';

import { mountDraftContent, type HeldGloss } from './flint-gloss-draft.mts';
import { mountGlossType } from './flint-gloss-type.mts';
import { formattingControls, toggleInkFormatting } from './flint-context-menu.mts';
import { inkInsert } from '../../extensions/ink-repertoire-commands.mts';

const instruction = 'Select editable text or place the caret in a word.';
/** Resolve just the invoking Block, translating the word breaker's UTF-16
 * offsets back to scalar gaps. Prefer a word on the right at a shared gap. */
function captureWord(editor: Editor, at: number) {
  const words = segmentLogicalWords(editor.read());
  const unit = editor.unitAt(at);
  const right = words.containing(unit);
  const word = right?.isWordLike ? right : unit > 0 ? words.containing(unit - 1) : undefined;
  if (!word?.isWordLike) throw Error(instruction);
  return { start: editor.scalarAt(word.index), end: editor.scalarAt(word.index + word.segment.length) };
}

/** Install explicit commands once per Window. No source enumeration or
 * revision listener survives the demand that requested it. */
export function mountFlintGloss(toolbar: HTMLElement, tabs: FlintTabs, lifetime: AbortSignal) {
  const doc = toolbar.ownerDocument;
  let active: HTMLElement | undefined;
  let held: HeldGloss | undefined;
  const resume = doc.createElement('button');
  resume.hidden = true;
  resume.textContent = 'Resume draft';
  resume.onpointerdown = (e) => e.preventDefault();
  resume.onclick = () => (active ? active.focus() : openPanel('Create Gloss', resume));
  toolbar.append(resume);
  const protectedWork = () =>
    !!held &&
    (held.draft.graph.revision > 0 ||
      held.provisional !== undefined ||
      ['pending', 'unresolved'].includes(held.draft.status()));
  function disposeHeld() {
    held?.draft.discard();
    held = undefined;
    resume.hidden = true;
  }
  lifetime.addEventListener(
    'abort',
    () => {
      if (held?.draft.status() !== 'unresolved') disposeHeld();
    },
    { once: true },
  );
  for (const mode of ['Create Gloss', 'Inspect Gloss', 'Unattached Glosses', 'Local References']) {
    const trigger = doc.createElement('button');
    trigger.textContent = mode;
    toolbar.append(trigger);
    trigger.onpointerdown = (e) => e.preventDefault();
    trigger.onclick = () => {
      if (active) {
        active.focus();
        return;
      }
      openPanel(mode, trigger);
    };
  }
  /** Capture before moving focus, then retain a bounded session. A stale
   * draft stays selectable until the author closes the panel. */
  function openPanel(
    mode: string,
    trigger: HTMLButtonElement,
    created?: Ref,
    returnFocus?: () => void,
    reference?: {
      selected: string;
      remove?: Ref;
      passage?: () => { block: string; start: number; end: number };
    },
  ) {
    const session = new AbortController();
    const signal = AbortSignal.any([session.signal, lifetime]);
    const panel = doc.createElement('section');
    panel.className = 'satellite-editor';
    panel.tabIndex = -1;
    panel.popover = 'manual';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', mode);
    active = panel;
    function element<K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement, text = '') {
      const el = doc.createElement(tag);
      el.textContent = text;
      parent.append(el);
      return el;
    }
    const bar = element('header', panel);
    element('strong', bar, mode);
    const message = element('div', panel);
    message.setAttribute('role', 'status');
    const content = element('div', panel);
    const cleanup: (() => void)[] = [];
    let restore = () => trigger.focus();
    let composing = false;
    function close() {
      if (session.signal.aborted) return;
      session.abort();
      active = undefined;
      for (const release of cleanup.reverse()) release();
      panel.remove();
    }
    function finish() {
      close();
      if (!lifetime.aborted) restore();
    }
    function attempt(run: () => void) {
      try {
        signal.throwIfAborted();
        run();
      } catch (error) {
        message.textContent = error instanceof Error ? error.message : String(error);
      }
    }
    function button(parent: HTMLElement, name: string, run: () => void) {
      const b = element('button', parent, name);
      b.type = 'button';
      b.onclick = () => {
        if (!composing) attempt(run);
      };
      return b;
    }
    let presenting: HeldGloss | undefined;
    function discardAndFinish() {
      if (presenting) disposeHeld();
      finish();
    }
    let hasUnsent = () => false;
    // The prompt borrows focus only. Keep this separate from the source
    // selection restored on terminal panel dismissal.
    let rememberAuthoringFocus: () => () => void = () => () => {};
    let resumeEditing: (() => void) | undefined;
    const discard = element('div', panel);
    discard.hidden = true;
    element('span', discard, 'Discard unsent changes? ');
    button(discard, 'Keep editing', () => {
      discard.hidden = true;
      const resume = resumeEditing;
      resumeEditing = undefined;
      resume?.();
    });
    button(discard, 'Discard draft', discardAndFinish);
    let cancelReferenceChild: (() => boolean) | undefined;
    function requestClose() {
      if (cancelReferenceChild?.()) return;
      if (presenting && ['pending', 'unresolved'].includes(presenting.draft.status()))
        throw Error('Resolve the pending Commit before discard.');
      if (!hasUnsent()) return discardAndFinish();
      if (discard.hidden) resumeEditing = rememberAuthoringFocus();
      discard.hidden = false;
      discard.querySelector('button')?.focus();
    }
    const cancel = button(bar, 'Cancel', requestClose);
    // Preserve the directed selection until requestClose can capture it.
    cancel.onpointerdown = (event) => {
      if (presenting && !composing) event.preventDefault();
    };
    lifetime.addEventListener('abort', close, { once: true, signal: session.signal });
    panel.addEventListener('compositionstart', () => (composing = true));
    panel.addEventListener('compositionend', () => (composing = false));
    panel.onkeydown = (e) => {
      if (composing || e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        requestClose();
      }
    };
    /** A fresh panel borrows the same graph. Source status follows only
     * the original lease, never a similarly named tab or a matching word. */
    function showDraft(record: HeldGloss, releasePreview?: () => void) {
      presenting = record;
      const { draft } = record;
      const lease = draft.lease;
      const sameOpen = () =>
        tabs.hasSelection() && tabs.currentFile().client.lease === lease && !lease.closed;
      hasUnsent = protectedWork;
      button(bar, 'Hide draft', finish);
      const excerpt = element('blockquote', content);
      const context = element('small', content);
      const type = mountGlossType(
        content,
        sameOpen() ? lease : undefined,
        record.provisional ?? draft.type(),
      );
      type.addEventListener('input', () => {
        record.provisional = type.value;
      });
      function complete() {
        if (composing) throw Error('Finish composing first');
        draft.setType(type.value);
        record.provisional = undefined;
      }
      for (const event of ['change', 'blur'])
        type.addEventListener(event, () => {
          if (type.value !== (draft.type() ?? '') || record.provisional !== undefined) {
            record.provisional = type.value;
            attempt(complete);
          }
        });
      cleanup.push(
        draft.graph.subscribe(() => {
          if (record.provisional === undefined && type.value !== (draft.type() ?? ''))
            type.value = draft.type() ?? '';
        }),
      );
      element('strong', content, 'Content').className = 'gloss-content-title';
      rememberAuthoringFocus = mountDraftContent(content, tabs.registry, draft, signal, button);
      element('small', content, 'This draft stays in memory. Saving the Document excludes it.');
      const actions = element('div', content);
      const review = element('div', content);
      const commit = button(actions, 'Commit', () => {
        complete();
        if (!sameOpen()) throw Error('Return to the original Open.');
        let result: Ref;
        try {
          result = draft.commit(signal);
        } catch (error) {
          refreshSource();
          throw error;
        }
        if (draft.status() === 'retained') {
          refreshSource();
          return;
        }
        // Resume may have come from a button that now disappears. Restore
        // only the confirmed source on the same still-live occurrence.
        const { block, start, end } = draft.source;
        const surface = sameOpen() ? tabs.currentEdition()?.surfaceFor(block) : undefined;
        const prior = restore;
        restore = () => {
          if (
            surface &&
            sameOpen() &&
            !surface.signal.aborted &&
            !surface.composing() &&
            end <= surface.editor.length &&
            surface.editor.readRange(start, end) === draft.source.wording
          )
            surface.restore(start, end, true);
          else prior();
        };
        held = undefined;
        resume.hidden = true;
        close();
        if (!lifetime.aborted && sameOpen()) openPanel('Edit Gloss', trigger, result, restore);
      });
      commit.className = 'gloss-commit';
      const reconfirm = button(actions, 'Reconfirm source', () => {
        draft.reconfirm();
        refreshSource();
      });
      const checkResult = button(actions, 'Check result', () => {
        message.textContent = draft.inspect();
      });
      const nominate = button(actions, 'Review new selection', () => {
        const view = tabs.currentEdition(),
          passage = view?.captureSelection(signal);
        const block = passage?.selection?.block ?? passage?.caret?.block;
        const surface = block && view?.surfaceFor(block);
        if (!sameOpen() || !surface || !passage?.current?.() || !block || surface.composing())
          throw Error(instruction);
        const { start, end } = passage.selection ?? captureWord(surface.editor, passage.caret!.at);
        prepareCharacterPlacement(lease, block, { kind: 'range', start, end });
        const revision = lease.revision;
        review.replaceChildren();
        element('blockquote', review, surface.editor.readRange(start, end));
        element('small', review, block + ' [' + start + ', ' + end + ')');
        button(review, 'Confirm new source', () => {
          if (!sameOpen() || surface.signal.aborted || revision !== lease.revision)
            throw Error('Review the current selection again.');
          draft.selectSource({ block, start, end });
          previous = '';
          releasePreview?.();
          review.replaceChildren();
          refreshSource();
        });
      });
      nominate.onpointerdown = (e) => e.preventDefault();
      /** Only a stale-state transition changes the panel. Do not reread the
       * source for subsequent unrelated keystrokes or update a draft inventory. */
      let previous = '';
      function refreshSource() {
        if (signal.aborted) return;
        const status = draft.status();
        if (status === 'pending') return;
        const state = !sameOpen() && !['retained', 'unresolved'].includes(status) ? 'withdrawn' : status;
        const { block, start, end, wording } = draft.source;
        if (previous === state) return;
        previous = state;
        if (state !== 'ready') releasePreview?.();
        excerpt.textContent = wording;
        context.textContent = lease.key + ' · ' + block + ' [' + start + ', ' + end + ')';
        if (state === 'reconfirm') {
          const editor = lease.editor({ owner: lease.owner, id: block });
          context.textContent +=
            ' · ' + editor.readRange(Math.max(0, start - 24), Math.min(editor.length, end + 24));
        }
        commit.disabled = state !== 'ready';
        reconfirm.hidden = state !== 'reconfirm';
        checkResult.hidden = state !== 'unresolved';
        nominate.hidden = !['changed', 'unavailable', 'reconfirm'].includes(state);
        message.textContent =
          state === 'ready'
            ? ''
            : state === 'withdrawn'
              ? 'Original source withdrawn. This draft remains in memory.'
              : state === 'reconfirm'
                ? 'Document changed. Review the unchanged source and reconfirm.'
                : state === 'unresolved'
                  ? draft.inspect()
                  : state === 'retained'
                    ? 'Gloss committed · ' +
                      draft.result?.id +
                      '. ' +
                      draft.notice +
                      ' Draft retained. Copy before discarding.'
                    : 'Source changed or unavailable. Select current text and review it.';
      }
      if (!lease.closed) cleanup.push(lease.subscribeOwner('revision', refreshSource, refreshSource));
      refreshSource();
    }
    doc.body.append(panel);
    panel.showPopover();
    attempt(() => {
      if (mode === 'Create Gloss' && held) {
        cleanup.push(tabs.onGlossWithdrawal(close));
        showDraft(held);
        return;
      }
      const lease = tabs.currentFile().client.lease,
        view = tabs.currentEdition(),
        revision = lease.revision;
      if (!view) throw Error(instruction);
      // Local navigation does not borrow the editable selection or read
      // passage headers until explicitly asked for a source.
      if (mode === 'Local References') {
        cleanup.push(tabs.onGlossWithdrawal(close));
        panel.classList.add('local-references');
        cancel.textContent = 'Close';
        cancelReferenceChild = mountLocalReferences(tabs, {
          host: content,
          message,
          signal,
          initial: reference?.selected,
          openAgain() {
            close();
            openPanel(mode, trigger);
          },
          open(g, action, passage) {
            const selected = passage ? (reference?.selected ?? g.id) : g.id;
            close();
            const back = () =>
              openPanel('Local References', trigger, undefined, undefined, { selected });
            if (action === 'delete')
              openPanel('Delete Gloss', trigger, undefined, back, { selected, remove: g });
            else openPanel('Edit Gloss', trigger, g, back, { selected, passage });
          },
        });
        return;
      }
      const unattached = !!created || !!reference || mode === 'Unattached Glosses';
      const passage = unattached ? undefined : view.captureSelection(signal);
      const block = passage?.selection?.block ?? passage?.caret?.block;
      const surface = block ? view.surfaceFor(block) : undefined;
      const directed = surface?.selection();
      if (!unattached && (!surface || !directed || !passage?.current?.())) throw Error(instruction);
      const scope = surface ? AbortSignal.any([signal, surface.signal]) : signal;
      // Only the snapshot validity changes on an unrelated revision.
      // Never reread the population or redraw it from a typing callback.
      let editingBody = false;
      cleanup.push(
        lease.subscribeOwner(
          'revision',
          () => {
            if (!presenting && !editingBody && !message.textContent)
              message.textContent = 'Source changed. Reopen for current details.';
          },
          close,
        ),
      );
      const withdrawal = new AbortController();
      function withdraw() {
        if (withdrawal.signal.aborted) return;
        withdrawal.abort();
        if (presenting || editingBody || !content.querySelector('textarea')) {
          close();
          return;
        }
        message.textContent = 'Source withdrawn. Copy the draft before closing.';
        for (const button of content.querySelectorAll('button')) button.disabled = true;
      }
      cleanup.push(tabs.onGlossWithdrawal(withdraw));
      scope.addEventListener(
        'abort',
        () => {
          if (!session.signal.aborted) withdraw();
        },
        { once: true },
      );
      restore = () => {
        if (
          surface &&
          directed &&
          !surface.signal.aborted &&
          tabs.currentEdition() === view &&
          !surface.composing()
        )
          surface.restore(directed.anchor, directed.head, true);
        else trigger.focus();
      };
      /** Every action is tied to the exact inventory or source shown. No
       * revision change initiates an inventory rebuild during typing. */
      function check() {
        if (
          withdrawal.signal.aborted ||
          scope.aborted ||
          lease.closed ||
          tabs.currentEdition() !== view ||
          lease.revision !== revision ||
          tabs.currentFile().client.lease !== lease ||
          surface?.composing()
        )
          throw Error('Source changed. Copy your draft and reopen the Gloss panel.');
      }
      const local = (id: string) => ({ owner: lease.owner, id });
      const reach = new Map<string, number>();
      for (const h of lease.semantics.headers(gloss.use)) {
        const id = String(h.value);
        reach.set(id, (reach.get(id) ?? 0) + 1);
      }
      /** Display the actual root and each authored child independently.
       * Load wording for reuse only after that demand opens. */
      function showMeaning(host: HTMLElement, g: Ref) {
        const thought = inspectGloss(lease, tabs.registry, g);
        const n = reach.get(g.id) ?? 0;
        element('strong', host, thought.type === undefined ? 'Untyped' : 'Type · ' + thought.type);
        element('small', host, n === 0 ? 'Unattached' : n + ' shared ' + (n === 1 ? 'use' : 'uses'));
        const identity = element('details', host);
        element('summary', identity, 'Block identities');
        element('small', identity, 'Gloss · ' + g.id);
        for (const row of thought.records)
          if (row.ref.id !== g.id) {
            element('div', host, row.text ?? row.kind);
            element('small', identity, row.kind + ' · ' + row.ref.id);
          }
        host.append(identity);
        return identity;
      }
      /** Lend this exact G to one ordinary Edition. Its native content
       * relationship drives child mounts, reordering, replay and release.
       * Each action asks the live lease again, never the creation revision. */
      function editContent(g: Ref) {
        const current = () => {
          if (
            scope.aborted ||
            withdrawal.signal.aborted ||
            lease.closed ||
            tabs.currentEdition() !== view ||
            tabs.currentFile().client.lease !== lease ||
            lease.type(g) !== gloss.container
          )
            throw Error('This Gloss is no longer available in the active tab.');
        };
        current();
        editingBody = true;
        discard.hidden = true;
        content.replaceChildren();
        message.textContent = '';
        bar.querySelector('strong')!.textContent = 'Edit Gloss';
        bar.querySelector('button')!.textContent = 'Close editor';
        const refs = reach.get(g.id) ?? 0;
        element(
          'small',
          content,
          refs +
            ' shared ' +
            (refs === 1 ? 'use' : 'uses') +
            ' · Content edits enter Document history immediately.',
        );
        let descriptor = lease.blockProperties(g).find((p) => p.type === gloss.type);
        const type = mountGlossType(content, lease, descriptor?.value as string | undefined);
        rememberAuthoringFocus = () => () => type.focus();
        const updateType = (remove: boolean) => {
          current();
          const before = lease.blockProperties(g).find((p) => p.type === gloss.type);
          if (before?.id !== descriptor?.id || before?.value !== descriptor?.value)
            throw Error('The stored type changed. Reopen this Gloss.');
          if (!remove && !validType(type.value))
            throw Error('Enter a nonblank type or choose Remove type.');
          if (remove && !before) throw Error('This Gloss has no type.');
          lease.changeBlockProperty(
            g,
            remove
              ? { kind: 'remove', id: before!.id }
              : { kind: 'set', type: gloss.type, value: type.value },
            lease.revision,
          );
          descriptor = lease.blockProperties(g).find((p) => p.type === gloss.type);
          type.value = String(descriptor?.value ?? '');
          removeButton.hidden = !descriptor;
          message.textContent = remove ? 'Type removed.' : 'Type set.';
        };
        button(content, 'Set type', () => updateType(false));
        const removeButton = button(content, 'Remove type', () => updateType(true));
        removeButton.hidden = !descriptor;
        hasUnsent = () => type.value !== (descriptor?.value ?? '');
        cleanup.push(
          lease.subscribeBlockProperties(
            g,
            () => {
              if (hasUnsent()) return;
              descriptor = lease.blockProperties(g).find((p) => p.type === gloss.type);
              type.value = String(descriptor?.value ?? '');
              removeButton.hidden = !descriptor;
            },
            undefined,
            close,
          ),
        );
        const title = element('strong', content, 'Content');
        title.className = 'gloss-content-title';
        const tools = element('div', content);
        tools.setAttribute('role', 'group');
        tools.setAttribute('aria-label', 'Block controls');
        const host = element('article', content);
        host.className = 'folio';
        host.setAttribute('aria-label', 'Gloss content');
        const occurrence = tabs.mountGlossContainer(host, g);
        cleanup.push(() => occurrence.close());
        const children = () => lease.targets(g, 'content');
        const selected = () => {
          current();
          const target = occurrence.activeTarget();
          const text = target && occurrence.surfaceFor(target.id);
          if (!text || text.composing()) throw Error('Place the caret in an editable Text Block first.');
          return text;
        };
        for (const control of formattingControls) {
          const b = button(tools, control.label, () => {
            const text = selected(),
              selection = text.selection();
            if (!selection || selection.anchor === selection.head)
              throw Error('Select text in this Gloss to format it.');
            const range = {
              start: Math.min(selection.anchor, selection.head),
              end: Math.max(selection.anchor, selection.head),
            };
            toggleInkFormatting(lease, text.editor.target, range, control.type, lease.revision, scope);
            text.restore(selection.anchor, selection.head, true);
          });
          b.onpointerdown = (e) => e.preventDefault();
        }
        const canInsert = lease.describe(g).some((c) => c.key === inkInsert && c.available);
        if (canInsert) {
          button(tools, 'Add Block', () => {
            current();
            lease.dispatch(
              g,
              inkInsert,
              { type: 'core/text@1' },
              { epoch: lease.epoch, revision: lease.revision },
              undefined,
              undefined,
              scope,
            );
            const child = children().at(-1);
            if (child) occurrence.surfaceFor(child.id)?.restore(0, 0, true);
          }).title = 'Append a Text Block';
          for (const offset of [-1, 1]) {
            const b = button(tools, offset < 0 ? 'Move up' : 'Move down', () => {
              const text = selected(),
                target = text.editor.target,
                position = text.selection();
              lease.dispatch(
                g,
                'gloss/reorder@1',
                { child: target.id, offset },
                { epoch: lease.epoch, revision: lease.revision },
                undefined,
                undefined,
                scope,
              );
              occurrence
                .surfaceFor(target.id)
                ?.restore(position?.anchor ?? 0, position?.head ?? 0, true);
            });
            b.onpointerdown = (e) => e.preventDefault();
          }
        } else
          element('small', tools, 'Block insertion is unavailable with the current structure grant.');
        button(content, 'Done', requestClose);
        const first = children()[0];
        if (reference?.passage) {
          const { block, start, end } = reference.passage();
          const target = occurrence.surfaceFor(block);
          if (!target) throw Error('Passage unavailable');
          target.restore(start, end, true);
          target.element.scrollIntoView({ block: 'nearest' });
        } else if (first) occurrence.surfaceFor(first.id)?.restore(0, 0, true);
      }
      function showActions(g: Ref, use?: number) {
        const row = element('section', content);
        const identity = showMeaning(row, g);
        if (use !== undefined) {
          element('small', identity, 'Use · ' + lease.semantics.authoredId(use));
          button(row, 'Detach this use', () => {
            check();
            lease.semantics.dispatch({ kind: 'removeProperty', property: use }, revision, scope);
            finish();
          });
        }
        button(row, 'Edit Gloss', () => {
          check();
          editContent(g);
        });
        button(row, 'Delete Gloss', () => showDeletion(g));
      }
      function showDeletion(g: Ref) {
        check();
        const preview = previewRemoval(lease, tabs.registry, g);
        content.replaceChildren();
        showMeaning(content, g);
        const parts = preview.uses.reduce((total, use) => total + use.segments.length, 0);
        const count = (n: number, what: string) => n + ' ' + what + (n === 1 ? '' : 's');
        element(
          'p',
          content,
          'Delete this Gloss and ' +
            count(preview.selected.records.length - 1, 'child Block') +
            '. Remove ' +
            count(preview.uses.length, 'use') +
            ' (' +
            count(parts, 'part') +
            ') and ' +
            count(preview.edges.length, 'link') +
            '. Source wording and other Glosses remain.',
        );
        for (const use of preview.uses) {
          const details = element('details', content);
          element('summary', details, count(use.segments.length, 'source part') + ' · details');
          element('small', details, 'Use ' + lease.semantics.authoredId(use.id));
          for (const part of use.segments) {
            if (part.anchor.kind !== 'range') throw Error('Cannot verify this source range.');
            const { start, end } = part.anchor;
            const excerpt = lease.editor(local(part.block)).readRange(start, Math.min(start + 72, end));
            element('blockquote', content, '“' + excerpt + (end - start > 72 ? '…' : '') + '”');
            element(
              'small',
              details,
              part.block + ' · part ' + part.id + ' · [' + start + ', ' + end + ')',
            );
          }
        }
        for (const { header, segment } of preview.sources)
          element(
            'small',
            content,
            'Also removing source part ' +
              segment.id +
              ' of ' +
              header.type +
              ' · ' +
              lease.semantics.authoredId(header.id),
          );
        // Show the actual field that makes each additional retirement
        // necessary. Outbound targets outside the plan remain independent.
        const retired = new Set([
          ...preview.selected.records.map((row) => row.ref.id),
          ...preview.edges.map((edge) => edge.id),
        ]);
        const peers = new Set<string>();
        for (const edge of preview.edges) {
          const reason = edge.required.map((end) => end.field + ' requires ' + end.id).join(', ');
          element(
            'p',
            content,
            'Remove relationship ' + edge.id + ' (' + edge.type + ') because ' + reason + '.',
          );
          element('small', content, edge.ends.map((end) => end.field + ' → ' + end.id).join(' · '));
          element('small', content, JSON.stringify(edge.value));
          for (const end of edge.ends) if (!retired.has(end.id)) peers.add(end.id);
        }
        for (const id of peers) {
          element('p', content, 'Retained peer ' + id);
          if (lease.type(local(id)) === gloss.container) showMeaning(content, local(id));
        }
        if (preview.edges.length)
          element('p', content, 'Confirm to remove all listed relationships, or cancel to keep them.');
        button(content, 'Confirm deletion', () => {
          check();
          confirmRemoval(lease, preview, scope);
          finish();
        });
        cancel.focus();
      }
      if (reference?.remove) {
        restore = returnFocus!;
        showDeletion(reference.remove);
        return;
      }
      if (created) {
        if (returnFocus) restore = returnFocus;
        // The result already exists. Drop any partial mount and offer
        // only another view of that exact resident identity.
        const boundary = cleanup.length;
        function reopen() {
          try {
            editContent(created!);
          } catch {
            for (const release of cleanup.splice(boundary).reverse()) release();
            content.replaceChildren();
            hasUnsent = () => false;
            message.textContent =
              (reference ? 'Gloss unavailable · ' : 'Gloss committed · ') +
              created!.id +
              '. The editor could not open.';
            button(content, 'Reopen Gloss', reopen);
          }
        }
        reopen();
        return;
      }
      if (unattached) {
        for (const root of lease.targets(lease.root, gloss.role))
          if (!reach.has(root.id)) showActions(root);
        if (!content.childElementCount) element('p', content, 'Every Gloss has a use.');
        return;
      }
      if (!passage || !surface || !block) throw Error(instruction);
      if (mode === 'Inspect Gloss') {
        const found = new Set<number>();
        const hits = lease.semantics.query(
          block,
          passage.selection
            ? { kind: 'intersect', start: passage.selection.start, end: passage.selection.end }
            : { kind: 'at', at: passage.caret!.at },
        );
        for (const { header } of hits)
          if (header.type === gloss.use && !found.has(header.id)) {
            found.add(header.id);
            showActions(local(String(header.value)), header.id);
          }
        if (!found.size) element('p', content, 'No Gloss at this passage.');
        return;
      }
      const { start, end } = passage.selection ?? captureWord(surface.editor, passage.caret!.at);
      const anchor = prepareCharacterPlacement(lease, block, { kind: 'range', start, end }).anchor;
      const releasePreview = passage.preview([{ block, start, end }]);
      withdrawal.signal.addEventListener('abort', releasePreview, { once: true });
      cleanup.push(releasePreview);
      held = {
        draft: beginGlossDraft(tabs.registry, lease, { block, start, end }),
        identity: crypto.randomUUID(),
      };
      resume.hidden = false;
      showDraft(held, releasePreview);
      const roots = lease.targets(lease.root, gloss.role);
      if (roots.length) {
        const reuse = element('details', content);
        element('summary', reuse, 'Reuse existing Gloss');
        reuse.ontoggle = () => {
          if (reuse.open && reuse.childElementCount === 1)
            attempt(() => {
              check();
              for (const root of roots) {
                const row = element('section', reuse);
                showMeaning(row, root);
                button(row, 'Reuse this Gloss', () => {
                  check();
                  if (hasUnsent()) throw Error('Discard this authored draft explicitly before reusing.');
                  lease.semantics.dispatch(
                    {
                      kind: 'createProperty',
                      owner: { kind: 'document' },
                      type: gloss.use,
                      value: root.id,
                      segments: [{ block, anchor }],
                    },
                    revision,
                    scope,
                  );
                  discardAndFinish();
                });
              }
            });
        };
      }
    });
    if (!panel.contains(doc.activeElement)) panel.focus();
  }
  return {
    dirty: protectedWork,
    closeRevision: () =>
      held ? [held.identity, held.draft.graph.revision, held.provisional, held.draft.status()] : null,
    canClose() {
      if (!held) return true;
      if (['pending', 'unresolved'].includes(held.draft.status())) {
        alert('Keep Flint open until the Gloss Commit is resolved.');
        return false;
      }
      return (
        !protectedWork() ||
        confirm(
          'Discard the unsaved Gloss draft, including Type, content and history, and close Flint? Cancel keeps it open.',
        )
      );
    },
  };
}
