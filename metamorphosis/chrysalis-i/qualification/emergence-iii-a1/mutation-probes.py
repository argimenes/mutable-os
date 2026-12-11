"""Run III-A.1 scoped mutations in separate archives using the III-A control runner.

Glossary. [Qualification](../../../ontology/glossary.md#term-qualification)
records evidence for one observable obligation at an exact source revision.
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
QUALIFICATION = Path("qualification")
INTEGRITY = QUALIFICATION / "emergence-iii-a1/capability-integrity.test.mjs"
PRIOR = QUALIFICATION / "emergence-iii-a/residency.test.mjs"

CONTROLS = (
    (INTEGRITY, Probe("Admit an ordinary raw factory", "desktop/service-admission.mts",
        "if (!isGuardedServiceFactory(factory, capability) &&",
        "if (false && !isGuardedServiceFactory(factory, capability) &&",
        "Service.RawFactoryBoundary")),
    (INTEGRITY, Probe("Accept a checked factory under an unrelated key", "desktop/capabilities.mts",
        "return guardedServiceFactories.get(factory) === capability;",
        "return guardedServiceFactories.has(factory);",
        "a checked factory is admitted only under its declared capability key")),
    (INTEGRITY, Probe("Publish without a successful required acquisition", "desktop/service-admission.mts",
        "if (!readiness.acquisitions.has(dependency))",
        "if (false && !readiness.acquisitions.has(dependency))",
        "Service.RequiredNonGrantPortFailure")),
    (INTEGRITY, Probe("Drop the narrower required lifetime from readiness", "desktop/service-admission.mts",
        "  if (dependant && lifetime) stageCondition(lifetime);",
        "",
        "Service.RequiredAcquisitionLifetimeLoss")),
    (PRIOR, Probe("Omit the exact provider generation from the borrower scope", "desktop/service-admission.mts",
        "AbortSignal.any([consumer, provider, ...(lifetime ? [lifetime] : [])])",
        "AbortSignal.any([consumer, ...(lifetime ? [lifetime] : [])])",
        "Service.ReplacedActivationLateDelivery")),
    (PRIOR, Probe("Retire resident providers along with one closing consumer", "desktop/host.mts",
        "const rows = dependentClosure([row]);",
        "const rows = dependentClosure([row, ...[...serviceGenerations.values()].flatMap(group => [...group])]);",
        "Service.IndependentConsumerRetirement")),
    (INTEGRITY, Probe("Wait for a physical starter after boot cancellation", "desktop/service-boot.mts",
        "await Promise.race([cancelled, ...active.values()]);",
        "await Promise.race(active.values());",
        "Service.NonCooperativeBootCancellation")),
    (INTEGRITY, Probe("Roll back a committed fixture outcome on delivery expiry", str(INTEGRITY),
        """        if (controlled) { committed.resolve(); await allowDelivery.promise; }
        return 'delivered';""",
        """        if (controlled) { committed.resolve(); await allowDelivery.promise; }
        if (scope.signal.aborted) entries.delete(key);
        return 'delivered';""",
        "Service.ComposedRetirementAndOutcome")),
)


def main():
    """Qualify controls at one committed revision and emit their named results."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", help="Committed Git revision to exercise")
    options = parser.parse_args()
    revision = subprocess.check_output(
        ["git", "rev-parse", "--verify", options.candidate + "^{commit}"], cwd=REPO, text=True
    ).strip()
    archive = subprocess.check_output(["git", "archive", revision, str(PACKAGE)], cwd=REPO)
    results = [
        RUNNER["qualify_probe"](archive, probe, PACKAGE / witness)
        for witness, probe in CONTROLS
    ]
    print(json.dumps({"candidate": revision, "probes": results}, indent=2))


if __name__ == "__main__":
    main()
