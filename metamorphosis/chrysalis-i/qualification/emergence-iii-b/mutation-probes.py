"""Run III-B boundary probes in isolated candidate archives.

Glossary. [Qualification](../../../ontology/glossary.md#term-qualification)
attaches a reproducible witness to a scoped architectural guarantee.
"""
import argparse
import json
from pathlib import Path
import runpy
import subprocess


HERE = Path(__file__).resolve().parent
RUNNER = runpy.run_path(str(HERE.parent / "emergence-iii-a/mutation-probes.py"))
PACKAGE = RUNNER["PACKAGE"]
REPO = RUNNER["REPO"]
Probe = RUNNER["Probe"]
# The Graph qualification imports the real ledger and its shared validators
# even when the selected mutation witness only exercises in-flight delivery.
LEDGER_SOURCES = (
    "src/knowledge-sqlite",
    "src/features/cardex/validation.mjs",
    "src/features/pipelines/identity-contract.mjs",
    "src/history/preplan-spike/authored-values.mjs",
    "src/feature-api/entity-enrichment-validation.mjs",
    "src/interchange/inline-values.mjs",
)
QUALIFICATION = Path("qualification")
WITNESSES = QUALIFICATION / "emergence-iii-b"
CONTROLS = (
    (WITNESSES / "document.test.mjs", Probe(
        "Allow the native resolver to construct a lease after negotiation retirement",
        "mutable/resources.mts", "resolver.open(key, { signal: claim.pending })",
        "resolver.open(key)", "DocumentGateway.NarrowNegotiationRetirement",
    )),
    (WITNESSES / "document.test.mjs", Probe(
        "Install Adoption after its request retires", "host/folder.mjs",
        "          admitInstallation?.();\n", "", "DocumentGateway.AdoptionRetirementAcrossCommit before",
    )),
    (WITNESSES / "adoption-http.test.mjs", Probe(
        "Ignore the retired Adoption response at the real HTTP boundary", "mutable/server.mjs",
        "if (body.op === 'adopt' && res.destroyed)", "if (false && body.op === 'adopt' && res.destroyed)",
        "DocumentGateway.AdoptionRetirementAcrossCommit observes real HTTP cancellation before install",
    )),
    (WITNESSES / "graph.test.mjs", Probe(
        "Remove a settled Graph worker before detached delivery", "mutable/shared-knowledge-reads.mjs",
        "        return retrieve(controller.signal);\n      });",
        "        return retrieve(controller.signal);\n      }).finally(() => pending.delete(key));",
        "Graph.CacheFillAfterMutation can invalidate work until detached delivery",
    )),
    (WITNESSES / "graph.test.mjs", Probe(
        "Deliver an outdated search page outside the observed-commit gate", "mutable/graph-gateway.mjs",
        "          async search(family, query, request) {\n            const page = structuredClone(query);",
        "          async search(family, query, request) {\n            if (family === 'entities') return reader.search(family, query, request);\n            const page = structuredClone(query);",
        "Graph.CacheFillAfterMutation supersedes direct search after an observed SQLite commit",
    )),
    (QUALIFICATION / "resident-services/gateways.test.mjs", Probe(
        "Let independently admitted Graph roles share unqualified physical work", "mutable/graph-gateway.mjs",
        "JSON.stringify([activation.root, interval, role, method, family, keyArgs])",
        "JSON.stringify([activation.root, interval, method, family, keyArgs])",
        "commits invalidate matching work and reactivation never joins an older scope",
    )),
    (WITNESSES / "mentions.test.mjs", Probe(
        "Register a demand retired by existing observers", "extensions/edition-mentions.mjs",
        "      demand.throwIfAborted();\n      const observer", "      const observer",
        "MentionProjection.RetireAndReacquireDemand refuses retirement during Cabinet establishment",
    )),
)


def main():
    """Qualify each probe in a disposable archive and emit named control results."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", help="Committed Git revision to qualify")
    args = parser.parse_args()
    revision = subprocess.check_output(
        ["git", "rev-parse", "--verify", args.candidate + "^{commit}"], cwd=REPO, text=True
    ).strip()
    archive = subprocess.check_output(
        ["git", "archive", revision, str(PACKAGE), *LEDGER_SOURCES], cwd=REPO
    )
    results = [
        RUNNER["qualify_probe"](archive, probe, PACKAGE / witness, (PACKAGE, Path(".")))
        for witness, probe in CONTROLS
    ]
    print(json.dumps({"candidate": revision, "probes": results}, indent=2))


if __name__ == "__main__":
    main()
