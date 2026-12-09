/** Independently supplied editorial reading status. Import only installed package entry points.
 * An edition can be marked for review and the same badge state presented in search, a mounted
 * Document or a second Window. Each HTML effect owns one attribute on its own occurrence.
 *
 * Glossary
 * [Block](../../../ontology/glossary.md#concept-block) — source entity sharing an authored editorial status.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one view of that source with local effects.
 */
import { resolveBlockProperties } from '@metamorphosis/chrysalis-i1';
import { retrieveAnnotatedBlock } from '@metamorphosis/chrysalis-i1/application';

export const readingStatus = 'scholar/reading-status@1';

/** Install the durable type and its independent live/detached presenter on the host's registries. */
export function installReadingStatus(registry, views) {
  registry.install({
    blockProperties: [
      {
        key: readingStatus,
        group: 'reading-status',
        appliesTo: ['visual.surface'],
        scopes: ['entity', 'occurrence'],
        inherit: true,
        invalidates: ['style'],
        validateValue: (value) => value === 'unreviewed' || value === 'reviewed',
      },
    ],
  });
  views.registerBlockEffect(registry, readingStatus, ({ content }, { value }) => {
    const previous = content.getAttribute('data-reading-status');
    content.setAttribute('data-reading-status', value);
    return () => {
      if (previous === null) content.removeAttribute('data-reading-status');
      else content.setAttribute('data-reading-status', previous);
    };
  });
}

/** Submit an authored change to the source owner's current revision and grant. */
export function markReviewed(resource, ref) {
  return resource.changeBlockProperty(
    ref,
    { kind: 'set', type: readingStatus, value: 'reviewed' },
    resource.revision,
  );
}

/** Retrieve one saved passage and mount the ordinary view. Call release on removal.
 * The saved read is independent of live lookup, editor acquisition, Cells and source navigation. */
export async function presentReadingResult(registry, views, reader, hit, surface, context) {
  const snapshot = await retrieveAnnotatedBlock(reader, hit.ref, {
    interval: hit.interval,
    expectedRevision: hit.revision,
  });
  if (!snapshot) return;
  const effective =
    snapshot.blockPropertiesEnabled === false
      ? []
      : resolveBlockProperties(registry, {
          target: snapshot.ref,
          blockType: snapshot.type,
          entity: snapshot.blockProperties,
          inherited: snapshot.inheritedBlockProperties,
          defaults: context?.defaults,
          occurrence: context?.occurrence && {
            id: context.occurrence.id,
            properties: context.occurrence.properties(),
          },
        });
  return { effective, release: views.mountRetrieved(snapshot, surface, context) };
}
