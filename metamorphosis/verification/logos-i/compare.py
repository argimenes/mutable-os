"""Matched Logos I comparative observations on this Darwin host.

A fresh process for each workflow, alternated in order on the same seven
pinned files. Git's filesystem/object caches are uncontrolled. Warm secondary
observations reuse admitted bytes, and are separately identified.

Glossary: Bounded work (../../ontology/glossary.md#term-bounded-work) follows
the admitted corpus; witness (../../ontology/glossary.md#term-witness) is an
actual measured observation, scoped to this workload.
"""
import hashlib
import json
from pathlib import Path
import platform
import re
import subprocess
import sys
import time

from ordinary import CORPUS, PATTERNS
from query import Discovery, EXPRESSION_PATH, MAPPING_PATH, read_pinned_source_blobs

DIRECTORY = Path(__file__).resolve().parent
# These query predicates follow the frozen source-derived question and two
# independent follow-up topics. No result IDs are embedded in the searches.
PREDICATES = {
    "primary": (
        ("condition", "uncertain-acknowledgement"),
        ("condition", "source-withdrawn"),
    ),
    "authority": (
        ("guard", "owner-grant"),
        ("guard", "exact-intended-extent"),
        ("guard", "exact-native-source"),
        ("guard", "fresh-confirmation"),
        ("scope", "proportionality-review"),
    ),
    "persistence": (
        ("outcome", "independent-document-validity-edit-save"),
        ("outcome", "preserve-authored-reference"),
        ("outcome", "preserve-committed-property-validity"),
        ("outcome", "native-only-undo-redo"),
        ("observation", "native-only-undo-redo"),
    ),
}


def run_fresh(workflow, question, run_name):
    """Observe one fresh command's elapsed time, result bytes and OS RSS.

    /usr/bin/time -l reports the Darwin child-command resource receipt; the
    external wall measurement includes process startup and output. Raw resource
    output is preserved. It is not total simultaneous process residency.
    """
    if workflow == "ordinary":
        command = [sys.executable, "-B", "ordinary.py", question]
    else:
        command = [sys.executable, "-B", "query.py", "find"]
        for field, atom in PREDICATES[question]:
            command.extend(["--match", f"{field}={atom}"])
    timed_command = ["/usr/bin/time", "-l", *command]
    started = time.perf_counter_ns()
    process = subprocess.run(timed_command, cwd=DIRECTORY, capture_output=True, check=False)
    elapsed_ms = (time.perf_counter_ns() - started) / 1e6
    result = json.loads(process.stdout)
    resource_receipt = process.stderr.decode()
    max_rss = re.search(r"(\d+)\s+maximum resident set size", resource_receipt)
    assert process.returncode == 0, (command, result)
    if workflow == "ordinary":
        semantic_output = [search["output"] for search in result["searches"]]
        work = {
            "source_context_bytes": result["source_output_bytes"],
            "git_processes": len(result["searches"]),
            "search_ms": result["elapsed_ms"],
        }
    else:
        semantic_output = {key: value for key, value in result.items() if key != "work"}
        work = result["work"]
        work["records_matched"] = sorted({hit["record"] for hit in result["matches"]})
        work["sources_matched"] = sorted(result["sources"])
    return {
        "name": run_name, "question": question, "workflow": workflow,
        "command": timed_command, "returncode": process.returncode,
        "external_wall_ms": elapsed_ms, "stdout_bytes": len(process.stdout),
        "stdout_sha256": hashlib.sha256(process.stdout).hexdigest(),
        "semantic_output_sha256": hashlib.sha256(json.dumps(semantic_output, sort_keys=True).encode()).hexdigest(),
        "darwin_max_rss_bytes": int(max_rss.group(1)) if max_rss else None,
        "raw_resource_receipt": resource_receipt, "work": work,
    }


def warm_ordinary(question, source_lines):
    """Search admitted source lines with the frozen regex and four-line context.

    Return source-qualified original lines in file order. This in-memory
    secondary control uses Python regex instead of Git's regex/search engine,
    so timings are interpreted at that limited retrieval scope.
    """
    pattern = re.compile(PATTERNS[question], re.IGNORECASE)
    result = []
    for revision, path, lines in source_lines:
        selected = set()
        for index, line in enumerate(lines):
            if pattern.search(line):
                selected.update(range(max(0, index - 4), min(len(lines), index + 5)))
        result.extend((revision, path, index + 1, lines[index]) for index in sorted(selected))
    return result


def warm_comparison():
    """Observe two follow-up queries after each workflow has admitted source bytes."""
    started = time.perf_counter_ns()
    blobs, errors = read_pinned_source_blobs()
    assert not errors
    source_lines = [(revision, path, blobs[path].data.decode().splitlines())
                    for revision, paths in CORPUS for path in paths]
    ordinary_setup_ms = (time.perf_counter_ns() - started) / 1e6
    started = time.perf_counter_ns()
    discovery = Discovery((DIRECTORY / EXPRESSION_PATH).read_bytes(), (DIRECTORY / MAPPING_PATH).read_bytes())
    symbolic_setup_ms = (time.perf_counter_ns() - started) / 1e6
    results = []
    for question in ("authority", "persistence"):
        began = time.perf_counter_ns()
        ordinary_result = warm_ordinary(question, source_lines)
        ordinary_bytes = len(json.dumps(ordinary_result, ensure_ascii=False).encode())
        ordinary_ms = (time.perf_counter_ns() - began) / 1e6
        began = time.perf_counter_ns()
        symbolic_result = discovery.render(discovery.find(PREDICATES[question]))
        symbolic_bytes = len(json.dumps(symbolic_result, ensure_ascii=False).encode())
        symbolic_ms = (time.perf_counter_ns() - began) / 1e6
        results.append({
            "question": question, "ordinary_ms_with_json": ordinary_ms,
            "ordinary_json_bytes": ordinary_bytes, "ordinary_source_lines": len(ordinary_result),
            "symbolic_ms_with_json": symbolic_ms, "symbolic_json_bytes": symbolic_bytes,
            "symbolic_records": sorted({hit["record"] for hit in symbolic_result["matches"]}),
        })
    return {
        "method": "single in-process observation per topic; distinct admitted snapshots; Python regex on original lines versus field/atom matching and source join; includes JSON encoding",
        "ordinary_snapshot_setup_ms": ordinary_setup_ms, "symbolic_admission_setup_ms": symbolic_setup_ms,
        "results": results,
    }


if __name__ == "__main__":
    if platform.system() != "Darwin":
        raise SystemExit("This comparison records Darwin /usr/bin/time -l receipts")
    runs = [run_fresh("ordinary", "primary", "initial"),
            run_fresh("symbolic", "primary", "initial")]
    for index in range(1, 4):
        order = ("symbolic", "ordinary") if index % 2 else ("ordinary", "symbolic")
        for workflow in order:
            runs.append(run_fresh(workflow, "primary", f"alternating-{index}"))
    for question in ("authority", "persistence"):
        order = ("ordinary", "symbolic") if question == "authority" else ("symbolic", "ordinary")
        for workflow in order:
            runs.append(run_fresh(workflow, question, "follow-up"))
    print(json.dumps({"environment": platform.platform(), "python": sys.version,
                      "note": "fresh process does not establish cold filesystem; initial ordinary baseline already frozen",
                      "runs": runs, "warm_follow_up": warm_comparison()},
                     indent=2, ensure_ascii=False))
