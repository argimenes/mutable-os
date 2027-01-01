/** Flint supplies contextual gestures and one confirmation at the retained entry.
 * The registered Ink commands own admission. No revision listener searches for
 * associations during typing. Read them when the author opens an interaction.
 * Glossary. [Gap](../../../ontology/glossary.md#term-text-gap) counts scalars from Text start.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) is one mounted view. */
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import type { TextSurface } from '@metamorphosis/chrysalis-i1/html';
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
  /** Point inspections carry the current Segment. Historical origins need no point. */
  reveal(id: string, segment?: number): void;
  /** Recheck the invoking surface after focus moves to the menu. */ current(): void;
  /** Advance the successful invocation bookmark to a post-edit scalar gap. */ installed(
    gap: number,
  ): void;
}
/** Current coordinates are independent of the historic IDs shown above them. */
function ghostStatus(l: Resource, id: string) {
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
        menu.reveal(id, marker ? segment.id : undefined);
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
                'Source ' + source + ' · ' + ghostStatus(l, ref.id) + '\n' + selected.text;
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

/** Read provenance only for the secondary menu. The registered preview owns
 * eligibility and confirmation, even for a detached or imported passage. */
export function retainedControls(
  l: Resource,
  fragment: Ref,
  view: {
    /** Refuse if the exact peek was withdrawn before dispatch. */ check(): void;
    /** Recover the current mounted source after a successful retirement. */ surface(
      block: string,
    ): TextSurface | undefined;
    /** Use a surviving control if no current source can accept a caret. */ fallback(): void;
  },
): ContextControl[] {
  const id = fragment.id;
  const metadata = (
    l.settings(fragment).legacyTextMetadata as { ghost?: Record<string, string> } | undefined
  )?.ghost;
  const origin =
    metadata &&
    ['Source', metadata.sourceBlockId, metadata.sourcePageId, metadata.retiredAt]
      .filter(Boolean)
      .join(' · ');
  return [
    { kind: 'info', id: 'fragment', label: 'Passage · ' + id },
    { kind: 'info', id: 'source', label: origin || 'Source unavailable' },
    { kind: 'info', id: 'point', label: ghostStatus(l, id) },
    {
      kind: 'panel',
      id: 'remove',
      label: 'Remove Ghost Text…',
      lifetime: l.commandRegistration?.('ink/remove-ghost@1'),
      prepare(host, scope) {
        const check = () => {
          scope.throwIfAborted();
          view.check();
        };
        check();
        let preview: ReturnType<typeof previewRemoval>;
        try {
          preview = previewRemoval(l, id, check);
        } catch (reason) {
          host.append(String(reason));
          return {
            label: 'Remove',
            bindActions(apply) {
              apply.disabled = true;
            },
            apply() {
              throw reason;
            },
          };
        }
        host.append(
          'Remove this passage' +
            (preview.point ? ' and its current point' : '') +
            '? Restored copies keep their origin ID. The original and external references may become unavailable.',
        );
        return {
          label: 'Remove',
          apply() {
            check();
            const revision = l.revision;
            preview.confirm();
            // The owner revision already withdrew this peek. Never replay its
            // earlier selection against changed text or a replacement surface.
            if (l.closed || l.revision !== revision + 1) return;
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
            else view.fallback();
          },
        };
      },
    },
  ];
}
