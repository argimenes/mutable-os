# Cabinet resource routes and Application participation

A Cabinet can retain a Document for a headless Application. Another Application can open the same filename and share its live writer. Each acquisition that participates in the Workspace receives its own reference. A release can affect only the reference owned by that acquisition. [Public contracts](../chrysalis-i/mutable/resource-contracts.mts) · [Workspace records](../chrysalis-i/application/resource-contracts.mts)

| Identity | Owner and lifetime |
| --- | --- |
| Document | The authored file carries an owner and root Block identity. The Cabinet verifies these when reopening a saved route. A filename locates the resource. |
| Provider and Application instance | The Desktop registers a definition. Each launch creates a distinct live generation. An admitted restore can reuse the enduring instance ID. |
| Instance grant | The host gives each generation an opaque object. The resource service binds one host verifier at composition. Only the live generation can use the grant. |
| Canonical route | An enduring Workspace reference associates a definition and instance with a Document. It can survive shutdown, provider withdrawal or a missing file. |
| Acquisition | A private token reserves the route for one pending or live operation in its Cabinet. A resource session and lease supply access to the Document. |
| Window and Occurrence | Opening a Window is an explicit presentation choice. A mounted Occurrence has its own logical coordinates and selection. Either can be absent when a resource is acquired. |

## Acquisition and retirement

A participant receives `resources.participants` from a trusted composition. It passes `{grant: context.grant, request, present}` to `acquire`. Its grant may create separate routes to accessible native Documents. Reopening an existing route requires matching canonical ownership plus either trusted restoration membership or a claim already admitted for the same live grant. Supplying instance IDs or route IDs as fresh launch arguments cannot mint authority. [Resource coordinator](../chrysalis-i/mutable/resources.mts) · [Route ownership](../chrysalis-i/mutable/route-ownership.mts)

The service reserves an existing ID synchronously before opening its Document. Admission after I/O rechecks the grant, Cabinet, reservation, Workspace record and actual Document. Failure and cancellation relinquish the token. A delayed callback from an obsolete generation cannot release a new reservation. An acknowledged native Document can acquire its canonical route immediately. A new file receives its route after the first acknowledged Document Save. An independent lease can save directly and the next explicit Workspace publication admits the newly stored binding. Ordinary edits stay in the writer. [Resource coordinator](../chrysalis-i/mutable/resources.mts)

A normal client release removes its route. `release(true)` retains it while giving up the live lease. Explicit instance closure removes live routes. Startup failure, source expiry, provider withdrawal and grouped shutdown retain acknowledged routes. The grant signal closes live clients even if the provider forgets its own cleanup. Publishing an Application arrangement can omit an offline route; the canonical Workspace retains the enduring owner. Ownership transfer between different instances is outside the current SDK. A second participant may instead acquire the Document under its own route. [Release decisions](../chrysalis-i/mutable/route-ownership.mts)

## Wire representation and compatibility

Workspace schema 2 uses the existing Application Block and reference vocabulary. One participant Block records the provider definition and enduring instance ID, tagged with `participation: "route-owner@1"`. Each `core/opens@1` edge from that Block identifies a canonical resource route by its own edge ID and qualified Document target. Multiple edges may target the same Document. A location maps a Document owner to its filename. Removing the final edge releases its unshared location and participant Block. An Application with zero resource routes persists its identity and private state in the Desktop arrangement. [Workspace graph](../chrysalis-i/application/workspace-routes.mts)

The historical I2 `Workspace.add`, `windows`, placement and close entry points keep their Window-based meaning. Existing schema 1 Cabinets open without rewriting files. Their Window route IDs, bounds, placement properties and authored data are retained. An existing Window chain gives the first authenticated restoration its definition and membership through the admitted arrangement. Claiming it records the instance on the historic Window Block. The next explicit publication writes schema 2. A historical record does not reveal whether an old provider truly mounted a surface, so migration preserves its geometry as legacy evidence. Fresh resource acquisitions never synthesize a Window or bounds. An older reader that only supports schema 1 refuses the newer Workspace at validation. [Profile](../chrysalis-i/application/profile.json) · [Legacy Cabinet witness](../verification/authority-coherence/evidence/legacy-cabinet.json)

The Cabinet publishes `workspace.json` before `desktop.json` using conditional writes and independent acknowledgement tokens. The former owns routes, Document targets and bindings. The latter owns hosted instance state, current Window bounds and focus. Recovery checks the last arrangement against the canonical routes. A missing or misassigned modern route returns to its recorded instance. Additional legacy routes that lack a stored owner receive a recoverable instance. A contradictory provider identity for the same enduring modern instance produces a diagnostic before the old Cabinet is retired. [Publication](../chrysalis-i/mutable/cabinet-persistence.mts) · [Recovery](../chrysalis-i/desktop/arrangement.mts)

## Recovery and intentional abandonment

| Lifecycle boundary | Enduring membership |
| --- | --- |
| Failed startup, missing file or missing provider | Retain the admitted reference. A later restoration can reopen the same Document. |
| Cabinet shutdown, provider withdrawal or presentation release | Retain membership. Shutdown can explicitly persist the outgoing arrangement. A Window can close independently of its Application. |
| Explicit resource close | A live client can release and remove its own membership. An Application can call `participants.abandonRoute(grant, id)` for an unresolved admitted membership. An occupied route must first relinquish its acquisition. |
| Guarded explicit Application close | After approval, abandon its admitted restored references and those established by the current grant. This includes unresolved references and unadopted historical routes in its restoration list. An explicit close of a dormant record uses that record's admitted references. |
| Explicit publication | Write Workspace membership and Desktop arrangement through the existing Cabinet save boundary. The authored files remain on disk. |

The product choice in this candidate is that Close Application ends the participant’s enduring memberships. A user who wants recovery can suspend the Cabinet, or the provider can release only its presentation. Retaining memberships on explicit Close would require a separate user action and persistence policy to prevent an unwanted restart. The Desktop composition wires the trusted host retirement callback to the Cabinet service. Custom resource-backed hosts must supply the same wiring. A fresh launch reusing an instance ID cannot abandon memberships by knowing that ID. [Route authority](../chrysalis-i/mutable/route-ownership.mts) · [Cold restart witness](../chrysalis-i/qualification/authority-completion/retire-flint.mjs)

## Installed vocabulary

The participant resource facade exposes four live registry reads for Block, annotation and whole-Block property resolution, including applicable defaults. Edition rendering and navigation use those reads and invoke admitted policies. The composition root retains installation and shared command-catalogue authority. Independent installers can add types dynamically and existing participant readers see the additions. Applications bind and invoke their own commands through the host. The participant facade carries no shared command catalogue. [SDK type](../chrysalis-i/sdk/registration.ts) · [Participant facade](../chrysalis-i/mutable/resources.mts)

## Glossary

- [Application](../ontology/glossary.md#concept-application) — the independently supplied participant owning its resource references and private state.
- [Reference edge](../ontology/glossary.md#term-reference-edge) — a qualified link from a participant to a separately owned Document.
- [Lease](../ontology/glossary.md#term-lease) — live access to one shared resource writer.
- [Workspace](../ontology/glossary.md#term-workspace-layout) — the Cabinet graph retaining independent resource and historical presentation records.
