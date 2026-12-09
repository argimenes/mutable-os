"""Produce reviewer tables and selected outlier packets from a completed file census.
Run at the repository root after census.py and probe-corpus.mjs. Historical sources
are read only. All generated outputs live beneath the I-A verification directory.

Glossary
[Cabinet](../../../ontology/glossary.md#concept-cabinet) — directory that can receive a verified conversion.
[Block](../../../ontology/glossary.md#concept-block) — one provider-owned definition or historical nested node.
"""

import collections
import gzip
import hashlib
import json
from pathlib import Path
import shutil

output = Path("metamorphosis/verification/emergence-ia")
census = output / "census"
summary = json.loads((census / "summary.json").read_text())


def read_rows(filename):
    """Read the census snapshot, keeping the provenance path as its occurrence key."""
    with gzip.open(census / filename, "rt") as stream:
        return {row["path"]: row for row in map(json.loads, stream)}


rows = read_rows("files.jsonl.gz")
admissions = read_rows("admission.jsonl.gz")
population = list(row for row in rows.values() if "sha256" in row)


def priority(group, kind):
    """Assign the next investigation by source semantics first, occurrence frequency second."""
    if (
        group in ("relationship", "inline", "asset")
        or "linkedAnnotations" in kind
        or "value tag" in kind
    ):
        return "1 · integrity"
    if (
        group == "blockProperty"
        or kind.startswith(("codex/", "tei/", "manuscript/"))
        or kind
        in (
            "page",
            "language",
            "hyphen",
            "standoff-editor-block",
            "main-list-block",
            "image-block",
        )
    ):
        return "2 · scholarly workflow"
    return "3 · representation"


def cell(value):
    return str(value).replace("|", "\\|").replace("\n", " ")


def table(headers, records):
    return ["| " + " | ".join(headers) + " |", "|" + "---|" * len(headers)] + [
        "| " + " | ".join(map(cell, row)) + " |" for row in records
    ]


matrix = [
    "# Encountered providers and media features",
    "",
    "Counts include each on-disk occurrence, including copies and benchmark fixtures. The qualification status is conditional on the enclosing format and provider payload. Within each group the most frequent items appear first. Priority 1 protects identity, coordinates and asset ownership. Priority 2 recovers scholarly operations. Priority 3 covers the remaining representations.",
    "",
]
matrix += table(
    [
        "Group",
        "Type or field",
        "Occurrences",
        "Compatibility",
        "Priority",
        "Scope and example",
    ],
    (
        (
            r["group"],
            r["type"],
            r["count"],
            r["classification"],
            priority(r["group"], r["type"]),
            r["reason"] + " · `" + r["example"] + "`",
        )
        for r in summary["matrix"]
    ),
)
matrix += [
    "",
    "## Glossary",
    "",
    "- [Block](../../../ontology/glossary.md#concept-block) — a source node counted once per observed definition or nested occurrence.",
]
(census / "compatibility.md").write_text("\n".join(matrix) + "\n")
witnesses = {
    "long-text": "vaults/imported/documents/luca-landucci_diary/1494-11-09-[e827411a].ink",
    "overlap": "data/siena.json",
    "layout": "data/image-right-left.json",
    "assets": "vaults/imported/Key People and Places in Michelangelo’s Life.ink",
    "synthetic-long": "artifacts/cell-qualification/100000-20-resident-address-control-large/fixture.ink",
}
for name, filename in witnesses.items():
    row = rows[filename]
    verdict = admissions[filename]
    source = Path(filename)
    packet = output / "specimens" / "outliers" / name
    packet.mkdir(parents=True, exist_ok=True)
    assert hashlib.sha256(source.read_bytes()).hexdigest() == row["sha256"]
    shutil.copyfile(source, packet / ("source" + source.suffix))
    report = {
        key: row[key]
        for key in (
            "path",
            "sha256",
            "format",
            "version",
            "encoding",
            "counts",
            "assets",
            "issues",
            "blockCount",
            "textScalars",
            "longestBlock",
            "maxDepth",
            "maxOverlap",
            "density",
        )
    }
    report.update(verdict)
    report.update(
        roundTrip="Protected at admission; original retained byte for byte."
        if verdict["status"] == "protected"
        else "Admitted by the cold converter; browser qualification covers the named primary witnesses.",
        missingLocalDependencies=[
            a["locator"] for a in row["assets"] if a.get("existsBesideSource") is False
        ],
        unresolvedSemanticTargetOccurrences=len(row["semanticTargets"]),
    )
    (packet / "report.json").write_text(json.dumps(report, indent=2) + "\n")
assets = collections.Counter()
for r in population:
    for a in r["assets"]:
        assets[
            a["kind"]
            + (
                " present"
                if a.get("existsBesideSource")
                else " absent"
                if a.get("existsBesideSource") is False
                else ""
            )
        ] += 1
stats = {
    "allCandidatePaths": len(rows),
    "documentPaths": len(population),
    "providerAndFeatureRows": len(summary["matrix"]),
    "assets": assets,
    "parseFailures": sum("error" in r for r in rows.values()),
    "recordWarnings": sum(bool(r["issues"]) for r in population),
    "missingPropertyIDs": sum(
        p[3] is None for r in population for p in r["propertyOrder"]
    ),
    "companionFormats": collections.Counter(
        r["format"] for r in rows.values() if "sha256" not in r and "format" in r
    ),
    "observedGroups": collections.Counter(r["group"] for r in summary["matrix"]),
    "encodings": collections.Counter(r["encoding"] for r in population),
}
(census / "statistics.json").write_text(json.dumps(stats, indent=2) + "\n")
