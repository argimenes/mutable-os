/**
 * Register the five foundation whole-Block meanings. These declarations supply their
 * own schemas, applicability, inheritance and heading metrics through the public SDK.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — the complete semantic target.
 * [Capability](../../ontology/glossary.md#term-capability) — a requirement met by a target type.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one independent presentation.
 */
import type { BlockPropertyType, JsonValue } from '../sdk.ts';

export const foundationBlockPropertyKeys = Object.freeze({
  /** Semantic heading level, independent of its final rendered size. */
  heading: 'core/heading@1',
  /** Non-inherited visual surface colour. */
  background: 'core/background@1',
  /** Inheritable foreground colour on text or a text-bearing composite. */
  textColour: 'core/text-colour@1',
  /** Inheritable CSS pixel size. */
  fontSize: 'core/font-size@1',
  /** Inheritable logical alignment of a text layout. */
  align: 'core/align@1',
});

const bothScopes = ['entity', 'occurrence'] as const;
const textBearing = ['text.layout', 'text.composite'];
const layoutDamage = ['style', 'geometry', 'overlay'] as const;
const isOpaqueRgb = (value: JsonValue) =>
  typeof value === 'string' && /^#[\da-fA-F]{6}$/.test(value);

/** Supply independently installable definitions with one descriptor per group at each scope.
 * The foundation chooses 32/24 CSS px as H1/H2 intrinsic defaults. An explicit size can
 * win while the entity keeps its accessible heading level. */
export function foundationBlockProperties(): readonly BlockPropertyType[] {
  const keys = foundationBlockPropertyKeys;
  return [
    {
      key: keys.heading,
      group: 'heading',
      scopes: ['entity'],
      appliesTo: ['standoff.text'],
      inherit: false,
      validateValue: (value) => value === 1 || value === 2,
      invalidates: layoutDamage,
      intrinsic: (value) => [{ type: keys.fontSize, value: value === 1 ? 32 : 24 }],
    },
    {
      key: keys.background,
      group: 'background',
      scopes: bothScopes,
      appliesTo: ['visual.surface'],
      inherit: false,
      validateValue: isOpaqueRgb,
      invalidates: ['style'],
    },
    {
      key: keys.textColour,
      group: 'foreground',
      scopes: bothScopes,
      appliesTo: textBearing,
      inherit: true,
      validateValue: isOpaqueRgb,
      invalidates: ['style'],
    },
    {
      key: keys.fontSize,
      group: 'size',
      scopes: bothScopes,
      appliesTo: textBearing,
      inherit: true,
      validateValue: (value) => typeof value === 'number' && Number.isFinite(value) && value > 0,
      invalidates: layoutDamage,
    },
    {
      key: keys.align,
      group: 'alignment',
      scopes: bothScopes,
      appliesTo: ['text.layout'],
      inherit: true,
      defaultValue: 'start',
      invalidates: layoutDamage,
      validateValue: (value) =>
        ['start', 'center', 'end', 'justify'].some((alignment) => value === alignment),
    },
  ];
}
