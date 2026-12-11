"""Compare the complete digest-checked admission passes. Repeated source bytes
at distinct paths count separately. Emit transitions and responsible first reasons.

Glossary
- [Document](../../../ontology/glossary.md#concept-document) is counted by inventoried path.
"""
from collections import Counter
import gzip
import json
from pathlib import Path

verification = Path(__file__).resolve().parents[3] / "verification"


def index_verdicts(path):
    """Return exactly one first verdict per inventoried path or reject duplicate rows."""
    with gzip.open(path, "rt") as stream:
        rows = [json.loads(line) for line in stream]
    verdicts = {r["path"]: r.get("reason", r["status"]) for r in rows}
    assert len(rows) == len(verdicts)
    return verdicts


previous = index_verdicts(verification / "emergence-ic1/evidence/combined/admission.jsonl.gz")
current = index_verdicts(verification / "emergence-ic2a/evidence/admission.jsonl.gz")
assert previous.keys() == current.keys()
changes = Counter((old, current[path]) for path, old in previous.items() if old != current[path])
losses = [p for p, old in previous.items() if old == "editable" and current[p] != old]
print(json.dumps({
    "paths": len(current),
    "previousAdmissions": sum(v == "editable" for v in previous.values()),
    "currentAdmissions": sum(v == "editable" for v in current.values()),
    "gains": sum(n for (_, new), n in changes.items() if new == "editable"),
    "lostAdmissions": losses,
    "changedFirstReasons": [{"from": old, "to": new, "paths": n}
                            for (old, new), n in sorted(changes.items())],
}, indent=2))
assert not losses
