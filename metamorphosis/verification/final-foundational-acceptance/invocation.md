# Captured invocation lifetime at final admission

**AS-IS, 9 December 2026.** At the preceding revision a captured tool supplied a callback that checked its occurrence and preparation. The command catalogue called it before asking the host for the final grant. Host authorization is synchronous external code. Closing a tool or superseding a lookup result requires no change to command registration, resident epoch, lease or owner revision. Source inspection established that those subsequent checks could therefore all succeed after cancellation. The corrective test was executed against the candidate. [Capture](../../chrysalis-i/application/invocation.mts) · [Command catalogue](../../chrysalis-i/application/commands.mts)

| Boundary | What can run or change | Guarantee before installation |
|---|---|---|
| Discovery, argument validation, applicability, preparation, copying plan and origin | Providers, input accessors and host policy may run. Discovery remains advisory. | The catalogue captures version and registration and detaches the plan before final admission. |
| Direct caller’s optional callback | Existing clients may refuse, close a lease, change the revision, withdraw a definition or affect the host grant. | The callback runs before the final grant. A direct caller can instead supply a platform lifetime signal that will be inspected after authorization. |
| Final host grant | The authorizer may close a captured occurrence, obsolete a preparation, release a lease or advance the owner through another route. | The lease checks its own liveness after authorization. The catalogue reads its own platform signal, the current owner version and the exact command registration before routing the primitive. |
| Structural assembly | Graph preparation may call a provider settings predicate. A truncation also needs edit permission on its Text Block. | The owner guard rejects same-owner reentry. After preparation the lease checks the needed grants and the catalogue repeats final admission before the writer installs either component. |

`captureInvocation` keeps the selected target and version through activation in another tool. Its occurrence and optional result signal feed the dispatch lifetime. Expiration during the grant produces a stale refusal. Closing the lease or withdrawing the registration retains its existing refusal boundary. The ordinary editor route supplies no lifetime signal. It performs no signal construction, whole-text validation or extra lookup for this change.

The targeted regression arms cancellation during provider preparation and delivers it inside final authorization. With an otherwise live Document, cancellation of either signal preserves the text and revision. Its control successfully edits the captured Block. A second regression performs lease release, exact registration withdrawal and a reentrant peer edit inside the final grant. Only the peer edit advances the revision. Existing tests also cover nested lookup expiry and focus in another tool. The structural and ordinary routes share the same final check. [Targeted regression](../../chrysalis-i/test/i4.test.mjs) · [Authority tests](../../chrysalis-i/test/application-authority.test.mjs) · [Lookup withdrawal](../../chrysalis-i/test/lookup-result-menu.test.mjs) · [Lease grants](../../chrysalis-i/application/lease.mts)

## Glossary

- [Invocation](../../ontology/glossary.md#term-invocation) — A target and version captured for one occurrence.
- [Preparation lifetime](../../ontology/glossary.md#term-preparation-lifetime) — Expires when a tool result is withdrawn or superseded.
