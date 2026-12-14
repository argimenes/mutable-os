/** Stock Ink's owned Page, tab and Grid composition. Settings describe durable source
 * metadata. Editable values are native Block Properties so Undo and Save use the
 * same writer as existing text and structural commands.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — identifiable authored content.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — independently mounted presentation.
 * [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — authored mark addressed by extent.
 */
import type { AnnotationType, JsonValue, Registry, Role } from '../sdk.ts';
import { membership, owned, sequence } from './topology.ts';

export const inkBlocks = Object.freeze({
  page: 'ink/page@1',
  tabRow: 'ink/tab-row@1',
  tab: 'ink/tab@1',
  grid: 'ink/grid@1',
  row: 'ink/grid-row@1',
  cell: 'ink/grid-cell@1',
  image: 'ink/image@1',
});
export const inkProperties = Object.freeze({
  tabRow: 'ink/tab-labels-and-default@1',
  cellWidth: 'ink/grid-cell-width@1',
  image: 'ink/image-source@1',
  legacyAlign: 'ink/legacy-left-alignment@1',
  indent: 'ink/paragraph-indent@1',
  headingSize: 'ink/heading-size@1',
});
export const inkMarks = Object.freeze({
  colour: 'ink/range-foreground@1',
  highlight: 'ink/legacy-source-highlight@1',
  initialis: 'ink/legacy-initialis@1',
});

const namedColours = new Set(['black', 'white', 'red', 'green', 'blue', 'yellow',
  'orange', 'purple', 'brown', 'gray', 'grey', 'navy', 'maroon', 'teal', 'pink']);
export const isInkColour = (value: unknown): value is string =>
  typeof value === 'string' && (/^#[\da-fA-F]{6}$/.test(value) || namedColours.has(value.toLowerCase()));
const isWidth = (value: unknown) =>
  typeof value === 'string' && /^(?:\d+(?:\.\d+)?)(?:%|px)$/.test(value) && Number.parseFloat(value) > 0;
export function isInkImageLocator(value: unknown): value is string {
  if (typeof value !== 'string' || !value || /[\p{Cc}]/u.test(value)) return false;
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      return !!url.hostname && !url.username && !url.password;
    } catch { return false; }
  }
  return !/^[/\\]|^[\w+.-]+:/.test(value);
}

/** Tab labels and the initial choice are authored for the row by its own child IDs.
 * A Window's current choice is always held by that Window's occurrence. */
export interface InkTabValues {
  /** Owner-local IDs identify the tab children even when siblings are reordered. */
  readonly names: Readonly<Record<string, string>>;
  /** Owner-local ID selected at initial mount. Null leaves selection to reading order. */
  readonly initial: string | null;
}
export function readInkTabValues(value: unknown): InkTabValues | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const { names, initial } = value as InkTabValues;
  if (Object.keys(value).length !== 2 || !names || typeof names !== 'object' || Array.isArray(names) ||
      !Object.values(names).every(name => typeof name === 'string') ||
      (initial !== null && (typeof initial !== 'string' || !Object.hasOwn(names, initial)))) return;
  return { names, initial };
}

/** Declare only the owned relationships required by the recovered compositions.
 * Grid and tab wrappers retain their authored identities and are movable through
 * the existing assembly writer. Their surrounding parent can still refuse an edit. */
export function installInkRepertoire(registry: Registry) {
  function endpoints(parent: string, child?: string): Role[] {
    const receiver = parent === 'generic' ? membership() : [owned('content', parent, 'object')];
    return child ? [...receiver, owned('content', child, 'subject')] : receiver;
  }
  const layout = [
    [inkBlocks.page, 'generic', 'document.content'],
    [inkBlocks.tabRow, 'generic', inkBlocks.tab],
    [inkBlocks.tab, inkBlocks.tabRow, inkBlocks.page],
    [inkBlocks.grid, 'generic', inkBlocks.row],
    [inkBlocks.row, inkBlocks.grid, inkBlocks.cell],
    [inkBlocks.cell, inkBlocks.row, 'document.content'],
    [inkBlocks.image, 'generic', undefined],
  ] as const;
  function descriptor(
    key: string,
    capability: string,
    validateValue: (value: JsonValue) => boolean,
  ) {
    return {
      key, group: key, appliesTo: [capability], scopes: ['entity'] as const, inherit: false,
      validateValue, invalidates: ['style', 'geometry'] as const,
    };
  }
  registry.install({
    blocks: layout.map(([key, parent, child]) => ({
      key,
      capabilities: [
        key, 'visual.surface',
        ...(parent === 'generic' ? ['document.content'] : []),
        ...(child ? ['composition.host', 'text.composite'] : []),
      ],
      roles: endpoints(parent, child),
      movableRoles: child ? ['content'] : [],
      navigation: child ? { ...sequence('content'), verticalTraversal: 'sequential' as const } : undefined,
    })),
    blockProperties: [
      descriptor(inkProperties.tabRow, inkBlocks.tabRow, value => !!readInkTabValues(value)),
      descriptor(inkProperties.cellWidth, inkBlocks.cell, isWidth),
      descriptor(inkProperties.image, inkBlocks.image, isInkImageLocator),
      descriptor(inkProperties.legacyAlign, 'standoff.text', value => value === 'left'),
      descriptor(inkProperties.indent, 'standoff.text', value => typeof value === 'number' && Number.isSafeInteger(value)),
      descriptor(inkProperties.headingSize, 'standoff.text',
        value => typeof value === 'string' && /^h[1-4]$/.test(value)),
    ],
    annotations: ([
      [inkMarks.colour, 'Foreground colour', isInkColour],
      [inkMarks.highlight, 'Legacy source highlight', (value: unknown) => value === '' || value === true],
      [inkMarks.initialis, 'Initialis (retained settings)', (value: unknown) => value === null],
    ] as const).map(([key, label, validateValue]): AnnotationType => ({
      key, label, validateValue, anchorKinds: ['range'], includeStart: false, includeEnd: false,
    })),
  });
}
