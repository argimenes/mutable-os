# Desktop authority and lifetime contracts

**Accepted closure policy · 11 December 2026.** Explicit Application closure ends the instance and relinquishes its admitted memberships after valid consent. Explain the loss of unavailable resources. Ordinary clean closure requires no additional dialogue. Presentation-only release preserves the Application. Closing writes neither authored files nor arrangement state. Until the operator publishes the change, cold restart may restore the last acknowledged set. [Architectural decision](../decisions/register.md)


The Desktop admits independently supplied Applications. Their Components own local input, their resource services admit resource operations, and the host coordinates changes that affect more than one owner. These contracts apply to the I-B candidate under human review. [Constitutional principles](../constitution/principles.md) · [Public types](../chrysalis-i/desktop/contracts.mts)

## Discovering and admitting Applications

The catalogue owns executable definitions. The host and participant discovery APIs return a new list of frozen descriptions containing the key, title, optional icon, launcher visibility, required contextual roles and handled resource kinds. The role and kind lists are detached from the installer at registration and contain immutable strings. Flint uses this metadata to construct instrument controls. Pressing a control calls `launch(key)`. The host then checks availability, reserves the instance identity, issues the generation grant and enrols cleanup before entering the starter. File offers still prefer an already running matching handler. [Catalogue](../chrysalis-i/desktop/catalogue.mts) · [Admission tests](../chrysalis-i/test/authority-completion-review.test.mjs)

## Selecting, activating and focusing

| Operation or event | Effect |
| --- | --- |
| Publish or replace a set of offers | Installs validated offers for the publishing instance and expires its previous publication. A background publisher keeps its background status. |
| Select a contextual source | Selects an admitted supplier explicitly. A source change expires the old selection's borrows. A following reader can resolve the new source on its next lookup. |
| Activate an Application | Makes it active. Activating a declared or currently publishing supplier selects it as the contextual source. Activating a contextual consumer preserves the selection. |
| Focus an Application | Requests activation and physical focus in its Window. The presenter focuses its preferred Component or the Window. A headless host can route logical input without a DOM. |
| Move focus between Components in the active Window | The Application owns the change. Internal focus movement preserves an explicitly selected external source. |
| Raise a Window | Changes stacking depth. The focused Component and selected source retain their identities. |
| Start a participant | A foreground launch carries an intent generation. A later user decision supersedes a delayed startup. Background launch only starts the instance. |
| Withdraw a publication or close an instance | Withdrawal expires the publication. Its selected supplier can remain selected with no current offers. Retirement releases the instance, its grants and any selection identifying it. |
| Restore a Desktop | Instance state, placement, activation, keyboard focus and contextual source are read independently. The host restores depth separately. User input during asynchronous recovery takes precedence. |

A tool declaring required roles pins its borrow to the admitted source and generation. On loss of authority a clean transient tool can retire. A participant with its own unsaved state follows its close policy. An optional reader can stay open and follow the current source by resolving afresh on invocation. [Publication authority](../chrysalis-i/desktop/publications.mts) · [Activation authority](../chrysalis-i/desktop/activation.mts) · [Native focus witness](../chrysalis-i/qualification/authority-coherence/focus-browser.mjs)

### Presentation lifetime and evidence

The browser adapter observes native focus on the Component inside a mounted surface. A request may fail when the preferred input is hidden, disabled, inert or detached. A refusal preserves the actual previous owner, which may be outside Mutable. The host accepts focus and blur observations only for the current mount and Application generation. It clears that mount's input ownership at relinquishment, before invoking presenter cleanup that may re-enter the host. Close of the Application goes through the separate guard and grant retirement path.

A mount created during startup becomes ready when the starter commits. A later mount becomes ready immediately after the running Application acquires it. Either mount can close while the Application keeps its exact command target, acquired resources and publication. During restoration, the host requests the saved physical owner. Native confirmation establishes the resulting owner. When a host has no presentation adapter, its focus slot instead addresses a logical command recipient. [Window adapter](../chrysalis-i/mutable/windows.mjs) · [Integrated lifecycle](../chrysalis-i/qualification/authority-completion/focus-browser.mjs)

### Approval to retire a group

The host passes the same read-only set of affected instance IDs to each provider's `closeRevision(group)` and `canClose(group)`. A provider whose writer is shared includes whether a dirty writer would survive outside that group in its decision token. The host checks that each decision still matches before the guard and immediately before admitting retirement, including after a Cabinet publication. If a sibling releases the last other lease while approval awaits, the attempt leaves the writer available. A later explicit close can ask for a new decision. Providers whose token depends only on local state may continue to ignore the group argument. [Named guard contracts](../chrysalis-i/desktop/contracts.mts) · [Two-Flint and cold-recovery evidence](../verification/emergence-ib-final/application-closure.md)

## Addressing a command

| SDK call | Destination |
| --- | --- |
| `execute(key, id)` | The current admitted generation with that instance ID. Missing or unavailable commands fail there. |
| `captureTarget(id)`, followed by `execute(key, target)` | The captured generation. Suitable for a palette or delayed operation that must refuse after replacement. The target confers command-addressing authority only. |
| `executeFocused(key)` or `execute(key)` | The focused Application command scope. |
| `executeContextual(key)` | The explicitly selected contextual Application. |
| `route(gesture)` | After the focused Component's first refusal, the host offers the gesture to the focused scope, a distinct selected source and the registered launch shortcut, in that order. |

Command names can repeat between Applications. Availability belongs to the receiving scope. The Document writer continues to admit edits, Save and history operations under its resource contract. A Proteus script or automation can hold an exact destination across an await. A physical shortcut can delegate according to the input policy. [Command router](../chrysalis-i/desktop/command-routing.mts) · [Independent refusal tests](../chrysalis-i/test/authority-host-review.test.mjs)

## Publishing data and operations

Use `defineCapability` for acyclic descriptive data. The host detaches and freezes the description at publication. Use `defineScopedCapability` for behaviour. The factory receives a borrow signal and a synchronous commit function. Supply the resource lifetime when the operation accesses a resource whose lifetime can end independently. The host guards method entry, asynchronous result delivery, callback delivery and operations returned to a reader. A rejected operation exposes portable diagnostics.

A provider doing asynchronous work prepares its result first, then performs its own visible effect through the supplied commit function. The writer still checks its revision and lease. An independently started timer, network request or direct write inside provider code remains the provider's cancellation responsibility. The SDK contract assumes cooperating in-process extensions. [Capability implementation](../chrysalis-i/desktop/capabilities.mts) · [Resource-route contract](resource-route-ownership.md)

### Operational values and delivery

| Value or operation | Borrow contract |
| --- | --- |
| Primitive or plain port record | Primitives cross by value. Plain records can have methods, getters, data fields and setters. Reading an operational child produces a guarded view with the same lifetime. Class instances and custom thenable records are outside the returned-port contract. |
| Function, getter or setter | Entry checks the lifetime. Argument conversion precedes the last check before invocation. A non-void result is checked again after conversion. A void effect can finish after expiring its own borrow. A setter acknowledges no result. |
| Native Promise | Fulfilment and rejection check authority at settlement. Resolved operational children retain the borrow. The publisher must guard its own later writes at their commit site. |
| Array and native Map | A finite array produces a local array snapshot with guarded items. A Map supplies a lazy live reader with lookup, iteration and notifications through `forEach`. Existing mention indexes use primitive keys. Acquiring the reader never walks the index. |
| Consumer argument or callback | Ordinary request records supply fields on demand. Borrower-owned native signals and collections retain their native semantics. Retained callbacks check the scope before invocation and after payload preparation. Callback results cross in the reverse direction under the same delivery check. |
| Failure | A live failure may deliver a diagnostic message, name and a string or numeric code. Revocation suppresses delivery of the original result or exception. Previously delivered data and visible effects survive. |

The supported boundary is for cooperating extensions in one JavaScript realm. Portable data, explicit record methods and native Promises cover the existing consumers. Proxies, cross-realm exotic objects, cyclic array results and arbitrary native class protocols have no SDK fidelity guarantee. [Operational implementation](../chrysalis-i/desktop/capabilities.mts) · [Bilateral delivery probes](../chrysalis-i/test/authority-completion-review.test.mjs)

## Glossary

- [Application](../ontology/glossary.md#concept-application) — a registered participant with an independently retired instance lifetime.
- [Capability](../ontology/glossary.md#term-capability) — a declared facility under a particular grant.
- [Window](../ontology/glossary.md#term-window-pane) — an optional mounted presentation with its own depth and focusable Components.
