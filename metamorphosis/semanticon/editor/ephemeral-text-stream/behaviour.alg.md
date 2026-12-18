# Algorithmica · Ephemeral Text Stream

Status: candidate, not executable. ET-01–03 govern the outcome; ET-04 is a proposed logical model. Terminology denotes obligations, not a prescribed TypeScript class, renderer layout or stored array.

## Relational expression — membership

~~~algorithmica
MainCell(c)      ⇒ belongsTo(c, native Text)
EphemeralCell(c) ⇒ belongsTo(c, presentation Effect)
EphemeralCell(c) ⇒ ¬MainCell(c)

MountedCellSequence = interleave(MainCells within mounted scope,
                                 eligible Ephemeral Runs at their anchors)
CanonicalText      = concatenate(values of native MainCells)
CanonicalOffset(c) defined only for MainCell(c)
AuthoredExtent(r)  references native text boundaries, never EphemeralCell identity
~~~

A projected Cell sequence is not an authority for serialization. The owner publishes native Text; the expression indicates semantic exclusion rather than requiring projection traversal at Save.

## Candidate shape and lifetime

~~~algorithmica
EphemeralEffect = {
  owner: admitted Occurrence,
  runs: ordered zero-or-more EphemeralRuns
}

EphemeralRun = {
  effect: EffectIdentity,
  anchor: NativeGap + visualPlacement,
  cells: zero-or-more EphemeralCells
}

procedure Retire(effect)
  remove only effect.runs from occurrence projection
  release effect-bound event/geometry interests
  preserve native Text, Properties, History, independent effects

procedure Materialise(effect, explicit native edit intent)
  result = await NativeOwner.AdmitAuthorialEdit(intent)
  if result.confirmed:
    Retire(effect)
  else:
    preserve eligible recovery; never install a partial native effect
~~~

QUESTION(Astra) [ET-Q4] Determine how the existing owner represents anchors, exact receipt, presentation retirement and transaction atomicity. The above syntax expresses ordering and authority; it does not establish any new API.

ANSWER(Astra) [ET-Q4] **Established owner boundary, proposed representation.** Native authored Text uses scalar gaps and Standoff endpoint affinities. `Receipt` reports the accepted owner revision and whether the edit changed content, with optional restored selection/focus. Typed authoring adds the Property identity. The private writer prepares and installs one admitted edit before publishing to Block/owner listeners, with fatal installation fault distinct from ordinary refusal. The occurrence may retire its independent preview and measured-fragment demand, and ordinary presentation cleanup leaves the native owner available. The mixed projection anchor and compound literal edit gaps identified in [ET-Q2/Q3](intent.md) still require design and owner authority. For a synchronous native confirmation, a successful receipt is the retire boundary. For future yielded work, recheck eligible owner, source and intent at admission and preserve any ordinary refusal/recovery. Scry's canonical read/create acknowledgement has its own lifetime, as inspected in [IS-Q5](../../instruments/inline-scry/intent.md). [Receipt](../../../chrysalis-i/sdk/editing.ts#L152) · [Native installation and notification](../../../chrysalis-i/core/document.ts#L929) · [Occurrence fragment demand](../../../chrysalis-i/html/text-view.ts#L61)

## Locality

The work of installing two short delimiter runs should be local to their affected occurrence and necessary geometry. Avoid a Document-wide scan, eager mounting of unrelated Blocks or serialization/deserialization just to represent them. Actual bounds depend on real renderer operations and need source reconciliation before design approval.

## Glossary

- [Projection](../../../ontology/glossary.md#term-projection) — occurrence-owned working representation with independent lifetime.
- [Publication](../../../ontology/glossary.md#term-publication) — owner-visible coherent change after installation.
