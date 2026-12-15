/** Value semantics for extension-owned JSON admitted into immutable owner state.
 * These functions run during authoring or cold reconstruction. Text rebasing
 * and replay reuse admitted images.
 *
 * Glossary
 * [Admission](../../ontology/glossary.md#term-admission) — Validate and detach an incoming change.
 * [Property](../../ontology/glossary.md#term-property) — An authored descriptor carrying a JSON value.
 */
import type { JsonValue } from '../sdk.ts';

/** Capture JSON without invoking toJSON, dropping undefined fields, or retaining writable caller objects.
 *
 * Pseudocode
 * Keep valid primitive values. For arrays and plain objects, visit their children, then freeze the copy.
 * Refuse an invalid value or a reference that leads back to an ancestor.
 * Example: if an extension supplies { labels: [“draft”] }, later changes to its array leave
 *   the admitted value as it was when captured.
 */
export function captureSemanticValue(value: unknown, ancestors = new Set<object>()): JsonValue {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    (!Number.isInteger(value) || Number.isSafeInteger(value))
  )
    return value;
  if (!value || typeof value !== 'object' || ancestors.has(value))
    throw Error('Expected acyclic semantic JSON');
  ancestors.add(value);
  let result: JsonValue;
  if (Array.isArray(value)) {
    result = Object.freeze(Array.from(value, (child) => captureSemanticValue(child, ancestors)));
  } else {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) throw Error('Expected semantic JSON object');
    result = Object.freeze(
      Object.fromEntries(
        Object.entries(value).map(([key, child]) => [key, captureSemanticValue(child, ancestors)]),
      ),
    );
  }
  ancestors.delete(value);
  return result;
}
/** Compare already captured JSON trees. Authoring the same object with a different key order
 * leaves the revision and save checkpoint intact. Omitted fields share identity and return immediately. */
export function equalSemanticValues(left: JsonValue, right: JsonValue): boolean {
  if (left === right) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((value, index) => equalSemanticValues(value, right[index]))
    );
  }
  const a = left as Readonly<Record<string, JsonValue>>;
  const b = right as Readonly<Record<string, JsonValue>>;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && equalSemanticValues(a[key], b[key]))
  );
}
