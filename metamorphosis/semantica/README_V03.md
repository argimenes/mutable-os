# Semantica 0.3 · Scenario coverage

An identified scenario describes the conditions, trigger and guarantees of a situation that exercises one or more assertions. Use a stable ID when a materially different authority, identity, lifetime, coherence or persistence case could otherwise inherit another case’s evidence. The original revisions without scenario IDs retain their historical narrative.

For authority cases, name the resource owner, participant and operative grant. Exercise a permitted path and a plausible misuse. For lifetime cases, locate admission, retirement, commitment and acknowledgement. A single witness can bind several scenarios when its observations distinguish each guarantee. Record each binding explicitly under `supports` or `contradicts` in `evidence.xml` and use the revision actually tested. The earlier assertion-level bindings remain available.

## Register ownership

Edit requirements and scenarios in adopted revisions. The adoption manifest identifies current sources. Earlier loose assertion entries remain in the compatibility inventory. Unlisted revisions retain their historical or proposal status through their existing records. Duplicate IDs across adopted sources fail generation, including duplicates with identical prose.

The generator derives the assertion and scenario indexes and discovers code sites in the named repository scopes. It preserves original provenance and fingerprints source after removing annotation lines. Check mode compares bytes without writing them.

```sh
python3 metamorphosis/semantica/generate_pilot.py
python3 metamorphosis/semantica/generate_pilot.py --check
python3 metamorphosis/semantica/validate_pilot.py
python3 metamorphosis/semantica/review_pilot.py BASELINE CANDIDATE
```

## Change review

The review command accepts committed Git revisions. It shows changed site bindings and fingerprints, directly affected assertions, adjacent declared relationships and scenario evidence. Evidence is applicable when its tested ancestor contains equivalent declarations and directly bound source locations and fingerprints. Earlier contradictory results remain visible. A witness minted before scenario registration may be explicitly linked from a later register and still appear historical in the report. Source movement, missing provenance and file-level fingerprint changes warrant review.

The tool inspects versioned and unignored source in the configured pilot scopes for generation. Review uses the committed registers and source bindings. Consider indirect dependencies, external providers, data and toolchain changes during behavioural qualification. Structural validation verifies the representation and bindings. Runtime tests qualify the outcomes.

### SQL sites in 0.3.1

In a scoped `.sql` file, place a single-line `-- <site …/>` or `/* <site …/> */` immediately before a selected statement that ends with a line-terminal semicolon. For embedded SQL, place a `-- <site …/>` on the first content line of a static multiline `.prepare()` template. End the template on its own line. Embedded templates with interpolation require a different locator and are refused by this scanner.

The generated locator records the first executable line and a SHA-256 of that statement. Change review uses that digest for the SQL site and the usual source digest for host-language sites. Existing migration files are checksum-bound and retain their original bytes. Put annotations in new migrations, or in an executable scoped query. Regenerating after a predicate change can restore structural agreement while leaving earlier evidence stale. [Native migration](../../src/knowledge-sqlite/migrations/mutable/0014-reference-reconciliation.sql) · [Embedded query](../../src/knowledge-sqlite/reference-reconciliation.mjs)

[Adoption manifest](register-sources.xml) · [Identification I scenarios](revisions/identification-i.xml) · [Evidence](evidence.xml)

## Glossary

- [Architectural scenario](../ontology/glossary.md#term-architectural-scenario) — identified conditions, trigger and guarantee exercised by a witness.
- [Qualification](../ontology/glossary.md#term-qualification) — scoped evidence supporting review at a defined revision.
