"""Compare identically spelled size Properties in their two source scopes.

Each path is revisited from the fixed I-A inventory. Compare the actual IDs, values,
owner Block and original inclusive scalar extent. Preserve real examples for each
distinct interaction. Write the JSON evidence to stdout without changing source files.

Glossary
- [Block Property](../../../ontology/glossary.md#term-block-property) belongs to the whole Block.
- [Standoff Property](../../../ontology/glossary.md#term-property) belongs to its annotated text extent.
"""
from collections import Counter
import gzip
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
KIND = "block/font/size"


def text_blocks(source, wire_format):
    """Read the format's owned definitions and expose one text plus its two Property lists."""
    if wire_format == "portable":
        for block in source["document"]["blocks"]:
            text = "".join(atom.get("text", "\ufffc") for atom in block.get("inline", []))
            yield block["id"], text, block["properties"]
        return
    assert wire_format == "nested DTO"
    pending = [source]
    while pending:
        block = pending.pop()
        yield block["id"], block.get("text", ""), block
        pending.extend(block.get("children") or [])
        for related in (block.get("relation") or {}).values():
            if isinstance(related, dict) and "type" in related:
                pending.append(related)


def compare_owners():
    """Count same-Block overlap across scopes, one source path per record in this inventory."""
    counts = Counter()
    examples = {}
    paired_paths = set()
    entries = 0
    inventory = ROOT / "metamorphosis/verification/emergence-ia/census/files.jsonl.gz"
    with gzip.open(inventory, "rt") as stream:
        for row in map(json.loads, stream):
            size_count = row.get("counts", {}).get("standoff", {}).get(KIND, 0)
            if not size_count:
                continue
            assert size_count == 1, row["path"]
            source = json.loads((ROOT / row["path"]).read_bytes())
            for block_id, text, fields in text_blocks(source, row["format"]):
                whole = [p for p in fields.get("blockProperties", []) if p.get("type") == KIND]
                for mark in fields.get("standoffProperties", []):
                    if mark.get("type") != KIND:
                        continue
                    entries += 1
                    assert len(whole) <= 1
                    parent = next(iter(whole), None)
                    if parent:
                        paired_paths.add(row["path"])
                    same_id = parent is not None and parent["id"] == mark["id"]
                    relation = "same ID" if same_id else "different IDs" if parent else "no whole-Block size"
                    start, end = mark["start"], mark["end"]
                    full = start == 0 and end + 1 == len(text)
                    excludes_cr = start == 0 and text[end + 1:] == "\r"
                    extent = "whole text" if full else "all but final carriage return" if excludes_cr else "partial"
                    key = (relation, extent, json.dumps(mark.get("value")), json.dumps(parent.get("value")) if parent else None)
                    counts[key] += 1
                    examples.setdefault(key, {
                        "path": row["path"], "blockId": block_id, "standoffId": mark["id"],
                        "blockPropertyId": parent["id"] if parent else None, "inclusiveExtent": [start, end],
                        "blockScalars": len(text),
                    })
    assert entries == 266
    return {
        "standoffSizePaths": entries, "sameBlockPairs": len(paired_paths),
        "coincidentSourceIdPairs": sum(n for k, n in counts.items() if k[0] == "same ID"),
        "distinctSourceIdPairs": sum(n for k, n in counts.items() if k[0] == "different IDs"),
        "rows": [
            {"identity": k[0], "extent": k[1], "standoffValue": json.loads(k[2]),
             "blockValue": json.loads(k[3]) if k[3] else None, "paths": n, "example": examples[k]}
            for k, n in counts.most_common()
        ],
    }


if __name__ == "__main__":
    print(json.dumps(compare_owners(), indent=2, ensure_ascii=False))
