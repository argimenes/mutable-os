/** Select one edition's inherited reading defaults. Theme packages provide CSS through
 * the presentation environment. Personal zoom applies to the whole passage including
 * explicit absolute Block sizes and its SVG, preserving their shared coordinate space.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one edition root with independent defaults.
 * [Block](../../ontology/glossary.md#concept-block) — structural owner of authored typography.
 */
import type { createRenderingEnvironments, PresentationStylesheet } from '../html.ts';

const personalScaleSheet: PresentationStylesheet = {
  id: 'edition/personal-scale@1',
  scope: 'typography',
  rules: '.passage {zoom:var(--mutable-reading-scale,1)}',
};

export interface ReadingPreferences {
  /** Fallback theme for this reader, identified by its versioned registration. */
  theme?: string;
  /** Personal magnification of native passages, including their retained ink. */
  scale?: number;
}
export interface TypographyDefaults {
  /** Fallback from the collection containing this occurrence. */
  cabinet?: string;
  /** Reading defaults for the selected Workspace. */
  workspace?: string;
  /** Default chosen by the publishing Application. */
  application?: string;
  /** Called on occurrence mount. The preference source owns participant identity and persistence. */
  readPreferences?: () => ReadingPreferences;
}
export function createTypographyThemes() {
  const themes = new Map<string, PresentationStylesheet>();
  return {
    /** Install a versioned family of reading defaults in this edition catalogue. */
    register(asset: PresentationStylesheet) {
      const { id, scope, rules } = asset;
      if (
        scope !== 'typography' ||
        !/^[a-z][a-z0-9.-]*\/[a-z][a-z0-9.-]*@[1-9]\d*$/.test(id) ||
        typeof rules !== 'string' ||
        themes.has(id)
      )
        throw Error('Invalid or duplicate typography theme');
      themes.set(id, Object.freeze({ id, scope, rules }));
    },
    find: (id: string) => themes.get(id),
  };
}

/** Bind a theme selection to this edition root. Resource state is inaccessible.
 * Validate and acquire the replacement before releasing the previous selection.
 * Only an effective policy change invalidates the edition's mounted text geometry. */
/* <site id="edition.resolve-typography" contributes="assertion:ScopedPresentationAssets"/> */
export function mountReadingTypography(
  root: HTMLElement,
  environment: ReturnType<typeof createRenderingEnvironments>,
  themes: ReturnType<typeof createTypographyThemes>,
  defaults: TypographyDefaults,
  invalidate: () => void,
) {
  const personal = defaults.readPreferences?.() ?? {};
  const fallback = defaults.application ?? defaults.workspace ?? defaults.cabinet ?? personal.theme;
  let selected: string | undefined,
    scale = 1,
    release: (() => void) | undefined;
  const originalScale = root.style.getPropertyValue('--mutable-reading-scale');
  let releaseScale: (() => void) | undefined;
  let live = true;
  function select(theme = fallback, nextScale = scale) {
    if (!live) throw Error('Reading occurrence has retired');
    if (!Number.isFinite(nextScale) || nextScale <= 0) throw Error('Invalid reading scale');
    if (theme === selected && scale === nextScale) return;
    const changingTheme = theme !== selected;
    const asset = changingTheme && theme !== undefined ? themes.find(theme) : undefined;
    if (changingTheme && theme !== undefined && !asset)
      throw Error('Unknown typography theme ' + theme);
    // An independently installed sheet can collide with either ID. Acquire both
    // before retiring either previous lease or publishing the new local selection.
    let nextTheme: (() => void) | undefined;
    let nextMagnification: (() => void) | undefined;
    try {
      if (asset) nextTheme = environment.acquireStylesheet(root, asset);
      if (nextScale !== 1 && !releaseScale)
        nextMagnification = environment.acquireStylesheet(root, personalScaleSheet);
    } catch (error) {
      nextTheme?.();
      throw error;
    }
    if (changingTheme) {
      release?.();
      release = nextTheme;
      selected = theme;
    }
    if (nextScale !== scale) {
      if (nextScale !== 1) {
        releaseScale ??= nextMagnification;
        root.style.setProperty('--mutable-reading-scale', String(nextScale));
      } else {
        releaseScale?.();
        releaseScale = undefined;
        root.style.setProperty('--mutable-reading-scale', originalScale);
      }
      scale = nextScale;
    }
    invalidate();
  }
  select(fallback, personal.scale ?? 1);
  return {
    select,
    setScale: (value: number) => select(selected, value),
    close() {
      if (!live) return;
      live = false;
      release?.();
      releaseScale?.();
      if (scale !== 1 || root.style.getPropertyValue('--mutable-reading-scale') !== originalScale)
        root.style.setProperty('--mutable-reading-scale', originalScale);
    },
  };
}
