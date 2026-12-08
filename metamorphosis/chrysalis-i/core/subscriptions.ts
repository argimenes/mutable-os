// A publication iterates the eligible snapshot. Explicit withdrawal takes
// effect immediately. A failed listener loses only its own subscription.
export class Channel<T> {
  #entries = new Set<{
    receive: (value: T) => void;
    close?: () => void;
    fail?: (reason: unknown) => void;
  }>();
  get size() {
    return this.#entries.size;
  }
  subscribe(receive: (value: T) => void, close?: () => void, fail?: (reason: unknown) => void) {
    const entry = { receive, close, fail };
    this.#entries.add(entry);
    return () => {
      this.#entries.delete(entry);
    };
  }
  publish(value: T, delivered: () => void, failed: () => void) {
    for (const entry of [...this.#entries]) {
      if (!this.#entries.has(entry)) continue;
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
  close(failed: () => void) {
    const entries = [...this.#entries];
    this.#entries.clear();
    for (const entry of entries)
      try {
        entry.close?.();
      } catch {
        failed();
      }
  }
}
