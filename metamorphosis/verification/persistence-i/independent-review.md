# Persistence I independent architectural review

I traced CARDex from its injected writer through the browser transport, the Cabinet ticket, the Entity interpreter and the durable ledger. I ran the SQLite authority test and additional checks against disposable Cabinets. The review exercised the working candidate on the accepted I-C2 baseline `a6ddcc79`.

| Finding | Correction and verification |
|---|---|
| **Capability boundary.** The original transport allowed the request body to replace the operation already checked by the participant adapter. This affected the separation of participant and Cabinet administrator authority. | The participant adapter now projects the fields allowed for each operation. The transport writes the checked operation last. I inspected both call sites. |
| **Store identity at recovery.** Initial identity checks covered writes, while reads and audit delivery could continue using an old open handle after the pathname was replaced. | In an independent SQLite run I replaced the audit file after its transaction committed and before the current receipt could be removed. Delivery refused. Restoring the original file recovered exactly one pending receipt. An equivalent retry reported the original commit. Replacing the current file separately made both exact lookup and search refuse. |
| **Reader contract.** The first search implementation omitted ID, type and deleted selection from the shared Knowledge reader contract. | Through the corrected authority I searched by full ID, type substring and a literal percent character. All returned the intended Entity. The deleted-only page excluded the active record. |

**Green flag.** A browser reader that loses eligibility during ticket acquisition issues exactly one release and zero subsequent writes in my deferred-transport check. On the server, the last eligibility check runs after inserting the receipt inside the synchronous current-store transaction. A thrown retirement at this point rolled back the Entity and allowed the same logical operation to be submitted later. The server publishes after transaction return. The audit-delivery failure boundary remains separate.

I moved a closed Cabinet, reopened it under its original durable identity, and recovered an already-delivered receipt. Opening a simultaneous copy of the same identity was refused. Removing the audit from the closed Cabinet then reopening preserved readable current records and refused a new edit whose prior outcome could not be established. These checks use small synthetic records. Historical inspection and the production browser journey are separate submission witnesses.

**Scope.** SQL search limits the returned page. Literal substring matching and the exact total can still scan matching candidates across a Cabinet. Browser ticket retirement becomes effective at the server when its revocation is admitted. A server-side synchronous commit already in progress has a defined ordering before that revocation. The SDK checks the originating lifetime again after asynchronous acquisition and before sending the write.

## Glossary

- [Cabinet](../../ontology/glossary.md#concept-cabinet) — the local directory owning the current and audit databases.
- [Commit](../../ontology/glossary.md#term-commit) — the SQLite transaction installing the canonical record and durable retry receipt.
