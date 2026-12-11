"""Exercise the III-A witnesses against isolated, deliberately broken candidates.

Each case starts with the exact archived source, changes one locus and requires
its named test to fail. The repository and its Research Cabinet stay outside
the temporary directory.

Glossary. [Qualification](../../../ontology/glossary.md#term-qualification)
means observing a named obligation on a specific candidate.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess
import tempfile
from dataclasses import dataclass


REPO = Path(__file__).resolve().parents[4]
PACKAGE = Path("metamorphosis/chrysalis-i")
WITNESS = PACKAGE / "qualification/emergence-iii-a/residency.test.mjs"


@dataclass(frozen=True)
class Probe:
    """One broken source decision and the test that must distinguish it."""

    # The baseline behaviour being deliberately violated.
    decision: str
    # Source path relative to the Chrysalis package.
    file: str
    # Unique original span and its deliberately incorrect replacement.
    before: str
    after: str
    # Exact Node test name, with an unmodified control.
    witness: str


PROBES = [
    Probe("Advertise a starting provider as ready", "desktop/host.mts",
          "if (row.service?.factories?.has(capability) && !row.service.signal.aborted) return row;",
          "if (row.service && !row.service.signal.aborted) return row;",
          "Service.ReadinessBeforeAcquisition"),
    Probe("Turn an optional dependency into an admission prerequisite", "desktop/host.mts",
          "for (const required of definition.resident.requires ?? []) {",
          "for (const required of [...(definition.resident.requires ?? []), ...(definition.resident.optional ?? [])]) {",
          "Service.OptionalDependencyAbsence"),
    Probe("Retire all Services when closing a consumer", "desktop/host.mts",
          "const rows = dependentClosure([row]);",
          "const rows = dependentClosure([row, ...[...serviceGenerations.values()].flatMap(generations => [...generations])]);",
          "Service.IndependentConsumerRetirement"),
    Probe("Deliver a delayed result without checking its borrow", "desktop/capabilities.mts",
          """        (result) => {
          requireLiveBorrow(signal);
          return deliver(result, convert);
        },""",
          """        (result) => convert(result),""",
          "Service.ReplacedActivationLateDelivery"),
    Probe("Ignore independent authority-grant retirement", "desktop/capabilities.mts",
          "signal: AbortSignal.any([borrow.signal, grant]),",
          "signal: borrow.signal,",
          "Service.AcquisitionGrantWithdrawal"),
    Probe("Pin dependency Application life instead of Service eligibility", "desktop/host.mts",
          "dependencies.values()].map(provider => provider.service!.signal)",
          "dependencies.values()].map(provider => provider.life.signal)",
          "Service.RequiredDependencyRetirement"),
    Probe("Drop a required authority grant from the dependent generation", "desktop/host.mts",
          "service.signal = AbortSignal.any([service.signal, ...requiredGrants]);",
          "service.signal = AbortSignal.any([service.signal]);",
          "withdrawing a composed required grant blocks dependent exports while the provider stays ready"),

    Probe("Publish a dependent whose required grant has not been enrolled", "desktop/host.mts",
          "if (serviceFactoryRequiresGrant(factory) && !service.requiredGrants.has(dependency))",
          "if (false && serviceFactoryRequiresGrant(factory) && !service.requiredGrants.has(dependency))",
          "a grant-backed requirement must be acquired before its dependant publishes"),

    Probe("Record a required grant before the guarded port opens", "desktop/capabilities.mts",
          "        const port = openScopedPort(key, accepts, signal, commit => open({ grant: borrow.grant, signal }, commit));",
          """        enrol?.();
        const port = openScopedPort(key, accepts, signal, commit => open({ grant: borrow.grant, signal }, commit));""",
          "a failed required port opening does not enrol a grant"),

]


def run_witness(root, name, witness=WITNESS):
    """Run just the named discriminating test without admitting any storage."""
    return subprocess.run(
        ["node", "--experimental-strip-types", "--test", "--test-timeout=5000",
         "--test-name-pattern", "^" + re.escape(name) + "$", str(witness)],
        cwd=root, text=True, capture_output=True,
    )


def qualify_probe(archive, probe, witness=WITNESS, dependency_roots=(PACKAGE,)):
    """Require clean success and a named mutated failure from the same source."""
    with tempfile.TemporaryDirectory(prefix="mutable-iii-a-mutation-") as directory:
        root = Path(directory)
        subprocess.run(["tar", "-xf", "-", "-C", directory], input=archive, check=True)
        for dependencies in dependency_roots:
            (root / dependencies / "node_modules").symlink_to(REPO / dependencies / "node_modules")

        control = run_witness(root, probe.witness, witness)
        if control.returncode or f"ok 1 - {probe.witness}" not in control.stdout:
            raise RuntimeError("Clean witness failed\n" + control.stdout + control.stderr)

        path = root / PACKAGE / probe.file
        source = path.read_text()
        if source.count(probe.before) != 1:
            raise ValueError("Mutation must identify a unique site in " + probe.file)
        path.write_text(source.replace(probe.before, probe.after))
        mutation = run_witness(root, probe.witness, witness)
        if not mutation.returncode or f"not ok 1 - {probe.witness}" not in mutation.stdout:
            raise RuntimeError("The mutation did not fail the named witness\n" + mutation.stdout + mutation.stderr)
        if "failureType: 'testCodeFailure'" not in mutation.stdout:
            raise RuntimeError("The mutation failed for a harness reason\n" + mutation.stdout + mutation.stderr)
        diagnosis = re.search(r"^  error: (.*)$", mutation.stdout, re.M)
        details = []
        if diagnosis and diagnosis.group(1) == "|-":
            # Preserve the short value comparison without ephemeral paths or timings.
            lines = mutation.stdout.splitlines()
            start = lines.index("  error: |-")
            for line in lines[start + 1:]:
                if not line.strip() or line.startswith("    "):
                    details.append(line.strip())
                else:
                    break
        return {
            "decision": probe.decision,
            "source": probe.file,
            "witness": probe.witness,
            "control": "pass",
            "mutated": "failed",
            "diagnostic": "\n".join(details).strip() if details else diagnosis.group(1) if diagnosis else "",
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", help="Committed Git revision to exercise")
    options = parser.parse_args()
    revision = subprocess.check_output(
        ["git", "rev-parse", "--verify", options.candidate + "^{commit}"], cwd=REPO, text=True
    ).strip()
    archive = subprocess.check_output(["git", "archive", revision, str(PACKAGE)], cwd=REPO)
    print(json.dumps({"candidate": revision, "probes": [qualify_probe(archive, probe) for probe in PROBES]}, indent=2))


if __name__ == "__main__":
    main()
