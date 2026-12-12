# Semantex I laboratory

This worktree builds a separate Mutable Desktop composition rooted at III-B. It registers legacy LER, LER · Semantex and Mention Summary · Semantex through the existing Application SDK. The ordinary production build uses its own entry point. [Review report](report.md) · [Design](design.md)

## Build and run

From this directory, with the repository's root and Chrysalis dependencies installed, use Node 22 and Python 3.

```sh
python3 compiler.py
python3 compiler.py --check
python3 compiler.test.py
../../node_modules/.bin/tsc -p tsconfig.json
node build.mjs
node --experimental-strip-types ../../mutable/server.mjs --cabinet "/path/to/disposable/Cabinet"
```

The lab build uses the Solid Babel transform from the root Vite toolchain and the Chrysalis esbuild installation. It writes the isolated worktree's ignored Desktop assets. Open a Document, then launch **LER · Semantex**. The **LER** launcher keeps the imperative instrument available. **Mention Summary · Semantex** reads the edition summary as a distinct reuse control. Running the stock `npm --prefix ../.. run build:mutable` restores the ordinary Desktop bundle in this worktree.

Run `node --experimental-strip-types browser.mjs evidence-directory` to exercise the production host with disposable storage and capture the comparison. The cross-branch workload runner can select this instrument with `INSTRUMENT_LER_NAME='LER · Semantex'`, `INSTRUMENT_QUALIFIED_GROUPS=1` and `INSTRUMENT_UNRELATED_MENTIONS=64` or `512`. The instrument workbench uses the same browser benchmark, historical specimen extraction and four explicit authoring lookups as the legacy control.

## Language profile

- Root is one `stx:instrument` with a catalogue identity, controller and `InstrumentInstance` ownership. It declares any candidate assertions, explicit role occupations and delegated specialisations, followed by one registered presentation root.
- Registrations declare the allowed parent/child edges, required props and signatures. Unprefixed props use string or exact boolean literals when the catalogue allows them. String literals are escaped in output. Structural elements inherit the parent's child rules.
- `stx:bind-*` accepts one declared path such as `controller.filter` or `row.count`. Components receive the accessor or closure. `stx:each` and `stx:when` read the declared accessor. Iteration requires its registered identity field and a unique lexical alias. Row handles come from the controller and remain stable across ordering and affected-row updates.
- The compiler reports rejected XML and bindings at one-based source line and column. It refuses DTDs, external entities, processing instructions, free text and unknown elements or properties. Imports come from the trusted experiment catalogue. Ordinary TypeScript and Solid compilation check the generated boundary.
- The isolated candidate adds typed references to the existing Semantica inventory in memory. The emitted trace carries candidate scenario leads, source positions and generated line addresses. It changes no canonical assertion, scenario or evidence.

## Glossary

- [Capability](../../../ontology/glossary.md#term-capability) — registered authority or read port borrowed at runtime.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted instrument with its own local state.
