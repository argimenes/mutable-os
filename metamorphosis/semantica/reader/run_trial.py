"""Coordinator-only commands for the ratified three-reader experiment.
The assignment and raw receipts stay in private directories outside the reader packets.
Glossary — [Qualification](../../ontology/glossary.md#term-qualification) pairs an
observed result with its packet, prompt, model settings and evidence boundary.
"""

import argparse
import hashlib
from io import BytesIO
import json
import os
from pathlib import Path
import re
import secrets
from zipfile import ZipFile

from corpus import Packet, RESULT_BYTES, ROW_BYTES
from session import (ANSWER_BYTES, FINAL_RESERVE, INPUT_BYTES, SECONDS, SYSTEM, TURN_LIMIT,
                     openai_transport, request_settings, run_reader, save_json, save_once)

HOME_DIR = Path.home() / "Documents/Semantica-II-coordinator"
PACKETS = {
    "A": "48df9a66850589f166c4fcaa09a4d975113a19d5f38c7804456e2302d7e49126",
    "B": "42e4435f6f4d06a12ad08f35b2fd66649abffde9a6a809adbc95eb1ac7422995",
    "C": "fecfcd7e9e63029e251b21a34ebeff3e73092dbbbb564ecfeea3c3c0b961b53b",
}
PROMPT = "33b768040b1fae7faac6394e8c9c71d8c87825bdd16a994cfd8354ec3b543a76"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def checked_bytes(path, expected):
    """Reject drift before decoding a prompt or letting a reader access an archive."""
    data = path.read_bytes()
    if digest(data) != expected:
        raise ValueError(f"digest mismatch: {path.name}")
    return data


def verify_materials(source):
    """Recheck all approved ZIPs and the prompt without any provider access."""
    for arm, expected in PACKETS.items():
        checked_bytes(source / arm / "corpus.zip", expected)
    return checked_bytes(source / "reader-prompt.txt", PROMPT).decode()


def settings():
    """Pin shared messages, limits, schemas and executable runner bytes before assignment."""
    scripts = ("corpus.py", "session.py", "run_trial.py")
    return {"api": "https://api.openai.com/v1/responses", "request": request_settings(),
            "instructions": SYSTEM, "prompt_sha256": PROMPT, "packet_sha256": PACKETS,
            "result_bytes": RESULT_BYTES, "row_bytes": ROW_BYTES, "request_bytes": INPUT_BYTES,
            "answer_bytes": ANSWER_BYTES, "final_reserve_bytes": FINAL_RESERVE, "seconds": SECONDS, "max_completions": TURN_LIMIT,
            "source_sha256": {s: digest(Path(__file__).with_name(s).read_bytes()) for s in scripts}}


def prepare_assignment(output):
    """Randomise one independent reader per arm once. Refuse an existing trial directory."""
    output.mkdir(mode=0o700, parents=True, exist_ok=False)
    arms = list(PACKETS)
    secrets.SystemRandom().shuffle(arms)
    assignment = [{"reader": secrets.token_hex(12), "arm": arm} for arm in arms]
    for folder in ("raw", "review-drafts"):
        (output / folder).mkdir(mode=0o700)
    save_json(output / "assignment.json", {"settings": settings(), "runs": assignment})
    save_once(output / "assignment.sha256", digest((output / "assignment.json").read_bytes()).encode())


def read_assignment(output):
    """Admit only the original cohort, frozen settings and reader-local directory names."""
    data = checked_bytes(output / "assignment.json", (output / "assignment.sha256").read_text())
    plan = json.loads(data)
    runs = plan["runs"]
    ids = [row["reader"] for row in runs]
    if (plan["settings"] != settings() or sorted(r["arm"] for r in runs) != sorted(PACKETS)
            or len(set(ids)) != 3 or any(not re.fullmatch("[a-f0-9]{24}", i) for i in ids)):
        raise ValueError("assignment or configuration drift")
    return runs


def launch_readers(source, output, prompt, transport):
    """Run only unstarted assignments. A retained run directory is a durable dispatch claim."""
    for row in read_assignment(output):
        reader, arm = row["reader"], row["arm"]
        raw = output / "raw" / reader
        if raw.exists():
            print(reader, "already claimed; preserving original")
            continue
        packet = Packet((source / arm / "corpus.zip").read_bytes(), PACKETS[arm])
        result = run_reader(packet, prompt, transport, raw)
        # Coordinator reviews these candidates for citation/wording leakage before scoring.
        draft = output / "review-drafts" / (reader + ".txt")
        save_once(draft, (raw / "answer.txt").read_bytes())
        draft.chmod(0o600)
        print(reader, result["status"], flush=True)
        if result["status"] not in ("stop", "length", "refusal", "timeout", "content_filter"):
            raise RuntimeError("Stopped on a recorded infrastructure or protocol event; inspect private receipts.")


def seal_blinded_copies(output):
    """Release operator-reviewed text only. Raw records and the condition map stay private."""
    runs = read_assignment(output)
    copies = [(r["reader"], (output / "review-drafts" / (r["reader"] + ".txt")).read_bytes()) for r in runs]
    if any(not (output / "raw" / reader / "result.json").is_file() for reader, _ in copies):
        raise ValueError("unresolved trial record; document disposition before scoring")
    blinded = output / "blinded"
    blinded.mkdir(mode=0o700, exist_ok=False)
    for reader, data in sorted(copies):
        save_once(blinded / (reader + ".txt"), data)
    blinded.chmod(0o500)


def check_api_with_dummy(transport, directory):
    """Check actual model access on one harmless document. Never load a trial packet or prompt."""
    archive = BytesIO()
    with ZipFile(archive, "w") as packet:
        packet.writestr("orchard.txt", "Pear trees bloom here.\n")
    data = archive.getvalue()
    result = run_reader(Packet(data, digest(data)),
                        "Use list to find the file, search for bloom and read the file. Report what blooms.",
                        transport, directory)
    observed = {json.loads(f.read_bytes())["name"] for f in directory.glob("*-retrieval.json")}
    if result["status"] != "stop" or observed != {"list", "search", "read"}:
        raise RuntimeError("Dummy API preflight incomplete. Inspect its separate receipts.")
    print("Live dummy preflight passed.", directory)


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["verify", "prepare", "launch", "seal-blind", "check-api"])
    parser.add_argument("--packets", type=Path, default=HOME_DIR / "readiness-candidate-01")
    parser.add_argument("--trial", type=Path, default=HOME_DIR / "trial-01-responses")
    args = parser.parse_args()
    if args.action in ("launch", "check-api"):
        key = os.environ.get("OPENAI_API_KEY")
        if not key:
            parser.exit(2, "OPENAI_API_KEY is required for a live API call. No request sent.\n")
        transport = openai_transport(key)
        if args.action == "check-api":
            check_api_with_dummy(transport, args.trial.parent / ("dummy-api-" + secrets.token_hex(6)))
            return
    prompt = verify_materials(args.packets)
    if args.action == "verify":
        print("Verified three ratified packets and the exact reader prompt.")
    elif args.action == "prepare":
        prepare_assignment(args.trial)
        print("Assignment sealed in", args.trial)
    elif args.action == "seal-blind":
        seal_blinded_copies(args.trial)
    else:
        launch_readers(args.packets, args.trial, prompt, transport)


if __name__ == "__main__":
    main()
