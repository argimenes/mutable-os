/** Select one edition's inherited reading defaults. Theme packages provide CSS through
 * the presentation environment. Personal zoom applies to the whole passage including
 * explicit absolute Block sizes and its SVG, preserving their shared coordinate space.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one edition root with independent defaults.
 * [Block](../../ontology/glossary.md#concept-block) — structural owner of authored typography.
 */
import { createThemeCatalogue } from './themes.mts';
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
  /** Optional lifetime of a checked participant preference port. */
  lifetime?: AbortSignal;
  /** Read current participant defaults on mount and after an observed change. */
  readPreferences?: () => ReadingPreferences;
  /** Observe changes until the mounted occurrence invokes the returned withdrawal. */
  observePreferences?: (refresh: () => void) => () => void;
}
/** Historical edition entry point for a publisher-owned theme catalogue. */
export const createTypographyThemes = createThemeCatalogue;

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
  // These overrides belong to this occurrence. The selected values below are
  // the installed effective theme and scale, which may instead follow defaults.
  let explicitTheme: string | undefined;
  let explicitScale: number | undefined;
  let selected: string | undefined,
    scale = 1,
    release: (() => void) | undefined;
  const originalScale = root.style.getPropertyValue('--mutable-reading-scale');
  let releaseScale: (() => void) | undefined;
  let live = true;
  /** Install only changed effective resources. Geometry is invalidated once
   * after the successor style and scale are available on this edition root. */
  function installEffectiveTypography(theme: string | undefined, nextScale: number) {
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
  const preferenceLifetime = defaults.lifetime;
  /** Read contextual fallbacks and refresh this occurrence without changing its
   * explicit preferences or authored CSS. Unknown personal packages are skipped. */
  /* <site id="edition.refresh-profile-typography" contributes="assertion:ProfilePresentationIsolation"/> */
  function refreshReadingDefaults(theme = explicitTheme, magnification = explicitScale) {
    const personal = (preferenceLifetime?.aborted ? undefined : defaults.readPreferences?.()) ?? {};
    const availablePersonal = personal.theme && themes.find(personal.theme) ? personal.theme : undefined;
    const fallback = defaults.application ?? defaults.workspace ?? defaults.cabinet ?? availablePersonal;
    installEffectiveTypography(theme ?? fallback, magnification ?? personal.scale ?? 1);
  }
  refreshReadingDefaults();
  const stop = defaults.observePreferences?.(() => {
    if (live) refreshReadingDefaults();
  });
  return {
    select(theme?: string, nextScale = explicitScale) {
      // Passing undefined restores the current contextual fallback. An explicit
      // choice remains an override even when it matches today's default.
      const prior = explicitTheme;
      explicitTheme = theme;
      try { refreshReadingDefaults(theme, nextScale); }
      catch (error) { explicitTheme = prior; throw error; }
      explicitScale = nextScale;
    },
    setScale(value: number) {
      refreshReadingDefaults(explicitTheme, value);
      explicitScale = value;
    },
    close() {
      if (!live) return;
      live = false;
      if (!preferenceLifetime?.aborted) {
        try { stop?.(); }
        catch (error) { if (!(error instanceof Error) || error.name !== 'AbortError') throw error; }
      }
      release?.();
      releaseScale?.();
      if (scale !== 1 || root.style.getPropertyValue('--mutable-reading-scale') !== originalScale)
        root.style.setProperty('--mutable-reading-scale', originalScale);
    },
  };
}
