"""Read historical date records independently of the Mutable media converter.

Run from any directory. The checked-in I-A inventory names the source population.
Write JSON to stdout so later investigations can compare results without changing
the earlier evidence.

Glossary
- [Property](../../../ontology/glossary.md#term-property) is a dated claim on a passage.
- [Text gap](../../../ontology/glossary.md#term-text-gap) is a boundary between Unicode
  scalars. In the sources inspected here both selected endpoints are inclusive.
"""
import gzip
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
REVIEW = ROOT / "metamorphosis/verification"
SOURCE_TYPE = "tei/core/date"


def historical_blocks(source, wire_format):
    """Yield source-owned Blocks using the tables or nested edges named by the format.

    Private data bags can contain historical snapshots. Following the structural
    edges avoids counting annotations embedded as opaque metadata a second time.
    """
    if wire_format == "portable":
        yield from source["document"]["blocks"]
        return
    assert wire_format == "nested DTO"
    pending = [source]
    while pending:
        block = pending.pop()
        yield block
        pending.extend(block.get("children") or [])
        for related in (block.get("relation") or {}).values():
            if isinstance(related, dict) and "type" in related:
                pending.append(related)


def metadata_form(mark):
    """Describe literal attribute shape as observed, making no calendar inference."""
    metadata = mark.get("metadata")
    if isinstance(metadata, dict):
        return "object:" + json.dumps(metadata, sort_keys=True)
    if not isinstance(metadata, list) or not metadata:
        return json.dumps(metadata)
    if len(metadata) != 1 or not isinstance(metadata[0], str):
        return "other:" + json.dumps(metadata)
    field = metadata[0]
    if not field.startswith("when|"):
        return re.sub(r"[0-9]", "d", field)
    return "when|" + re.sub(r"[0-9]", "d", field[5:])


def read_date_population():
    """Check each source count against the pinned path inventory and retain shape totals.

    Counts include copied paths. A digest count measures distinct file images whereas
    annotation IDs can repeat in several files or an earlier representation.
    """
    result = {}
    all_ids = set()
    unique_images = set()
    portable_paths = {}
    inventory = REVIEW / "emergence-ia/census/files.jsonl.gz"
    with gzip.open(inventory, "rt") as stream:
        for row in map(json.loads, stream):
            expected = row.get("counts", {}).get("standoff", {}).get(SOURCE_TYPE, 0)
            if not expected:
                continue
            wire_format = row["format"]
            raw = (ROOT / row["path"]).read_bytes()
            digest = hashlib.sha256(raw).hexdigest()
            unique_images.add(digest)
            stats = result.setdefault(wire_format, {
                "paths": 0, "bytesAcrossPaths": 0, "occurrences": 0, "metadataForms": Counter(),
                "valueForms": Counter(), "pointFlags": Counter(),
            })
            stats["paths"] += 1
            stats["bytesAcrossPaths"] += len(raw)
            found = 0
            for block in historical_blocks(json.loads(raw), wire_format):
                fields = block["properties"] if wire_format == "portable" else block
                for mark in fields.get("standoffProperties", []):
                    if mark.get("type") != SOURCE_TYPE:
                        continue
                    found += 1
                    all_ids.add(mark["id"])
                    stats["metadataForms"][metadata_form(mark)] += 1
                    value = json.dumps(mark["value"]) if "value" in mark else "absent"
                    stats["valueForms"][value] += 1
                    point = [mark.get("zeroPoint"), mark.get("isZeroWidth")]
                    stats["pointFlags"][str(point)] += 1
            assert found == expected, (row["path"], found, expected)
            stats["occurrences"] += found
            if wire_format == "portable":
                portable_paths[digest] = row["path"]
    specimens = []
    for kept in sorted((REVIEW / "emergence-ic1/specimens/date").glob("*.ink")):
        raw = kept.read_bytes()
        digest = hashlib.sha256(raw).hexdigest()
        dates = []
        for block in historical_blocks(json.loads(raw), "portable"):
            words = "".join(atom["text"] for atom in block.get("inline", []))
            for rank, mark in enumerate(block["properties"].get("standoffProperties", [])):
                if mark["type"] == SOURCE_TYPE:
                    dates.append({
                        "sourceOrderInBlock": rank, "block": block["id"], "authored": mark,
                        "coveredWords": words[mark["start"]:mark["end"] + 1],
                    })
        specimens.append({"copy": kept.name, "source": portable_paths[digest], "sha256": digest, "dates": dates})
    return {"populationByFormat": result, "distinctDatePropertyIds": len(all_ids),
            "distinctFileDigests": len(unique_images), "specimens": specimens}


if __name__ == "__main__":
    print(json.dumps(read_date_population(), indent=2, sort_keys=True, ensure_ascii=False))
