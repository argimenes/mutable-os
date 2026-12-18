# Algorithmica · Inline Scry

Status: candidate expression of IS-01–05; proposals/questions remain in [intent](intent.md). Symbols are semantic operations, not claims that equivalent public APIs already exist. ET-01–03 in the [Ephemeral Text Stream contract](../../editor/ephemeral-text-stream/contract.xml) govern marker effects.

## Entry and source nomination

~~~algorithmica
on FreshEligibleAuthorialOpener(pair, occurrence, directedSelection):
  kind = { "[[" → ReplaceAndLink, "((" → PreserveAndLink }[pair]
  source =
    directedSelection                       if nonempty
    word-like run from caret to word end    if caret at start or inside word
    empty range at caret                    otherwise

  session = AdmitInlineMode(occurrence, kind, source)
  if admitted:
    session.effect = EphemeralEffect(
      opening run(pair) at source.start, before source,
      closing run(matching(pair)) at source.end, after source)
    session.query = NativeText(source)
    set caret/selection within source under native selection contract
    show compact candidates as query becomes meaningful
~~~

Open-pair admission includes fresh local text ingress, not the mere presence of two characters. ET-Q1/2 and IS-Q1 address exact capture, pending first marker and geometry; the original directed selection must not be destructively replaced just to recognise the opener.

## Input and retrieval — relational expression

~~~algorithmica
Eligible(inputClaim, event) iff
    Registered(inputClaim, owning Gateway)
  ∧ Active(session.frame, actual channel context)
  ∧ Current(session.capture)
  ∧ Applies(inputClaim, event)

Up / Down        → navigate candidates
Ctrl+1 .. Ctrl+9 → nominate corresponding current row
Ctrl+0           → nominate tenth row
Ctrl++ / Ctrl+-  → next / previous eligible page
Ctrl+Shift+8     → toggle case-sensitive lookup; reset page
Enter            → confirm eligible nomination
Escape           → retire interaction; preserve Main Stream
Ongoing native typing → native edit; renew capture only on proven local receipt

Candidates(query, casePolicy, filters, cursor)
    = cabinet search owner's eligible page
    // evaluate match and case before count/order/page
    // deliver only latest eligible intent; clear stale nomination
~~~

A matching closer takes its own native text-intent route below. Any key not admitted by an active claim follows ordinary input, including bare numbers. Focus/IME/selection precedence and the single-provider registration contract remain applicable. Platform shortcut translation awaits IS-Q3. Existing [input arbitration](../../../semantica/revisions/contextual-claim-arbitration.xml) applies.

Reconciliation: the present edition adapter refuses modified keys before scoped dispatch. The requested chords therefore remain semantic input interests awaiting an admitted physical route. Its registered provider and scoped activation machinery can be reused. The documentary drawer uses distinct highlighted and nominated state. `InlineCandidateRead` is a proposed correspondence to the existing canonical reader, whose page limit already permits ten rows; case-sensitive matching changes its owner predicate. The current catalogue has no `InlineDrawer`, `InlineCandidate` or other `Inline*` roles, and no root permission for the proposed Drawer. Its registered `FilterInput`, `StatusRegion` and `CommandButton` signatures and `KnowledgeCommitObservation` adapter are reused in the specimen. [Catalogue](../../../chrysalis-i/experiments/semantex-i/catalogue.json#L7) · [Drawer correspondence](presentation.stx) · [Source findings](intent.md)

## Completion — Iian's injection translated

~~~algorithmica
procedure INJECT-ENTITY-REFERENCE(e: EntityJson, session)
  require explicit nomination/confirmation
  entity = await ResolveAuthoringEntity(e.qualifiedIdentity)
  require exact entity eligibility and current admitted source

  if session.kind == ReplaceAndLink:
    result =
      NativeOwner.AtomicReplaceAndAnnotate(
        session.source, entity.Name, EntityReference(entity.qualifiedIdentity))
  else:
    require session.source.nonempty
    result =
      NativeOwner.Annotate(session.source, EntityReference(entity.qualifiedIdentity))

  if result.confirmed:
    Retire(session.effect, session.frame, session.presentation)
    return native authorial result
  else:
    retain eligible correction/recovery; never write a partial effect
~~~

The qualified Entity identity includes the governing Cabinet, not just an unscoped GUID. If preferred name equals source text, preserve existing Cells and ranges where the ordinary annotation-only path suffices. Revalidate name where changed after a material preview. Empty square insertion (IS-08) is a proposed variant, not an existing operation.

~~~algorithmica
on TypedMatchingCloserAtBoundary(session, complete physical pair):
  // independent of Entity nomination
  result = NativeOwner.AtomicInsertDelimiters(
      leftGap(session.source), session.opening,
      rightGap(session.source), session.closing)
  if result.confirmed:
    Retire(session.effect, session.frame, session.presentation)
    return literal text, no Mention

on Escape(session):
  Retire(session.effect, session.frame, session.presentation)
  return unchanged Main Stream

on Save(Document):
  persist canonical native state by existing Save contract
  // no implicit link; markers are not serialized
~~~

AtomicInsertDelimiters denotes the desired native effect, **not** a known API. It must not replace the interior wording or incidentally discard annotations. Partial closer handling awaits IS-Q1. A refusal must not pretend to have committed.

The proposed name stands for the owner gap identified in ET-Q3. At coincident native gaps ordinary insertion suffices for literal punctuation. Distinct gaps require approval of a single native admission and History representation. Current `Edit` publishes one primary splice. Compare an existing mark with include-at-end affinity to agree the meaning of ordinary rebase before designing this path. [ET-Q3](../../editor/ephemeral-text-stream/intent.md)

## Creation, temporal separation (proposed compact affordance, IS-07)

~~~algorithmica
CreateRequested → AwaitGraphReceipt → ConfirmedEntity
ConfirmedEntity ∧ EligibleOriginalSource ∧ ExplicitLinkAuthority
  → INJECT-ENTITY-REFERENCE(entity, session)
ConfirmedEntity ∧ SourceWithdrawn
  → independent receipt, fresh explicit Link only

RetireInlineMode ⇏ RetireReceivingApplication
UndoDocumentLink ⇏ DeleteCreatedEntity
~~~

Use the pre-existing uncertain-mutation continuity/receipt ledger and narrow admitted caller grant. Do not depend on the mounted Scry Window; exact publication decision awaits IS-Q5.

## Glossary

- [Input frame](../../../ontology/glossary.md#term-input-frame) — scoped activation of an installed provider.
- [Entity / Mention](../../../ontology/glossary.md#concept-entity) — independent referent and its native authored reference.
