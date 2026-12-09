# Independent qualification of manual Save

Two edits to the same stored generation produced **two successful Save acknowledgements** with the accepted I-A folder adapter. Only the second edit remained on disk. With the corrected adapter, one Save succeeded, its bytes matched the installed Document, and the other client received a conflict with its edited text still in memory.

## Controls and observations

Each client opened the same native file through an independent folder adapter and resolver. One opened the Cabinet directory through a filesystem alias. Both edited the same original text before either invoked manual Save. The concurrent Save controls used ordinary SDK calls. The stored file was parsed independently after both calls finished. The caller labelled A or B can win according to scheduling.

| Run | A | B | Text read independently from disk |
| --- | --- | --- | --- |
| Accepted I-A, same process | Acknowledged | Conflict | `AOriginal` |
| Accepted I-A, separate processes | Acknowledged | Acknowledged | `BOriginal` |
| Corrected, same process | Acknowledged | Conflict | `AOriginal` |
| Corrected, separate processes | Acknowledged | Conflict | `AOriginal` |

The earlier control also produced a conflict on a different run of the accepted adapter. The issue depends on scheduling. The recorded cross-process run distinguishes the actual lost edit from a harmless conflict. Accepted results refer to the filesystem modules retrieved from `43c35271fe0301bef529bcae90a53dfd191e2d5c`. Both versions ran with equivalent SDK clients. [Accepted results](independent-storage-accepted.json) · [Corrected results](independent-storage-current.json)

Two additional controls distinguish contention from a stale token and process death from a normal release.

- **Pending Save and process death.** The folder's acknowledgement test hook suspended the first process after it installed `AOriginal`. A second process read these new bytes, used their current token and tried to Save `BAOriginal`. The live reservation produced a conflict. The first process terminated with `SIGTERM` before returning an acknowledgement. The surviving client retried the same dirty revision successfully. Read-back confirmed `BAOriginal`.
- **Last lease closing.** The final occurrence closed while its accepted Save awaited acknowledgement. Its editor immediately rejected further reads. Resuming the write produced a successful acknowledgement. A new independent occurrence reopened the saved text and committed its own edit, yielding `BAOriginal`.

At the caller, `reserveFileReplacement(target)` predicts exclusive access to the installation step. The return value owns its release. The useful refusal breakpoint is the reservation acquisition in `host/folder.mjs`, before the adapter reads the expected generation. Closing the lease releases its client pin while the accepted Save retains a separate pin. The replacement's `finally` releases the reservation on ordinary completion or failure. In the process-death control the operating system released the bound listener.

The test counts every filesystem adapter read and replacement. The ordinary edit's cumulative count stayed constant in each corrected case. The existing I2 suite also passed all 15 tests with zero skips, including failures during flush, conflict detection, uncertain read-back, process death and final-client disposal. [I2 TAP](independent-storage-i2.tap)

## Reproduction

Run from the repository root with the Chrysalis dependencies installed. A Git checkout containing the accepted revision is needed only for the historical control. This run used Node v22.12.0 on Darwin 27.2.0 arm64.

```sh
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/emergence-ib/independent-storage.mjs --baseline
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/emergence-ib/independent-storage.mjs
node --experimental-strip-types --test metamorphosis/chrysalis-i/test/i2.test.mjs
```

The current-mode program asserts the winning bytes, acknowledgement count, conflict count, release and shutdown outcomes. The baseline program prints the observed outcomes because the historical race depends on ordinary scheduling. The private temporary directory and its alias are removed when the controlling process exits normally. [Executable control](../../../chrysalis-i/qualification/emergence-ib/independent-storage.mjs)

## Limits

The reservation coordinates participating writers in the same host network namespace. An unrelated application may still change a file after the token check. A digest describes current content, so an edit that restores the exact old bytes has the old token again. The finite local port space can produce conservative conflicts for independent filenames, and a preoccupied port can prevent a Save. These checks used a local macOS filesystem. Network shares, other operating systems, physical power loss and cross-machine coordination were outside this execution.

## Glossary

- [Storage token](../../../ontology/glossary.md#term-token) identifies a byte generation by its digest at the time of a read or acknowledged manual Save.
- [Installation](../../../ontology/glossary.md#term-installation) is the filesystem operation that exposes replacement bytes at the bound filename.
- [Acknowledgement](../../../ontology/glossary.md#term-acknowledgement) is a Save receipt returned after the storage provider has completed its persistence obligations.
- [Lease](../../../ontology/glossary.md#term-lease) grants one client access to a resident Document for the lifetime of that client.
