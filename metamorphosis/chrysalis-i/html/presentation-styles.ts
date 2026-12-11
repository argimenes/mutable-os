/** Install trusted extension CSS in the browser Document shared by view registries.
 * The provider packages rules. This owner supplies native @scope boundaries and
 * orders installed assets by stable ID. Each lease belongs to one presentation root.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — the mounted root eligible for these rules.
 * [Registration](../../ontology/glossary.md#term-registration) — a provider's versioned asset declaration.
 */
export interface PresentationStylesheet {
  /** Namespaced, versioned identity. Reusing it with different content is an error. */
  readonly id: string;
  /** Decorative rules are confined to SVG drawing descendants. Typography owns
   * contextual defaults and requires the caller to notify its occurrence geometry. */
  readonly scope: 'drawing' | 'typography' | 'interface' | 'component';
  /** Trusted native CSS rules relative to the declared scope. Global at-rules,
   * imports and edits to native runs are outside this provider contract. */
  readonly rules: string;
}
interface Installation {
  /** Document-owned style element removed when the last lease ends. */
  node: HTMLStyleElement;
  /** Active root leases, including repeated acquisition by the same root. */
  users: number;
  /** Per-root lease count keeps eligibility until that root's last release. */
  roots: WeakMap<HTMLElement, number>;
}
const installedDocuments = new WeakMap<Document, Map<string, Installation>>();

/** Acquire one asset for a mounted root. Identical leases share the stylesheet;
 * collision checks precede mutation. Only installation/retirement changes the head.
 * Native CSS scopes express eligibility. Same-process JavaScript remains trusted. */
/* <site id="typography.acquire-sheet" implements="concept:StylesheetEnvironment" contributes="assertion:ScopedPresentationAssets"/> */
export function acquirePresentationStylesheet(root: HTMLElement, asset: PresentationStylesheet) {
  const { id, scope, rules } = asset;
  const scopeAttribute = 'data-mutable-' + scope + '-styles';
  if (
    !/^[a-z][a-z0-9.-]*\/[a-z][a-z0-9.-]*@[1-9]\d*$/.test(id) ||
    !['drawing', 'typography', 'interface', 'component'].includes(scope) ||
    typeof rules !== 'string'
  )
    throw Error('Invalid presentation stylesheet');
  const doc = root.ownerDocument;
  const assets = installedDocuments.get(doc) ?? new Map<string, Installation>();
  const scopedRules = scope === 'drawing' ? '@scope (.standoff-drawing) {' + rules + '}' : rules;
  const css =
    '@scope ([' +
    scopeAttribute +
    '~="' +
    id +
    '"]) to ([' +
    scopeAttribute +
    ']) {' +
    scopedRules +
    '}';
  let installation = assets.get(id);
  if (installation && installation.node.textContent !== css)
    throw Error('Conflicting presentation stylesheet ' + id);
  if (!installation) {
    const node = doc.createElement('style');
    node.dataset.mutableAsset = id;
    node.textContent = css;
    const following = [...assets.keys()].sort().find((key) => key > id);
    doc.head.insertBefore(node, following ? assets.get(following)!.node : null);
    installation = { node, users: 0, roots: new WeakMap() };
    assets.set(id, installation);
    installedDocuments.set(doc, assets);
  }
  const scopes = () =>
    new Set((root.getAttribute(scopeAttribute) ?? '').split(/\s+/).filter(Boolean));
  const count = installation.roots.get(root) ?? 0;
  if (!count) root.setAttribute(scopeAttribute, [...scopes().add(id)].sort().join(' '));
  installation.roots.set(root, count + 1);
  installation.users++;
  let live = true;
  return () => {
    if (!live) return;
    live = false;
    const remaining = installation.roots.get(root)! - 1;
    if (remaining) installation.roots.set(root, remaining);
    else {
      installation.roots.delete(root);
      const tokens = scopes();
      tokens.delete(id);
      if (tokens.size) root.setAttribute(scopeAttribute, [...tokens].join(' '));
      else root.removeAttribute(scopeAttribute);
    }
    if (!--installation.users) {
      installation.node.remove();
      assets.delete(id);
    }
  };
}
