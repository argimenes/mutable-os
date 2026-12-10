# Independent review of Application closure consent

The architect approved **Close Application** as deliberate relinquishment of the instance's admitted memberships after valid consent. The I-C1 Desktop keeps the title-bar ×. Its tooltip says **Close the Flint Application** and its accessible name is **Close Flint**. A clean reader whose resources are available closed with one click. When two saved references were unavailable, the user saw “Closing Flint will forget 2 unavailable resources in this reading set.” The choices were **Keep Flint open** and **Close and forget**. Unsaved work added a sentence explaining that it would also be discarded. [Architectural decision](../../decisions/register.md) · [Recorded Chrome observations](evidence/closure/desktop.json)

## From obligation to product evidence

The accepted I-B Final at `befe910e25a4ec03e0c609789a9fc8ca6cc5e6c7` protected the last dirty writer. The newly approved `UnavailableMembershipNotice` also requires specific consent when explicit closure forgets known unavailable members. I committed the discriminating browser and independent SDK scenarios at `9d4c654f` before the production change. On an isolated export of I-B, the ordinary clean reader closed successfully. The reader with two unavailable references then disappeared with zero dialogs. Independently, a headless provider could veto temporary or deliberate retirement, but its guard could not tell which was requested. Both witnesses failed at those exact decisions. [Browser control](evidence/closure/accepted-ib-control.log) · [Headless control](evidence/closure/guard-control.tap) · [Browser witness](../../chrysalis-i/qualification/emergence-ic1/application-closure.mjs)

I examined the production implementation at `e3f0468fb1400631ecf86f2636a0daca052fc814` and ran the bundled Chrome Desktop against a temporary real Cabinet. Four authored files supplied three modern instance-owned routes and one historical route. I moved two files aside while keeping their saved memberships. This left one reader with an available Document and two invisible members, and a separate clean reader with its own available Document. Fresh browser contexts and file-server processes shared only the Cabinet files. [Executable fixture](../../chrysalis-i/qualification/authority-completion/retire-flint.mjs)

| Cold session | Reader action and independent outcome |
| --- | --- |
| 1 | Closed the ordinary clean reader, with no dialog. Cancelled **Close Flint** on the reader with two unavailable members. Its visible Document remained open. Neither action published the arrangement. |
| 2 | Both readers returned. **Close Cabinet** suspended the Cabinet without an abandonment prompt. Its authorised departure publication retained all four Workspace routes. |
| 3 | Two occurrences of the neighbour's edited Document exercised the accepted last-writer race. A subsequent veto retained the text and explicit Discard preserved the manually saved file. The other reader then acquired an unsaved edit. Cancelling the combined dirty/unavailable dialog preserved that edit. Approving the same dialog retired the reader. The session ended without Save Workspace. |
| 4 | Both readers returned under their prior membership. The discarded text was absent. Approved clean closure with unavailable references changed the live arrangement. Only a subsequent **Save Workspace** published the removal. |
| 5 | Restored both missing files and restarted. Only the neighbour's instance and its tab returned. Every authored file was byte-identical to its original. |

In each of the three instrumented closure intervals the browser made **zero file-service requests**. Direct byte comparisons covered `workspace.json`, `desktop.json`, both available Documents and both offline files. Each interval included a real reader action. The five pages reported no exceptions. The distinct Save Workspace and Cabinet departure steps remained outside these counts. [Measured requests, notices and recovered identities](evidence/closure/desktop.json)

## Authority, placement and limits

**Green flag.** Flint builds the notice from the already-owned unresolved restoration set and the existing `wouldDiscard` query. Its restoration loop records failed acquisitions and removes a reference once mounted. The host continues to own the proposed group, its immutable identities, the approval boundary and authenticated retirement. The provider owns the reading set, wording and choice. No directory enumeration or new editing-path subscription is required to know how many admitted references did not open. Files that disappear externally after a successful mount are outside this known-unavailable count. [Flint restoration and guard](../../chrysalis-i/mutable/providers/flint-tabs.mts) · [Host approval](../../chrysalis-i/desktop/host.mts)

The former one-argument public `canClose(group)` could not express a choice between forgetting this set and suspending it. The optional second argument exposes the existing reason for the operation. A new headless provider used the public guard to refuse an unapproved explicit close, then approve it. It also accepted shutdown and withdrawal and observed their corresponding retirement reasons. Existing one-argument providers and the shared dirty-writer guard remain compatible. The implementation type check passed, including the independent package consumer. Both host and Cabinet membership suites passed all 24 cases. [Public contract](../../chrysalis-i/desktop/contracts.mts) · [Headless and existing membership witnesses](evidence/closure/guard-and-membership.tap)

A presentation can still be relinquished with `ctx.window().close()`. A title-bar click takes the separate Application close path. A headless caller consuming `host.close(id)` must handle a veto. If it offers an operator action that forgets a dormant record while the provider is absent, that caller must obtain and explain consent itself. A dormant record cannot run the provider's guard, and the bundled Desktop exposes no title bar for such a record. No new dormant-set storage model or presentation manager was introduced. The earlier mounted/headless and dormant-owner witnesses retain their original evidence revisions. [I-B Final review](../emergence-ib-final/application-closure.md) · [Desktop authority](../../specifications/desktop-authority.md)

**Independent finding.** I found no open blocking violation in the reviewed live Flint, headless guard and persistence paths. The fixture was run in Chrome 158.0.8127.108 with Node 22.12.0. This is a review of the implemented consent flow and the observed release boundaries. The architect separately owns I-C1 milestone acceptance.

## Reproduction

From `metamorphosis/chrysalis-i`, run the following. The browser driver creates and removes its own temporary Cabinet.

```sh
npm run check
npm run build:mutable
node --experimental-strip-types qualification/authority-completion/retire-flint.mjs
node --experimental-strip-types --test test/sovereignty-lifecycle-review.test.mjs test/authority-completion-resources.test.mjs
```

## Glossary

- [Application](../../ontology/glossary.md#concept-application) — A participant whose live generation may have a presentation and own enduring resource memberships.
- [Window](../../ontology/glossary.md#term-window-pane) — An optional surface that can leave independently of the Application.
- [Cabinet](../../ontology/glossary.md#concept-cabinet) — The local directory containing ordinary authored files and the acknowledged system files.
- [Workspace](../../ontology/glossary.md#term-workspace-layout) — The graph that retains the reading set's resource memberships.
- [Lease](../../ontology/glossary.md#term-lease) — Revocable access to a resident Document, which may have several live clients.
