/** Ink's property contributions to the public Drawer contract. The Drawer does
 * not interpret Entity or note data. Ink uses existing Scry and CARDex offers.
 * Glossary. [Explicit Instrument Awareness](../../../ontology/glossary.md#principle-explicit-instrument-awareness).
 */
import type { ApplicationContext } from '../../desktop/host.mts';
import type { Resource } from '../../application/public.mts';
import type { Ref } from '../../sdk.ts';
import { inkBlocks, inkMarks, inkNoteEdges, inkPaintColour, isInkWebLocator } from '../../extensions/ink-repertoire.mts';
import { types } from '../../extensions/foundation.ts';
import { qualifyEntityReference, isCabinetKnowledgeTarget } from '../../media/knowledge-reference.mjs';
import { editionProperties, readableTypes } from '../../media/vocabulary.mjs';
import type { KnowledgeRecord } from '../knowledge-contracts.mts';
import type { AnnotationDrawerContribution, AnnotationDrawerProviders } from './annotation-drawer-contracts.mts';

/** Resolve the nearest source Page without enumerating the Document. */
export function inkNotePage(lease: Resource, source: Ref) {
  let candidate: Ref | undefined = source;
  while (candidate) {
    if (lease.type(candidate) === inkBlocks.page) return candidate;
    candidate = lease.parent(candidate)?.parent;
  }
}

/** Same-Page note association used by both Ink controls and this Instrument. */
export function mayAssociateInkNote(lease: Resource, source: Ref, note: Ref) {
  const page = inkNotePage(lease, source);
  const noteOwner = lease.parent(note)?.parent;
  const sourceOwner = lease.parent(source)?.parent;
  return !!page && !!noteOwner && lease.type(noteOwner) === inkBlocks.notes &&
    (!sourceOwner || lease.type(sourceOwner) !== inkBlocks.notes) &&
    inkNotePage(lease, note)?.id === page.id;
}

/** Install Ink's optional contributions once per Flint host. Requests use the
 * same capability names and selected canonical records as existing Instruments. */
export function createInkDrawerProviders(context: ApplicationContext): AnnotationDrawerProviders {
  const contributions = new Map<string, AnnotationDrawerContribution>();
  const titles = new Map([
    ...readableTypes(editionProperties.bold).map(type => [type, 'Bold'] as const),
    ...readableTypes(editionProperties.italics).map(type => [type, 'Italic'] as const),
    ...readableTypes(editionProperties.entityReference).map(type => [type, 'Entity reference'] as const),
  ]);
  const entity: AnnotationDrawerContribution = {
    actions(origin) {
      const target = qualifyEntityReference(origin.hit.header.value, '');
      const admit = (kind: string) => context.discover().some(app => app.handles?.includes(kind));
      const requestKind = 'mutable/entity-candidate@1';
      const inspectKind = 'mutable/knowledge-entity@1';
      return [{
        identity: 'search', glyph: () => 'search', name: () => 'Search for an Entity',
        enabled: () => admit(requestKind),
        run() {
          const request = new AbortController();
          const signal = AbortSignal.any([origin.signal, context.signal, request.signal]);
          void context.open({ kind: requestKind, value: {
            signal,
            label: origin.caption,
            choose(record: KnowledgeRecord) {
              signal.throwIfAborted();
              try {
                const selectedTarget = record.target;
                if (record.deleted || !selectedTarget || !isCabinetKnowledgeTarget(selectedTarget, 'entities'))
                  throw Error('Choose an available Cabinet Entity.');
                if (target && target.cabinet !== selectedTarget.cabinet)
                  throw Error('Choose an Entity in the original Cabinet.');
                origin.updateValue({ ...selectedTarget });
                request.abort();
              } catch (reason) {
                origin.report(reason);
                throw reason;
              }
            },
          } }).catch(origin.report);
        },
      }, {
        identity: 'inspect', glyph: () => 'inspect', name: () => 'Inspect Entity in CARDex',
        enabled: () => !!target && admit(inspectKind),
        run() {
          origin.signal.throwIfAborted();
          if (!target) throw Error('This reference has no qualified CARDex target.');
          void context.open({ kind: inspectKind, value: target }).catch(origin.report);
        },
      }];
    },
  };
  for (const type of readableTypes(editionProperties.entityReference)) contributions.set(type, entity);
  function paintField(label: string): AnnotationDrawerContribution {
    return {
      valueField: value => ({ key: 'value', label, kind: 'text', value: inkPaintColour(value) ?? '' }),
      valueFromField(value) {
        const colour = inkPaintColour(value);
        if (!colour) throw Error('Enter a supported colour.');
        return colour;
      },
    };
  }
  contributions.set(inkMarks.colour, paintField('Foreground colour'));
  contributions.set(inkMarks.background, paintField('Background colour'));
  contributions.set(inkMarks.url, {
    valueField: value => ({ key: 'value', label: 'Reference URL', kind: 'text', value: typeof value === 'string' ? value : '' }),
    valueFromField(value) {
      if (!isInkWebLocator(value.trim())) throw Error('Enter an admitted web URL.');
      return value.trim();
    },
  });
  contributions.set(inkMarks.note, { label: (_, text) => ({ text, icon: '†' }) });
  /** Traverse only note-edge membership belonging to this specific source Page. */
  function notes(lease: Resource, source: Ref) {
    const page = inkNotePage(lease, source);
    if (!page) return [];
    return inkNoteEdges.flatMap(role => lease.targets(page, role)).flatMap(edge =>
      lease.targets(edge, 'content').filter(note =>
        [types.text, inkBlocks.listItem].some(type => type === lease.type(note)) && mayAssociateInkNote(lease, source, note)));
  }
  return {
    title: (type, registered) => titles.get(type) ?? registered,
    lookup: type => contributions.get(type),
    canAnchor: (lease, source) => notes(lease, source).length > 0,
    anchors(lease, source) {
      return notes(lease, source).map(note => {
        const editor = lease.editor(note);
        return {
          type: inkMarks.note, value: note.id,
          label: editor.readRange(0, Math.min(editor.length, 50)) || 'Untitled note',
        };
      });
    },
  };
}
