/** Foundation Document provider's provenance value for an explicitly derived root.
 *
 * Glossary
 * [Derivation](../../ontology/glossary.md#term-derivation) — A new individual with named source provenance.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — Authority in which a saved Document is identified.
 */
export interface DocumentDerivationSource {
  /** Typed source Document reference. */
  readonly type: 'mutable/document-reference@1';
  /** Opaque identity of the verified source Cabinet used for native Block bindings. */
  readonly cabinet: string;
  /** Canonical source Document identity, independent of its root-local token. */
  readonly document: string;
}

/** Admit the Foundation root setting when present. A retired or unloaded source
 * still has meaningful provenance, so this check needs no filesystem access. */
export function validateDocumentProvenance(settings: Readonly<Record<string, unknown>>): boolean {
  if (!Object.hasOwn(settings, 'derivedFrom')) return true;
  const value = settings.derivedFrom;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { type, cabinet, document } = value as Partial<DocumentDerivationSource>;
  return Object.keys(value).length === 3 && type === 'mutable/document-reference@1' &&
    typeof cabinet === 'string' && /^[a-f0-9]{64}$/.test(cabinet) &&
    typeof document === 'string' && document.length > 0;
}
