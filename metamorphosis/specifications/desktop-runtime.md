# Desktop, Window and application runtime

## Current I-B hosting contract

The current candidate specifies activation, focus and contextual selection as independent transitions. Canonical routes carry durable participation and per-acquisition authority. [Desktop authority and SDK operations](desktop-authority.md) · [Resource-route ownership](resource-route-ownership.md)

The Desktop hosts registered Application instances. A provider may request a Window and may lease any number of resources. The I2 presentation registry continues to manage resource sessions and Occurrences. First-party and independent Applications use the same command scope, input gateway, contextual publication, persistence and closure interfaces. The host treats each provider's saved state as opaque. Its recovery obligation extends to canonical Workspace routes absent from an older arrangement. [Responsibilities and lifetimes](../verification/application-sovereignty/architecture.md) · [Type definitions](../chrysalis-i/desktop/contracts.mts) · [Architectural gate](../verification/application-sovereignty/report.md)

**SHELL → WIN / APP / HOST · L1–L5.** Desktop controls can reveal two presentations of one resource. The shell decides where an interaction may take place. The host admits a resource and a representation. The resource's own authority decides what the accepted operation changes. [Formal passports](../ontology/runtime-passports.md) · [UX anatomy](../atlas/desktop-anatomy.md)

<a id="shell"></a>
### Shell decomposition and launch

**AS-IS component view.** Solid edges name dependencies or calls. Labels identify responsibilities; the boxes do not prescribe new managers.

```mermaid
flowchart TD
 Shell["Desktop surface and workspace context"] -->|discovers icons and launch policies| Apps["Application definitions and presentations"]
 Shell -->|issues reveal, cycle, close| Life["Window lifecycle and modal guards"]
 Life -->|registers and observes| Reg["Window registry: generations, bands, MRU"]
 Life -->|previews then commits bounds| Geo["Window geometry"]
 Shell -->|selects and restores layout| Restore["Validated descriptors and restoration queue"]
 Apps -->|admits an instance into| Host["Host and presentation slot"]
 Host -->|requests compatible views| Block["Block-owned intrinsic capability"]
```

WorkspaceSession brings together presentation state, application registrations and desktop/canvas derivation. WorkspaceWindowManager composes the registry, lifecycle, geometry, layout and named-arrangement responsibilities. The desktop offers app discovery, launch, switching, commands, arrangements and access to workspace selection. [Workspace composition](../../src/application/workspace-session.ts) · [Window manager composition](../../src/application/window-manager.ts) A selected workspace layout, the current Cavern file binding and a Document's saved state have different authorities. On a switch identify pending transfers, dirty resources, active interactions and outstanding worker results. Invalidate old scope before delivering new results. Named arrangements select managed view/window descriptors. They do not by themselves restore every app draft or switch vault. A workspace overlay can be shell-owned. Window dialogs have an owner and focus restrictions. A transient status such as Pivot's notice lives with its panel. A workspace-wide durable notification centre was not established. [W03](../archaeology/witnesses.md#w03) · [W05](../archaeology/witnesses.md#w05) · [Cavern binding](../archaeology/reference-anchors/INDEX.md#a61) · [Pivot notice](../../src/features/pivot/view.tsx)

Launcher metadata currently includes callbacks, named commands and placeholders. A proposed launch boundary lets an app declare reuse, new-instance or unavailable policy and available hosts. Its feature-specific construction remains with the provider. Desktop should not infer editing semantics from an icon or instantiate every potential app on startup. [W06](../archaeology/witnesses.md#w06) · [W07](../archaeology/witnesses.md#w07)

**TO-BE launch sequence.** An already-open app can satisfy a request without creating another session.

```mermaid
sequenceDiagram
 actor U as Researcher
 participant S as SHELL
 participant A as APP definition
 participant H as HOST
 participant W as WIN
 U->>S: Launch app in this workspace
 S->>A: Resolve available entry and reuse policy
 alt Unsupported or admission blocked
 A-->>S: Reason and recoverable choices
 else Ready
 A-->>S: Existing or new session
 S->>H: Admit requested presentation
 H->>W: Mount or reveal and request focus
 W-->>S: Actual activity after native focus
 end
```

<a id="win"></a>
### WIN · orthogonal state and transition contracts

| Dimension | Owner, values and persistence | Constraint and witness |
|---|---|---|
| Existence and registration | Registry generation from register to release. Durable reconstruction may use a restore key. | Re-registering an ID creates a fresh generation. A late cleanup cannot act on it. [W01](../archaeology/witnesses.md#w01) |
| Visibility and mounting | Activity reported by presentation. Visible implies mounted in current registry. Hidden material may remain mounted. | Observe actual activity. A minimised icon can exist while body work is suspended or released. [W21](../archaeology/witnesses.md#w21) |
| Activation and DOM focus | MRU and observed active Window are runtime state. Tab/selection and logical source belong to other owners. | Raising within a band need not focus. An overlay may hold DOM focus while a selected source remains logically active. |
| Geometry and mode | Window controller previews position/size transiently. Named arrangements may persist bounds, layer and normal/minimised/maximised/closed state. | Reject resizing a minimised or maximised window per controller. Restore previous mode and valid bounds. Screen transforms and preview coordinates are presentation-specific. [W04](../archaeology/witnesses.md#w04) |
| Stacking | Window registry orders normal and pinned bands and derives ranks. Arrangement data may preserve layout order. | Rank depends on other windows. Bringing one forward does not change authored Document history. |
| Modality and family | Surface lease knows optional parent and Window, app or workspace scope. Runtime guard owns actual focus trap. | Enforce owner-local or workspace exclusion according to actual modal registration. Parent/child surface ownership is established. A universal child-Window ownership rule remains open. [W02](../archaeology/witnesses.md#w02) |
| Resource residency | App session/resource owner holds retained state and its dirty/history obligations. | Closing or unmounting a Window is insufficient evidence for evicting a dirty source. Guards may veto or defer. |

**AS-IS lifecycle views.** These machines show separate dimensions. A guard can be asynchronous. The geometry machine is independent of registration and visibility.

```mermaid
stateDiagram-v2
 [*] --> Registered: register generation
 Registered --> Checking: close request
 Checking --> Registered: guard veto or cancelled
 Checking --> Released: guard passes and owner current
 Registered --> Released: owner teardown
 Released --> [*]
```

```mermaid
stateDiagram-v2
 Normal --> Preview: allowed move or resize
 Preview --> Normal: commit bounds or cancel preview
 Normal --> Maximised: maximise
 Maximised --> Normal: restore normal bounds
 Normal --> Minimised: minimise
 Maximised --> Minimised: remember previous mode
 Minimised --> Normal: restore normal
 Minimised --> Maximised: restore remembered mode
```

**TRANSITION · minimisation sequence.** Release policy is application- and resource-dependent. The measured Flint case retained sessions in both configurations.

```mermaid
sequenceDiagram
 participant W as WIN
 participant L as Lifecycle
 participant H as HOST
 participant D as Document session
 W->>L: Minimise current window
 L->>H: Mark hidden and relinquish active input
 opt Eligible hidden-paper release
 H->>H: Unmount paper and optional geometry
 end
 D-->>D: Retain authored state, history and binding
 W->>L: Restore current generation
 L->>H: Reveal or rematerialise and validate bookmark
 H-->>L: Observe actual focus or choose eligible fallback
```

**Invalid transitions.** Ignore old lease activity after replacement. Refuse registering a surface under an unknown owner or a parent from another Window. A modal-blocked Window may not take focus. Cancellation during move discards the preview. A vetoed close keeps the original session and source reachable. If native focus has since moved elsewhere, a pending restore must not steal it. [W01–W04](../archaeology/witnesses.md#w01)

<a id="apps"></a>
### Application registration, residency and retirement of a presentation

Definition describes capabilities and supported modes. Registration makes a definition available and has a removal owner. An instance is a particular running application identity. Use an Application Session role when drafts, navigation or a retained Document view demonstrably outlive a presentation. Activation selects a context; mounting acquires a view. Presentation contexts can be exclusive-session, exclusive-instance or noninteractive in the current contract. Registration does not prove the code is lazily loaded. The evidence supports separate discovery, admission, mounting and release, with app-specific retention. [W06](../archaeology/witnesses.md#w06)

**TO-BE · session and presentation state machines.** Failure before admission leaves the prior owner reachable. Neither machine authorises a Document save.

```mermaid
stateDiagram-v2
 [*] --> Discoverable
 Discoverable --> Running: launch or resolve existing instance
 Running --> Retained: suspend and keep required session state
 Retained --> Running: revalidate and resume
 Running --> Guarding: deactivate or close
 Retained --> Guarding: request release
 Guarding --> Running: veto and return
 Guarding --> Released: last owner releases
 Released --> [*]
```

```mermaid
stateDiagram-v2
 [*] --> Detached
 Detached --> Preparing: request compatible host
 Preparing --> Detached: rejected or obsolete
 Preparing --> Mounted: admission succeeds
 Mounted --> HiddenMounted: hide while retaining body
 HiddenMounted --> Mounted: reveal
 HiddenMounted --> Detached: release body
 Mounted --> Detached: remove occurrence
```

<a id="hosts"></a>
### Hosting and capability provision

| Case | Host, dependency and source of authority | Failure or release |
|---|---|---|
| Flint opens a Document | General-purpose tab hosts a native resource. Document authority, identity and save binding persist beyond app choice. | Unsupported specialist tooling leaves compatible Block presentation available. |
| Scroll opens the same Document | Space paper can acquire its own occurrence on an independently running desktop. Space owns layout and its own dirty state. | Release hidden paper geometry separately from the retained resource session. No invisible Flint dependency is required. |
| Embed a Folio publication | An outer Document supplies a host. Spread owns its Leaves and their presentation. Publication/original-source occupants require compatible contributions; Folio's specialised reader is separately launched. | Report an unavailable occupant while retaining authored composition. Full parity of every embedded publication is unverified. |
| Quill composition | Quill feature setup registers both its composition type view and specialist tools. SVG input and geometry belong to its mounted occurrence. | Feature registration and app Window mounting are separate. Untangle reusable intrinsic registration from specialist activation where requirements justify it. [Registration](../../src/application/quill.tsx) |
| CodeMirror Block | A type adapter creates an SDK view, Input lease and revision-aware reconciliation; host declares editability. | Offer faithful read-only source where supported or explicit unavailability. Release local SDK state without deleting authored source. |
| Spread and Portal | Spread negotiates Leaf endpoints by descriptor. Portal definition identifies a target; placement owns layout. The source owner decides whether edits are allowed. | Missing endpoint, cycle/ambiguous target or unavailable passive view requires bounded resolution and a visible status. |
| Search result | A read-only projection can cite a saved passage and request navigation without a full editable Block mount. | Verify location and live currency. Keep historical proof if resolution fails. |
| Switch host versus open another | A transfer retains a qualified session, reserves a target, checks origin and then detaches/attaches. Open adds a second occurrence with independent view state. | Cancelled or failed transfer restores the original lease; never silently duplicate an exclusive presentation. |
| Open a specialist app | Resource identity and preferred workflow can guide host selection. Admission checks available mode and resource type. | A blocked or unsupported answer can offer another compatible app or leave the resource unopened. |

**Transfer limit.** The reconstruction qualification found that creating a second session on the same canonical placement did not atomically replace Flint’s session reference, Save route and exact-source Return relationship. A discarded candidate could be cleaned up; production replacement was not enabled by that investigation. Treat a blocked live transfer and a proven reconstruction as different outcomes. [Reconstruction qualification](../../docs/development/window-manager/MUTABLE_WINDOW_MANAGER_RECONSTRUCTION_QUALIFICATION.md)

**AS-IS/TO-BE boundary.** The shared Spread renderer, separately gated Folio launch, Quill feature registration and current outlet-specific imports are archaeological observations. Independent discovery of intrinsic renderers across compatible hosts is a design direction under ADR-003. Exact registry shape and packaging remain open. [Block Sovereignty](block-sovereignty.md) · [RX06](../ontology/runtime-relationships.md#rx06)

**TO-BE · same Block in two hosts.**

```mermaid
sequenceDiagram
 participant F as Flint host
 participant B as Intrinsic Block capability
 participant S as Scroll host
 F->>B: Request editable occurrence in F
 B-->>F: Admit with scoped selection and geometry
 S->>B: Request passive occurrence in S
 alt Passive mode supported
 B-->>S: Independent view of same Block
 else Capability absent
 B-->>S: Unavailable or explicit faithful fallback
 end
```

**TO-BE · capability contract.** Check required capability, target, requested mode, scope and lifetime at admission. Recheck mutable permissions at commit. A host provides available space, input context and selection affordances. A Block supplies intrinsic rendering/editing where applicable. The editor supplies clipboard, geometry or annotation services to compatible occurrences. The workspace supplies scoped search, resolution, navigation, persistence and authorised semantic operations. The application supplies specialist tools. A revoked editing capability cancels pending edits or reports conflict while preserving source. An ambiguous provider selection fails visibly. Static, unambiguous dependencies can be passed directly. Require a negotiation mechanism only for a real change of provider, version or mode. [Leaf descriptor checks](../../src/runtime/leaf-events.ts) · [Presentation admission](../archaeology/witnesses.md#w06)

**TRANSITION · switch between apps presenting one resource.** Switching focus alone leaves both occurrences intact. Moving an exclusive presentation takes the guarded transfer path.

```mermaid
sequenceDiagram
 participant F as Flint session
 participant L as Shell lifecycle
 participant S as Scroll host
 participant D as Resource authority
 F->>L: Open or switch to Document in Scroll
 L->>S: Verify resource, admission and destination
 S->>D: Acquire same scoped resource
 alt Additional occurrence
 S-->>L: Reveal independent paper
 else Transfer permitted retained session
 L->>F: Verify origin and prepare release
 S-->>L: Attach current lease or roll back
 end
 L->>S: Request focus if still eligible
```

## Glossary

- [Registration](../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [Admission](../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Portal](../ontology/glossary.md#concept-portal) — Material providing access to another target such as a block, section or passage.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
