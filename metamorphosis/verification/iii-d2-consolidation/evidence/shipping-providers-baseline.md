# Shipping composition baseline

The observed source matches runtime `2e46e714efe2440da23562e10cbc0306860e60fd` for this browser build. Build `mutable/build.mjs` under Node 22.12 and check the shipping `dist/mutable/app.js` for the two registered demonstration identities. Before relocation, the absence check failed.

```text
AssertionError: Demonstration-only agent providers in normal browser bundle
actual: [ 'mutable/scholarly-emphasis@1', 'mutable/structural-emphasis@1' ]
expected: []
```

## Glossary

- [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal) is an offered native effect awaiting explicit review.
