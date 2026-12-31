/** Flint owns one volatile Note draft separately from every menu and Gloss.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is one mounted view.
 * [Gap](../../../ontology/glossary.md#term-text-gap) here counts whole characters from source start.
 * [Lease](../../../ontology/glossary.md#term-lease) authorises one actor in the original Open. */
import type { InstalledVocabulary, Ref } from '../../sdk.ts';
import type { Resource } from '../../application/resource-contracts.mts';
import type { ContextControl } from './context-menu.mts';
import { createViews } from '../../html.ts';
import { installFoundationViews } from '../../extensions/foundation-html.ts';
import { appendElement } from '../../extensions/container-html.ts';
import { inkNoteEdges, inkNoteRoles } from '../../extensions/ink-repertoire.mts';
import {
  beginNoteDraft,
  captureNotePoint,
  chooseNotePlacement,
  inkCreateLinkedNote,
  type NoteDraft,
} from '../../extensions/ink-note-composition.mts';

type Affinity = 'before' | 'after';
type Nomination = ReturnType<typeof captureNotePoint>;
interface Held {
  /** Unique even when a discarded and replacement draft have equal revisions. */ identity: string;
  /** Sole editable content, still tied to its original Resource. */ draft: NoteDraft;
  /** Recognition text only. Reopening always requires another explicit gesture. */ previous: string;
  /** Current proposed insertion side. */ affinity: Affinity;
  /** Last explicit edge choice in the current nomination only. */ role: string;
  /** Provisional native input blocks submission while composing. */ composing: boolean;
}
/** Display enough adjacent wording to distinguish two authorial nominations.
 * Context is never searched or used to transfer a source position. */
function describePoint(point: Nomination) {
  const { page, source, at, editor, character } = point;
  const left = editor.readRange(Math.max(0, at - 20), at),
    right = editor.readRange(at, Math.min(editor.length, at + 20));
  return 'Page ' + page.id + ' · Text ' + source.id + ' · gap ' + character + ' · ' + left + '│' + right;
}
function button(parent: HTMLElement, label: string, run: () => void) {
  const node = appendElement('button', parent, label);
  node.type = 'button';
  node.onclick = run;
  return node;
}
/** Give Flint close checks and its live point menu the same holder. A released
 * source can be inspected and discarded but cannot be silently reassigned. */
export function createFlintNotes(registry: InstalledVocabulary, lifetime: AbortSignal) {
  let held: Held | undefined;
  /** Only a live menu can borrow the editable view. */ let presenting = false;
  /** Retire the read-only presentation before lending the next editable one. */
  let stopReview: (() => void) | undefined;
  let refreshReview = () => {};
  const dirty = () =>
    !!held && (held.draft.graph.revision !== 0 || held.composing || held.draft.status !== 'editing');
  function discard(item: Held) {
    if (held !== item || ['pending', 'unresolved'].includes(item.draft.status)) return false;
    if (dirty() && !confirm('Discard this Note draft and its editing history?')) return false;
    stopReview?.();
    item.draft.discard();
    held = undefined;
    refreshReview();
    return true;
  }
  lifetime.addEventListener(
    'abort',
    () => {
      stopReview?.();
      if (held && !['pending', 'unresolved'].includes(held.draft.status)) held.draft.discard();
      held = undefined;
    },
    { once: true },
  );

  /** Borrow the standard independent Text occurrence including native mark and
   * history tools. Toolbar buttons inside a form must never submit the form. */
  function mountText(parent: HTMLElement, draft: NoteDraft, signal: AbortSignal, readOnly: boolean) {
    const body = appendElement('div', parent);
    body.className = 'folio ink-note-draft';
    body.setAttribute('role', 'region');
    body.setAttribute('aria-label', 'Note');
    const graph = draft.borrow(signal, readOnly);
    const views = createViews();
    installFoundationViews(views, registry, {}, 'emphasis');
    const release = views.mountComposition(graph, graph.root, body, false);
    signal.addEventListener('abort', release, { once: true });
    for (const tool of body.querySelectorAll('button')) tool.type = 'button';
  }
  /** Recovery remains reachable from Ink authoring even after the source tab closes. */
  function mountReview(panel: HTMLDetailsElement) {
    const host = appendElement('div', panel);
    const review = button(host, 'Review held Note', () => {
      if (!held || presenting || stopReview) return;
      const item = held;
      const session = new AbortController();
      const body = appendElement('div', host);
      stopReview = () => {
        session.abort();
        body.remove();
        stopReview = undefined;
      };
      appendElement('small', body, item.previous);
      appendElement('p', body, item.draft.notice || 'Resume from a point in the original open Document.');
      mountText(body, item.draft, session.signal, true);
      button(body, 'Done', () => stopReview?.());
      button(body, 'Discard draft', () => discard(item)).disabled = ['pending', 'unresolved'].includes(
        item.draft.status,
      );
    });
    panel.addEventListener(
      'toggle',
      () => {
        if (!panel.open) stopReview?.();
      },
      { signal: lifetime },
    );
    refreshReview = () => {
      host.hidden = !held || presenting;
      review.disabled = presenting;
    };
    refreshReview();
  }

  /** Bind one live menu gesture. Failure of the optional action must never
   * remove independently available actions such as Link existing. */
  function control(
    lease: Resource,
    source: Ref,
    hit: number,
    requireOccurrence: () => void,
    restore: (revision: number) => void,
  ): ContextControl | undefined {
    let point: Nomination;
    try {
      requireOccurrence();
      point = captureNotePoint(lease, source, hit);
    } catch {
      return;
    }
    const unavailable =
      held && (held.draft.lease !== lease || held.draft.status !== 'editing')
        ? 'Review held Note in Ink authoring.'
        : undefined;
    return {
      id: inkCreateLinkedNote,
      label: 'Create and link Note…',
      glyph: 'link',
      kind: 'panel',
      lifetime: point.registration,
      unavailable,
      prepare(form, scope) {
        requireOccurrence();
        if (presenting || (held && (held.draft.lease !== lease || held.draft.status !== 'editing')))
          throw Error('Review held Note in Ink authoring.');
        stopReview?.();
        const description = describePoint(point);
        let nominated = !held;
        const item: Held = held ?? {
          identity: crypto.randomUUID(),
          draft: beginNoteDraft(registry, lease),
          previous: description,
          affinity: 'after',
          role: '',
          composing: false,
        };
        held = item;
        presenting = true;
        refreshReview();
        scope.addEventListener(
          'abort',
          () => {
            presenting = false;
            item.composing = false;
            if (held === item && !dirty()) discard(item);
            refreshReview();
          },
          { once: true },
        );
        form.classList.add('ink-note-composer');
        // The stock form disables its submit button before calling the writer.
        // Keep focus in the live menu so closeMenu can restore this exact source.
        form.tabIndex = -1;
        form.addEventListener('submit', () => form.focus({preventScroll:true}), {signal:scope});
        let submit: HTMLButtonElement, back: HTMLButtonElement;
        let choice: ReturnType<typeof chooseNotePlacement> | undefined;
        let stale = false;
        const summary = appendElement('small', form, description);
        summary.dataset.revision = String(point.revision);
        const resume = appendElement('div', form);
        if (!nominated) {
          appendElement('small', resume, 'Held draft · ' + item.previous);
          button(resume, 'Use this point', () => {
            if (stale) return;
            nominated = true;
            item.previous = description;
            resume.remove();
            role.disabled = false;
            role.focus();
            updateDestination();
          });
        }
        const roleLabel = appendElement('label', form, 'Placement');
        const role = appendElement('select', roleLabel);
        role.add(new Option('Choose placement…', ''));
        Object.values(inkNoteRoles).forEach((text, index) => role.add(new Option(text, inkNoteEdges[index])));
        role.disabled = !nominated;
        item.role = '';
        const destination = appendElement('small', form);
        const affinityLabel = appendElement('label', form, 'Insertion affinity');
        const affinity = appendElement('select', affinityLabel);
        affinity.add(new Option('After insertion', 'after'));
        affinity.add(new Option('Before insertion', 'before'));
        affinity.value = item.affinity;
        affinity.title = 'Keep the marker after or before text inserted here.';
        const status = appendElement('small', form);
        status.setAttribute('role', 'status');
        status.textContent = 'Cancel keeps your draft in this Window.';
        function updateAvailability() {
          if (submit)
            submit.disabled =
              stale || !nominated || !choice || item.composing || item.draft.status !== 'editing';
        }
        function updateDestination() {
          choice = undefined;
          item.role = role.value;
          item.affinity = affinity.value === 'before' ? 'before' : 'after';
          destination.textContent = '';
          if (!stale && nominated && item.role) {
            try {
              choice = chooseNotePlacement(point, item.role, item.affinity);
              destination.textContent = choice.group
                ? 'Append to group 1 of ' +
                  choice.count +
                  ' · ' +
                  choice.group +
                  ' · position ' +
                  (choice.index + 1)
                : 'Create a new group here.';
            } catch (error) {
              status.textContent = String(error);
            }
          }
          updateAvailability();
        }
        role.onchange = affinity.onchange = updateDestination;
        function expireNoteNomination() {
          stale = true;
          status.textContent = 'Source changed. Reopen at a current point to resume.';
          updateAvailability();
        }
        const off = lease.subscribeOwner(
          'revision',
          expireNoteNomination,
          expireNoteNomination,
          expireNoteNomination,
        );
        scope.addEventListener('abort', off, { once: true });
        form.addEventListener(
          'compositionstart',
          () => {
            item.composing = true;
            updateAvailability();
          },
          { signal: scope },
        );
        form.addEventListener(
          'compositionend',
          () => {
            item.composing = false;
            updateAvailability();
          },
          { signal: scope },
        );
        mountText(form, item.draft, scope, false);
        const remove = button(form, 'Discard draft', () => {
          if (discard(item)) back.click();
        });
        return {
          label: 'Commit',
          bindActions(apply, cancel) {
            submit = apply;
            back = cancel;
            updateAvailability();
          },
          afterRefusal: updateAvailability,
          apply() {
            const selected = choice;
            if (!selected || !nominated || item.composing || stale)
              throw Error('Choose a current point and placement.');
            try {
              item.draft.commit(selected, () => {
                scope.throwIfAborted();
                requireOccurrence();
                if (
                  held !== item ||
                  selected !== choice ||
                  item.composing ||
                  stale ||
                  role.value !== selected.role ||
                  affinity.value !== selected.affinity
                )
                  throw Error('Note invocation changed');
              });
              held = undefined;
              restore(point.revision + 1);
            } catch (error) {
              if (item.draft.status !== 'editing') {
                remove.disabled = item.draft.status === 'unresolved';
                status.textContent = item.draft.notice;
                form.querySelector<HTMLElement>('.ink-note-draft')!.inert = true;
              }
              throw error;
            }
          },
        };
      },
    };
  }
  return {
    control,
    mountReview,
    dirty,
    closeRevision: () =>
      held
        ? [
            held.identity,
            held.draft.graph.revision,
            held.role,
            held.affinity,
            held.composing,
            held.draft.status,
          ]
        : null,
    canClose() {
      if (!held) return true;
      if (['pending', 'unresolved'].includes(held.draft.status)) {
        alert(held.draft.notice || 'Wait for the Note Commit.');
        return false;
      }
      return !dirty() || confirm('Discard the held Note draft and close Flint?');
    },
  };
}
