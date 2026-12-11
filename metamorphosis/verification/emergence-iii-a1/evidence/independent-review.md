# Independent design review

The independent reader examined runtime `800854d4` before the follow-up changes. The review focused on the scope of the SDK guarantee and native route ownership. It ran the focused cases and used the production host, ResourceService and adapter with controlled memory storage. No browser or SQLite work ran during the independent review.

| Finding | Owning breakpoint | Recheck at `c195ad7b` |
|---|---|---|
| A stalled Document open rejected after withdrawal, but had already handed off a native client and added a Workspace route. | Re-enter after ResourceService storage I/O and before route ownership commits a reservation. | Pending retirement prevents both effects. An admitted native client still saves independently. |
| A checked factory could be renamed when published. | Compare the factory's SDK registration with the actual declared key. | The checked factory is accepted only under its original key. |
| The exported signal's abort reason carried a provider reference. | Construct the observation signal and detach its reason while the raw governing condition still controls the operation. | The exported observation carries a fresh reason. An opaque diagnostic trap also produces a detached refusal. |
| Callback collections passed raw into the provider. | Convert each member as the caller-supplied native Map or Set crosses the operation boundary. | Retained callbacks stop delivery after withdrawal. Unsupported opaque carriers are refused. |

The reproducible sample selected `service-boot.mts`, index `0x800854d4 % 19 = 4` within the sorted changed desktop, extension and Mutable runtime files. The module's contract predicted that the ApplicationHost could stop coordinating on accepted shutdown while still disposing an eventual starter result. The reader confirmed the cancellation race at the active-set wait and traced late disposition through the host. The normal test and cancellation mutation discriminate that behaviour.

All eleven capability integrity cases and the production Document memory-transport witness passed in the recheck. A later browser run caught an integration mismatch in the existing LER highlight caller. The final runtime change is at that caller. [Browser counterexample](ler-highlight-counterexample.md) · [Final focused results](focused.tap)

## Glossary

- [Admission](../../../ontology/glossary.md#term-admission) — the point at which the owning authority accepts an attempted change.
- [Qualification](../../../ontology/glossary.md#term-qualification) — evidence attached to an identified implementation and behaviour.
