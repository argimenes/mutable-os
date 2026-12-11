/** Each publisher composes a catalogue before mounting its theme consumers.
 * Packages declare policy and identity. Only the HTML environment installs CSS.
 *
 * Glossary
 * [Registration](../../ontology/glossary.md#term-registration) — a versioned offer in this publisher's catalogue.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one root eligible for a selected package's asset.
 */
import type { PresentationStylesheet, createRenderingEnvironments } from '../html.ts';

const versionedId = /^[a-z][a-z0-9.-]*\/[a-z][a-z0-9.-]*@[1-9]\d*$/;
const paintTokens = ['paper', 'ink', 'annotation', 'surface', 'focus'] as const;
type ThemeKind = 'interface' | 'typography';
interface InterfacePalette {
  /** Versioned sheet identity shared by packages with equivalent colours. */
  readonly id: string;
  /** Colour declarations inherit through a UI root without changing text metrics. */
  readonly scope: 'interface';
  /** Hex RGB(A) values. Omitted roles retain the contextual default. */
  readonly colors: Partial<Record<typeof paintTokens[number], string>>;
}
export interface ThemePackage {
  /** Versioned identity used in selections, independent of the installed sheet ID. */
  readonly id: string;
  /** Human-readable name displayed by discovery-based controls. */
  readonly title: string;
  /** Version of the presentation package contract the publisher requires. */
  readonly api: 1;
  /** A reading stylesheet or a paint-only palette of interface roles. */
  readonly asset: (Omit<PresentationStylesheet, 'scope'> & {scope: 'typography'}) | InterfacePalette;
}

/** Compile palette values to inherited CSS variables. Restrict this policy to
 * literal colours so switching it cannot schedule font or layout changes. */
function captureThemeAsset(asset: ThemePackage['asset']): PresentationStylesheet {
  const { id, scope } = asset;
  if (!versionedId.test(id)) throw Error('Invalid theme asset identity');
  if (scope === 'typography' && 'rules' in asset) {
    const rules = asset.rules;
    if (typeof rules === 'string') return Object.freeze({ id, scope, rules });
  }
  if (scope !== 'interface') throw Error('Invalid theme scope or rules');
  const declarations = [];
  const colors = asset.colors;
  for (const token of paintTokens) {
    const color = colors[token];
    if (color === undefined) continue;
    if (typeof color !== 'string' || !/^#(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i.test(color))
      throw Error('Invalid interface colour for ' + token);
    declarations.push('--' + token + ':' + color);
  }
  return Object.freeze({ id, scope, rules: ':scope {' + declarations.join(';') + '}' });
}

/** Capture compatible packages at registration. Independent consumers discover
 * immutable metadata and resolve an asset by both the package ID and policy kind.
 * A catalogue has its publisher's lifetime. Mounted roots own shorter CSS leases. */
/* <site id="themes.discover-packages" contributes="assertion:DiscoverableThemeConstruction"/> */
export function createThemeCatalogue() {
  const packages = new Map<string, Readonly<{
    id: string; title: string; api: 1; asset: PresentationStylesheet;
  }>>();
  function registerPackage(offered: ThemePackage) {
    const { id, title, api, asset } = offered;
    if (api !== 1) throw Error('Incompatible theme package API');
    const sheet = captureThemeAsset(asset);
    if (!versionedId.test(id) || typeof title !== 'string' || !title.trim() || packages.has(id))
      throw Error('Invalid or duplicate theme package ' + id);
    packages.set(id, Object.freeze({ id, title, api, asset: sheet }));
  }
  function resolve(id: string, kind: ThemeKind) {
    const asset = packages.get(id)?.asset;
    return asset?.scope === kind ? asset : undefined;
  }
  return {
    registerPackage,
    resolve,
    discover: (kind: ThemeKind) => [...packages.values()].filter(p => p.asset.scope === kind),
    /** Compatible entry point for a publisher offering a single typography sheet. */
    register(asset: PresentationStylesheet, title?: string) {
      const { id, scope, rules } = asset;
      if (scope !== 'typography') throw Error('Expected typography theme');
      registerPackage({ id, title: title ?? id, api: 1, asset: { id, scope, rules } });
    },
    find: (id: string) => resolve(id, 'typography'),
  };
}

/** Select UI colours for one interface root. Acquire first so a refused collision
 * preserves the old selection and every peer's lease. Closing is terminal. */
/* <site id="themes.select-interface" contributes="assertion:IndependentThematicPolicies assertion:ExtensionOwnedPresentationAssets"/> */
export function mountInterfaceTheme(root: HTMLElement, environment: ReturnType<typeof createRenderingEnvironments>, catalogue: ReturnType<typeof createThemeCatalogue>) {
  let live = true;
  let selected: string | undefined;
  let release: (() => void) | undefined;
  return {
    select(id?: string) {
      if (!live) throw Error('Interface theme root has retired');
      if (id === selected) return;
      const asset = id === undefined ? undefined : catalogue.resolve(id, 'interface');
      if (id !== undefined && !asset) throw Error('Unknown interface theme ' + id);
      const successor = asset && environment.acquireStylesheet(root, asset);
      release?.();
      selected = id;
      release = successor;
    },
    close() {
      live = false;
      release?.();
      release = undefined;
    },
  };
}
