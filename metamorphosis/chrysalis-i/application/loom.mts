/** Local composition lends this Gateway to callers producing headless Blocks and Documents.
 * Each call prepares and admits a product through the installed native vocabulary.
 * The port holds no resident Documents and observes no subsequent authoring.
 *
 * Glossary
 * [Loom](../../ontology/glossary.md#term-loom) — Explicit local entry for fresh creation and reconstitution.
 * [Typology](../../ontology/glossary.md#term-typology) — The exact installed, versioned Block type.
 * [Reconstitution](../../ontology/glossary.md#term-reconstitution) — Runtime admission with existing authored identity.
 * [Standoff](../../ontology/glossary.md#term-standoff) — Authored properties anchored in their target text.
 */
import { captureSemanticValue } from '../core/semantic-json.ts';
import { createIndependentBlock } from '../index.ts';
import type { IndependentBlock, IndependentCreationSeed, Ref, Registry, Runtime } from '../sdk.ts';
import { admitDocumentImage } from './document.mts';
import { newDocument, parseFile, requireLosslessJson, requireValue } from './profile.mts';
import type { DocumentFile, WireRelation } from './wire.mts';

/** One admitted headless graph and its native identity lookups. The caller closes its runtime. */
export interface LoomDocument {
  /** Owner-qualified Document root. */
  readonly root: Ref;
  /** Native graph and writer access for this admission. Dispose when the local work ends. */
  readonly runtime: Runtime;
  /** Read a detached relationship by its wire ID. The order is scoped to its subject and role. */
  relation(id: string): Readonly<WireRelation> | undefined;
  /** Read the wire ID for a Standoff header's writer-local numeric handle. */
  standoffId(handle: number): string;
  /** Resolve a wire ID to a candidate header handle in this writer's namespace. */
  standoffHandle(id: string): number | undefined;
}

/** Callable local authority to produce live individuals using the installed providers. */
export interface Loom {
  /** Admit a fresh null-owner singleton from JSON with type, optional text and optional settings. */
  createIndependentBlock(json: string): IndependentBlock;
  /** Admit a fresh unsaved Document using the native starter, with optional initial text in JSON. */
  createDocument(json: string): LoomDocument;
  /** Admit a complete native Document JSON image with its stored identity and saved baseline. */
  restoreDocument(json: string): LoomDocument;
}

/** Read a creation object's fields before using them. Shape errors and unsupported
 * fields fail before native admission. */
function requireCreationRecord(value: unknown, fields?: readonly string[]): Record<string, unknown> {
  requireValue(value !== null && typeof value === 'object' && !Array.isArray(value), 'Expected a creation object');
  if (fields) {
    for (const key of Object.keys(value)) {
      requireValue(fields.includes(key), 'Unexpected creation field: ' + key);
    }
  }
  return value as Record<string, unknown>;
}

/** Read caller JSON without silently collapsing duplicate fields or rounding settings. */
function parseCreationRequest(json: string): unknown {
  const value: unknown = JSON.parse(json);
  requireLosslessJson(json);
  return value;
}

/** Detach the seed passed across the provider boundary. Admit text and JSON settings
 * as seed fields and refuse any other field. A malformed result throws. */
function captureIndependentCreationSeed(value: unknown): IndependentCreationSeed {
  const seed = requireCreationRecord(captureSemanticValue(value), ['text', 'settings']);
  requireValue(seed.text === undefined || typeof seed.text === 'string', 'Expected creation text to be a string');
  if (seed.settings !== undefined) requireCreationRecord(seed.settings);
  return seed as IndependentCreationSeed;
}

/** Admit the native graph for the local caller and lend identity reads for the same
 * runtime. The caller receives responsibility for disposal on successful return. */
function admitLoomDocument(registry: Registry, file: DocumentFile, unsaved: boolean): LoomDocument {
  const admitted = admitDocumentImage(registry, file, unsaved);
  const { runtime, wire } = admitted;
  const root = Object.freeze({ owner: admitted.owner, id: admitted.root });
  return Object.freeze<LoomDocument>({
    root,
    runtime,
    relation(id) {
      runtime.documentAuthority(root);
      const edge = wire.route(id);
      if (edge) {
        const { id, kind, role, subject, object, order } = edge;
        return { id, kind, role, subject, object: { ...object }, order };
      }
    },
    standoffId(handle) {
      runtime.documentAuthority(root);
      return wire.standoffId(handle);
    },
    standoffHandle(id) {
      runtime.documentAuthority(root);
      return wire.standoffHandle(id);
    },
  });
}

/** Give a trusted local composition the Loom port bound to its installed Registry.
 * Each method admits its product synchronously or throws before returning a live handle. */
export function createLoom(registry: Registry): Loom {
  return Object.freeze<Loom>({
    /* <site id="loom.fresh-singleton" contributes="assertion:LoomFreshCreation"/> */
    createIndependentBlock(json) {
      const { type, ...data } = requireCreationRecord(parseCreationRequest(json));
      requireValue(typeof type === 'string', 'Expected an installed Block type key');
      const { prepareIndependentCreation } = registry.block(type);
      const requested = captureIndependentCreationSeed(data);
      const seed = prepareIndependentCreation
        ? captureIndependentCreationSeed(prepareIndependentCreation(requested))
        : requested;
      return createIndependentBlock(registry, { ...seed, owner: null, id: crypto.randomUUID(), type });
    },
    /* <site id="loom.native-starter" contributes="assertion:LoomFreshCreation"/> */
    createDocument(json) {
      const { text } = requireCreationRecord(parseCreationRequest(json), ['text']);
      requireValue(text === undefined || typeof text === 'string', 'Expected creation text to be a string');
      return admitLoomDocument(registry, newDocument(undefined, text), true);
    },
    /* <site id="loom.native-restoration" contributes="assertion:LoomNativeReconstitution"/> */
    restoreDocument(json) {
      return admitLoomDocument(registry, parseFile(json, 'document'), false);
    },
  });
}
