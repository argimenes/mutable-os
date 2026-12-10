"""Compare each I-C1 admission pass on the frozen I-A digest inventory.

Glossary
- [Document](../../../ontology/glossary.md#concept-document) is counted by path here. A content digest separately identifies equal source bytes.
- [Property](../../../ontology/glossary.md#term-property) is one authored occurrence counted in an inventoried file.
"""
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
VERIFY = ROOT / "metamorphosis/verification"
EVIDENCE = VERIFY / "emergence-ic1/evidence"


def read_rows(path):
    with gzip.open(path, "rt") as stream:
        return [json.loads(line) for line in stream]


def compare(previous, current, sources):
    """Count admission transitions. Retain path identities and every changed refusal reason."""
    changes = Counter()
    gains, regressions = [], []
    for path, old in previous.items():
        new = current[path]
        if old != new:
            changes[(old, new)] += 1
        if old != "editable" and new == "editable":
            gains.append(path)
        if old == "editable" and new != "editable":
            regressions.append(path)
    return {
        "previouslyAdmitted": sum(s == "editable" for s in previous.values()),
        "newlyAdmitted": len(gains),
        "distinctNewlyAdmittedSourceDigests": len({sources[p] for p in gains}),
        "regressions": regressions,
        "nowAdmitted": sum(s == "editable" for s in current.values()),
        "remainingProtected": sum(s != "editable" for s in current.values()),
        "changedFirstReasons": [{"from": a, "to": b, "paths": n} for (a, b), n in sorted(changes.items())],
    }


inventory_file = VERIFY / "emergence-ia/census/files.jsonl.gz"
inventory = [row for row in read_rows(inventory_file) if row.get("sha256")]
sources = {r["path"]: r["sha256"] for r in inventory}
assert len(inventory) == len(sources)
for path, digest in sources.items():
    assert hashlib.sha256((ROOT / path).read_bytes()).hexdigest() == digest, path
stages = {}
for stage, directory in [("ib", VERIFY / "emergence-ib/evidence"), ("baseline", EVIDENCE / "baseline"),
                         ("date", EVIDENCE / "date"), ("combined", EVIDENCE / "combined")]:
    rows = read_rows(directory / "admission.jsonl.gz")
    indexed = {r["path"]: r.get("reason", r["status"]) for r in rows}
    assert len(indexed) == len(rows) and indexed.keys() == sources.keys()
    stages[stage] = indexed
assert stages["ib"] == stages["baseline"], "Investigate baseline census drift"
result = {
    "inventorySha256": hashlib.sha256(inventory_file.read_bytes()).hexdigest(),
    "paths": len(sources), "distinctSourceDigests": len(set(sources.values())),
    "date": compare(stages["baseline"], stages["date"], sources),
    "traitAfterDate": compare(stages["date"], stages["combined"], sources),
    "cumulative": compare(stages["baseline"], stages["combined"], sources),
}
assert not any(result[k]["regressions"] for k in ("date", "traitAfterDate", "cumulative"))
print(json.dumps(result, indent=2))
