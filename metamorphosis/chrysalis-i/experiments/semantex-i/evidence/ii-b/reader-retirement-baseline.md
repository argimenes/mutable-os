# II-A Graph retirement counterexample

The II-A executable is `2144f6e38b5cc608702202a040f7507f98b58a01`. The test-only laboratory hook withdraws the host acquisition that supplied Exact Entity's actual Graph reader. The Exact Entity window and the independently acquired LER Graph role stay alive. The hook makes no changes to the old read adapter.

Run `SEMANTEX_PRIMITIVES=1 SEMANTEX_READER_RETIREMENT=1 node --experimental-strip-types browser.mjs <output-dir>` after `node build.mjs`. Node 22.12.0 returned the following before any runtime fix.

```text
{"readerWithdrawn":true,"statusesAtWithdrawal":["","Cabinet Knowledge is available","Current Entity · Florence","Current Entity · Siena","Cabinet open · cabinet"]}
AssertionError [ERR_ASSERTION]: retired Graph result remains current
true !== false
```

The assertion reads the visible status in the same browser task as retirement. Exact Entity still displays Siena as current. Florence is published by its independently borrowed peer.

## Glossary

- [Capability](../../../../../ontology/glossary.md#term-capability) is the host-admitted Graph reader borrow.
- [Scenario](../../../../../ontology/glossary.md#term-architectural-scenario) specifies the observable retirement and preservation control.
