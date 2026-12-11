"""Trace corpus size carriers to identified Blocks in the two preserved initial exports.

Read only archived JSON and git objects in the original codex-data checkout. The
current converter, renderer and candidate's own carrier classifier never enter
this oracle. Emit counts by corpus path and one full carrier example per outcome.

Glossary
- [Block](../../../ontology/glossary.md#concept-block) identifies the text owner in both editions.
- [Property](../../../ontology/glossary.md#term-property) is an authored size assertion. Original DTO endpoints count inclusive character positions.
"""
import collections
import gzip
import hashlib
import json
from pathlib import Path
import subprocess
import tarfile

ROOT = Path(__file__).resolve().parents[4]
ARCHIVE = ROOT.parent / "codex-data"
SIZE = "block/font/size"
EXPORTS = {"michelangelo-letters": "aa9ba7e", "luca-landucci_diary": "fbc2d74"}


def read_text_blocks(source):
    """Yield the ID, exact text and both Property collections in their source scopes."""
    if source.get("format") == "mutable-document":
        for block in source["document"]["blocks"]:
            if "inline" in block:
                text = "".join(atom.get("text", "\ufffc") for atom in block["inline"])
                yield block["id"], text, block["properties"]
        return
    pending = [source]
    while pending:
        block = pending.pop()
        if "text" in block:
            yield block["id"], block["text"], block
        pending.extend(block.get("children") or [])
        pending.extend(child for child in (block.get("relation") or {}).values()
                       if isinstance(child, dict) and "type" in child)


def read_initial_carriers():
    """Index the two original export trees by Block ID for exact provenance comparisons."""
    indexed = collections.defaultdict(list)
    for collection, revision in EXPORTS.items():
        command = ["git", "-C", str(ARCHIVE), "archive", revision, f"data/{collection}"]
        with subprocess.Popen(command, stdout=subprocess.PIPE) as process:
            with tarfile.open(fileobj=process.stdout, mode="r|") as stream:
                for member in stream:
                    if not member.isfile() or not member.name.endswith(".json"):
                        continue
                    image = stream.extractfile(member).read()
                    for owner, text, fields in read_text_blocks(json.loads(image)):
                        for mark in sizes(fields, "standoffProperties"):
                            indexed[owner].append(dict(revision=revision, path=member.name,
                                sha256=hashlib.sha256(image).hexdigest(), text=text, mark=mark,
                                whole=sizes(fields, "blockProperties")))
            if process.wait():
                raise RuntimeError(command)
    return indexed


def sizes(fields, collection):
    """Select both source scopes independently, retaining each complete authored row."""
    return [p for p in fields.get(collection, []) if p["type"] == SIZE]


def trace_export_carriers():
    """Count only paths whose current bytes still match the frozen inventory digest."""
    initial = read_initial_carriers()
    counts = collections.Counter()
    examples = {}
    with gzip.open(ROOT / "metamorphosis/verification/emergence-ia/census/files.jsonl.gz", "rt") as rows:
        for row in map(json.loads, rows):
            if not row.get("counts", {}).get("standoff", {}).get(SIZE):
                continue
            image = (ROOT / row["path"]).read_bytes()
            assert hashlib.sha256(image).hexdigest() == row["sha256"]
            for owner, text, fields in read_text_blocks(json.loads(image)):
                for mark in sizes(fields, "standoffProperties"):
                    companions = sizes(fields, "blockProperties")
                    assert len(companions) <= 1
                    companion = next(iter(companions), None)
                    classification = ("range only" if companion is None else
                                      "same ID" if mark["id"] == companion["id"] else "different IDs")
                    originals = [o for o in initial[owner] if text in [o["text"], o["text"] + "\r"]
                                 and all(o["mark"].get(k) == mark.get(k) for k in ["value", "start", "end"])]
                    traced = False
                    if len(originals) == 1 and companion:
                        original = originals[0]
                        traced = (len(original["whole"]) == 1 and
                                  original["mark"]["id"] == original["whole"][0]["id"] and
                                  original["mark"]["start"] == 0 and original["mark"]["end"] == len(original["text"]) - 1 and
                                  companion.get("value") == original["whole"][0].get("value"))
                    outcome = (classification, "traced original whole-line pair" if traced else
                               "traced original range" if originals and not companion else "untraced")
                    counts[outcome] += 1
                    examples.setdefault(outcome, dict(path=row["path"], owner=owner, text=text, mark=mark,
                                                      whole=companion, original=originals[:1]))
    assert sum(counts.values()) == 266
    return [dict(identity=k[0], history=k[1], paths=n, example=examples[k]) for k,n in sorted(counts.items())]


if __name__ == "__main__":
    print(json.dumps(trace_export_carriers(), indent=2, ensure_ascii=False))
