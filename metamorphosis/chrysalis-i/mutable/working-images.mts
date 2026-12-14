/** Working-image authority. Selected files are converted and deduplicated by source generation.
 * Clients acquire independent resource sessions. Selection, verification and publication
 * are independent of client presentation. Only explicit Save captures authored bytes.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — ordinary directory with a verified system marker.
 * [Lease](../../ontology/glossary.md#term-lease) — one client's revocable access to a resident writer.
 */
import { createResolver, memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';
import { inkMarks } from '../extensions/ink-repertoire.mts';
import type { DocumentFile } from '../application/wire.mts';
import type {
  PreparedCabinet,
  Draft,
  ResolvedModel,
  CabinetTransport,
  SelectedFile,
  SessionSeed,
  ResourceService,
} from './resource-contracts.mts';
/** Report preserved descriptors for which the installed edition has partial visual fidelity. */
export function fidelityForImage(file: Pick<DocumentFile, 'standoff' | 'blocks'>) {
  const missing = new Set();
  for (const h of file.standoff ?? [])
    if (h.type === inkMarks.initialis) missing.add('Initialis settings retained. Ordinary glyph displayed');
    else if (/\/(?:page|manuscript-line|language|uppercase)@1$/.test(h.type)) missing.add(h.type);
  if (file.blocks.some((b) => b.type === 'legacy/image@1')) missing.add('image captions only');
  return missing.size ? 'Partial visual fidelity · ' + [...missing].join(', ') : '';
}
/** Own converted storage images and their external grants. Several leases on the same
 * external selection share one working writer until its final client releases it. */
export function createWorkingImages(transport: CabinetTransport, media: ResourceService['media']) {
  const drafts = new Map<string, Draft>();
  async function selectedModel(
    selection: SelectedFile,
    key?: string,
    owner?: PreparedCabinet,
  ): Promise<ResolvedModel> {
    let retained = false;
    try {
      const { file, report } = await interpretDocument(selection.text, media);
      if (!file)
        throw Object.assign(Error('Protected source · ' + report.uncertainties.join(' · ')), {
          code: 'protected',
        });
      if (key && report.format === 'mutable.chrysalis') return { key };
      const identity =
        (owner?.id ?? 'external') +
        '/' +
        (key ?? selection.choice ?? selection.name) +
        '/' +
        selection.token;
      let draft = drafts.get(identity);
      if (!draft) {
        const storage = memoryStorage();
        await storage.replace('working.ink', null, JSON.stringify(file));
        // Another opener can finish conversion while the local image is seeded.
        // Share its resident and retain only the winning external source grant.
        const winner = drafts.get(identity);
        if (winner) return { draft: winner };
        const resolver = createResolver({
          ...media,
          storage,
          authorize: ({ action }) => action !== 'save' && !draft?.busy,
        });
        draft = {
          identity,
          savedSource: owner && key ? Object.freeze({ key, token: selection.token }) : undefined,
          resolver,
          count: 0,
          source: selection.source,
          key: 'working.ink',
          name: selection.name,
          fidelity: 'Working copy · ' + (fidelityForImage(file) || 'Copy to Cabinet to save'),
        };
        drafts.set(identity, draft);
        retained = true;
      }
      return { draft };
    } finally {
      if (!retained) await transport.call('release-source', { source: selection.source });
    }
  }
  function createTemporaryImage(seed: SessionSeed): ResolvedModel {
    const { name, key, text, notice } = seed;
    const resolver = createResolver({
      ...media,
      storage: memoryStorage(),
      authorize: ({ action }) => action !== 'save',
    });
    return {
      draft: { identity: crypto.randomUUID(), count: 0, name, key, fidelity: notice, resolver },
      create: true,
      text,
    };
  }
  async function forgetUnusedDraft(draft: Draft) {
    if (draft && !draft.count) {
      if (drafts.get(draft.identity) === draft) drafts.delete(draft.identity);
      if (draft.source) await transport.call('release-source', { source: draft.source });
    }
  }
  return { selectedModel, createTemporaryImage, forgetUnusedDraft };
}
