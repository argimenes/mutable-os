# Identity Realignment II · Candidate for independent review

Identity Realignment I was accepted at `f3026eb3b91f7b994b12f8d05476e8f337d0f0a6` on `main`, annotated `identity-realignment-i`. Its merge `5635f2f23715056c06cde610e676c7ad77626e79` preserves the reviewed discovery tree at `a4707829889b6d270c3ff7e72e9358f28f550cab`. The Human Architect's “Approved. Let's do it.” records decisions A–D and the three-witness construction scope. This candidate is submitted on `review/identity-realignment-ii`. The executable and fixtures were tested at `077486c0c412e417ac46dcc45d6593a23589c37a`. The branch head adds this report, evidence and the reciprocal Semanticate exchange. [Discovery acceptance](../identity-realignment-i/acceptance.md) · [Commission](commission.smp) · [Reciprocal review](review.smp)

## Canonical compatibility

An existing file such as `{"owner":"A","root":"doc",…}` has canonical identity A and native root `{owner:"A",id:"doc"}`. Open and ordinary Save retain both fields. In a new Document, `owner` and `root` both contain the new canonical GUID. The content edge starts from that actual root and targets `{owner:newGuid,id:"text"}`. Loom and native fresh creation share this seed. Earlier fixtures and the topology lab now consume the actual root they receive. Existing native profile versions and owned, independent and adoption address rules carry through unchanged. [Native seed](../../chrysalis-i/application/profile.mts#L188) · [Domain rule](../../ontology/domain-foundations.md#owner-qualified-identity--15-december-2026)

## Native Save As

The existing Flint context-menu action uses its filename dialog and the invoking Document's delivered lease. The lease checks Save authority and captures one coherent revision, including dirty edits. The Cabinet checks the acknowledged source token and the known source binding, validates the derivative through native admission, and installs it exclusively using the existing conditional file adapter. An occupied destination refuses. The source stays open and dirty. Flint can open the derivative as a new tab in the invoking Window. Normal acquisition gives it an independent writer and binding. If the Window's selection changes while publishing, the operation reports the saved copy without pulling selection back. [Flint command](../../chrysalis-i/mutable/providers/flint-files.mts#L77) · [Lease capture](../../chrysalis-i/application/lease.mts#L608) · [Conditional host route](../../chrysalis-i/mutable/cabinet-service.mjs#L415)

The Foundation Document provider validates the optional root data value. The Cabinet host derives the scope from the same verified root-and-marker binding used by native Block bindings. The actual shape is:

```ts
{
  derivedFrom: {
    type: 'mutable/document-reference@1',
    cabinet: cabinet.blockBindingScope,
    document: sourceFile.owner
  }
}
```

The referenced source needs no live writer for provenance to remain meaningful. For a derivative with canonical GUID C, the old root A/doc becomes C/C, the A/text constituent becomes C/text, and the owned content edge receives both updated addresses. Role, order and local relationship and Standoff IDs are carried in the new owner scope. Local Standoff anchors preserve authored coordinates and state. Root title, recognised properties, known-provider opaque values and typed Entity data are carried. The witness retains a deliberate external Block binding to A/text even though it points to the original Document. Rebinding by owner-string match alone would break that case. [Provider validation](../../chrysalis-i/extensions/document-origin.ts) · [Reference translation and admission](../../chrysalis-i/host/document-derivation.mjs)

Save As supports saved native sources with dirty edits, within the active Cabinet. Supported local assets must still resolve to the same verified direct Cabinet file at the destination. Moving a relative asset to a different base directory, unsupported providers or payloads in dependency inspection, and unsupported external Document relation rows cause refusal. HTTP(S) media remains a remote reference. External or unbound working copies continue to use their existing Adoption path. [Dependency inspection](../../chrysalis-i/media/asset-references.mjs) · [Relative asset check](../../chrysalis-i/host/document-derivation.mjs#L49)

## Saved coverage

Stock native Save and Save As verify the installed file token before admitting a complete native saved Block edition. One active Cabinet owns the locator, which associates the qualified owner with observed native bindings and the acknowledged token. Each row uses the existing saved SDK's owner-qualified address format. The host checks the binding again before replacing the published edition and rechecks around an exact read. An older build cannot replace a later verified edition. Known competing bindings withhold current data. The locator does not enumerate Cabinet contents to look for unobserved copies. [Edition publisher and reader](../../chrysalis-i/host/saved-editions.mts) · [Stock publication](../../chrysalis-i/mutable/cabinet-service.mjs#L435) · [Saved Block SDK](../../chrysalis-i/application/block-index.mts#L91)

The stock transport's `saved-block` operation accepts a Cabinet activation and `ref: { owner, id }`, with an `annotated` option for existing annotated reads. No Document runtime is opened for these lookups. Coverage reports `current`, `stale` or `unavailable`; stale rows may be retained privately but are withheld from current reads. A Save As receipt contains the new filename, owner, token and durability independently of edition coverage. Flint reports when the copy is saved and its search coverage is not current. The scoped `retry-saved-edition` operation takes the exact filename, owner and verified token, re-admits the saved image and rebuilds without a file rewrite. Native checkpoint and storage failure rules still govern ordinary Save. [Stock transport contract](../../chrysalis-i/mutable/resource-contracts.mts) · [Retry and conditional publication](../../chrysalis-i/mutable/cabinet-service.mjs#L401)

The edition store lives in memory until Cabinet activation release. After restart or reactivation, an edition can be rebuilt on explicit retry or the next Save. Publication is awaited on the explicit file operation so the result can report coverage. Cost follows the saved image, an edition's retained rows and verification of known filenames for that owner. An exact descriptor uses the existing keyed reader, while the host reads and hashes the known file to verify freshness. This tradeoff avoids a separate durable catalogue and leaves cross-edition text search and inverse indexing outside the candidate. Rollback can withdraw the activation's editions and rebuild from native files. No Knowledge or retained SQL storage participates. [Design](design.md) · [Scope](commission.smp#ScopeAndFutureWork)

## Qualification and disposition

| Witness | Baseline | Candidate |
|---|---|---|
| Legacy and canonical roots | Two legacy native saves passed. A fresh Loom Document still used local `doc`. | The legacy root pairs survived Save and reopen. Fresh Loom used its canonical GUID at both positions. |
| Independent derivation | The Flint file-command provider had no Save As operation. | The real file command called the stock resource and Cabinet paths. It saved the dirty revision, retained constituent IDs, qualified the owned edge, preserved typed Entity and original Block binding references, retained valid relative media, opened an independent writer and safely refused an occupied filename. |
| Saved edition publication | The stock dispatcher did not recognise the exact saved Block read. | Both owners with local `text` resolved by exact address. An index failure after successful file Save withheld stale rows. Token-verified retry recovered. A delayed superseded build failed to publish as current. |

Three new witnesses and 19 selected existing checks passed on Node 22.12.0. TypeScript, the stock Mutable bundle and Semantica validation passed. The existing jsdom placement fixture reported its CSS `@scope` parser diagnostic and passed its assertions. The baseline TAP normalises scratch paths and whitespace. [Baseline TAP](baseline.tap) · [Candidate TAP](candidate.tap)

Human legibility review traced the writer revision/lease check, source and destination checks before exclusive installation, and the final file token check before edition publication. The scope of the expensive work is explicit in those owners. Existing ordinary-input qualification still shows no discovery, snapshot, topology or unrelated binding work on typing. Stock command qualification used a disposable Cabinet and the actual headless Flint file-command provider. The browser menu wiring was checked in source and built. Qualification was headless and used disposable data. The user’s actual Cabinet was outside the fixture scope. [Fixture](../../chrysalis-i/test/identity-realignment.test.mjs) · [Menu wiring](../../chrysalis-i/mutable/providers/flint-context-menu.mts#L173)

DW-015 remains open pending independent acceptance of this supported native Save As slice. DW-021 and DW-022 remain deferred. The candidate reports no constitutional blocker in its exercised scope. Resident Transclusion I retains its separate commissioning gate. [Deferred Work Register](../../semantica/deferred.md)

## Reproduction

```sh
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='^(legacy native roots|native Save As|verified stock saves|Loom |adoption admits|non-text Document|saved Block and fragment|general saved index|manual Document capture|a wrapped placement|source defaults retain|asset publication|recursively nested Lists|split and list exit|compound refusal|generated membership IDs|ordinary input visits|save records the current target|uncertain read-back retains|intact replacement|DocumentGateway.NarrowNegotiationRetirement)' \
  metamorphosis/chrysalis-i/test/{identity-realignment,loom,independent-block,application-authority,block-property-persistence,block-property-presentation,cascade-editions,emergence-media,i3,i4,standoff-persistence,mutable-replacement}.test.mjs \
  metamorphosis/chrysalis-i/qualification/emergence-iii-b/document.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i run build:mutable
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Glossary

- [Owner-qualified identity](../../ontology/glossary.md#concept-owner-qualified-identity) — The logical owner and local Block ID together.
- [Derivation](../../ontology/glossary.md#term-derivation) — A separate new individual with explicit source provenance.
- [Cabinet](../../ontology/glossary.md#concept-cabinet) — A verified local directory with a `.mutable` system marker.
- [Binding](../../ontology/glossary.md#term-binding) — A checked filename and its last verified generation.
- [Standoff](../../ontology/glossary.md#term-standoff) — Authored properties with extents anchored in target content.
