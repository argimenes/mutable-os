/** Closed native Bold and Italic inventory shared by the two independent drafts.
 * Glossary. [Gap](../../ontology/glossary.md#term-text-gap) counts scalars in a draft Text.
 * [Segment](../../ontology/glossary.md#term-segment) identifies an anchored extent. */
import type { AssemblyPropertySeed, WriterPrimitive } from '../sdk.ts';
import type { createCompositionHolder } from '../core/independent-graph.ts';
export const styles: ReadonlySet<string> = new Set(['core/bold@1', 'core/italic@1']);
/** Reject unexplained authored slots before any constructor can project them away. */
export function exact(record: object, fields: string[], path: string) {
  if (!record || Array.isArray(record) || ![Object.prototype, null].includes(Object.getPrototypeOf(record)))
    throw Error('Invalid ' + path);
  for (const key of Reflect.ownKeys(record))
    if (typeof key !== 'string' || !fields.includes(key))
      throw Error('Unsupported ' + path + '.' + String(key));
}
/** Capture only the exact original annotation fields. Reading own data
 * descriptors keeps getters out of validation and retains hidden evidence. */
function captureFields<T extends object>(raw: T, keys: (keyof T & string)[], path: string): T {
  exact(raw, keys, path);
  const copy = {} as T;
  for (const key of keys) {
    const field = Object.getOwnPropertyDescriptor(raw, key);
    if (!field || !('value' in field)) throw Error('Expected own data field ' + path + '.' + key);
    copy[key] = field.value;
  }
  return copy;
}

/** Admit each original extent before detaching its scalar gaps. Non-annotation
 * operations keep their shallow capture. Never use a getter to select the policy. */
export function captureCommand(cmd: WriterPrimitive): WriterPrimitive {
  const kind = Object.getOwnPropertyDescriptor(cmd, 'kind')?.value;
  if (typeof kind !== 'string') throw Error('Expected an explicit draft operation');
  if (kind !== 'annotate' && kind !== 'annotateMany') {
    const detached = { ...cmd };
    if (detached.kind !== kind) throw Error('Draft operation changed during admission');
    return detached;
  }
  const annotation =
    kind === 'annotate'
      ? captureFields(
          cmd as Extract<WriterPrimitive, { kind: 'annotate' }>,
          ['kind', 'type', 'start', 'end'],
          'annotation',
        )
      : captureFields(
          cmd as Extract<WriterPrimitive, { kind: 'annotateMany' }>,
          ['kind', 'type', 'ranges'],
          'annotation',
        );
  if (annotation.kind !== kind) throw Error('Annotation changed during admission');
  if (!styles.has(annotation.type)) throw Error('Unsupported annotation ' + annotation.type);
  if (annotation.kind === 'annotateMany')
    annotation.ranges = Array.from(annotation.ranges, (range) =>
      captureFields(range, ['start', 'end'], 'range'),
    );
  return annotation;
}
type Image = ReturnType<ReturnType<typeof createCompositionHolder>['capture']>;

/** Preserve precedence and local scalar ranges, rewriting only admitted owner IDs. */
export function translateStyles(image: Image, target: (id: string) => string) {
  const headers = new Set<number>(),
    segments = new Set<number>();
  const standoff = image.properties.map((p): AssemblyPropertySeed => {
    const [s] = p.segments;
    if (
      headers.has(p.id) ||
      p.document !== null ||
      !styles.has(p.type) ||
      p.value !== true ||
      Object.keys(p.meta).length ||
      p.owner.kind !== 'block' ||
      p.segments.length !== 1 ||
      segments.has(s.id) ||
      p.owner.block !== s.block ||
      s.anchor.kind !== 'range' ||
      s.anchor.start >= s.anchor.end
    )
      throw Error('Unsupported native Property ' + p.id);
    headers.add(p.id);
    segments.add(s.id);
    const block = target(s.block);
    return {
      type: p.type,
      owner: { kind: 'block', block },
      value: true,
      meta: {},
      segments: [{ block, order: s.order, anchor: s.anchor }],
    };
  });
  return standoff;
}
