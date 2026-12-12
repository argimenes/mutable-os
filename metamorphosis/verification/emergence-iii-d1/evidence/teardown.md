# Chrome and host disposition

On executable `380554c5b16ec117dfad8a8c6399b6aed2a9742a`, the Research Cabinet witness emitted its complete JSON. The first run logged the start of graceful Chrome closure, with no terminal Chrome process event before the 75-second supervisor expired. The same source and a fresh disposable clone then emitted byte-identical JSON. Chrome reported a terminal exit code of zero and completed graceful teardown on that retry. The stall's cause remains undetermined. [First result](research-teardown-timeout.json) · [Completed retry](research.json) · [Original preservation](preservation.txt)

A separate offline browser run timed out clicking the first Flint pane's Close tab while the closing peer still covered it. The witness now waits for the peer's actual detachment before contacting the surviving pane. The application and its gestures are unchanged. [Earlier offline trace](offline-first.log) · [Offline result](document.json)

## Glossary

- [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted independent presentation over a shared native Document.
