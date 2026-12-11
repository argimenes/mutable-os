# Identification I · The Identity of the Participant

Implementation `3e39d6675e31be1b99b9fc7c851aaa7743028f79` on `semantica-prototypes`. The architect accepted Persistence I and II-A within their documented scope at `0af60b7c` and authorised local identification and Semantica 0.3. Reference Reconciliation remains a separate scholarly milestone. [Decision](../../decisions/register.md) · [Roadmap](../../specifications/chrysalis-i/roadmap.md) · [Requirements](../../semantica/revisions/identification-i.xml)

## Participant, Profile and grant

The local host uses the existing conditional file writer for one `profiles.json` in the local settings directory. It can create two declared Actors with equal names, or explicitly associate several named Profiles with one Actor. Renaming a Profile or editing its defaults preserves the Actor ID. Restart loads the selected Profile’s preferences and begins a fresh Participation Session. Selection indicates a local declaration. The application presents it as “Locally declared Actor”. The optional no-Profile selection supplies unattributed participation. The settings directory defaults to `~/.config/mutable` and a local launch can set `MUTABLE_SETTINGS_DIR`. [Profile and restart tests](evidence/authority.tap) · [Production Chrome](evidence/profiles.json)

A Profile switch becomes effective when the host acknowledges the settings replacement. The superseded interval is terminal. The application grant and Cabinet ticket remain governed by their existing owners. CARDex captures an opaque interval before dispatch, and the host derives the Actor only after validating the independent writer ticket. The SQLite ledger checks participation again at commitment. A new attributed mutation installs the Cabinet’s local Actor declaration, the Entity state and durable receipt together. A historical Actor with a colliding GUID is preserved and the conflicting declaration is refused. [Commit and lifecycle checks](evidence/authority.tap) · [Cadence passport](../../atlas/coherence-cadence-passports.md#identification-i--participation-and-attributable-commitment)

The ledger witness retires the origin immediately after staging the receipt and checks that all three writes roll back. Chrome also holds a CARDex request until the originating Profile is withdrawn and reselected. That request is refused. In the post-commit case, Chrome loses the acknowledgement and retries under another selected Profile using the original operation UUID and request. The receipt retains the first Actor and the audit database records the same attribution. An existing read-only Knowledge ticket still cannot mutate through either Profile. [Commit tests](evidence/authority.tap) · [Production attribution](evidence/profiles.json)

## Extension cost and preservation

| Owner | Reuse and addition |
|---|---|
| Host settings | Reuses conditional replacement and its storage acknowledgement. Adds a narrow Profile catalogue, an opaque selection interval and a host-only origin borrow. No general permission or account service is needed. |
| Presentation | Reuses the interface palette lease and the reading typography policy. Adds a scoped listener for personal defaults. Explicit occurrence selections retain precedence, alongside existing authorised contextual fallbacks and authored styles. |
| Knowledge | Reuses the revision-checked Entity writer, Actor table and audit ledger. Adds declaration binding within the current-store transaction and recovery of the original Actor from its receipt. No SQLite migration was required. |
| CARDex | Retains its normal revision checks and retry identity. Qualifies observation by Cabinet, namespace, family and record identity before refreshing the selected detail. |
| Semantica | Reuses the XML vocabulary, source annotations and evidence register. Adds scenario references, deterministic generation and a Git revision review command. Legacy declarations continue through the compatibility inventory. |

The production preference witness kept two Flint panes and their original mounted text surfaces. One followed the selected Profile’s typography while the other kept its explicit choice. Document text, visible dirty state and file bytes were preserved. The preference switch issued zero Knowledge requests. The real Flint editing workload also returned zero file requests, Knowledge requests or unrelated row mutations. The preference listener runs on selection or preference changes rather than Document transactions. The code trace follows settings replacement, effective stylesheet installation and the ledger’s last eligibility check. These sites have scope, lifetime or commitment contracts and can be inspected independently of the browser. [Profile witness](evidence/profiles.json) · [Flint workload](evidence/reading.json)

The bounded historical read sampled the first and last 256 lexical GUIDs for each family using indexed reads. It found only v4 GUIDs in the sampled Entities, Claims and Relationships, and the Actor table in that source was empty. The synthetic v1 fixtures establish the older-identity path for all three exact readers. New operation and record creation still apply the v4 validator. No original research records were changed. [Read-only sample](evidence/historical-ids.json) · [Exact-read fixture](evidence/authority.tap)

## Semantica qualification

Identification I contributes eight named scenarios. Five earlier Persistence II-A scenarios now have stable IDs. Their original qualifying procedures and adverse observations retain their tested revisions. Applicable cases were rerun against the new implementation. Adopted revisions own the normative declarations. Generation produces the assertion, scenario and source locator registers. Automated controls exercise deterministic regeneration, duplicate refusal, check-only drift detection and review invalidation. The sample change review shows scenario-level evidence and preserves the earlier contradictions. [Tooling guide](../../semantica/README_V03.md) · [Scenario register](../../semantica/scenarios.xml) · [Tool checks](evidence/tooling.txt) · [Sample review](evidence/change-review.md)

## Remaining scope

- Local Actors are declared, and the system verifies operational grants independently. The Cabinet projection retains the Actor ID at first attributed write. Multi-host settings synchronization, remote authentication and cross-Cabinet Actor federation have no qualification in this milestone.
- The established CARDex recovery lifetime is the Desktop process. Profile changes and Application remounts within that interval can recover an admitted receipt. A process-loss client journal remains deferred.
- Reference Reconciliation should start with one explicitly confirmed, attributed association offered from a local LER group through Scry. The report compares authored Property metadata with an independent association and identifies existing contracts for a review of the next slice. [LER and Scry assessment](reference-reconciliation.md)

The package, SQLite, Desktop, Chrome and Semantica checks are listed with their evidence. [Regression inventory](evidence/regression.txt)

## Glossary

- [Local Actor](../../ontology/glossary.md#concept-local-actor) — enduring local declaration used for attribution.
- [User Profile](../../ontology/glossary.md#concept-user-profile) — named durable personal defaults.
- [Participation Session](../../ontology/glossary.md#concept-participation-session) — uninterrupted interval under a particular selection.
- [Architectural scenario](../../ontology/glossary.md#term-architectural-scenario) — identified boundary condition exercised by a separately recorded witness.
