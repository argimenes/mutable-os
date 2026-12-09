/**
 * Synchronous scoped delivery for writers, graph and presentation owners. Each channel owns one set
 * of registrations. Listeners may withdraw themselves or other listeners
 * during publication. A listener failure is reported without aborting delivery.
 *
 * Glossary
 * [Publication](../../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
 * [Registration](../../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
 * [Committed delta](../../ontology/glossary.md#term-delta) — The change published for one accepted revision.
 */
interface Registration<T> {
  /** Accept the current publication value synchronously while this registration remains eligible. */
  receive: (value: T) => void;
  /** Optional cleanup on channel shutdown. Explicit withdrawal removes the registration silently. */
  close?: () => void;
  /** Optional failure hook called after a throwing receiver loses its registration, with the
   * original thrown value. */
  fail?: (reason: unknown) => void;
}

/** Registration identity, independent of callback identity, makes each
 * returned withdrawal function specific to one subscription. */
export class Channel<T> {
  /** Currently eligible registrations. Iteration snapshots their identities but rechecks membership
   * before each delivery. */
  #entries = new Set<Registration<T>>();
  /** Number of currently eligible registrations. Withdrawal, delivery failure and closure reduce this gauge. */
  get size() {
    return this.#entries.size;
  }
  /** Register a recipient for subsequent deliveries and return an idempotent withdrawal. Withdrawing explicitly skips the close callback. */
  registerListener(
    receive: (value: T) => void,
    close?: () => void,
    fail?: (reason: unknown) => void,
  ) {
    const entry = { receive, close, fail };
    this.#entries.add(entry);
    return () => {
      this.#entries.delete(entry);
    };
  }
  /** Deliver the supplied value to eligible registrations. Capture eligibility at entry and skip registrations withdrawn before their
   * turn. Charge delivery before invoking the callback. A throwing listener
   * loses its registration before its optional failure hook runs. */
  notifyEligibleListeners(value: T, delivered: () => void, failed: () => void) {
    for (const entry of [...this.#entries]) {
      if (!this.#entries.has(entry)) {
        continue;
      }
      delivered();
      try {
        entry.receive(value);
      } catch (reason) {
        this.#entries.delete(entry);
        failed();
        try {
          entry.fail?.(reason);
        } catch {
          failed();
        }
      }
    }
  }
  /** Withdraw the captured registrations together before invoking close hooks.
   * One failing hook increments the caller's counter and the others still run. */
  withdrawAndCloseListeners(failed: () => void) {
    const entries = [...this.#entries];
    this.#entries.clear();
    for (const entry of entries) {
      try {
        entry.close?.();
      } catch {
        failed();
      }
    }
  }
}
