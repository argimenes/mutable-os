# Route admission observation · Translation II

Flint and an independently registered headless Application now observe the same event through the public ResourceClient. When a previously route-less **live** client gains a canonical Workspace route, its eligible observers receive the route identifier later. A direct lease Save can store the Document without admitting it. Conversely, a canonical route can be observed even when the subsequent Workspace write fails. Both boundaries were exercised.

## Provenance

The experimental branch `semantica/route-admission-observation` starts at the accepted branch tip `8499432799015e9176a50f949fcd1a8c64940297`. Its entire Chrysalis package tree matches the program baseline `ba2c5bd057f979234697aeeb8b26f7b339ef5bcd`. The supplied XML was copied byte-for-byte, SHA-256 `b47833fcfc80c6e2fd433bbe04be3d569b952eb1b2d6040c7fc86bc6a8d01db4`. The feature implementation is `85d1f70c`. Subsequent qualification commits changed tests and records. [Program](revisions/route-admission-observation.xml) · [Revision-specific evidence](evidence.xml)

## What the model supplied and what source inspection added

| Source of knowledge | Finding and engineering consequence |
|---|---|
| Existing semantic inventory | All existing typed references resolved. `ResourceClient`, `ResourceClientLifecycle`, `ResourceService`, `CanonicalRoute` and `ResourceAdmission` distinguish the handle, observation lifetime, service, identifier and admission operation. `FirstSaveAdmission` and the existing `resources.save-admit`, `persistence.admit-stored`, `resources.admit-pending` and `resources.pending-first-save` bindings revealed the common deferred path. `WorkspaceBeforeDesktop` puts storage acknowledgement downstream. |
| Existing authorities and consumers | RouteOwnership authenticates and commits the claim. Workspace owns the canonical record. ResourceService owns live-client registration and release. The Application host owns its grant. Flint already consumes resource acquisition, and a stored or restored client already exposes its route at delivery. The feature therefore needed no edit to the Workspace writer, admission policy, file format, editor core or host. |
| Conventional archaeology | The actual pending callback checks stored status, commits, and deletes its map entry. Flint mounts before installing its dirty listener, and selection publishes a contextual offer. Those facts determined the exact scheduling and disposal sites. The prepared Cabinet object can be withdrawn and reused. Its identity alone cannot identify a continuous observation lifetime. The test also needed a real Window-capable host to distinguish zero mounts from a manufactured Window. |
| New model | Added four concepts, three normative assertions and four implementation anchors. `LifetimeScopedObservation` has five parameters. `ObserveRouteAdmission` binds them to ResourceService, RouteAdmitted, the client lifetime, no replay and deferred once-per-eligible-registration delivery. The SDK client exposes the contract. Flint consumes it. `RouteAdmissionDelivery` names the service-owned finalisation operation. The model adds explicit conformance, lifetime and capability-exposure relations. |
| Binding and evidence audit | Compared all existing anchors in the three changed annotated modules against the parent. Only the following statement of `resources.pending-first-save` changed meaningfully in form, from an inline callback installation to the named function carrying its original responsibility. Kept that identity. Added anchors for the SDK method, registration, queued dispatch and Flint subscription. The other five annotated source files retained their fingerprints. Preserved the 14 prior evidence records and added five, each bearing the tested revision. |

[Catalogue](entities.xml) · [Assertions](assertions.xml) · [Relationships](relationships.xml) · [Implementation locators](locations.xml)

## Realisation and SDK compatibility

The existing pending path now calls `admitStoredClientRoute`. It completes the same commit and removes the pending entry before scheduling a microtask. A failed commit leaves the entry and registrations available for an ordinary retry. Once admission succeeds, later registrations are inert. Each callback receives only the identifier. The dispatcher checks exact client, signal, lease and activation before entry. It removes each registration before invoking it and contains synchronous throws and rejected promises separately. An already-entered callback can outlive both Save and client retirement. [Resource service](../chrysalis-i/mutable/resources.mts)

Registration allocates a distinct key even when the same function registers twice. Its disposer removes that key. Withdrawing a Cabinet clears the registered callback maps and replaces the activation identity. A pending acquisition that survives an existing Cabinet revalidation starts observation at **live delivery**. This resolves a same-object withdrawal/reactivation race found in independent review. Eligibility rules for obtaining and admitting the underlying resource stay with their existing authorities.

The feature flag is the optional third argument to `createResourceService`, with `routeAdmissionObservation` enabled by default. Disabled services omit the method. The optional SDK member also admits older structural providers and test doubles. Consumers requiring observation must narrow the capability; ordinary readers of `client.route` need no change. The compile fixture accepts an older structural client and rejects attempts to use the delivered string as a Workspace writer. [SDK declaration](../chrysalis-i/mutable/resource-contracts.mts) · [Compile fixture](../chrysalis-i/qualification/sovereignty/browser-sdk.compile.mts)

Flint reads the initial snapshot and subscribes in one uninterrupted turn. Each supporting tab has a visible membership label and an accessible description. Its existing dirty marker has a separate text node. The callback updates only that tab. Tab retirement cancels first. A failed construction releases the client, cancels its registration, removes its DOM and restores the previous selected tab. A restored route leaves the unresolved list only after successful construction. Older providers keep their existing tab rendering. [Flint tabs](../chrysalis-i/mutable/providers/flint-tabs.mts)

## Qualification

TypeScript 5.9.3 passed. All **349** Node tests passed, including **14** focused observation tests and the original retirement regressions. The structural validator accepted **57 concepts, 19 assertions, 81 anchors, 94 canonical edges, 19 evidence records and 406 references**. [Focused tests](../chrysalis-i/test/route-admission-observation.test.mjs) · [Full run](qualification/route-admission-observation/suite.tap)

| Program scenario | Discriminating observation |
|---|---|
| ServiceSaveAdmission | Registered one function three times, cancelled one registration twice, and observed exactly two entries. Repeated Save and publication gave no further delivery. |
| PublicationAdmission and FailedAdmission | Direct lease Save left the route absent. A real Workspace rule refused its own filename with zero membership and zero notifications. A separately injected transient writer refusal allowed retry. On success the route was already present during publication capture and no observer had entered. A competing conditional storage write subsequently defeated persistence. The observer still received the canonical route, and the competing bytes survived. |
| InitialStateAndDraft | Stored and restored clients had an initial route with no replay. A session-only draft delivered no admission. Chrome independently checked Flint’s initial assigned and draft labels. |
| CancellationAndRetirement | Held the delivery microtask and separately cancelled, released, shut down the owner, closed the lease, and withdrew then reactivated the same Cabinet. Each suppressed subsequent entry. Retirement refused a new subscription. A successor inherited none. |
| ObserverFailureAndReentry | A throw and an asynchronous rejection were diagnosed. A healthy sibling ran. Cancellation and release inside callbacks suppressed later ineligible entries. A late registration received no replay. An unfinished asynchronous observer neither held Save open nor lost work it had already begun. |
| FlintAndHeadless | Chrome 158 ran real Flint and the independent headless registration on one Desktop. The background tab updated after publication without changing its dirty marker, focus, selection or the other tab. A retired tab received no late update. Injected partial-construction failure cancelled once, closed the lease and restored the prior UI. The headless Application received a route with zero presenter calls, zero panes and zero persistent Window Blocks. [Browser journey and observations](qualification/route-admission-observation/chrome.json) |
| BoundedWork | Ordinary edits beside **1 and 32** independently subscribed clients each incurred **zero notifications, queued microtasks, Workspace inventory reads and storage operations**. Saving an unsubscribed client scheduled zero delivery microtasks. The pre-existing route suite passed on both branches, including the zero inventory-read and save-capture typing oracle. The 32-client fixture crossed Node’s default warning threshold for the existing owner signal listeners. The feature installs no new listener on that signal. |
| Handoff and preservation | Source inspection retains live registration, owner-abort and lease-close installation, then pending-listener detachment and client delivery. The dedicated execution witness for that precise ordering remains open. Existing tests cover stale and current release, public polarity, reserve before I/O, post-I/O revalidation, pending abort, first save, independent abandonment, headless sovereignty and publication. Participant and host abandonment remain independent. The disputed Workspace removal-order question remains open. |

Six isolated source defects each failed their intended witness: synchronous dispatch, ineffective cancellation, iterating a stale copy after reentrant cancellation, replay, scheduling without subscribers and allowing an observer’s throw to escape. The evidence includes the exact one-at-a-time replacements and failed test names. [Defect checks](qualification/route-admission-observation/defect-checks.json)

To reproduce, run the following from `metamorphosis/chrysalis-i` with the project’s existing dependencies, the browser qualification’s Playwright installation and Chrome available.

```sh
npm run check
npm test
node qualification/route-admission/browser.mjs
python3 -B ../semantica/validate_pilot.py
```

## Portability, judgment and limits

**Green flags.** The model identified the sole existing point shared by Save and publication. The independent consumer could use a route ID without acquiring presentation, Workspace or file authority. The most consequential distinction was executable: a successful historical event survived a failed persistence attempt.

**Red flags.** A prepared Cabinet and a continuous activation can look identical in code. The existing graph omitted that distinction. Subscription entry, admission completion, scheduled delivery and asynchronous observer completion are four different moments. Treating them as one event would break cancellation or transfer observer failures into persistence. Withdrawal costs work proportional to registrations held by that activation, and delivery costs work proportional to the eligible registrations on that client. Ordinary editing never traverses these maps. The measurements establish bounded work for the tested paths, not an input-to-display latency estimate.

**Reusable semantics.** The abstraction is precise enough to port to another single-dispatcher system. Bind the five parameters, define the exact event boundary, give each registration a separate identity and make eligibility authoritative immediately before callback entry. A concurrent implementation would also need a specified atomic relationship between callback entry, cancellation and retirement, along with visibility and scheduling rules. Ordering among otherwise eligible observers, executor affinity, backpressure and diagnostic routing are unspecified. This instance iterates in registration order, uses the microtask queue and reports observer errors to the console. Those are realisation choices.

**What could be deterministic.** Typed references, conformance and lifetime bindings, payload shape, capability declaration, replay policy, preserved identities and reference/locator validation are candidates for mechanical translation. Choosing the correct point after admission bookkeeping, separating activation from object identity, negotiating legacy SDK support, recovering partial UI construction, and designing the storage-conflict witness required source inspection and engineering judgment. The program omitted generic assertion `scope` or `when` fields in two places; the catalogue supplies their existing implied registration and delivery contexts. Inert subscriptions on session-only drafts allocate no listener because that lifecycle has no native deferred-admission transition. The validator checks structure and references. The execution evidence is bounded to the supplied implementation and fixtures.

## Glossary

- [Lifetime-scoped observation](../ontology/glossary.md#concept-lifetime-scoped-observation) is an independently revocable registration governed by an owning lifetime.
- [Workspace](../ontology/glossary.md#term-workspace-layout) owns canonical membership. A storage acknowledgement concerns a separate write.
- [Witness](../ontology/glossary.md#term-witness) is a scoped observation at an identified implementation revision.
