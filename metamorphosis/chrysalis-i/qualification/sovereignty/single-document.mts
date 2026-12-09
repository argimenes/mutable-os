/** Independent single-Document application. Its publisher chooses one binding and gives the
 * reader a continuous annotated page with its own title and scroll position. There is no
 * file browser or tab model. The host supplies only an instance and an optional Window.
 *
 * Glossary
 * [Document](../../../ontology/glossary.md#concept-document) — the one authored resource presented here.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted page with its own position and selection.
 * [Lease](../../../ontology/glossary.md#term-lease) — resource access owned until this instance closes.
 */
import type { ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import { mountEditionOccurrence, type EditionOptions } from '@metamorphosis/chrysalis-i1/edition';

export interface ReadingDeskOptions {
  /** Open this composition's selected binding. Caller cancellation ends acquisition. */
  open(signal: AbortSignal): Promise<Resource>;
  /** Human title printed at the beginning of the continuous page. */
  title: string;
  /** Public presenter services and the grants offered to borrowing readers. */
  edition: EditionOptions;
}

/** Register one continuous page. File saving is explicit. The publishing application
 * decides how to handle last-writer closure and shares only its selected edition roles. */
export function createReadingDesk(options: ReadingDeskOptions): ApplicationDefinition {
  return {
    key: 'field-notes/reading-desk@1',
    title: 'Reading desk',
    icon: 'browse',
    singleton: true,
    async start(context, input) {
      const resource = await options.open(context.signal);
      context.own(() => resource.close({ discard: true }));
      context.signal.throwIfAborted();
      const { body } = context.window({ x: 112, y: 36, width: 600, height: 455, z: 0 });
      const heading = document.createElement('h2');
      heading.textContent = options.title;
      const page = document.createElement('article');
      page.className = 'folio';
      page.setAttribute('aria-label', options.title);
      body.classList.add('reader');
      body.append(heading, page);
      const edition = mountEditionOccurrence(resource, page, {
        ...options.edition,
        title: options.title,
      });
      context.own(edition.close);
      context.publish(edition.capabilities);
      context.bind({ key: 'field-notes/save@1', gesture: 'Mod+s', run: () => resource.save() });
      if (
        typeof input.state === 'object' &&
        input.state !== null &&
        'scrollTop' in input.state &&
        typeof input.state.scrollTop === 'number'
      )
        page.scrollTop = input.state.scrollTop;
      return {
        dirty: () => resource.dirty,
        canClose: () =>
          !resource.needsCloseDecision ||
          confirm('Discard unsaved changes to ' + options.title + '?'),
        capture: () => ({ scrollTop: page.scrollTop }),
      };
    },
  };
}
