/** Pin one consumption of a detached native Property intent to the originating
 * capture and its independent approval lifetime. Only the edition installs it.
 * Glossary. [Property](../../ontology/glossary.md#concept-property) is the native
 * annotation whose type and extent are checked by the Document writer.
 */
import type { JsonValue } from '../sdk.ts';
import type { CapturedPassageEvidence, CapturedPropertyEffect } from './edition-ports.mts';

declare const approvalIdentity: unique symbol;
export type CapturedPropertyApproval = symbol & { readonly [approvalIdentity]: true };

interface CapturedPropertyIntent {
  /** Exact installed registration, independently checked by the edition. */ effect: CapturedPropertyEffect;
  /** Exact native capture object, with Block-local scalar extent. */ source: CapturedPassageEvidence;
  /** Canonical value checked by both extension and writer. */ value: JsonValue;
  /** Fresh human approval and any applicable resource lifetimes. */ lifetime: AbortSignal;
}

const issuedApprovals = new WeakMap<CapturedPropertyApproval, CapturedPropertyIntent>();

/** Issue one approval for an already reviewed value. Holding this token confers
 * no access to an unregistered effect, a different capture or a retired writer. */
export function approveCapturedProperty(
  effect: CapturedPropertyEffect, source: CapturedPassageEvidence, value: unknown, lifetime: AbortSignal,
): CapturedPropertyApproval {
  lifetime.throwIfAborted();
  if (!Object.isFrozen(effect) || !effect.accepts(value)) throw Error('Invalid captured Property intent');
  const approval = Symbol('captured Property approval') as CapturedPropertyApproval;
  issuedApprovals.set(approval, { effect, source, value: structuredClone(value), lifetime });
  return approval;
}

/** Return the exact native operation approved for this publisher and capture.
 * A refusal or successful consumption leaves the token unusable at this site. */
export function consumeCapturedPropertyApproval(
  approval: CapturedPropertyApproval,
  installed: readonly CapturedPropertyEffect[],
  source: CapturedPassageEvidence,
): CapturedPropertyIntent {
  const intent = issuedApprovals.get(approval);
  issuedApprovals.delete(approval);
  if (!intent || intent.source.identity !== source.identity || !installed.includes(intent.effect))
    throw Error('Approval does not match an installed operation on this capture');
  if (!intent.effect.accepts(intent.value)) throw Error('Invalid approved Property value');
  intent.lifetime.throwIfAborted();
  return intent;
}
