# Deferred findings and decision boundaries

The feature freeze permits internal reform while preserving behaviour and public contracts. The six standing findings retain their original IDs. This table identifies which evidence was obtained again during design assurance. [Original reproductions](../human-legibility/deferred.md) · [Previous supplementary review](../human-legibility-ii/deferred.md)

| ID | Evidence, consequence and decision still needed |
|---|---|
| DF01 · structural publication lifetime | Independently reproduced on control and candidate. After an assembly creates a text Block and truncates another, the latter still exposes its delta and accepts a late detail request. Direct editor dispatch clears its publication state in a different finally block. A separately authorised correction should specify the last legal observer and test exceptions and reentrant calls before moving cleanup. [Core probe](core-review.md) |
| DF02 · inactive editor on owner disposal | Independently reproduced on control and candidate. Undo the creation of a text Block, then dispose the runtime. The inactive editor receives zero close callbacks. A retained Cell projection can throw on access. Closing every previously bound editor would change lifecycle and retention costs. Resolve who owns final retirement after history eviction and how to notify exactly once. [Core probe](core-review.md) |
| DF03 · interrupted save acknowledgement | The earlier simulated transport completed replacement before response parsing failed. A read-back against the captured bytes, token and potentially competing writer needs a separate storage decision. The current suite tests ordinary races, crash stages and cold restart. The truncated HTTP-success scenario has historical simulation evidence. |
| DF04 · Folio thread endpoint identity | Coincident-range measurement now has a mounted browser oracle. The separate choice of semantic occurrence identity for connector endpoints under restyling remains open. Replacing the existing fill/key conventions would change which endpoints connect. [Outer review](outer-review.md) |
| DF05 · tuning provenance | The unit, consumer and workload for bounded pages, leaf packing and variadic directory replacement are documented. The present runs exercise them. Choosing an optimum requires a controlled sweep of sizes and distributions. The inherited limits are retained. |
| DF06 · browser startup intermittency | A candidate Flint run timed out waiting for the compact editing surface before it collected samples. The completed runs and setup details are in the regression report. A product-level attribution would require tracing the failed launch itself. [Regression record](regression.md) |

## Findings from this review

| ID | Current evidence and boundary for further work |
|---|---|
| DF07 · Atlas reload ordering | Source inspection found that consecutive explicit reloads can resolve in reverse order. The current browser journey checks a single reload. A behavioural change needs a delayed two-response fixture and a decision on which result or error the UI should show. [Shell](../../../atlas-viewer/src/main.jsx) |
| DF08 · multiline source highlighting | SourceReader displays per-line markup. A token spanning a newline can cross that division. Ordinary excerpts passed. A separate visual oracle should exercise a multiline token, source selection and line addressing before changing the representation. [Reader](../../../atlas-viewer/src/Reader.jsx) |
| DF09 · independent Folio mounts | The two current hosts supply one reader per browser document. Supporting multiple readers in one document would require instance-owned host/disposer state and protection against stale concurrent opens. Preserve the existing host contract. [Outer review](outer-review.md#remaining-design-constraints) |
| DF10 · nested interaction cleanup | The laboratory's popup, lookup generation, preview and focus decision share a lifetime. The reviewer retained this closure because withdrawing the provider while a nested result menu is open crosses those responsibilities. A redesign should compare this case against the existing registration and teardown sequence. [Application review](application-review.md#parameter-and-capture-decisions) |

The Folio reconstruction checks cover the pinned PDFs. Building or qualifying a general PDF layout classifier would be new functional scope. [Import evidence](outer-review.md#measured-behaviour)

## Glossary

- [Publication](../../ontology/glossary.md#term-publication) — the observation boundary after an owner installs a change.
- [Save checkpoint](../../ontology/glossary.md#term-checkpoint) — the content identity associated with one manual storage operation.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — a check that counts work as unrelated data or repeated observations grow.
