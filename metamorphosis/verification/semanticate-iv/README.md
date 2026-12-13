# Semanticate IV qualification

`SEMANTICATE-IV-001` grants requirements and qualification approval in the submitted commission. The demonstration uses three assessments and one record of the approved plan. Source inspection was pinned to `48e19840de43982fbd3f3491e6271afdd5c553b2`. [Protocol](../../semanticate/README.md) · [Reciprocal response](review.smp)

| Assessment | Disposition and basis |
| --- | --- |
| Preserve a Graph Claim when its last Ink citation is removed | `already-satisfied`. Native removal changes the Document's Property and segments. The prior stock witness found the same Claim after removal and Save. [Native removal](https://github.com/argimenes/mutable-os/blob/48e19840de43982fbd3f3491e6271afdd5c553b2/metamorphosis/chrysalis-i/core/standoff.ts#L625) · [Stock witness](../semantic-realignment-i/stock-browser.json) |
| Carry the approved qualification plan in the exchange | `change-needed`. The commission requests the feature. The response records the human approval and the plan's methods, scope, deliverables and exclusions. [Response](review.smp) |
| Determine whether an earlier close-after-Save timeout indicates a defect | `investigate`. A later run closed both presentations after Save acknowledgement and reopened the saved text. The original cause is still open. Investigation requires separate approval. [Adverse run](../semantic-realignment-i/completion/close-original-adverse.log) · [Later witness](../semantic-realignment-i/final-qualification/close.json) |

## Validation

`xmllint` parsing and focused XPath checks passed for the three dispositions, cited approval and scope fields. The evidence and binding IDs resolved in the existing registers. `generate_pilot.py --check` and `validate_pilot.py` passed with 2,310 references checked. The behavioural observations were reused from prior qualification.

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — observations gathered within an approved extent to judge a stated obligation.
