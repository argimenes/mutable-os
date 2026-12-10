"""Compare every historical Trait annotation with independent, frozen graph families.

Run from the repository root. The input inventory fixes the paths and digests.
Output is a JSON summary for review. No converter or current Knowledge service is
used, and no files are written by this verifier.

Glossary
[Trait](../../ontology/glossary.md#concept-trait) — the Claim attributing a characteristic.
[Property](../../ontology/glossary.md#term-property) — a textual annotation with its own identity.
"""
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import re


def records_in_source(node):
    """Yield authored Trait descriptors from the entire portable or nested source image."""
    if isinstance(node, list):
        for child in node:
            yield from records_in_source(child)
    elif isinstance(node, dict):
        if node.get("type") == "codex/trait-reference":
            yield node
        for child in node.values():
            yield from records_in_source(child)


def read_graph_family(name):
    """Index the independent historical graph file by its own Guid and record its digest."""
    source = Path("data/graph/nodes") / (name + ".json")
    raw = source.read_bytes()
    rows = json.loads(raw)
    index = {row["Guid"]: row for row in rows}
    assert len(index) == len(rows), name
    return index, hashlib.sha256(raw).hexdigest()


def compare_trait_inventory():
    """Verify file bytes, tally lexical payloads and reconcile targets by ID in each graph family."""
    paths, marks, metadata_shapes = Counter(), Counter(), Counter()
    targets, annotations, file_digests = set(), set(), set()
    observed_point_forms = Counter()
    tagged = "codex/trait-reference"
    guid = re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
    inventory = Path("metamorphosis/verification/emergence-ia/census/files.jsonl.gz")
    with gzip.open(inventory, "rt") as rows:
        for line in rows:
            row = json.loads(line)
            count = row.get("counts", {}).get("standoff", {}).get(tagged, 0)
            if not count:
                continue
            source = Path(row["path"]).read_bytes()
            assert hashlib.sha256(source).hexdigest() == row["sha256"], row["path"]
            file_digests.add(row["sha256"])
            descriptors = list(records_in_source(json.loads(source)))
            assert len(descriptors) == count, row["path"]
            paths[row["format"]] += 1
            marks[row["format"]] += count
            for mark in descriptors:
                assert guid.fullmatch(mark["value"]), row["path"]
                assert mark["value"] != "00000000-0000-0000-0000-000000000000", row["path"]
                targets.add(mark["value"])
                annotations.add(mark["id"])
                metadata_shapes[json.dumps(mark.get("metadata"), sort_keys=True)] += 1
                observed_point_forms[str((mark.get("zeroPoint"), mark.get("isZeroWidth")))] += 1
    digests, matches = {}, {}
    for family in ("claims", "concepts", "agents"):
        index, digests[family] = read_graph_family(family)
        matches[family] = len(targets & index.keys())
        if family == "claims":
            dispositions = Counter((index[t].get("Role"), index[t].get("IsDeleted")) for t in targets)
            labels = Counter(index[t].get("Name") for t in targets)
    return {
        "frozen_inventory": str(inventory),
        "paths_with_traits_by_format": paths,
        "distinct_source_file_digests": len(file_digests),
        "trait_annotations_by_format": marks,
        "distinct_authored_annotation_ids": len(annotations),
        "distinct_lowercase_non_nil_GUID_targets": len(targets),
        "metadata_shapes": metadata_shapes,
        "point_flags_zeroPoint_isZeroWidth": observed_point_forms,
        "graph_file_sha256": digests,
        "referents_matched_by_exact_GUID": matches,
        "matched_claim_role_and_deleted": {str(k): n for k, n in dispositions.items()},
        "distinct_nonempty_labels_on_multiple_referenced_claims": sum(
            bool(k) and n > 1 for k, n in labels.items()
        ),
    }


if __name__ == "__main__":
    print(json.dumps(compare_trait_inventory(), indent=2, sort_keys=True))
