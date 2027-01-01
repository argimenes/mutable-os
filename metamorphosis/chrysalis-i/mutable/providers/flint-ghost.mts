/** Flint supplies contextual gestures and one confirmation at the retained entry.
 * The registered Ink commands own admission. No revision listener searches for
 * associations during typing. Read them when the author opens an interaction.
 * Glossary. [Gap](../../../ontology/glossary.md#term-text-gap) counts scalars from Text start.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) is one mounted view. */
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import type { TextSurface, ViewPort } from '@metamorphosis/chrysalis-i1/html';
import type { Ref } from '../../sdk.ts';
import {
  association,
  capturePassage,
  principalPage,
  previewRemoval,
  resolveForWrite,
  resolveOrigin,
} from '../../extensions/ink-ghost.mts';
import { inkBlocks, inkMarks } from '../../extensions/ink-repertoire.mts';
import type { ContextControl } from './context-menu.mts';

interface Menu {
  /** Only this pane may receive the inspection focus. */ pane: HTMLElement;
  /** Materialise the group's existing virtual child. */ reveal(id: string): void;
  /** Recheck the invoking surface after focus moves to the menu. */ current(): void;
  /** Advance the successful invocation bookmark to a post-edit scalar gap. */ installed(
    gap: number,
  ): void;
}
/** Current coordinates are independent of the historic IDs shown above them. */
function status(l: Resource, id: string) {
  try {
    const point = association(l, id);
    return point
      ? 'Current point on ' + point.block + ' at gap ' + point.at + ' (' + point.affinity + ')'
      : 'Detached';
  } catch (e) {
    return String(e);
  }
}

/** Match exact point and range hits using the existing semantic indexes. A retired
 * origin remains useful information even though there is no longer a view to open. */
export function ghostControls(
  l: Resource,
  s: Ref,
  input: { anchor: number; head: number; hit: number },
  menu: Menu,
) {
  const items: ContextControl[] = [];
  try {
    principalPage(l, s);
  } catch {
    return items;
  }
  const { anchor, head, hit } = input;
  const range = anchor !== head;
  if (range)
    items.push({
      id: 'ink/unwrite',
      label: 'Unwrite',
      kind: 'action',
      lifetime: l.commandRegistration?.('ink/unwrite@1'),
      run(scope) {
        const check = () => {
          scope.throwIfAborted();
          menu.current();
        };
        check();
        capturePassage(l, s, anchor, head, check).unwrite();
        menu.installed(Math.min(anchor, head));
      },
    });
  const hits = range
    ? l.semantics.query(s.id, {
        kind: 'intersect',
        start: Math.min(anchor, head),
        end: Math.max(anchor, head),
      })
    : [
        ...l.semantics.query(s.id, { kind: 'boundary', at: hit }),
        ...l.semantics.query(s.id, { kind: 'at', at: hit }),
      ];
  const seen = new Set<number>();
  for (const { header, segment } of hits) {
    if (seen.has(header.id) || typeof header.value !== 'string') continue;
    const id = header.value,
      a = segment.anchor;
    const marker =
      header.type === inkMarks.retainedPoint && a.kind === 'point' && a.at === hit && !range;
    const attribution =
      header.type === inkMarks.restoredFrom &&
      a.kind === 'range' &&
      (range || (a.start <= hit && hit < a.end));
    if (!marker && !attribution) continue;
    seen.add(header.id);
    const title = marker ? 'Inspect Ghost Text' : 'Inspect origin';
    const label = title + ' · ' + id;
    if (!resolveOrigin(l, id)) {
      items.push({
        kind: 'info',
        id: 'origin-' + header.id,
        label: label + ' · Original no longer available',
      });
      continue;
    }
    items.push({
      id: 'inspect-' + header.id,
      label,
      kind: 'action',
      run(scope) {
        scope.throwIfAborted();
        menu.current();
        menu.reveal(id);
        const entry = menu.pane.querySelector<HTMLElement>(
          '[data-ghost-entry="' + CSS.escape(id) + '"]',
        );
        const details = entry?.closest('details');
        if (!entry || !details) throw Error('Open Ghost Text in this Document.');
        details.open = true;
        entry.focus();
        entry.scrollIntoView({ block: 'nearest' });
      },
    });
  }
  if (!range && l.targets(l.root, 'content').some((r) => l.type(r) === inkBlocks.retainedFragments)) {
    items.push({
      id: 'ink/restore-copy',
      label: 'Restore Ghost Text here…',
      kind: 'panel',
      lifetime: l.commandRegistration?.('ink/restore-copy@1'),
      prepare(host, scope) {
        const check = () => {
          scope.throwIfAborted();
          menu.current();
        };
        check();
        const capture = capturePassage(l, s, head, head, check);
        const choose = document.createElement('select');
        choose.setAttribute('aria-label', 'Retained passage');
        choose.add(new Option('Choose a passage…', ''));
        const preview = document.createElement('p');
        preview.style.whiteSpace = 'pre-wrap';
        const entries = new Map<string, Ref>();
        for (const g of l.targets(l.root, 'content')) {
          if (l.type(g) !== inkBlocks.retainedFragments) continue;
          for (const f of l.targets(g, 'content')) {
            if (l.type(f) !== inkBlocks.retainedText) continue;
            entries.set(f.id, f);
            const editor = l.editor(f);
            choose.add(
              new Option(editor.readRange(0, Math.min(editor.length, 48)) + ' · ' + f.id, f.id),
            );
          }
        }
        host.append(choose, preview);
        choose.addEventListener(
          'change',
          () => {
            const ref = entries.get(choose.value);
            if (!ref) {
              preview.textContent = '';
              return;
            }
            try {
              check();
              const selected = resolveForWrite(l, ref.id, false);
              const source = (l.settings(ref).legacyTextMetadata as { ghost: { sourceBlockId: string } })
                .ghost.sourceBlockId;
              preview.textContent =
                'Source ' + source + ' · ' + status(l, ref.id) + '\n' + selected.text;
            } catch (e) {
              preview.textContent = String(e);
            }
          },
          { signal: scope },
        );
        return {
          label: 'Restore copy',
          apply() {
            check();
            const f = entries.get(choose.value);
            if (!f) throw Error('Choose a retained passage');
            const end = head + l.editor(f).length;
            capture.restore(f.id);
            menu.installed(end);
          },
        };
      },
    });
  }
  return items;
}

/** Show the retained word sequence through its existing read-only Text view below
 * this heading. Confirm the exact fragment at the preview revision. If the source
 * vanished, return to the still-live disclosure instead of guessing a location. */
export function bindGhostEntry(
  port: ViewPort,
  l: Resource,
  view: { active(): boolean; surface(id: string): TextSurface | undefined },
) {
  const id = port.ref.id,
    doc = port.host.ownerDocument,
    life = new AbortController();
  port.onClose(() => life.abort());
  const heading = doc.createElement('h4');
  heading.tabIndex = -1;
  heading.dataset.ghostEntry = id;
  heading.textContent = 'Ghost Text · ' + id;
  const metadata = (port.settings().legacyTextMetadata as { ghost?: Record<string, string> } | undefined)
    ?.ghost;
  const origin = doc.createElement('small');
  if (metadata)
    origin.textContent = ['Source', metadata.sourceBlockId, metadata.sourcePageId, metadata.retiredAt]
      .filter(Boolean)
      .join(' · ');
  const current = doc.createElement('p'),
    review = doc.createElement('div');
  review.setAttribute('role', 'status');
  const button = (label: string) => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = label;
    return b;
  };
  const remove = button('Remove Ghost Text…');
  port.host.append(heading, origin, current, remove, review);
  const disclosure = port.host.closest('details');
  const options = { signal: life.signal };
  function refresh() {
    if (heading.isConnected) current.textContent = status(l, id);
  }
  heading.addEventListener('focus', refresh, options);
  disclosure?.addEventListener(
    'toggle',
    () => {
      if (disclosure.open) refresh();
    },
    options,
  );
  if (disclosure?.open) refresh();
  remove.addEventListener(
    'click',
    () => {
      const check = () => {
        life.signal.throwIfAborted();
        if (!view.active() || !heading.isConnected || !disclosure?.open)
          throw Error('Reopen Ghost Text.');
      };
      try {
        check();
        refresh();
        const preview = previewRemoval(l, id, check);
        const cancel = button('Cancel'),
          confirm = button('Remove');
        const close = () => {
          review.replaceChildren();
          remove.hidden = false;
          remove.focus();
        };
        cancel.onclick = close;
        review.onkeydown = (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            close();
          }
        };
        review.replaceChildren(
          'Remove this passage' +
            (preview.point ? ' and its current point' : '') +
            '? Restored copies keep their origin ID. The original and external references may become unavailable. ',
          cancel,
          confirm,
        );
        remove.hidden = true;
        cancel.focus();
        confirm.onclick = () => {
          try {
            check();
            confirm.disabled = true;
            const revision = l.revision;
            preview.confirm();
            if (!view.active() || l.closed || l.revision !== revision + 1) return;
            const point = preview.point,
              surface = point && view.surface(point.block);
            if (
              point &&
              surface &&
              !surface.signal.aborted &&
              surface.element.isConnected &&
              !surface.composing() &&
              !surface.element.closest('[hidden],[inert]')
            )
              surface.restore(point.at, point.at, true);
            else disclosure?.querySelector('summary')?.focus();
          } catch (e) {
            if (heading.isConnected) {
              close();
              review.textContent = String(e);
            }
          }
        };
      } catch (e) {
        review.textContent = String(e);
      }
    },
    options,
  );
}
