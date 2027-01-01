/** Ink owns eligibility and historical interpretation. Flint keeps the occurrence alive
 * through dispatch. The writer alone installs the checked projection of this intent.
 * Glossary. [Gap](../../ontology/glossary.md#term-text-gap) counts scalars from one Text start.
 * [Lease](../../ontology/glossary.md#term-lease) identifies one client of a resident.
 * [Segment](../../ontology/glossary.md#term-segment) is one anchored extent. */
import type { AssemblyPropertySeed, Ref, StandoffAnchor } from '../sdk.ts';
import type { Resource } from '../application/resource-contracts.mts';
import type { CommandRegistry } from '../application/command-contracts.mts';
import { argumentsOf } from '../application/commands.mts';
import { preparePassageRequest, type PassageImage, type PassagePlan } from '../core/retained-passage.ts';
import { readCharacterStandoff, segmentLogicalCharacters } from '../sdk/character-standoff.ts';
import { types } from './foundation.ts';
import { inkBlocks, inkMarks } from './ink-repertoire.mts';
import { blockBindingType } from './block-binding.mts';
import { exact } from './composition-emphasis.mts';

const cutKey = 'ink/unwrite@1',
  copyKey = 'ink/restore-copy@1',
  removeKey = 'ink/remove-ghost@1';
const supported = new Set<string>([types.bold, types.italic, 'mutable/bold@1', 'mutable/italics@1']);
const children = (l: Resource, r: Ref) => l.targets(r, 'content');
const groups = (l: Resource) =>
  children(l, l.root).filter((r) => l.type(r) === inkBlocks.retainedFragments);
const tickets = new Map<string, { key: string; build: () => PassagePlan }>();

/** Resolve only the active typed path. Missing historical origins are normal after retirement. */
export function resolveOrigin(l: Resource, id: string) {
  const f = { owner: l.owner, id };
  try {
    if (l.type(f) !== inkBlocks.retainedText) return;
    const edge = l.parent(f);
    if (edge?.role === 'content' && l.type(edge.parent) === inkBlocks.retainedFragments) {
      const parent = l.parent(edge.parent);
      if (parent?.role === 'content' && parent.parent.id === l.root.id) return f;
    }
  } catch {
    return;
  }
}
/** The direct reading Text or Page path excludes nested retained material and Note lanes. */
export function principalPage(l: Resource, r: Ref) {
  if (r.owner !== l.owner || l.type(r) !== types.text) throw Error('Choose principal Text');
  let edge = l.parent(r);
  if (!edge || edge.role !== 'content') throw Error('Choose reading content');
  if (edge.parent.id === l.root.id) return;
  const page = edge.parent;
  if (l.type(page) !== inkBlocks.page) throw Error('Choose principal Page Text');
  while (edge.parent.id !== l.root.id) {
    edge = l.parent(edge.parent);
    if (!edge || edge.role !== 'content' || l.type(edge.parent) === inkBlocks.retainedFragments)
      throw Error('Unsupported Page path');
  }
  return page.id;
}
function requireGap(l: Resource, r: Ref, gap: number) {
  const chars = readCharacterStandoff(l.editor(r));
  const c = chars.toCharacterGap(gap);
  if (c === undefined || chars.toScalarGap(c) !== gap) throw Error('Choose a whole character boundary');
}
/** Read one complete local inventory in authored order. Include boundary points even
 * when a half-open query omits them. Keep overlapping styles distinct, never clip. */
function transfer(l: Resource, r: Ref, start: number, end: number) {
  const losses: number[] = [],
    styles: { type: string; start: number; end: number }[] = [];
  for (const at of [start, end])
    if (l.semantics.query(r.id, { kind: 'boundary', at }).some((x) => x.segment.anchor.kind === 'point'))
      throw Error('Point on passage boundary');
  for (const { header: h, segment } of l.semantics.query(r.id, { kind: 'intersect', start, end })) {
    const a = segment.anchor;
    if (a.kind !== 'range' || a.start < start || a.end > end)
      throw Error('Point or crossing mark in selection');
    if (
      !supported.has(h.type) ||
      h.value !== true ||
      Object.keys(h.meta).length ||
      h.owner.kind !== 'block' ||
      h.owner.block !== r.id ||
      l.semantics.property(h.id)?.segments.length !== 1
    )
      throw Error('Select plain text or complete local Bold and Italic only');
    requireGap(l, r, a.start);
    requireGap(l, r, a.end);
    losses.push(h.id);
    styles.push({ type: h.type, start: a.start - start, end: a.end - start });
  }
  return { styles, losses };
}
function seed(
  block: string,
  type: string,
  value: true | string,
  anchor: StandoffAnchor,
): AssemblyPropertySeed {
  return {
    type,
    value,
    meta: {},
    owner: { kind: 'block', block },
    segments: [{ block, order: 0, anchor }],
  };
}
function styleSeeds(block: string, styles: ReturnType<typeof transfer>['styles'], at = 0) {
  return styles.map((s) =>
    seed(block, s.type, true, { kind: 'range', start: s.start + at, end: s.end + at }),
  );
}
/** Verify resulting grapheme seams. Joining regional indicators, for example, can
 * erase a formerly valid caret even when both input endpoints were valid. */
function verifySeams(text: string, gaps: number[]) {
  const remaining = new Set(gaps);
  let offset = 0;
  remaining.delete(0);
  for (const { segment } of segmentLogicalCharacters(text)) {
    offset += [...segment].length;
    remaining.delete(offset);
  }
  if (remaining.size) throw Error('Edit would split a character');
}
function requireGroup(l: Resource, g: Ref) {
  const settings = l.settings(g);
  exact(settings, ['legacyOwnershipRole'], 'retained group');
  if (
    ('legacyOwnershipRole' in settings && settings.legacyOwnershipRole !== 'mutable:ghosts') ||
    l.blockProperties(g).length
  )
    throw Error('Unsupported retained group');
}
/** Inspect current association independently from historical source data.
 * Query only this owner's retained-point type set on explicit demand. */
export function association(l: Resource, id: string) {
  const uses = l.semantics.headers(inkMarks.retainedPoint).filter((h) => h.value === id);
  if (!uses.length) return;
  const [h] = uses,
    p = l.semantics.property(h.id),
    part = p?.segments[0];
  if (
    uses.length !== 1 ||
    !p ||
    p.segments.length !== 1 ||
    h.owner.kind !== 'block' ||
    !part ||
    part.block !== h.owner.block ||
    part.anchor.kind !== 'point'
  )
    throw Error('Unsupported Ghost associations');
  const source = { owner: l.owner, id: part.block };
  principalPage(l, source);
  requireGap(l, source, part.anchor.at);
  return { block: source.id, property: h.id, at: part.anchor.at, affinity: part.anchor.affinity };
}
/** Inspect a fragment for a mutation. Old, richer records remain readable.
 * Only a confirmed retirement needs to examine other incoming bindings. */
export function resolveForWrite(l: Resource, id: string, remove: boolean) {
  const f = resolveOrigin(l, id);
  if (!f) throw Error('Original no longer available');
  const g = l.parent(f)!.parent;
  requireGroup(l, g);
  const data = l.settings(f);
  exact(data, ['legacyTextMetadata'], 'fragment');
  const metadata = data.legacyTextMetadata as Record<string, unknown>;
  exact(metadata, ['ghost'], 'origin');
  const ghost = metadata.ghost as Record<string, unknown>;
  exact(ghost, ['sourceDocumentId', 'sourceBlockId', 'sourcePageId', 'retiredAt'], 'historical source');
  if (
    ghost.sourceDocumentId !== l.owner ||
    typeof ghost.sourceBlockId !== 'string' ||
    !ghost.sourceBlockId ||
    ('sourcePageId' in ghost && (typeof ghost.sourcePageId !== 'string' || !ghost.sourcePageId)) ||
    typeof ghost.retiredAt !== 'string' ||
    !Number.isFinite(Date.parse(ghost.retiredAt)) ||
    l.blockProperties(f).length
  )
    throw Error('Unsupported retained origin');
  const editor = l.editor(f),
    text = editor.read();
  if (!text || !text.isWellFormed()) throw Error('Unsupported retained wording');
  const { styles } = transfer(l, f, 0, editor.length);
  const point = association(l, id);
  if (remove) {
    for (const ref of children(l, l.root))
      if (l.type(ref) === blockBindingType) {
        const binding = l.settings(ref);
        if (binding.owner === l.owner && binding.block === id)
          throw Error('A live binding uses this passage');
      }
  }
  return { group: g.id, text, styles, point };
}

/** Preserve one immutable nomination across focus transfer. A ticket is single-use and
 * expires on return, even when the host rejects it before reaching preparation. */
function nomination(l: Resource, target: Ref, key: string, check: () => void) {
  const epoch = l.epoch,
    revision = l.revision,
    registration = l.commandRegistration?.(key);
  function current() {
    check();
    if (
      l.closed ||
      l.epoch !== epoch ||
      l.revision !== revision ||
      !registration ||
      registration.aborted ||
      l.commandRegistration?.(key) !== registration
    )
      throw Error('Passage changed. Reopen the interaction.');
  }
  return (read: () => PassageImage) => {
    current();
    const ticket = crypto.randomUUID();
    tickets.set(ticket, {
      key,
      build: () =>
        preparePassageRequest({
          issuer: l,
          target,
          epoch,
          revision,
          read: () => {
            current();
            return read();
          },
        }),
    });
    try {
      return l.dispatch(target, key, { ticket }, { epoch, revision }, undefined, undefined, current);
    } finally {
      tickets.delete(ticket);
    }
  };
}
/** Bind one directed selection or caret. Only the actual action reads the affected
 * text and marks. Rebuild the same image during native admission using stable IDs. */
export function capturePassage(l: Resource, ref: Ref, anchor: number, head: number, check = () => {}) {
  const s = Object.freeze({ ...ref }),
    start = Math.min(anchor, head),
    end = Math.max(anchor, head);
  const editor = l.editor(s);
  const submit = nomination(l, s, start === end ? copyKey : cutKey, () => {
    check();
    if (l.editor(s) !== editor) throw Error('Changed Text port');
  });
  function verify() {
    const page = principalPage(l, s);
    requireGap(l, s, start);
    requireGap(l, s, end);
    return page;
  }
  return {
    unwrite() {
      if (start === end) throw Error('Select a passage');
      const fragment = crypto.randomUUID(),
        fresh = crypto.randomUUID(),
        retiredAt = new Date().toISOString();
      return submit(() => {
        const page = verify(),
          text = editor.readRange(start, end);
        if (!text || !text.isWellFormed()) throw Error('Invalid passage');
        const { styles, losses } = transfer(l, s, start, end);
        verifySeams(editor.readRange(0, start) + editor.readRange(end, editor.length), [start]);
        verifySeams(
          text,
          styles.flatMap((m) => [m.start, m.end]),
        );
        const [g, extra] = groups(l);
        if (extra) throw Error('Ambiguous retained group');
        if (g) requireGroup(l, g);
        const group = g?.id ?? fresh,
          role = 'content';
        const ghost = {
          sourceDocumentId: l.owner,
          sourceBlockId: s.id,
          ...(page ? { sourcePageId: page } : {}),
          retiredAt,
        };
        return {
          group,
          fragment,
          role,
          plan: {
            kind: 'assemble',
            create: [
              ...(!g ? [{ id: group, type: inkBlocks.retainedFragments }] : []),
              {
                id: fragment,
                type: inkBlocks.retainedText,
                text,
                settings: { legacyTextMetadata: { ghost } },
              },
            ],
            place: [
              ...(!g
                ? [{ parent: l.root.id, child: group, role, index: children(l, l.root).length }]
                : []),
              { parent: group, child: fragment, role, index: g ? children(l, g).length : 0 },
            ],
            standoff: styleSeeds(fragment, styles),
          },
          effect: {
            kind: 'cut',
            block: s.id,
            start,
            end,
            text,
            losses,
            arrivals: [
              seed(s.id, inkMarks.retainedPoint, fragment, {
                kind: 'point',
                at: start,
                affinity: 'before',
              }),
            ],
          },
        };
      });
    },
    restore(fragment: string) {
      if (start !== end) throw Error('Choose one insertion point');
      return submit(() => {
        verify();
        const { group, point, text, styles } = resolveForWrite(l, fragment, false);
        const at = start;
        for (const hit of [
          ...l.semantics.query(s.id, { kind: 'at', at }),
          ...l.semantics.query(s.id, { kind: 'boundary', at }),
        ]) {
          const a = hit.segment.anchor;
          if (a.kind === 'point') {
            if (a.at === at && hit.header.id !== point?.property)
              throw Error('Another point occupies this gap');
          } else if (
            (a.start < at && at < a.end) ||
            (a.start === at &&
              !supported.has(hit.header.type) &&
              hit.header.type !== inkMarks.restoredFrom) ||
            (a.end === at &&
              !supported.has(hit.header.type) &&
              hit.header.type !== inkMarks.restoredFrom)
          )
            throw Error('Choose a gap outside other marks');
        }
        const last = at + [...text].length;
        const arrivals = [
          ...styleSeeds(s.id, styles, at),
          seed(s.id, inkMarks.restoredFrom, fragment, { kind: 'range', start: at, end: last }),
        ];
        verifySeams(editor.readRange(0, at) + text + editor.readRange(at, editor.length), [
          at,
          last,
          ...styles.flatMap((m) => [m.start + at, m.end + at]),
        ]);
        return {
          group,
          fragment,
          role: 'content',
          plan: { kind: 'restoreCopy', place: [] },
          effect: { kind: 'copy', block: s.id, start, end, text, losses: [], arrivals },
        };
      });
    },
  };
}
/** Return a confirmation bound to this exact fragment and revision. A missing
 * current association has no edit participant. Attribution never blocks removal. */
export function previewRemoval(l: Resource, fragment: string, check = () => {}) {
  const submit = nomination(l, l.root, removeKey, check);
  const { point } = resolveForWrite(l, fragment, true);
  return {
    point,
    confirm: () =>
      submit(() => {
        const actual = resolveForWrite(l, fragment, true);
        return {
          group: actual.group,
          fragment,
          role: 'content',
          plan: { kind: 'assemble', place: [], retire: [fragment] },
          effect: { kind: 'remove', ...(actual.point ? { point: actual.point } : {}) },
        };
      }),
  };
}
/** Register two structure commands and an edit-only copy. Public arguments
 * cannot name a plan, an attachment to delete or an arbitrary splice. */
export function installGhostCommands(commands: CommandRegistry) {
  const args = argumentsOf({ ticket: { type: 'string' } });
  function take(ticket: string, key: string) {
    const build = tickets.get(ticket);
    tickets.delete(ticket);
    if (!build || build.key !== key) throw Error('Expired passage submission');
    return build.build();
  }
  for (const [key, title] of [
    [cutKey, 'Unwrite'],
    [removeKey, 'Remove Ghost Text'],
  ])
    commands.register<{ ticket: string }>({
      key,
      title,
      action: 'structure',
      targetKind: key === cutKey ? 'standoff.text' : 'document',
      args,
      prepare: ({ ticket }) => take(ticket, key) as PassagePlan & { kind: 'assemble' },
    });
  commands.register<{ ticket: string }>({
    key: copyKey,
    title: 'Restore Ghost Text here',
    action: 'edit',
    targetKind: 'standoff.text',
    args,
    prepare: ({ ticket }) => take(ticket, copyKey) as PassagePlan & { kind: 'restoreCopy' },
  });
}
