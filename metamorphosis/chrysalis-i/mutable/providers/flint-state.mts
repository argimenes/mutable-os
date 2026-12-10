/** Read Flint-owned persistence and resource offers at the Application boundary.
 * These decoders have no access to residents, physical input, leases or saved files.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — an independently mounted Document view.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — owner of durable participation routes.
 */
import type { ResourceRequest } from '@metamorphosis/chrysalis-i1/desktop/resources';
interface SavedTab {
  /** Canonical Workspace route ID. */ id: string;
  /** Saved vertical offset in occurrence-local CSS pixels. */ scroll: number;
}
/** Decode saved state owned by Flint. Unsupported or malformed state remains recoverable through the host's dormant record. */
export function readFlintState(value: unknown) {
  if (value == null) return { tabs: [] as SavedTab[], active: undefined };
  if (
    typeof value !== 'object' ||
    !('version' in value) ||
    value.version !== 1 ||
    !('tabs' in value) ||
    !Array.isArray(value.tabs)
  )
    throw Error('Unsupported Flint state version');
  const tabs: SavedTab[] = value.tabs.map((entry: unknown) => {
    if (
      typeof entry !== 'object' ||
      entry === null ||
      !('id' in entry) ||
      typeof entry.id !== 'string'
    )
      throw Error('Invalid Flint tab');
    return {
      id: entry.id,
      scroll:
        'scroll' in entry && typeof entry.scroll === 'number' && Number.isFinite(entry.scroll)
          ? entry.scroll
          : 0,
    };
  });
  return {
    tabs,
    active: 'active' in value && typeof value.active === 'string' ? value.active : undefined,
  };
}
/** Validate a resource offer from another installed definition before asking the service to acquire it. */
export function readResourceOffer(value: unknown): ResourceRequest {
  if (!value || typeof value !== 'object') throw Error('Invalid Document offer');
  if ('key' in value && typeof value.key === 'string')
    return { key: value.key, create: 'create' in value && value.create === true };
  if ('external' in value && typeof value.external === 'string')
    return { external: value.external };
  if ('seed' in value && value.seed && typeof value.seed === 'object') {
    const seed = value.seed;
    if (
      'key' in seed &&
      typeof seed.key === 'string' &&
      'name' in seed &&
      typeof seed.name === 'string' &&
      'text' in seed &&
      typeof seed.text === 'string' &&
      'notice' in seed &&
      typeof seed.notice === 'string'
    )
      return { seed: { key: seed.key, name: seed.name, text: seed.text, notice: seed.notice } };
  }
  throw Error('Unsupported Document offer');
}
