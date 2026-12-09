# Independent reading and round trip

AS-IS, 9 December 2026. A separate reviewer exercised an unmodified archive of `1a4752b6` and the proposed correction. Both runs used Node 22.12.0, the public registry, ordinary editor dispatch and manual application save. Each reopen used a fresh resolver, type registry and command registry against the same memory storage.

| Observation | Consolidation baseline | Acceptance candidate |
| --- | --- | --- |
| Provider rule | Require a nonempty string in the supplied `text` field | Require a deeply frozen edition setting with language `el` |
| Edit | Delete the only scalar, `x`, at revision 0 | Same |
| Persisted Block data | Empty text and the original edition setting | Same |
| Validator observations | Initial text `x`, then empty text during reopen | Exactly two calls, both supplied only `{"edition":{"language":"el"}}` |
| Cold result | Rejected with `Block data rejected` after the edit had advanced the owner to revision 1 | Reopened empty text at revision 1 |

The reader authored this probe separately from the candidate tests. It confirms the historical data mismatch and the effect of moving provider validation to immutable settings admission. Existing text-dependent providers must revise their declaration. The guarantee depends on applying the same deterministic settings contract at reopen.

## Source reading and tests

The SDK declaration predicts a Boolean acceptance decision for settings during Block creation and restoration. In `buildDetachedNode`, the runtime checks text representation, copies and freezes the settings, rejects a setting named `text` on a text-bearing Block and then invokes the provider. The application decoder gives that same runtime the editable string separately. The save writer reintroduces the editor string at its wire key. A structural Block can still carry its own setting named `text`. The provider's return or exception is the breakpoint for a refused configuration. A fresh developer can follow these decisions from the declaration through both callers. [Provider contract](../../chrysalis-i/sdk/registration.ts) · [Graph admission](../../chrysalis-i/core/graph.ts) · [Decode and save](../../chrysalis-i/application/document.mts)

For captured tools, `captureInvocation` preserves distinct interaction and preparation lifetimes. The final command check asks the external authorizer, then reads the dispatch-owned cancellation signal and verifies the target version and registered command. The legacy direct-dispatch callback can still refuse before the final grant. Callers requiring cancellation through the grant supply a signal. Lease closure is independently checked when the authorizer returns. [Capture](../../chrysalis-i/application/invocation.mts) · [Final admission](../../chrysalis-i/application/commands.mts) · [Lease](../../chrysalis-i/application/lease.mts)

The reader separately ran both targeted repository tests with the following command from the repository root. Both passed. The provider test covers refusal, reentrant preparation, retry, zero additional whole-text or mark reads during deletion and replay, and save/reopen after structural creation. The invocation test checks cancellation of either lifetime with a live Document and successful invocation when both remain current. The two tests are the implementer's regressions executed independently.

```sh
node --experimental-strip-types --test --test-name-pattern='provider settings agree|final authorization observes' metamorphosis/chrysalis-i/test/i2.test.mjs metamorphosis/chrysalis-i/test/i4.test.mjs
```

Reviewed Git blobs were `c936867df374ff558ad7eb3df112625f5f4706b7` for core graph admission and `409e4a22ea38358303352511be86e9af8954cda4` for command admission. The release manifest identifies the complete candidate. This review covered the two focused changes and their direct consumers. The architect retains the acceptance decision.

## Glossary

- [Admission](../../ontology/glossary.md#term-admission) — The point where the runtime decides whether to accept a representation or a command.
- [Preparation lifetime](../../ontology/glossary.md#term-preparation-lifetime) — The interval during which a tool's prepared result remains eligible for dispatch.
- [Document](../../ontology/glossary.md#concept-document) — Owns the revision observed by both the ordinary editor and the reopened lease.
