# Transclusion II · Saved bindings and unloaded Originators

The Human Architect's recorded approval consolidated Transclusion I and authorised this headless saved-data slice and its three witnesses. The reviewed Transclusion I executable was `5b8f57b1b70a872cf5057f7871eb3ae9d031d48a` and its evidence was `f49df9d47254a5e17bcb2dd8e18570dc36205e06`. Merge `dd0e4d229ad42ddd2e48f9b953bd8f0de69a5ce1` preserved that tree. Accepted `main` and annotated milestone `transclusion-i` identify `79f61a4bcdea1989b6be5e27e9dc67d37a2a14df`. Transclusion II was tested at `134727955cec5ab39d85c350852ca00c6b7fc4c3` and is submitted for independent acceptance on `review/transclusion-ii-saved-discovery`. [Acceptance and consolidation](../transclusion-i/acceptance.md) · [Commission](commission.smp) · [Semanticate review](review.smp)

## What is available

- **Reconstitution.** Native Save and reopen already conserve the receiving binding, placement and exact source address when the Originator is missing. Its file carries receiving-owned data. The connection and access policy live in the Gateway and rely on current leases and a current source offer. The candidate changes neither the native wire format nor its restoration path. [Native decoder](../../chrysalis-i/application/document.mts) · [Resident Gateway](../../chrysalis-i/application/transclusion.mts)
- **Saved discovery.** The Cabinet host explicitly reconstructs an inventory from checked native `.ink` and `.json` Documents on the installed schema 1 and 2 paths. It indexes typed root-level `mutable/block-binding@1` placements in the native content role. Lookup preserves Cabinet, receiver owner, local binding ID, placement and the actual qualified source address, including an optional hint. The same hint can point elsewhere without changing the lookup. Normal native Save, Save As and completed Adoption replace contributions for the path installed. The next activation can reconstruct equivalent coverage from disk. [Projection](../../chrysalis-i/host/saved-transclusions.mts) · [Stock host](../../chrysalis-i/mutable/cabinet-service.mjs)
- **Saved reading.** A verified built-in `core/text@1` Originator can supply its descriptor or a detached Text and Standoff read while unloaded. The host prepares the existing saved Block edition for the exact file on demand, then checks the same binding and digest around row retrieval. The saved result can remain current while a resident writer has unsaved edits. The saved reader resolves no live source or receiving lease and carries no authoring authority. [Saved edition service](../../chrysalis-i/host/saved-editions.mts) · [Saved Block SDK](../../chrysalis-i/application/block-index.mts)

## Headless Cabinet transport

Given the host's `transport` and an active Cabinet with a `blockBindingScope`:

```ts
const scope = cabinet.blockBindingScope;
if (!scope) throw Error('The active Cabinet has no Block binding scope');
const request = { root: cabinet.id, scope };
const source = { scope, owner: 'source-owner', block: 'text' };

const coverage = await transport.call('rebuild-transclusion-index', request);
const inbound = await transport.call('saved-transclusions', {
  ...request, query: { kind: 'inbound', source },
});
const outgoing = await transport.call('saved-transclusions', {
  ...request, query: { kind: 'outgoing', owner: 'receiver-owner' },
});
const unresolved = await transport.call('saved-transclusions', {
  ...request, query: { kind: 'unresolved' },
});
const saved = await transport.call('saved-originator', {
  ...request, source, annotated: true,
});
```

An activation starts with unavailable discovery coverage. Native installations can establish partial coverage. A rebuild reports whether its observed inventory is complete or partial, including unverified locations, an exhausted entry budget or an overlapping publication. The default budget classifies up to 4,096 entries. An explicit rebuild can supply a larger `maxEntries`. Rebuild walks direct Cabinet folders and leaves nested Cabinets and the private system directory outside its scope. Unsupported native images or unverifiable paths keep coverage partial. Rebuild is a sequence of verified observations. A same-activation installation updates it locally. Unseen external edits or new files require another rebuild.

For each addressed query, inspect `subject` even if `matches` is empty. Each match separately reports its receiving generation and Originator resolution. Competing observed files bearing one owner are ambiguous. A changed known file is stale or unavailable, and stale matches retain only their observed relationship and token. Missing is an absent local Block in a verified known source. Unobserved means the owner has no observed candidate. A foreign scope or unsupported Block returns its own status. A current `saved-originator` response carries detached data and a verified token. Treat a complete empty result as absence in the observed inventory. [Transport contract](../../chrysalis-i/mutable/resource-contracts.mts)

## Qualification and cost

| Witness | Observation |
| --- | --- |
| Reference reconstitution | Stock Save and reopen preserved the binding's identity, role, placement and exact address after the source file was removed. The receiver stored no source Text or Standoff. After the saved source returned, the exact read succeeded and the retired offer still failed. A subsequent dirty resident edit left the saved Text unchanged. |
| Cabinet discovery | Four previously uninstantiated native files included legacy and canonical roots, two same-local-ID owners and multiple placements. A one-entry rebuild reported partial coverage. Full rebuild and inbound/outgoing discovery prepared zero saved Block editions. Three exact reads each prepared the addressed source edition once in its activation, including reading it again after reactivation. Annotated Text retained its saved Standoff. |
| Edition coherence | A stock conditional Save moved the inverse result from one source to another. A direct external receiver change downgraded the old relationship to stale. Explicit rebuild superseded it and exposed competing saved source owners as ambiguous, including when an inbound result had no receiving matches. |

The accepted baseline passed the existing reference-only binding and unlink check. Each new witness reached a missing Cabinet discovery operation. The first witness had already asserted native restoration and placement in the source's absence. The candidate passed all three witnesses and eleven nearest regression tests, including native Save As, verified retry and supersession, resident writer authority, and both bounded input checks. TypeScript, the stock Mutable bundle and Semantica checks passed on Node 22.12.0. An extra run of the Realignment suite surfaced a separate CARDex late-Claim notice fixture failure at `clickLabel`. The same failure reproduced on the exact accepted baseline and candidate in isolated runs, outside the saved Transclusion paths. [Baseline TAP](baseline.tap) · [Candidate TAP](candidate.tap) · [CARDex fixture](../../chrysalis-i/test/semantic-realignment.test.mjs#L315)

A rebuild reads each visited native candidate as a whole file and retains only address, placement and identity metadata. It does not build Text pages or create an Application, Document runtime or Cells. An inbound or outgoing lookup verifies relevant known paths and reuses each path check within the request. An explicit unresolved query considers known receiving relationships and their sources. A warm exact read with one observed file uses a whole-file token check for discovery and the two existing checks around saved row retrieval. A cold read also verifies and indexes the addressed file through the existing builder. Native publication adds one verified read and metadata update for the installed file. These are source-level costs. The disposable Cabinet established the count of edition builds, with no representative real-Cabinet latency measurement. [Design and semantic delta](design.md) · [File hashing](../../chrysalis-i/host/folder.mjs)

The legibility review traced the ownership of the three mutable boundaries: the native file adapter acknowledges the write, the activation projects its verified receiving relations, and the saved edition service verifies a pinned file and token before returning data. A source mutation continues through the existing live Gateway. The verified installation guard is local to the stock Save path. Neither typing nor an ordinary exact query starts Cabinet traversal.

## Deferred decisions

DW-023 is proposed for partial disposition after independent acceptance. Reference-only restoration, unloaded reading and Cabinet-wide inverse and outgoing reconstruction are witnessed. A durable derived index across closed activations remains an option when measured need warrants a separate decision. DW-024 retains the whole-file verification cost investigation. DW-027 records missing mounted Echo integration. DW-028 records the limited resident Text replacement and local Standoff creation repertoire. DW-020 through DW-022, DW-025 and DW-026 retain their existing dispositions. Unowned and unloaded source authoring, Graph-bound sources, broader source typologies and expanded qualification require a separate approved commission. [Deferred Work Register](../../semantica/deferred.md)

## Reproduction

```sh
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='^(stock native reconstitution|explicit Cabinet reconstruction|stock publication removes|legacy native roots|native Save As|verified stock saves|headless same-Document Echoes|resident cross-Document Echo edits|source policy can refuse|a native Block binding persists|a final writer discard|detach preserves|ordinary input visits|typing and header publication)' \
  metamorphosis/chrysalis-i/test/{saved-transclusion,identity-realignment,transclusion,semantic-realignment,semantic-realignment-completion,i4,semantic-authority}.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i run build:mutable
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Glossary

- [Cabinet](../../ontology/glossary.md#concept-cabinet) — Verified local directory and marker defining the shared saved address scope.
- [Echo](../../ontology/glossary.md#term-echo) — Live dependent access to the authored Originator.
- [Originator](../../ontology/glossary.md#term-originator) — The independently authored Block addressed by the receiver.
- [Storage token](../../ontology/glossary.md#term-token) — The hash identifying the exact saved file bytes.
