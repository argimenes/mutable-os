"""Ordinary Git source discovery over the approved seven-file Logos corpus.

Owner: the comparison reader. Git searches the exact source files directly,
without any symbolic records or mappings. Results retain original contextual
lines and full revision/path prefixes. Each call runs three Git searches (one per
commit group); no repository or working-tree-wide scan is requested.

Glossary: Witness (../../ontology/glossary.md#term-witness) is a scoped observation.
"""
import argparse
import json
from pathlib import Path
import subprocess
import time

REPO = Path(__file__).resolve().parents[3]
# Each group is a pinned Git commit and the exact approved repository paths.
CORPUS = (
    ("2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85", (
        "metamorphosis/semantica/revisions/persistence-iia.xml",
        "metamorphosis/semantica/revisions/emergence-iib-final.xml",
        "metamorphosis/semantica/revisions/resident-gateways-symbiosis-i.xml",
        "metamorphosis/verification/scry-recovery-ii/acceptance.md",
    )),
    ("345410a91da67182234eaaaf89ff67ab6e26a2be", (
        "metamorphosis/semanticon/instruments/inline-scry/intent.md",
        "metamorphosis/semanticon/architecture/contextual-defensive-proportionality.md",
    )),
    ("8acf042886e084da93187bf5b1dc76f4664b1813", (
        "metamorphosis/semanticon/instruments/inline-scry/specimens/inline-scry-ii/observations.md",
    )),
)
# Authorial question and two follow-up questions fixed before symbolic authoring.
PATTERNS = {
    "primary": r"uncertain|acknowledg|retr(y|ies)|withdraw|creation.only|same.operation|original participant|original participation|exact.*(identity|source)|recover|receipt",
    "authority": r"authorit|grant|admi(t|ss)|qualified|participation|re.read|exact read",
    "persistence": r"native|persist|save|undo|redo|referent|reference",
}


def discover_source(question):
    """Search the same seven pinned files with ordinary Git grep and context.

    question selects a frozen search expression. Return raw source lines
    (with four surrounding lines and commit/path/line locators), commands, exit
    statuses and monotonic elapsed milliseconds. A Git failure is surfaced;
    a status of 1 is a successful search with zero matches.
    """
    started = time.perf_counter_ns()
    searches = []
    for revision, paths in CORPUS:
        command = ["git", "grep", "-n", "-I", "-i", "-E", "-C", "4",
                   "-e", PATTERNS[question], revision, "--", *paths]
        search_start = time.perf_counter_ns()
        result = subprocess.run(command, cwd=REPO, capture_output=True, check=False)
        searches.append({
            "command": command,
            "returncode": result.returncode,
            "elapsed_ms": (time.perf_counter_ns() - search_start) / 1e6,
            "source_output_bytes": len(result.stdout),
            "output": result.stdout.decode("utf-8"),
            "stderr": result.stderr.decode("utf-8"),
        })
    return {
        "question": question,
        "coverage": "seven exact source files, literal regex and context; human source reading required",
        "search_complete": all(s["returncode"] in (0, 1) for s in searches),
        "searches": searches,
        "source_output_bytes": sum(s["source_output_bytes"] for s in searches),
        "elapsed_ms": (time.perf_counter_ns() - started) / 1e6,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("question", choices=PATTERNS)
    arguments = parser.parse_args()
    result = discover_source(arguments.question)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    raise SystemExit(0 if result["search_complete"] else 1)
