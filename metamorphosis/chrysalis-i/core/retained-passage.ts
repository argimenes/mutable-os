/** Private handoff from an installed passage provider to the receiving writer.
 * Glossary. [Lease](../../ontology/glossary.md#term-lease) identifies one client.
 * [Gap](../../ontology/glossary.md#term-text-gap) counts scalars in the edited Text. */
import type { Assembly, AssemblyPropertySeed, JsonValue, Ref } from '../sdk.ts';
import { captureSemanticValue, equalSemanticValues } from './semantic-json.ts';

/** The detached command carries only ordinary topology or an empty copy route. */
export type PassagePlan = Assembly & {
  /** Dispatch grant selected before preparation. */ kind: 'assemble' | 'restoreCopy';
};
export interface PassageImage {
  /** Complete detached request including every slot and seed. */ plan: PassagePlan;
  /** Actual fixed parent of the single entering or leaving child. */ group: string;
  /** Owner-local retained child, also the association value. */ fragment: string;
  /** Registered role used for exactly this parent-child pair. */ role: string;
  /** Operation and participants proved by the provider on the issuing resident. */ effect:
    | {
        kind: 'remove';
        /** Only an existing association loses a header. */ point?: { block: string; property: number };
      }
    | {
        kind: 'cut' | 'copy';
        /** Active Text receiving the splice. */ block: string;
        /** Preimage gaps, equal for insertion. */ start: number;
        end: number;
        /** Exact retained wording in either direction. */ text: string;
        /** Complete outgoing header handles. */ losses: number[];
        /** Post-splice point or copied ranges and attribution on the active Text. */ arrivals: AssemblyPropertySeed[];
      };
}
interface Submission {
  /** Identity, not just equal owner coordinates. */ issuer: object;
  /** Open lifetime and owner version of the interaction. */ epoch: string;
  revision: number;
  /** Command target confirmed on the requesting lease. */ target: Ref;
  /** Re-evaluate current provider inventory and paths under the native guard. */ read: () => PassageImage;
  /** Frozen preimage which a detached plan cannot rewrite. */ image: PassageImage;
}
const pending = new WeakMap<object, Submission>();
const admitted = new WeakMap<object, Submission>();
const same = (a: unknown, b: unknown) => equalSemanticValues(a as JsonValue, b as JsonValue);

/** Preserve the expected image separately from the object the command host clones. */
export function preparePassageRequest(binding: Omit<Submission, 'image'>) {
  const image = binding.read();
  const expected = captureSemanticValue(image as unknown as JsonValue) as unknown as PassageImage;
  pending.set(image.plan, { ...binding, image: expected });
  return image.plan;
}
/** Move the unforgeable submission with the one detached provider result. */
export function detachPassage(from: object, to: object) {
  const submission = pending.get(from);
  if (submission) {
    pending.delete(from);
    pending.set(to, submission);
  }
}
/** Bind before any external grant callback. A bare copy opcode conveys no authority. */
export function bindPassage(
  plan: PassagePlan,
  issuer: object,
  target: Ref,
  epoch: string,
  revision: number,
) {
  const proof = pending.get(plan);
  pending.delete(plan);
  if (!proof) {
    if (plan.kind === 'restoreCopy') throw Error('Missing copy submission');
    return;
  }
  if (
    proof.issuer !== issuer ||
    proof.epoch !== epoch ||
    proof.revision !== revision ||
    proof.target.owner !== target.owner ||
    proof.target.id !== target.id
  )
    throw Error('Wrong retained issuer');
  if (!same(proof.image.plan, plan)) throw Error('Changed passage plan');
  const effect = proof.image.effect;
  if ((effect.kind === 'copy') !== (plan.kind === 'restoreCopy') || plan.truncate)
    throw Error('Wrong passage route');
  admitted.set(plan, proof);
  return effect.kind === 'remove' ? effect.point?.block : effect.block;
}
/** Consume once. Re-read inside the guard so selection, membership and association
 * must yield the same effect. Only the isolated image reaches membership staging. */
export function takePassage(plan: Assembly) {
  const proof = admitted.get(plan);
  admitted.delete(plan);
  if (!proof) return;
  return () => {
    if (!same(plan, proof.image.plan) || !same(proof.read(), proof.image))
      throw Error('Changed retained passage');
    return proof.image;
  };
}
