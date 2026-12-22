# Semantic Reconciliation I-001 · Three controlled paper examples

These are **invented synthetic diffs** and inputs, hand-exercised against the accepted closure `00624807160fd09835203b1abd1de604d7021d62`. They are not real Mutable patches, tested executables, historical defect claims or new formal scenarios. Hypothetical paths below name the relevant owner, not actual function locations. Each case demonstrates the draft classification and output, with independent source/authority links. The actual correspondence tables and accepted evidence remain at their existing pins. No code executed.

## 1. Behaviour-preserving refactor

**Supplied intention and diff.** A contributor wants to name the exact local character-mapping guard, keeping its invocation count, order, rejection and return unchanged. Synthetic before/after `R0` → `R1` in the editor's ordinary destination consumer (no actual source commit).

~~~diff
 function chooseDestination(source, intended) {
   const table = borrowOrdinaryBoundary(source)
-  if (!table || !isCurrent(table, source)) return refused
-  return table.translate(intended)
+  return translateCurrentBoundary(table, source, intended)
 }
+function translateCurrentBoundary(table, source, intended) {
+  if (!table || !isCurrent(table, source)) return refused
+  return table.translate(intended)
+}
~~~

**Targeted review.** The synthetic caller borrows once; the new helper owns no new cache, authority or callback. Both forms check presence and current source before one translation. The actual accepted governing [Text and coordinates](../../semanticon/editor/text-and-coordinates/behaviour.alg.md#read-convert-and-admit) describes `translateOrdinaryDestination`, [CharacterAnchorEditAdmission](../../semanticon/editor/text-and-coordinates/contract.xml#CharacterAnchorEditAdmission), [CharacterBoundaryCoherence](../../semanticon/editor/text-and-coordinates/contract.xml#CharacterBoundaryCoherence) and [current writer admission](../../semanticon/editor/authoring-and-history/behaviour.alg.md#authorial-effect-timeline). The real existing correspondence is the [Editor source table](../exegesis-i/editor-architecture/selected-source-references.tsv), with historical evidence preserved, but the small synthetic helper is invented. No applicable Implementation Register ID for this cosmetic refactor.

**Expected category and procedure outcome.** Category 1, behaviour-preserving refactor; Semantic Delta Review **preserved**. The visible result and eligible/refused paths agree from the provided code. A borrowed table for old R after R′, or an invalid ordinary gap including surrogate interior, must refuse under the actual contract; one eligible current translation preserves direction and exact scalar gap, without altering authored source. The retained [exact coordinate interpretation](../../semanticon/editor/text-and-coordinates/scenarios.md#exact-coordinate-interpretation) supplies the discriminator. One borrow and one current check with unchanged mapping; no broad scan or residency change inferred. For a real diff inspect the helper's actual caller/callee, current table owner and existing tests before confirming. No architectural patch or new task proposed. If a real anchor moved, propose only the locator correspondence update. Paper reasoning gives no runtime qualification or new authority.

## 2. Genuine algorithmic design innovation

**Supplied intention and diff.** A contributor proposes replacing a hypothetical sparse endpoint directory's eager suffix-page-base adjustment with a balanced endpoint directory that carries deferred subtree bias. The actual accepted implementation already uses sparse pages/shared handles and a bounded affected exception strategy. The following synthetic *alternative* is not a transcription of it. `A0` → `A1` represents two invented candidate designs for the same native scalar splice, including an intended data structure/residency and installation change.

~~~diff
 function stageSurvivingSuffix(plan, directory) {
   let staged = detachChangedAndConsumed(directory, plan.exceptions)
   const cut = suffixStart(plan.splice.end)
   const delta = suffixShift(plan.splice)
-  staged = translateAffectedSuffixPageBases(staged, cut, delta)
+  const [prefix, suffix] = splitByKey(staged, cut)
+  const biasedSuffix = deferUniformSubtreeBias(suffix, delta)
+  staged = joinBiasAware(prefix, biasedSuffix)
   return attachChangedInPostEditCoordinates(staged, plan.exceptions)
 }
~~~

**Targeted review.** Actual [Standoff](../../semanticon/editor/standoff/behaviour.alg.md#local-rebasing-current-sparse-materialisation) owns `RebasePlan`, `prepareRebase`, `installRebase` and current scalar/affinity key arithmetic. [StandoffPluralityAndDomainSovereignty](../../semanticon/editor/standoff/contract.xml#StandoffPluralityAndDomainSovereignty), [QualifiedChangeGranularity](../../semantica/revisions/conservation-and-temporal-opportunity.xml#QualifiedChangeGranularity), [native writer admission and installation](../../semanticon/editor/authoring-and-history/behaviour.alg.md#authorial-effect-timeline) and [economic correctness](../../constitution/principles.md#economic-correctness-and-locality-of-change) govern. The actual prior source correspondence is the [Editor table](../exegesis-i/editor-architecture/selected-source-references.tsv) and its anchored current observations; neither invented variant is attributed to that source. The diff claims a changed computation: a uniform deferred bias retained per eligible suffix subtree, with split/join, exact key order and interval maxima needing bias-aware resolution. It may avoid updating unrelated suffix page-base entries, but introduces tree topology, bias residency, rebalancing, large-cut handling and lazy read/Undo/installation-failure questions. Those are substantive changes to approved computational design and state lifetime, with no cost proof from this snippet. No accepted implementation ID for this proposal.

**Expected category and procedure outcome.** Category 4, genuine algorithmic/design innovation. Semantic Delta Review preserves domain meaning (same identified P/S, scalar affinity and registered cut policies) and proposes a changed computational expression pending design review. It goes beyond a cosmetic refactor or observation of equivalent tuning. Propose a review-only addition at the nearest Standoff home under local rebasing, leaving actual AS-IS materialisation intact:

> Candidate computation: after exact existing policy exceptions are prepared, stage removal of changed/consumed endpoints in pre-edit coordinates. Partition the surviving endpoint directory at the existing suffix key, represent the uniform shift as a deferred bias on the affected subtree, then join and attach changed endpoints in post-edit coordinates. Resolve all exact point/range, borrower and interval queries against current accumulated bias. Preserve stable qualified Segment/Property identities, exact before-images and sparse demanded detail. Establish actual split/join and bias invariants, affected work and memory, atomic owning-writer installation/replay and failure behavior in design before construction.

No new normative obligation, generic index interface or performance claim follows. Preserve current text coordinate and writer/replay contract, actual header membership/delta and occurrence observation downstream. No UI semantics change. A reviewable implementation design would need actual source and relevant boundary checks (cut/affinity, interval maxima, stale and reentrant observation, memory/lifetime and installation failure) and work bounds. The discriminating existing [sparse shift case](../../semanticon/editor/standoff/scenarios.md#sparse-shift-policy-retirement-and-retained-inverse) covers P:[1,4) and Q:[2,5) in `abcdef`, insertion at gap 3 and shared but separately owned endpoint borrowers. The proposed bias must preserve both exact surviving ranges and affinity, with no per-header rewrite and exact inverse, even across differently sized suffix extent. An equivalent shifted number after an affected cut cannot erase a policy-specific exception. The later qualification plan would count actual touched endpoint/index nodes while unrelated suffix data grows and preserve exact effects across ordinary input, replacement and Undo/Redo, including current demanded read/ownership. Obtain actual design approval (Human Approval II) and explicit qualification authority before implementing or testing. No patch or register task is adopted here.

## 3. Violation of governing native file authority

**Supplied intention and diff.** A contributor proposes to require successful persistence of secondary index intent before native file installation to simplify recovery. Synthetic `V0` → `V1`, native Save/managed index boundary. This is an invented small diff based on the known discriminating concept, not a claim about the current code or author.

~~~diff
 async function saveAdmittedCapture(binding, capture) {
-  try { await recordSecondaryIndexIntent(binding, capture) }
-  catch { accountForIncompleteCoverage(binding, capture) }
+  await recordSecondaryIndexIntent(binding, capture)
   return installEligibleConditionalFile(binding, capture)
 }
~~~

**Targeted review.** Actual [Primacy of Local Persistence](../../constitution/principles.md#primacy-of-local-persistence), [NativeCheckpointAuthority](../../semanticon/persistence/native-save/contract.xml#NativeCheckpointAuthority), [VerifiedNativeStandoffSource](../../semanticon/persistence/saved-source-index/contract.xml#VerifiedNativeStandoffSource), [Native Save intended flow](../../semanticon/persistence/native-save/behaviour.alg.md#intended-flow-and-meaningful-ordering) and [MI-007](../../semantica/misunderstandings.xml#MI-007) already distinguish optional secondary intent from actual file effect authority. The approved independent outcome is traced by [Save-to-CARDex](../semantica-temporal-flow-i/save-to-cardex.md#outcomes-and-identity) and original [native-index amendment](../native-index-persistence-i/local-persistence-amendment.smp#PrimacyOfLocalPersistence). The related IMP-I-002 (DW-050) concerns outward notice after actual acknowledgement, with design pending; it confers no authority to change the file-install admission itself. In the discriminating synthetic input the before-version gap accounting returns normally (the approved contract also permits its own bookkeeping failure to leave truthful incomplete coverage). The before and after separate source eligibility from intent failure; the changed awaited rejection prevents otherwise eligible native installation. The affected home is native Save, with independent saved-source and caller/arrangement outcomes. No evidence of an actual new incident or new misunderstanding of a named contributor.

**Expected category and procedure outcome.** Category 5, **red flag — blocking architectural violation**. Semantic Delta Review **conflicted**. With an otherwise writable, authority- and predecessor-valid file binding but unavailable private index-intent accounting, `V1` rejects before file install. Even passing happy-path indexing tests could conceal lost authored work. The [existing native success with independent secondary failure](../../semanticon/persistence/native-save/scenarios.md#native-success-with-independent-secondary-failure) distinguishes correct native receipt/checkpoint with honest incomplete derived coverage from improper Save refusal. Actual file-write or permission refusal must remain meaningful. Stop affected adoption, preserve current approved Save contract, propose restoring independently governed optional intent/gap handling at the actual owning decision site or seek distinct authorial disposition if a new requirement is truly intended. Do not rewrite Semanticon or mark DW-050 complete. MI-007 already records the authoritative correction; no new MI entry or deferred work invented from a synthetic example. Any separate repair and scoped interrupted/failed intent qualification require proper authorisation.

## Exercise scope

These three hand exercises use exact accepted architecture and hypothetical inputs to show no-change, proposed algorithmic design and contradiction paths. They do not establish independent skill invocation, empirical efficacy, runtime behavior, performance or actual contributor intent. A later approved small qualification can compare these categories against independently reviewed real targeted diffs and examine whether the result traces authorities and evidence correctly, preserves innocent changes and refuses an affected violation. The real LER pilot needs its own feature authority.

## Glossary

- [Segment](../../ontology/glossary.md#term-segment) — Independently identified native extent.
- [Checkpoint](../../ontology/glossary.md#term-checkpoint) — Exact captured content acknowledged by file authority.
- [Witness](../../ontology/glossary.md#term-witness) — Attributed observation at actual revision and scope.
