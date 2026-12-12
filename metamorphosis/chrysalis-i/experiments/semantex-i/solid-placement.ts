/** Mount row content using ordinary Solid roots under the instrument owner.
 * The ordered collection receives one node and owns its placement and cleanup.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) here
 * describes either the instrument owner or a separately mounted row.
 */
import { createRoot, createSignal, type Accessor, type JSX, type Owner } from 'solid-js';

/** Create exactly one detached HTML node inside a retained Solid root. Its reactive owner remains
 * independent of position. Moving the node does not attach another root. */
export function mountSolidPlacementRow<Value>(
  document: Document, owner: Owner | null, initial: Value, content: (value: Accessor<Value>) => JSX.Element,
) {
  return createRoot(dispose => {
    const [value, setValue] = createSignal(initial);
    try {
      const node = content(value);
      if (!document.defaultView || !(node instanceof document.defaultView.HTMLElement))
        throw Error('An ordered row must mount exactly one HTML element');
      return { node, update: (next: Value) => { setValue(() => next); }, dispose };
    } catch (error) {
      dispose();
      throw error;
    }
  }, owner ?? undefined);
}
