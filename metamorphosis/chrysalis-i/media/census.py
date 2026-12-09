"""Inventory authored media without opening a Document writer or following filesystem links.
The command accepts explicit roots. Each compressed JSON line describes one source file;
the summary aggregates provider demand by format and preserves one example per category.

Glossary
[Block](../../ontology/glossary.md#concept-block) — source definition or nested authored node.
[Segment](../../ontology/glossary.md#term-segment) — one source annotation extent.
[Cabinet](../../ontology/glossary.md#concept-cabinet) — local media directory; scanning grants no write binding.
"""

import argparse
import collections
import gzip
import hashlib
import json
import os
import pathlib
import re


Counter = collections.Counter
KNOWN = {
    "codex/entity-reference",
    "codex/claim-reference",
    "codex/document-reference",
    "codex/time-reference",
    "page",
    "language",
    "manuscript/line",
    "style/bold",
    "style/italics",
    "style/uppercase",
    "style/superscript",
    "hyphen",
}
MEDIA = {
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".svg",
    ".webp",
    ".tif",
    ".tiff",
    ".mp3",
    ".wav",
    ".mp4",
    ".pdf",
    ".xml",
    ".tei",
    ".scroll",
    ".ink",
    ".json",
    ".md",
    ".zip",
    ".phext",
    ".avif",
    ".flac",
    ".ogg",
    ".mov",
    ".m4a",
}
SKIP = {
    ".git",
    "node_modules",
    "dist",
    "build",
    ".vite",
    "target",
    "__pycache__",
    ".mutable",
}
LINK = re.compile(r"^(?:[a-z]+://|file:|data:|/|[A-Za-z]:[\\/])", re.I)
FILE_REF = re.compile(
    r"\.(?:png|jpe?g|gif|svg|webp|pdf|mp[34]|wav|ink)(?:[?#].*)?$", re.I
)


def classify(group, name):
    """Give each encountered type a first implementation disposition and loss-risk priority."""
    if group == "block":
        if name in ("core/text@1", "core/document@1"):
            return "Directly supported", "existing native definition"
        if name in ("main-list-block", "document-block", "standoff-editor-block"):
            return (
                "Convertible",
                "owned flat text profile qualified; other composition needs inspection",
            )
        if name == "image-block":
            return "Independent provider", "image address and dependent bytes"
        return (
            "Independent provider",
            "establish topology, payload and rendering before edits",
        )
    if group == "standoff" and name in KNOWN:
        return (
            "Convertible",
            "qualified scalar range or point; semantic-only where no renderer exists",
        )
    if group == "blockProperty":
        return "Independent provider", "verify precedence, scope and presentation"
    if name.startswith(("tei/", "style/", "codex/", "block/")):
        return "Independent provider", "preserve payload and establish edit policy"
    return "Unresolved", "confirm source meaning, anchor and provider"


def inspect_wire(obj):
    """Recognise portable tables, Chrysalis profiles and earlier nested Block DTOs separately."""
    if not isinstance(obj, dict):
        return None
    doc = obj.get("document")
    if obj.get("format") == "mutable-document" and isinstance(doc, dict):
        blocks = doc.get("blocks")
        if not isinstance(blocks, list):
            raise ValueError("Missing definition table")
        return "portable", blocks, doc.get("root"), obj.get("resourceId")
    if obj.get("format") == "mutable.chrysalis":
        return "chrysalis", obj["blocks"], obj.get("root"), obj.get("owner")
    if isinstance(obj.get("type"), str) and (
        "block" in obj["type"].lower() or "children" in obj
    ):
        return "nested DTO", [obj], obj.get("id"), obj.get("id")
    if isinstance(obj.get("Type"), str):
        return "capitalised DTO", [obj], obj.get("Guid"), obj.get("Guid")
    if isinstance(obj.get("Text"), str) and isinstance(obj.get("Properties"), list):
        return "Speedy DTO", [obj], None, obj.get("Guid")
    return None


def asset_refs(node, directory):
    """Inspect authored bags for locators, preserving remote/absolute/dependent relative distinctions."""
    if isinstance(node, list):
        for item in node:
            yield from asset_refs(item, directory)
    elif isinstance(node, dict):
        for k, v in node.items():
            if isinstance(v, str) and (
                k.lower()
                in {
                    "src",
                    "url",
                    "href",
                    "filename",
                    "path",
                    "uri",
                    "imageurl",
                    "sourceurl",
                }
                or (k.lower() == "value" and FILE_REF.search(v))
            ):
                if not v:
                    continue
                if v.startswith("data:"):
                    kind = "embedded"
                    locator = "sha256:" + hashlib.sha256(v.encode()).hexdigest()
                elif re.match("^https?://", v, re.I):
                    kind = "remote"
                    locator = v
                elif LINK.match(v):
                    kind = "absolute or other scheme"
                    locator = v
                else:
                    kind = "relative"
                    locator = v
                item = {"field": k, "kind": kind, "locator": locator}
                if kind == "relative":
                    item["existsBesideSource"] = (
                        (directory / v).is_file()
                        if len(v) < 1024 and "\0" not in v
                        else False
                    )
                yield item
            elif isinstance(v, (dict, list)):
                yield from asset_refs(v, directory)


def inspect_records(obj, wire, directory):
    """Count source definitions, ordered containment, scalar lengths and annotation overlap.
    Inline objects consume one legacy Cell. DTO coverage remains unqualified for editing."""
    fmt, blocks, root, owner = wire
    counts = {
        g: Counter()
        for g in ["block", "blockProperty", "standoff", "relationship", "inline"]
    }
    ids = []
    properties = []
    targets = []
    issues = []
    texts = []
    assets = []
    depths = []
    style_values = []
    block_sizes = []
    queue = [(b, 0) for b in blocks]
    edge_list = []
    max_overlap = 0
    tagged = 0

    def count_tags(node):
        if isinstance(node, dict):
            return int("$codexHistoryValue" in node) + sum(
                count_tags(v) for v in node.values()
            )
        if isinstance(node, list):
            return sum(count_tags(v) for v in node)
        return 0

    tagged = count_tags(obj)
    while queue:
        b, depth = queue.pop()
        if not isinstance(b, dict):
            issues.append("Non-object Block")
            continue
        kind = b.get("type", b.get("Type", "untyped"))
        bid = b.get("id", b.get("Guid"))
        ids.append(bid)
        depths.append(depth)
        counts["block"][str(kind)] += 1
        props = (
            b.get("properties", {})
            if fmt == "portable"
            else b.get("data", {})
            if fmt == "chrysalis"
            else b
        )
        if not isinstance(props, dict):
            issues.append("Non-object properties")
            continue
        txt = props.get("text", props.get("Text", ""))
        atoms = b.get("inline", [])
        if not isinstance(txt, str):
            txt = ""
        if fmt == "portable":
            txt = "".join(
                a.get("text", "") if a.get("kind") == "text" else "\ufffc"
                for a in atoms
            )
            counts["inline"].update(str(a.get("kind")) for a in atoms)
        texts.append(len(txt))
        block_sizes.append([bid, len(txt)])
        bp = (
            b.get("properties", [])
            if fmt == "chrysalis"
            else props.get("blockProperties", [])
        )
        sp = props.get("standoffProperties", props.get("Properties", []))
        events = []
        for group, items in [("blockProperty", bp), ("standoff", sp)]:
            if not isinstance(items, list):
                issues.append("Invalid " + group + " list")
                continue
            for rank, m in enumerate(items):
                if not isinstance(m, dict):
                    issues.append("Invalid " + group)
                    continue
                typ = m.get("type", m.get("Type", "untyped"))
                counts[group][str(typ)] += 1
                pid = m.get("id", m.get("Guid"))
                properties.append([bid, group, rank, pid])
                val = m.get("value", m.get("Value"))
                if group == "blockProperty" or str(typ).startswith("style/"):
                    style_values.append([bid, pid, typ, val, m.get("metadata")])
                if "reference" in str(typ) or typ in ("agent", "claim", "entity"):
                    targets.append([pid, typ, val])
                if group == "standoff":
                    a = m.get("start", m.get("StartIndex"))
                    z = m.get("end", m.get("EndIndex"))
                    properties[-1].extend(
                        [a, z, m.get("isZeroWidth"), m.get("zeroPoint")]
                    )
                    if isinstance(a, int) and isinstance(z, int):
                        point = m.get("isZeroWidth", m.get("zeroPoint", False))
                        if fmt == "portable" and not (
                            0 <= a <= len(txt)
                            and (z in [a - 1, a] if point else a <= z < len(txt))
                        ):
                            issues.append(
                                "Out-of-bounds or ambiguous anchor " + str(pid)
                            )
                        if not point and z >= a:
                            events.extend([(a, 1), (z + 1, -1)])
        active = 0
        for _, delta in sorted(events):
            active += delta
            max_overlap = max(max_overlap, active)
        children = b.get("children", b.get("Children", [])) or []
        for rank, e in enumerate(children):
            if fmt in ("nested DTO", "capitalised DTO"):
                queue.append((e, depth + 1))
                counts["relationship"]["nested child"] += 1
                if isinstance(e, dict):
                    edge_list.append(
                        [bid, rank, None, e.get("id", e.get("Guid")), "nested child"]
                    )
            elif fmt == "portable":
                target = e.get("target", {})
                counts["relationship"][
                    "children/" + str(e.get("kind")) + "/" + str(target.get("kind"))
                ] += 1
                edge_list.append(
                    [
                        bid,
                        rank,
                        e.get("placementId"),
                        target.get("blockId"),
                        e.get("kind"),
                    ]
                )
                if target.get("kind") != "local":
                    targets.append([e.get("placementId"), "placement", target])
        for role, e in (
            b.get("relations", {}).get("owned", {})
            if isinstance(b.get("relations"), dict)
            else {}
        ).items():
            counts["relationship"]["owned/" + role] += 1
            edge_list.append(
                [
                    bid,
                    role,
                    e.get("placementId"),
                    e.get("target", {}).get("blockId"),
                    e.get("kind"),
                ]
            )
        if fmt != "portable" and isinstance(b.get("relation"), dict):
            for role, e in b["relation"].items():
                counts["relationship"]["relation/" + role] += 1
                if isinstance(e, dict) and e.get("type"):
                    queue.append((e, depth + 1))
                    edge_list.append([bid, role, None, e.get("id"), "nested relation"])
    assets = list(asset_refs(obj, directory))
    if fmt == "chrysalis":
        for p in obj.get("standoff", []):
            counts["standoff"][p["type"]] += 1
            properties.append([None, "standoff", p.get("order"), p["id"]])
        for e in obj.get("relations", []):
            counts["relationship"][e["kind"] + "/" + e["role"]] += 1
            edge_list.append(
                [e["subject"], e["order"], e["id"], e["object"]["id"], e["kind"]]
            )
    retained_features = Counter()
    if fmt == "portable":
        for b in blocks:
            for key in ("relations", "external", "children", "inline"):
                if key in b:
                    retained_features["Block field " + key] += 1
            props = b.get("properties", {})
            for key in ("metadata", "linkedAnnotations", "title"):
                if key in props:
                    retained_features["authored " + key] += 1
            relations = b.get("relations")
            if isinstance(relations, dict) and isinstance(
                relations.get("opaque"), dict
            ):
                for role in relations["opaque"]:
                    counts["relationship"]["opaque/" + role] += 1
            for p in props.get("standoffProperties", []):
                if isinstance(p, dict) and p.get("isZeroWidth"):
                    retained_features["explicit scalar point"] += 1
        if tagged:
            retained_features["authored value tag"] += tagged
    counts["feature"] = retained_features
    defined = {x for x in ids if isinstance(x, str)}
    pids = [p[3] for p in properties if p[3]]
    if len(set(pids)) != len(pids):
        issues.append("Repeated Property identity")
    if len(defined) != len(ids):
        issues.append("Absent or duplicate Block identities")
    if fmt == "portable":
        graph = collections.defaultdict(list)
        for parent, _, __, target, kind in edge_list:
            if kind == "owned" and target:
                graph[parent].append(target)
            if kind == "owned" and target and target not in defined:
                issues.append("Unresolved local target " + str(target))
        start = (
            root.get("target", {}).get("blockId") if isinstance(root, dict) else None
        )
        todo = [(start, 0)]
        seen = set()
        while todo:
            key, d = todo.pop()
            if key in seen:
                issues.append("Repeated owned target " + str(key))
                continue
            seen.add(key)
            depths.append(d)
            todo.extend((x, d + 1) for x in graph[key])
    return dict(
        format=fmt,
        version=obj.get("version", obj.get("schema")),
        encoding=obj.get("valueEncoding", "plain or unspecified"),
        owner=owner,
        root=root,
        counts=counts,
        blockIds=ids,
        propertyOrder=properties,
        semanticTargets=targets,
        edges=edge_list,
        styleValues=style_values,
        blockScalarLengths=block_sizes,
        assets=assets,
        issues=issues,
        blockCount=len(ids),
        textScalars=sum(texts),
        longestBlock=max(texts, default=0),
        maxDepth=max(depths, default=0),
        maxOverlap=max_overlap,
        tags=tagged,
        density=round(sum(counts["standoff"].values()) / max(1, sum(texts)), 5),
    )


def census(roots, output):
    """Stream one inventory record per candidate. Aggregates count paths; digest equality reveals copies."""
    output.mkdir(parents=True, exist_ok=True)
    total = Counter()
    formats = Counter()
    collections_count = Counter()
    matrix = {}
    examples = {}
    outliers = {}
    duplicates = Counter()
    errors = []
    filetypes = Counter()
    with (
        (output / "files.jsonl.gz").open("wb") as raw,
        gzip.GzipFile(fileobj=raw, mode="wb", mtime=0) as stream,
    ):
        for root in roots:
            if not root.is_dir():
                errors.append([str(root), "unavailable root"])
                continue
            for here, dirs, files in os.walk(
                root, onerror=lambda e: errors.append([str(e.filename), str(e)])
            ):
                directory = pathlib.Path(here)
                dirs[:] = sorted(
                    d
                    for d in dirs
                    if d not in SKIP
                    and not d.startswith(".mutable-pair-")
                    and not (directory / d).is_symlink()
                    and directory / d != output
                    and not (d == "emergence-ia" and directory.name == "verification")
                )
                for name in sorted(files):
                    p = directory / name
                    ext = p.suffix.lower()
                    odd_json = name in {"test9", "blur,json"} and (
                        "codex-data/workspaces" in directory.as_posix()
                        or "speedy-ts/data" in directory.as_posix()
                    )
                    if (
                        (ext not in MEDIA and not odd_json)
                        or p.is_symlink()
                        or name.startswith("Metamorphosis-Emergence-I-A-")
                    ):
                        continue
                    path = p.as_posix()
                    filetypes[ext] += 1
                    row = {"path": path, "bytes": p.stat().st_size, "extension": ext}
                    if odd_json or ext in (".json", ".ink", ".scroll"):
                        try:
                            data = p.read_bytes()
                            obj = json.loads(data.decode("utf-8-sig"))
                            wire = inspect_wire(obj)
                            if wire:
                                row.update(inspect_records(obj, wire, directory))
                                row["sha256"] = hashlib.sha256(data).hexdigest()
                                duplicates[row["sha256"]] += 1
                                formats[row["format"]] += 1
                                collections_count[directory.as_posix()] += 1
                                for group, counts in row["counts"].items():
                                    for typ, n in counts.items():
                                        key = group + " " + typ
                                        classification, reason = (
                                            classify(group, typ)
                                            if group
                                            in ("block", "standoff", "blockProperty")
                                            else (
                                                "Convertible",
                                                "qualified for the flat profile and declared scalar anchors",
                                            )
                                            if typ
                                            in (
                                                "text",
                                                "children/owned/local",
                                                "explicit scalar point",
                                                "authored title",
                                                "Block field children",
                                                "Block field inline",
                                            )
                                            else (
                                                "Unresolved",
                                                "requires feature-specific mapping",
                                            )
                                        )
                                        rec = matrix.setdefault(
                                            key,
                                            dict(
                                                group=group,
                                                type=typ,
                                                count=0,
                                                example=path,
                                                classification=classification,
                                                reason=reason,
                                            ),
                                        )
                                        rec["count"] += n
                                for metric in [
                                    "longestBlock",
                                    "maxDepth",
                                    "maxOverlap",
                                    "density",
                                    "bytes",
                                ]:
                                    old = outliers.get(metric)
                                    if not old or row[metric] > old[0]:
                                        outliers[metric] = [row[metric], path]
                                for asset in row["assets"]:
                                    key = "asset " + asset["kind"]
                                    item = matrix.setdefault(
                                        key,
                                        dict(
                                            group="asset",
                                            type=asset["kind"],
                                            count=0,
                                            example=path,
                                            classification=(
                                                "Convertible"
                                                if asset["kind"]
                                                in ("relative", "remote")
                                                else "Unresolved"
                                            ),
                                            reason=(
                                                "requires explicit matching file selection and qualified field"
                                                if asset["kind"] == "relative"
                                                else "preserve remote locator without dereferencing"
                                                if asset["kind"] == "remote"
                                                else "requires format-specific relocation policy"
                                            ),
                                        ),
                                    )
                                    item["count"] += 1
                                if row["issues"]:
                                    errors.append([path, row["issues"][:5]])
                            else:
                                row["format"] = (
                                    str(
                                        obj.get(
                                            "format",
                                            obj.get("kind", "other JSON object"),
                                        )
                                    )
                                    if isinstance(obj, dict)
                                    else "other JSON"
                                )
                                if isinstance(obj, dict):
                                    row["version"] = obj.get(
                                        "schemaVersion", obj.get("version")
                                    )
                                total["other JSON"] += 1
                        except (
                            ValueError,
                            KeyError,
                            TypeError,
                            AttributeError,
                            OSError,
                            RecursionError,
                        ) as e:
                            row["error"] = str(e)
                            errors.append([path, str(e)])
                    else:
                        row["format"] = "media or companion"
                        total[ext] += 1
                    stream.write(
                        (
                            json.dumps(row, ensure_ascii=True, separators=(",", ":"))
                            + "\n"
                        ).encode()
                    )
    summary = dict(
        roots=[str(p) for p in roots],
        extensions=filetypes,
        documents=formats,
        collections=collections_count,
        distinctDocumentDigests=len(duplicates),
        outliers=outliers,
        issues=errors,
        matrix=sorted(
            matrix.values(), key=lambda r: (r["group"], -r["count"], r["type"])
        ),
    )
    (output / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(
        dict(formats),
        len(matrix),
        "matrix entries;",
        len(errors),
        "diagnostic files or roots",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=pathlib.Path)
    parser.add_argument("roots", type=pathlib.Path, nargs="+")
    args = parser.parse_args()
    census(args.roots, args.output)
