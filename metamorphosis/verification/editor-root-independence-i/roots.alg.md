# Editor roots and authority

## TO-BE · approved semantics A and B

~~~algorithmica
present an admitted Block as root
  resolve the chosen individual in its actual live context
  preserve mandatory peers and external constraints even when outside the view
  resolve presentation by registered type and capabilities
  missing view -> disclose inability to present this root
  observation only -> allow supported reads, withhold mutation
  for each eligible action
    resolve actual participants, writer and grants for this effect
    recheck liveness, current revision, applicable anchors and permissions
    refuse unsupported or stale action without effect
    otherwise install and publish through that writer and its history
  mount creates no ownership, independent Open, file, copy or implicit sync
  unmount releases occurrence resources under their actual lifetime
  retiring a presentation alone never retires authored content

when root is already owned
  use the existing jurisdiction even for an additional occurrence
  apply Document-specific reading and Save only where applicable
when independently composing
  keep edits and history local to the admitted independent composition
  destination graph, checkpoint, dirty status, history and Save stay unchanged
  no temporary Document, automatic persistence or new grant
when presenting a binding
  resolve the separately authorised source and receiving placement
  neither independent Open nor reproduction follows from presentation
~~~

## AS-IS · caller journey

1. **Admission.** [Loom](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/loom.mts#L100-L112) resolves the type, validates detached creation data and supplies an ID. [Singleton admission](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/core/graph.ts#L270-L315) requires null owner, ordinary typology and no mandatory endpoint. A writer with null owner can bind native Text. Its [public handle](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/sdk/independent-block.ts#L14-L34) exposes optional Text and Block-owned Standoff, no general child traversal or structural commands. The writer's class name does not constitute a Document.
2. **Composition.** [Document decoding](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/document.mts#L69-L132) maps stored data and resolves edges by ID. [Runtime admission](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/core/graph.ts#L377-L415) requires owned addresses, then [establishes relationships](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/core/graph.ts#L500-L516) and [checks the rooted forest](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/core/graph.ts#L105-L159). A writer is associated with an owner root. Even two null-owner singletons with distinct IDs do not share this writer. [Assembly](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/sdk/records.ts#L132-L166) stages one receiving effect. It has no occurrence, independent history or mutation lifetime.
3. **Open and mount.** [Resolver](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/resolver.mts#L475-L589) separates independent Open, join and read-only acquisition. The default target is the stored root. [Flint](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/mutable/providers/flint-tabs.mts#L589-L598) lends its active lease to [Edition](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/extensions/edition.mts#L591-L608), which uses the requested root, falling back to the lease root. The [Gloss view](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/extensions/edition.mts#L499-L508) follows content. [View registration and mount](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/html/views.ts#L246-L338) accept an owned Ref and structural reads, check the view and unwind on failure. The lower-level mount need not acquire a Document lease.
4. **Input.** [ViewPort](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/html/views.ts#L44-L101) requests an occurrence-checked Editor. [Text](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/html/text-view.ts#L262-L286) projects the live buffer or retrieved read-only image. [Gateway](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/html/gateway.ts#L94-L145) binds the default owned Editor, translating DOM UTF-16 selection to Block-local scalar gaps before commands. [Navigation](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/navigation.ts#L67-L144) limits entry by occurrence path and policy. Selecting a range grants no edit.
5. **Mutation.** [Leased dispatch](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/lease.mts#L505-L536) routes through the actor's command context. [Assembly admission](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/lease.mts#L362-L397) checks actual edit participants, receiving seed and structure permissions. [Writer](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/core/document.ts#L750-L794) prepares at the expected revision, checks final admission, installs history and [publishes](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/core/document.ts#L1034-L1068). Peers of that writer observe accepted effects. An independently opened writer has its own baseline.
6. **Release and persistence.** [Unmount](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/html/views.ts#L335-L373) releases the occurrence. [Lease cleanup](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/lease.mts#L102-L139) retires borrowers. Singleton disposal closes its independent writer except after transfer. [Manual Save](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/lease.mts#L699-L714) addresses the Document root. [Capture](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/document.mts#L211-L275) projects a coherent image with opaque slots. [Binding acknowledgement](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/resolver.mts#L378-L413) advances that checkpoint on success. Independent reopen reconstructs saved content. Last successful managed Save governs the shared binding.

## TRANSITION · first absent capability

| Family | First restriction | Consequence |
|---|---|---|
| Independent Text | [Address](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/sdk/records.ts#L12-L31) and [generic Editor](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/sdk/editing.ts#L186-L201) allow independent text. Live ViewPort expects owned Ref, default Editor and graph reads. | A presentation adaptation may suffice. No new owner is demonstrated necessary. |
| Ordinary Container | [Topology](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/extensions/topology.ts#L132-L161) permits an empty singleton. Its handle lacks child placement and multi-Block history. | An inert independent container proves neither composition nor editing. A prepared image alone also fails that test. |
| Gloss | [Contribution](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/extensions/document-members.mts#L30-L71) installs mandatory Document membership. | Valid as a view root while owned. Independent draft admission needs a separate disposition for this endpoint before structural editing even arises. |
| Document | [Foundation](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/extensions/foundation.ts#L99-L119) provides owner root and ordered content with minimum one in this profile. | Use Document admission. Empty Document remains conceptually valid. |
| Retrieved Text or context-bound presentation | [Retrieved mount](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/html/views.ts#L250-L273) lends immutable data only. A missing live provider fails separately. | Same typology can have different operations. A mandatory peer can remain outside the occurrence. |

The strongest restriction is validity of an actual participant and its dependencies. A missing mandatory peer prevents standalone admission. It supplies no reason to forbid that participant as a root within its lawful graph.

## Glossary

An [occurrence](../../ontology/glossary.md#term-occurrence) lasts for one presentation. A [gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars from zero within a Text. An [Assembly](../../ontology/glossary.md#term-assembly) prepares a structural operation.
