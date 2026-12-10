# Desktop authority and lifetime contracts

The Desktop admits independently supplied Applications. Their Components own local input, their resource services admit resource operations, and the host coordinates changes that affect more than one owner. These contracts apply to the I-B candidate under human review. [Constitutional principles](../constitution/principles.md) · [Public types](../chrysalis-i/desktop/contracts.mts)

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

## Glossary

- [Application](../ontology/glossary.md#concept-application) — a registered participant with an independently retired instance lifetime.
- [Capability](../ontology/glossary.md#term-capability) — a declared facility under a particular grant.
- [Window](../ontology/glossary.md#term-window-pane) — an optional mounted presentation with its own depth and focusable Components.
