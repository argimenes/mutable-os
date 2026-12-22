# LER I-004 · reproducible stock failure

Approved design 93ea9d541ed3bb01cca0e946cc9dbf77c4de97bf, approval witness 84c7126214ff9f1f4d99fd9ca5d66986d43dac8c. Derived test revision b2c02f1e1058f34f7cee4048b5a3c1fa543967a0 is the stock executable plus three focused test/harness changes only. Native and Graph implementation bytes equal published main 7994457e6cc51f27d51ab1594f0d43cccf9c9010. Node 22.12.0, Chrome 159.0.8154.113 (later same-machine observation). Disposable native and Graph fixtures.

From metamorphosis/chrysalis-i, using the installed Node 22.12.0:

~~~sh
node --experimental-strip-types --test --test-name-pattern='bounded header traversal|canonical rank partition' test/character-standoff.test.mjs test/scry-recovery.test.mjs
node mutable/build.mjs
SCRY_EXECUTABLE=b2c02f1e1058f34f7cee4048b5a3c1fa543967a0 node --experimental-strip-types qualification/scry-recovery-ii/browser.mjs linked
~~~

Focused TAP reported two failures (zero passes). Native fixture had 260 actual headers and reached the approved new API assertion; TypeError: semantics.openHeaderTraversal is not a function. Canonical rank test returned undefined ranks where two exact stored sort keys were required. Actual browser opened a disposable source, selected and explicitly linked wording through stock Name search to Leonardo (notice Passage linked to Leonardo), verified the saved file still unchanged, freshly invoked from another source and selected Opened Document. Stock field list lacked linked-text. AssertionError: Linked Text field is missing after a successful actual Name Link. This establishes the actual missing feature and native/Graph API boundary rather than an unavailable fixture. The subsequently amended test witness extends coverage and fixes fixture selection details. An initial shell invocation resolved Node 16, which lacked strip-types; using the installed Node 22 executable resolved the environment issue prior to these observed failures.

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — actual revision-specific failure of the requested capability.
