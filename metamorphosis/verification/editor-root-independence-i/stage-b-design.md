# Editor Root Independence · Stage B Design I

> [Original design at submission](https://github.com/argimenes/mutable-os/blob/f0adb0e69684a6a5b1852bdf18c2768800b474f2/metamorphosis/verification/editor-root-independence-i/stage-b-design.md). The proposals below predate [D1–D5 approval](stage-b-approval.md) and [B construction](stage-b-construction-i.md).

**For independent review and subsequent human decision.** [Authority](stage-b-design-commission.smp) · [Decisions D1–D5](stage-b-decisions.md) · [Corrected Stage A](occurrence-refinements.md) · [Five Whats](stage-b-ontology.md) · [Native evidence and costs](stage-b-contracts.md) · [Admission](stage-b-admission.alg.md) · [Composition and history](stage-b-composition.alg.md) · [Candidate Semantex](stage-b-presentation.stx)

## Recommendation

Let one independent native graph admit **core/container@1** as its real compositional root K. Give its constituents one local writer and one history. Resolve addresses through the actual live graph. An Editor may start at K or at a child without changing jurisdiction. Keep the existing independent Text and Document APIs compatible.

**Why this is missing.** The installed topology already expresses neutral nesting. The owned content subject on K admits 0..∞ document.content peers. K and core/text@1 each admit 0..1 content parent with composition.host. Actual ownership permits only one parent across roles. K also implements document.content, so N can nest and have C as its Text. The installed Container permits moves in content. Foundation’s Document profile separately requires at least one eligible child. None of those role declarations supplies an independent graph writer.

The public Loom path issues a singleton or a Document. The graph runtime expects a string owner and a root with owner.root. Cold forest validation and final hot membership proof both depend on that latter test. The node builder and writer already understand null, but a null-owner editor alone cannot place children. The Assembly receiver still requires a live owner root. These are distinct restrictions. Changing only cold admission, only the mount port or only the writer constructor leaves a later failure.

## Alternatives evaluated against the same obligations

| Route | Real topology and one history | Address, services and cost | Recommendation |
|---|---|---|---|
| A · Generalise internal graph admission | Reuses relationship staging, native Text, active lookup and journal. | Parameterise root proof and actual jurisdiction at both cold and live boundaries. Restrict the outward writer borrow. | Preferred backbone. Requires explicit approval for narrow Core changes. |
| B · Extend independent singleton | Already has lifetime, null-owner editor and history. Still needs child graph, staged mutations, topology reads and reversal. | Converting live singletons in place would complicate existing adoption and revocation. | Reuse lifetime and entry conventions for a distinct graph offer. Keep singleton adoption exact. |
| C · Existing capability route | owner.root already selects a writer independently of a literal Document type. Neutral composition.host and content already supply both ends. | Giving K owner.root globally would prevent legal nesting and still require a string owner. | Reuse legitimate role capabilities. Supply the designated root from graph admission only. |
| D · Detached image or Assembly | Useful for coherent seeds or staging. A proposal alone has no continuing observer, authority or history. | Rebuilding an image on every edit duplicates state and risks replacing identities. | Use private preparation and native inverse images only. |
| E · Hidden Document or independent fields | Document supplies history at the price of false participation. Separate editors cannot replay across children. | The former imports Document identity and services. The latter needs another authoring system. | Both contradict the approved discriminators. |

D1 does not require another authorial identity. The actual graph instance can supply the missing qualification. K’s local string alone cannot distinguish two simultaneous K instances. A live object capability can distinguish them without persistence. A transient key is justified only where internal native maps need it. Never expose it as Ref.owner, a file key or a grant.

## Minimum contract review before construction

~~~algorithmica
installed singleton and owned paths -> retain exact callers and qualification
proposed neutral path
  extension installs Foundation, neutral Container and native presenters only
  independent host issues validated graph borrow and eligible registered operations
    read -> qualified target, ordered children, settings, properties and observations
    edit -> actual Text editor with local scalar and Block-owned Standoff semantics
    structure -> prepare local placement, membership and reference effects
    replay -> one journal, validate actual participants and live authority
    release -> terminal notification for every occurrence, including static ones
  writer and topology reuse internal algorithms with explicit jurisdiction
  presentation borrows demand-specific services, never the graph's disposal power
  no binding, Document lease, checkpoint capability, file action or first-use policy
~~~

Proposed Core review covers detached node and relationship lookup under null ownership, contextual root checks in cold and hot graph validation, structural and Text participation in the same guarded writer, retained inverse authority and a terminal path for a non-Text graph. Reuse existing per-lifetime publication channels where available. Do not make a container depend on a child Text subscription. A presenter and its host need a read and observation boundary, eligible command routing and an explicit close signal. A new standalone service, universal address change or publicly writable graph registry has no demonstrated need.

**Shared presentation.** Retain the registered Text projection, range conversion, property providers, input and selection. Use one renderer implementation for each content type. Pass only the necessary scoped services. K uses ordered child reconciliation, structural observation, eligible navigation and optional move actions. Text uses a native editor and eligible mark effects. A static provider needs neither edit nor structure. Gate visible actions by capability as well as child count. Preserve actual Document services on owned routes, retrieved read-only restrictions and unavailable-provider failure. A closed child view withdraws its own frame, subscriptions and styles. It does not dispose the graph. Keeping independent-specific registration for every new type would duplicate mounting and authority policy.

**Membership and Standoff.** Neutral B needs no endpoint changes. Subsequent D5 concerns the resident object end gloss/items@1, now exactly 1..1 against a Document. Its matching Document subject admits 0..∞ eligible members. Keep the same gloss/container@1 for future independent eligibility only after explicit contextual admission design. Keep mandatory peers even outside the displayed subtree. Block-owned marks remain local to one Text. The installed owner alternatives have no independent cross-child Property owner. A new composition-level multi-part domain, its permissions and retirement law need separate authorial decision.

## Proposed next commission · no execution authority

| Increment | Minimum deliverable | Discriminating evidence to authorise first |
|---|---|---|
| 1 · admission and writer | K with native A, B, nested N and C, graph-local scoped reads and one guarded writer. | Fail before change at the actual topology boundary. Colliding local IDs in two live graphs, empty K, invalid root, peers, cycles, counts and duplicate ranks. Inventory zero Documents, bindings and grants from presentation. |
| 2 · operations | Native edits and local Bold, insert, move, reparent, retire and coherent replay through registered authority. | Run the [exact Undo sequence](stage-b-composition.alg.md#discriminating-journey). Check before and after images, publication counts, stale and denied grants, expired callbacks and redo invalidation. |
| 3 · shared presentation | Mounted K and A, second observer, separate graph and ordinary Document control. | Neutral installation without Gloss. Use the proposed Semantex. Exercise input, gated entry, shared history, focus and observer isolation, unsupported views, scoped CSS, lifetime, release and disposal. |
| 4 · preservation | Compare ordinary and independent pathways on the same registered types. | Keep O/R, singleton adoption and refusal, resident rules, native duplicate and detach, manual Save and independent Opens. Vary unrelated siblings and count work. No per-edit graph enumeration or persistence. |

Check the graph and history through native observations as well as rendered output. Stop and return for disposition if the actual code requires wider authority, a new owner ontology, transfer policy or broader SDK beyond the reviewed design. Pin tests before product changes and return exact executable, evidence and play separately. This package authorises none of those future operations.

## Held boundary C

~~~algorithmica
additional view -> same authority, new occurrence
independent Open -> separate local history, no implicit synchronisation
adoption -> same eligible individual, transfer once and seal original authority
transclusion -> actual declared binding, access and synchronisation law
immediate native duplicate or detach -> reprove current live source and binding
future clipboard snapshot -> coherent acquisition survives later source change
  Paste -> revalidate destination and unresolved external dependencies
future reproduction -> allocate receiving identities where needed, preserve meaning
  require complete authored closure inventory including opaque descriptors,
    role and relation identities, order, attributes, references and mark affinities
  unresolved fidelity -> refuse before effect
future Gloss incorporation
  retain recoverable optional exact type, native children and supported marks
  prove receiving membership, actual range and current grants
  install translated closure and opt-in first use targeting receiving root atomically
  one receiving history step, manual Save preserves image
  refusal -> keep draft, uncertain result -> resolve outcome before retry
  definite success -> permit draft release
~~~

B should retain stable native identities, typed data, ordered memberships and a coherent revision for later inspection. This is no authority for capture or transfer. The prior [opaque-slot probe](observations.md#opaque-slot) describes a generic reader risk. No normal Flint data loss was demonstrated. Existing plain clipboard and precommit wording remain, as does native postcommit Gloss editing.

## Balance and gate

Forward mapping runs from each ledger decision through admission, the T0–T4 timeline, proposed controls and the [matrix](stage-b-contracts.md) to a falsifier. Reverse mapping limits actual product changes to [P1/P2](occurrence-refinements.md). Their state transitions, lifetimes, failure and economics have executable witnesses. B alternatives and D1–D5 are proposals only. There is no qualified B runtime. No accepted implementation disposition changes.

[DW-079](../../semantica/deferred.md#dw-079-native-draft-admission) remains open. Seek independent assessment, human design approval and separate construction and qualification authority for neutral B. Contextual Gloss admission and C need subsequent dispositions. DW-078 stays held. No consolidation, retirement or Human Approval III.

## Glossary

[Block](../../ontology/glossary.md#concept-block) identifies an individual. [Role](../../ontology/glossary.md#term-role) identifies a declared endpoint. [Occurrence](../../ontology/glossary.md#term-occurrence) is one mounted view. [Assembly](../../ontology/glossary.md#term-assembly) proposes one structural effect.
