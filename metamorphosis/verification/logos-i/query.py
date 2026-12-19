"""Read-only Logos I discovery for the approved seven-file source corpus.

Owner: the local invocation. Admit one bounded standalone expression artifact,
one external association file and seven exact Git source objects. Keep parsed
nodes, verified mappings and both directional lookups only through this
invocation. No expression is executed; no target, source or register is written.

Glossary:
- Standoff property (../../ontology/glossary.md#concept-standoff-property):
  independently authored association to a named target.
- Position/range (../../ontology/glossary.md#concept-position): here zero-based,
  half-open byte extents within the exact pinned UTF-8 file.
- Witness (../../ontology/glossary.md#term-witness): scoped original observation.
- Bounded work (../../ontology/glossary.md#term-bounded-work): work charged to the
  seven approved source files and bounded expression/association artifacts.
"""
import argparse
from collections import defaultdict
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import re
import subprocess
import time
import xml.etree.ElementTree as ET

from ordinary import CORPUS, REPO

VERIFICATION_DIR = Path(__file__).resolve().parent
EXPRESSION_PATH = "specimen/obligations.sexp"
MAPPING_PATH = "specimen/mappings.json"
ARTIFACT_ID = "logos:obligations"
MAX_EXPRESSION_BYTES = 64 * 1024
# Local experiment limits, selected to comfortably admit ten curated records.
MAX_MAPPING_BYTES = 128 * 1024
MAX_DEPTH = 4
MAX_RECORDS = 16
MAX_ASSOCIATIONS = 64
MAX_QUERY_PREDICATES = 16
SYMBOL = re.compile(r"[A-Za-z][A-Za-z0-9._:-]*\Z")
TOKEN = re.compile(rb"\s+|[()]|[A-Za-z][A-Za-z0-9._:-]*")
COMMIT = re.compile(r"[0-9a-f]{40}\Z")
FIELDS = frozenset(("scope", "condition", "outcome", "guard", "observation", "limitation"))
MARKERS = frozenset(("requirement", "acceptance", "DECISION(Iian)", "PROPOSE(Astra)", "observation"))
CORRESPONDENCE = frozenset(("full", "partial", "derived", "disputed"))
PINNED_FILES = tuple((revision, path) for revision, paths in CORPUS for path in paths)
@dataclass(frozen=True)
class MarkdownAddress:
    """Declared semantic locator and complete context boundaries for a selected record.

    Markers are the exact unique original text in the admitted file; None for the
    end marker means the end of the current source row, None for context start
    means file byte zero, and None for context end means the record end.
    """
    # Unique basename within the seven admitted paths.
    filename: str
    # Exact authored marker identifying the record in that source file.
    locator: str
    # Authorial disposition as written or established by that source section.
    marker: str
    # Exclusive boundary anchored by named text, or the end of the record row.
    end_marker: str | None
    # Inclusive context boundary anchored by text, or the start of the file.
    context_start: str | None
    # Exclusive context boundary anchored by text, or the complete record end.
    context_end: str | None


# The small approved Markdown source slice has explicit named record/context
# boundaries. These are source locators, not a second authoritative requirement
# register. A shortened excerpt must not retain verified correspondence.
MARKDOWN_RECORDS = {
    "scry-workstation:accepted-scope": MarkdownAddress(
        "acceptance.md", "## Accepted scope", "acceptance",
        "## Integration and reproducibility", None, None),
    "inline-scry:IS-25": MarkdownAddress(
        "intent.md", "DECISION(Iian) [IS-25]", "DECISION(Iian)",
        "DECISION(Iian) [IS-26]", "## Inline Scry II · instantaneous Create and Link", None),
    "inline-scry:IS-26": MarkdownAddress(
        "intent.md", "DECISION(Iian) [IS-26]", "DECISION(Iian)",
        "[Inline Scry II brief]", "## Inline Scry II · instantaneous Create and Link", None),
    "semanticon:ContextualDefensiveProportionality": MarkdownAddress(
        "contextual-defensive-proportionality.md",
        "PROPOSE(Astra) Candidate canonical registration:", "PROPOSE(Astra)",
        "## Glossary", None, None),
    "inline-scry-ii:L2-4": MarkdownAddress(
        "observations.md", "| L2-4 |", "observation", None,
        "## L2-1–5 actual observations", "## Source and authority journey"),
    "inline-scry-ii:L2-5": MarkdownAddress(
        "observations.md", "| L2-5 |", "observation", None,
        "## L2-1–5 actual observations", "## Source and authority journey"),
}

# Scope and authority categories fixed for the approved source slice. They are
# validated against the original locator and marker; exact source text remains
# the authority for nuance. Free-text interpretive notes are never certified.
SOURCE_CLASSIFICATION = {
    "requirement": ("adopted-revision", "declared-assertion-scope", "requirement", "requirement-not-witness"),
    "acceptance": ("phase-ii-human-approval-iii", "accepted-workstation", "acceptance", "accepted-scoped-witness"),
    "DECISION(Iian)": ("human-prototype-decision", "inline-ii-prototype", "scope-limited-decision", "exploratory-intent"),
    "PROPOSE(Astra)": ("pending-canonical-review", "candidate-generic-with-inline-ii-trial", "proposal", "proposed-correspondence"),
    "observation": ("reported-exploratory-execution", "inline-ii-disposable-cabinet", "observation", "scoped-exploratory-witness"),
}

# Literal vocabulary fixed with the initial formalisation. A query may use
# an unseen literal atom, but stored expressions must use these declared terms.
VOCABULARY = frozenset("""
accepted-scoped-witness accepted-workstation acknowledged-commit actor-declaration
actual-changed-native-link actual-changed-receipt admitted-current-nominee
admitted-uncertain-operation atomic-native-undo authored-knowledge-reference
canonical-adoption-pending capability-invocation capture-original-participant
change-only-through-authorised-document-mutation checked-native-publisher cold-reopen
confirmed-receipt-retained controlled-transport-observation creation-only-role
current-page-and-nomination deliberate-same-name-permitted disclose-residual-risk
distinguish-absence-from-unavailable
distinguish-identification-authentication-authorisation-attribution
distinguish-recovery-withdrawal-abandonment distinguish-unknown-from-success-and-failure
dropped-real-response eligible-authoring-context eligible-document-source equivalent-retry
escape-withdrew-source exact-intended-entity exact-intended-extent exact-native-source
exact-reference-authorship explicit-create-gesture explicit-manual-save
explicit-reference-authorship explicit-save-request explicit-selection
focused-preinstall-refusal fresh-confirmation fresh-explicit-link held-real-response
host-committed immutable-expected-absence-request independent-document-validity-edit-save
independent-receipt-settlement independent-session inline-ii-observation
inline-ii-prototype interaction-retirement known-page-supersession legal-range manual-save
material-preferred-name-change native-file-persistence native-link-failure
native-only-undo-redo native-receipt-evidence native-revision-eight native-revision-seven
native-undo-redo navigation-away no-automatic-native-write no-broad-writer-grant
no-claim-current-referent-currency no-global-owner-contract-change no-graph-lookup-on-save
no-graph-write no-implicit-document-mutation no-mode-resurrection
no-other-unresolved-cabinet-operation no-second-receipt-owner no-stale-native-link
omit-repeat-referent-read one-native-file-replace original-entity-survived owner-grant
participation-and-capability presentation-retired preserve-authored-reference
preserve-committed-property-validity preserve-created-entity preserve-operation-identity
preserve-request prevent-new-logical-mutation profile-selection proportionality-review
proportionate-defensive-measures qualified-entity-key recoverable-commit referent-missing
referent-restored referent-retired referent-unavailable refuse-ineligible-work
refuse-stale-link refuse-substituted-superseded-target registered-provider
respect-known-withdrawal retain-authored-integrity retain-confirmed-receipt
retain-original-attribution retain-recovery retire-only-owned-session
retirement-before-commit round-preserve-wording same-confirmed-target
same-original-participation seed-file-unchanged-until-save six-qualified-references
source-withdrawn square-observed-name surviving-overlap uncertain-acknowledgement
unchanged-native-revision use-confirmed-target use-observed-qualified-nominee
valid-captured-name
""".split())


def digest(data):
    """SHA-256 identifies exact bytes, separate from semantic identity."""
    return hashlib.sha256(data).hexdigest()


def git_blob(data):
    """Compute this SHA-1 Git repository's blob ID without writing an object."""
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def elapsed(started):
    return (time.perf_counter_ns() - started) / 1e6


def read_bounded_file(path, limit):
    """Read at most the permitted bytes plus one overflow sentinel."""
    with path.open("rb") as stream:
        data = stream.read(limit + 1)
    if len(data) > limit:
        raise ValueError(f"{path.name} exceeds its byte bound")
    return data


@dataclass(frozen=True)
class Node:
    """One inert token or parenthesised list in the expression artifact."""
    # Bounds count bytes from the start of the exact expression file.
    start: int
    end: int
    # Atom is a literal string; lists contain child nodes in parsed order.
    value: str | tuple


@dataclass(frozen=True)
class Record:
    """One named parsed root with its unique named constituent and field indexes."""
    # Root node spans the complete record including parentheses.
    root: Node
    # Key is the stable clause name within this record; value is its raw AST node.
    clauses: dict[str, Node]
    # For each clause, named fields map to tuples of literal symbol values.
    fields: dict[str, dict[str, tuple[str, ...]]]


def parse_lists(data):
    """Parse bounded ASCII list data once, retaining revision-local byte extents.

    Iterative stack avoids recursion on untrusted depth. Every non-whitespace
    byte must belong to a permitted token; unbalanced lists, unapproved syntax,
    atoms outside a root and limits fail before any mappings are admitted.
    """
    if len(data) > MAX_EXPRESSION_BYTES or not data.isascii():
        raise ValueError("expression bytes exceed bound or contain non-ASCII")
    roots = []
    stack = []
    cursor = 0
    for token in TOKEN.finditer(data):
        start, end = token.span()
        if start != cursor:
            raise ValueError(f"unrecognised expression token at byte {cursor}")
        cursor = end
        value = token.group()
        if value.isspace():
            continue
        if value == b"(":
            if len(stack) >= MAX_DEPTH:
                raise ValueError("expression nesting exceeds bound")
            stack.append((start, []))
        elif value == b")":
            if not stack:
                raise ValueError(f"unmatched ')' at byte {start}")
            begin, children = stack.pop()
            node = Node(begin, end, tuple(children))
            if stack:
                stack[-1][1].append(node)
            else:
                roots.append(node)
                if len(roots) > MAX_RECORDS:
                    raise ValueError("record count exceeds bound")
        else:
            if not stack:
                raise ValueError(f"atom outside a root at byte {start}")
            stack[-1][1].append(Node(start, end, value.decode("ascii")))
    if cursor != len(data) or stack:
        raise ValueError(f"unrecognised trailing bytes or unclosed list at byte {cursor}")
    if not roots:
        raise ValueError("no expression records")
    return roots


def list_members(node, head=None, minimum=2):
    """Require a nonempty list with a literal head and optional declared name."""
    if not isinstance(node.value, tuple) or len(node.value) < minimum:
        raise ValueError("invalid list arity")
    members = node.value
    if not isinstance(members[0].value, str) or (head and members[0].value != head):
        raise ValueError(f"expected {head or 'literal list head'}")
    return members


def parse_records(data):
    """Validate the declared record/clause/field grammar and build named lookups.

    Only the fixed literal vocabulary is accepted as field values. Duplicate
    record, clause or field names are ambiguous and fail the entire artifact.
    """
    records = {}
    for root in parse_lists(data):
        members = list_members(root, "record", 3)
        name = members[1].value
        if not isinstance(name, str) or not name.startswith("logos:") or name == "logos:" or name in records:
            raise ValueError("invalid or duplicate qualified record identity")
        clauses = {}
        fields_by_clause = {}
        for clause in members[2:]:
            parts = list_members(clause, "clause", 3)
            clause_name = parts[1].value
            if not isinstance(clause_name, str) or clause_name in clauses:
                raise ValueError(f"invalid or duplicate clause identity in {name}")
            fields = {}
            for field in parts[2:]:
                items = list_members(field)
                field_name = items[0].value
                values = tuple(item.value for item in items[1:])
                if field_name not in FIELDS or field_name in fields:
                    raise ValueError(f"invalid or duplicate field {field_name} in {name}/{clause_name}")
                if any(not isinstance(value, str) or value not in VOCABULARY for value in values):
                    raise ValueError(f"undeclared field value in {name}/{clause_name}/{field_name}")
                fields[field_name] = values
            clauses[clause_name] = clause
            fields_by_clause[clause_name] = fields
        records[name] = Record(root, clauses, fields_by_clause)
    return records


@dataclass(frozen=True)
class SourceBlob:
    """Exact Git object for one admitted source revision/path pair."""
    # Git blob ID reported by the fixed batch process.
    blob: str
    # Immutable original bytes retained through source retrieval and query output.
    data: bytes


def read_pinned_source_blobs():
    """Read each of the seven approved revision/path objects in one Git process.

    Return source path → SourceBlob and individual unavailable-source reasons.
    User input never enters Git arguments or its batch requests. The object
    header and length delimit exact bytes; missing sources stay unresolved.
    """
    requests = b"".join(f"{revision}:{path}\n".encode() for revision, path in PINNED_FILES)
    result = subprocess.run(["git", "cat-file", "--batch"], input=requests,
                            capture_output=True, cwd=REPO, check=False)
    if result.returncode:
        raise ValueError(f"Git batch refused: {result.stderr.decode(errors='replace').strip()}")
    blobs = {}
    errors = {}
    cursor = 0
    for revision, path in PINNED_FILES:
        line_end = result.stdout.find(b"\n", cursor)
        if line_end < cursor:
            raise ValueError("truncated Git batch header")
        header = result.stdout[cursor:line_end].split()
        cursor = line_end + 1
        if header[-1:] == [b"missing"]:
            errors[path] = "pinned source object is unavailable"
            continue
        if len(header) != 3 or header[1] != b"blob":
            raise ValueError("unexpected Git batch response type")
        size = int(header[2])
        data = result.stdout[cursor:cursor + size]
        cursor += size
        if result.stdout[cursor:cursor + 1] != b"\n" or len(data) != size:
            raise ValueError("truncated Git batch blob")
        cursor += 1
        blobs[path] = SourceBlob(header[0].decode("ascii"), data)
    if cursor != len(result.stdout):
        raise ValueError("unexpected extra Git batch data")
    return blobs, errors


def require_fields(obj, fields, optional=()):
    """Require an exact declared object shape; unknown metadata is unresolved."""
    if not isinstance(obj, dict) or set(fields) - obj.keys() or obj.keys() - set(fields) - set(optional):
        raise ValueError("invalid metadata fields")


def checked_extent(data, extent):
    """Validate half-open UTF-8 byte bounds and exact raw content digest."""
    require_fields(extent, ("start", "end", "sha256"))
    start, end = extent["start"], extent["end"]
    if type(start) is not int or type(end) is not int or not 0 <= start < end <= len(data):
        raise ValueError("invalid byte extent")
    fragment = data[start:end]
    if digest(fragment) != extent["sha256"]:
        raise ValueError("extent digest mismatch")
    fragment.decode("utf-8", errors="strict")
    return fragment


def checked_source_file(entry, blobs):
    """Admit one declared immutable file only if its revision and digest match."""
    require_fields(entry, ("revision", "path", "git_blob", "sha256", "bytes"))
    revision, path = entry["revision"], entry["path"]
    if (revision, path) not in PINNED_FILES:
        raise ValueError("source file is outside the approved corpus")
    blob = blobs.get(path)
    if not blob:
        raise ValueError("pinned source unavailable")
    if (blob.blob != entry["git_blob"] or digest(blob.data) != entry["sha256"]
            or len(blob.data) != entry["bytes"]):
        raise ValueError("pinned source revision or file digest mismatch")
    return blob


def require_unique_marker(data, marker):
    """Resolve an approved original marker uniquely in the admitted source bytes."""
    encoded = marker.encode("utf-8")
    if data.count(encoded) != 1:
        raise ValueError("original Markdown record/context marker is missing or ambiguous")
    return data.index(encoded)


def verify_markdown_address(data, endpoint):
    """Check identity, actual source marker and complete approved source/context extents.

    Exact bytes alone would accept a rehashed bare marker as correspondence.
    Check the selected original record's declared boundaries independently.
    """
    address = MARKDOWN_RECORDS.get(endpoint["identity"])
    if not address or (address.filename, address.locator, address.marker) != (
            Path(endpoint["path"]).name, endpoint["locator"], endpoint["marker"]):
        raise ValueError("Markdown identity and declared marker mismatch")
    start = require_unique_marker(data, address.locator)
    end = (require_unique_marker(data, address.end_marker) if address.end_marker
           else data.index(b"\n", start))
    context_start = require_unique_marker(data, address.context_start) if address.context_start else 0
    context_end = require_unique_marker(data, address.context_end) if address.context_end else end
    if (endpoint["extent"]["start"], endpoint["extent"]["end"]) != (start, end):
        raise ValueError("Markdown record extent differs from its complete declared source")
    if (endpoint["context"]["start"], endpoint["context"]["end"]) != (context_start, context_end):
        raise ValueError("Markdown source context differs from its complete declared context")


def verify_evidence_roles(endpoint, data):
    """Verify mandatory executable/evidence roles against the pinned source.

    A hash that occurs elsewhere in the file may identify architecture or an
    earlier experiment. The exact accepted-scope table or observed execution
    header names the actual role. An exploratory observation's evidence pin
    is the exact source revision containing that observed record.
    """
    marker = endpoint["marker"]
    if marker == "acceptance":
        tested = re.findall(rb"(?m)^\| Tested Phase II executable \| `([0-9a-f]{40})` \|$", data)
        evidence = re.findall(rb"(?m)^\| Original Phase II evidence and review \| `([0-9a-f]{40})` \|$", data)
    elif marker == "observation":
        tested = re.findall(rb"(?m)^Tested source `([0-9a-f]{40})` descends", data)
        evidence = [endpoint["revision"].encode("ascii")]
    else:
        if "tested_revision" in endpoint or "evidence_revision" in endpoint:
            raise ValueError("this source marker cannot confer runtime evidence roles")
        return
    if len(tested) != 1 or len(evidence) != 1:
        raise ValueError("source lacks unique tested executable and evidence role locators")
    if (endpoint.get("tested_revision"), endpoint.get("evidence_revision")) != (
            tested[0].decode("ascii"), evidence[0].decode("ascii")):
        raise ValueError("tested executable or evidence revision role mismatch")


def verify_source_endpoint(endpoint, files, blobs, xml_assertions):
    """Locate a named original assertion or authorial Markdown record.

    Return the verified source excerpt and independently checked surrounding
    context. The marker is required exactly once in its actual file. XML's
    original assertion ID is also verified independently of the byte extent.
    Validation never establishes the correctness of the correspondence prose.
    """
    require_fields(endpoint, ("identity", "path", "revision", "locator", "extent",
                              "context", "marker", "authority", "scope", "modality",
                              "evidence_status", "interpretive_note"), ("tested_revision", "evidence_revision"))
    identity, path, revision = endpoint["identity"], endpoint["path"], endpoint["revision"]
    if not isinstance(identity, str) or not SYMBOL.fullmatch(identity):
        raise ValueError("invalid source identity")
    entry = files.get(path)
    if not entry or entry["revision"] != revision or path not in blobs:
        raise ValueError("source endpoint revision is unadmitted")
    if endpoint["marker"] not in MARKERS:
        raise ValueError("undeclared source marker")
    category = tuple(endpoint[field] for field in ("authority", "scope", "modality", "evidence_status"))
    if SOURCE_CLASSIFICATION.get(endpoint["marker"]) != category:
        raise ValueError("source authority, scope, modality or evidence classification mismatch")
    if not isinstance(endpoint["interpretive_note"], str) or not endpoint["interpretive_note"]:
        raise ValueError("missing authored interpretive note")
    if any(not COMMIT.fullmatch(endpoint[field]) for field in ("tested_revision", "evidence_revision") if field in endpoint):
        raise ValueError("invalid evidence pin")
    data = blobs[path].data
    excerpt = checked_extent(data, endpoint["extent"])
    context = checked_extent(data, endpoint["context"])
    if not (endpoint["context"]["start"] <= endpoint["extent"]["start"]
            and endpoint["extent"]["end"] <= endpoint["context"]["end"]):
        raise ValueError("source context does not contain its extent")
    locator = endpoint["locator"]
    if not isinstance(locator, str) or not locator:
        raise ValueError("invalid source locator")
    if path.endswith(".xml"):
        assertion_id = identity.removeprefix("assertion:")
        matches = xml_assertions[path].get(assertion_id, [])
        if identity != f"assertion:{locator}" or locator != assertion_id or len(matches) != 1:
            raise ValueError("source assertion ID is missing or ambiguous")
        element = ET.fromstring(excerpt)
        if (element.tag != "assertion" or element.get("id") != assertion_id
                or element.get("modality") != "requirement"
                or endpoint["marker"] != "requirement" or endpoint["modality"] != "requirement"):
            raise ValueError("assertion extent or modality mismatch")
        # The resident revision header qualifies its source's staged witness
        # scope. Retain that context, rather than treating bare modality as proof.
        context_start = 0 if path.endswith("/resident-gateways-symbiosis-i.xml") else endpoint["extent"]["start"]
        if (endpoint["context"]["start"], endpoint["context"]["end"]) != (context_start, endpoint["extent"]["end"]):
            raise ValueError("assertion context does not preserve the declared source scope")
    else:
        verify_markdown_address(data, endpoint)
    verify_evidence_roles(endpoint, data)
    return excerpt.decode(), context.decode()


def verified_target(data, records, target):
    """Resolve a stable root/clause name and verify exact target byte extent."""
    require_fields(target, ("record", "extent"), ("clause",))
    record = records.get(target["record"])
    if not record:
        raise ValueError("unknown expression identity")
    clause = target.get("clause")
    node = record.root if clause is None else record.clauses.get(clause)
    if not node:
        raise ValueError("unknown constituent identity")
    endpoint = target["extent"]
    checked_extent(data, endpoint)
    if endpoint["start"] != node.start or endpoint["end"] != node.end:
        raise ValueError("target extent does not identify the named node")
    return target["record"], clause


def parse_mapping_data(data):
    """Decode the bounded JSON sidecar, rejecting ambiguous duplicate keys."""
    if len(data) > MAX_MAPPING_BYTES:
        raise ValueError("mapping bytes exceed experiment bound")

    def unique_members(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError(f"duplicate mapping property {key}")
            result[key] = value
        return result

    document = json.loads(data, object_pairs_hook=unique_members)
    require_fields(document, ("artifact", "files", "sources", "associations"))
    for key in ("files", "sources", "associations"):
        if not isinstance(document[key], list):
            raise ValueError(f"{key} must be a list")
    if len(document["files"]) != len(PINNED_FILES) or len(document["sources"]) > MAX_ASSOCIATIONS or len(document["associations"]) > MAX_ASSOCIATIONS:
        raise ValueError("mapping corpus or association count exceeds approved bounds")
    return document


class Discovery:
    """Invocation-local admitted data and source/target lookup ownership.

    No live data is reused across invocations. Association validation records a
    stale reason before any discovery; only verified edges enter the lookups.
    Independently verified historical source text can accompany an unresolved
    mapping, without claiming verified correspondence.
    """

    def __init__(self, expression_bytes, mapping_bytes):
        # Exact expression bytes used by both parsed extents and output.
        self.expression_bytes = expression_bytes
        # Named root and clause indexes; only valid parsed grammar is retained.
        started = time.perf_counter_ns()
        self.records = parse_records(expression_bytes)
        # Monotonic milliseconds for parsing and validating just expression data.
        self.parse_ms = elapsed(started)
        # Count of original sidecar bytes admitted by this invocation.
        self.mapping_bytes = len(mapping_bytes)
        started = time.perf_counter_ns()
        self.mapping = parse_mapping_data(mapping_bytes)
        # Monotonic milliseconds for sidecar JSON decoding and shape admission.
        self.mapping_decode_ms = elapsed(started)
        started = time.perf_counter_ns()
        # Exact source blobs retained once per admitted path, and source-file errors.
        self.blobs, self.file_errors = read_pinned_source_blobs()
        # Monotonic milliseconds for the one Git batch and blob response decode.
        self.git_read_ms = elapsed(started)
        # Source identity → (metadata, original excerpt, original context).
        self.sources = {}
        # Per-endpoint problems do not silently invalidate unaffected mappings.
        self.source_errors = {}
        # Verified associations in both directions, one shared record per edge.
        self.by_target = defaultdict(list)
        self.by_source = defaultdict(list)
        self.association_errors = []
        started = time.perf_counter_ns()
        self.admit_sources()
        self.admit_associations()
        # Monotonic milliseconds for source/association validation and lookup assembly.
        self.validation_ms = elapsed(started)

    def admit_sources(self):
        """Check every declared pinned file and each distinctly addressed source.

        Decode each XML source once for the assertion index. Invalid endpoints
        remain in error coverage while independent endpoints can still verify.
        """
        files = {}
        xml_assertions = {}
        invalid_paths = set()
        for entry in self.mapping["files"]:
            path = entry.get("path") if isinstance(entry, dict) else None
            if not isinstance(path, str) or path in files or path in invalid_paths:
                raise ValueError("invalid or duplicate source file declaration")
            try:
                blob = checked_source_file(entry, self.blobs)
                if path.endswith(".xml"):
                    root = ET.fromstring(blob.data)
                    assertions = defaultdict(list)
                    for element in root.findall(".//assertion"):
                        assertions[element.get("id")].append(element)
                    xml_assertions[path] = assertions
                else:
                    blob.data.decode("utf-8")
                files[path] = entry
            except (ValueError, TypeError, KeyError, ET.ParseError, UnicodeError) as error:
                self.file_errors[path] = str(error)
                invalid_paths.add(path)
        for _, expected_path in PINNED_FILES:
            if expected_path not in files:
                self.file_errors.setdefault(expected_path, "approved source has no admitted declaration")
        for endpoint in self.mapping["sources"]:
            identity = endpoint.get("identity") if isinstance(endpoint, dict) else None
            if not isinstance(identity, str) or identity in self.sources or identity in self.source_errors:
                raise ValueError("invalid or ambiguous source identity declaration")
            try:
                excerpt, context = verify_source_endpoint(endpoint, files, self.blobs, xml_assertions)
                self.sources[identity] = (endpoint, excerpt, context)
            except (ValueError, TypeError, KeyError, ET.ParseError, UnicodeError) as error:
                self.source_errors[identity] = str(error)

    def admit_associations(self):
        """Verify independent association identities and their exact endpoints.

        Artifact digest mismatch affects every target. A malformed edge is
        recorded as unresolved and never placed in either verified lookup.
        """
        artifact = self.mapping["artifact"]
        require_fields(artifact, ("identity", "path", "sha256", "git_blob"))
        if artifact["identity"] != ARTIFACT_ID or artifact["path"] != EXPRESSION_PATH:
            raise ValueError("unadmitted expression artifact")
        artifact_digest = digest(self.expression_bytes)
        artifact_matches = (artifact["sha256"] == artifact_digest
                            and artifact["git_blob"] == git_blob(self.expression_bytes))
        seen = set()
        for association in self.mapping["associations"]:
            identifier = association.get("id") if isinstance(association, dict) else None
            if not isinstance(identifier, str) or not SYMBOL.fullmatch(identifier) or identifier in seen:
                raise ValueError("invalid or ambiguous association identity")
            seen.add(identifier)
            try:
                require_fields(association, ("id", "relation", "target", "disposition", "rationale"),
                               ("source", "annotation_kind"))
                if not artifact_matches:
                    raise ValueError("target artifact revision/digest mismatch; reattachment needs review")
                key = verified_target(self.expression_bytes, self.records, association["target"])
                relation = association["relation"]
                source = association.get("source")
                if relation not in ("correspondence", "annotation"):
                    raise ValueError("unrecognised association relation")
                if association["disposition"] not in CORRESPONDENCE or not isinstance(association["rationale"], str) or not association["rationale"]:
                    raise ValueError("missing correspondence disposition or rationale")
                if relation == "correspondence" and (not source or "annotation_kind" in association):
                    raise ValueError("correspondence must declare its source")
                if relation == "annotation" and association.get("annotation_kind") not in ("witness-support", "review-limitation"):
                    raise ValueError("unrecognised independent annotation kind")
                if source is not None and source not in self.sources:
                    raise ValueError(f"source endpoint unavailable: {source}")
                self.by_target[key].append(association)
                if source is not None:
                    self.by_source[source].append(association)
            except (ValueError, TypeError, KeyError, UnicodeError) as error:
                self.association_errors.append({"id": identifier, "status": "unresolved",
                                                "reason": str(error), "association": association})

    def coverage(self):
        """Return current verified coverage and explicit unknown/unresolved work."""
        unmapped = [
            key for key in self.records
            if not any(edge["relation"] == "correspondence" for edge in self.by_target.get((key, None), []))
        ]
        return {
            "scope": "seven pinned source files; only selected records formalised; other obligations and evidence may exist",
            "source_files_expected": len(PINNED_FILES),
            "source_files_verified": len(PINNED_FILES) - sum(path in self.file_errors for _, path in PINNED_FILES),
            "records_parsed": len(self.records),
            "clauses_parsed": sum(len(record.clauses) for record in self.records.values()),
            "associations_declared": len(self.mapping["associations"]),
            "associations_verified": sum(len(edges) for edges in self.by_target.values()),
            "unmapped_records": unmapped,
            "file_errors": self.file_errors,
            "source_errors": self.source_errors,
            "association_errors": self.association_errors,
            "coverage_complete": False,
        }

    def find(self, conditions, marker=None):
        """Match exact atoms in named fields, with union and optional marker filter.

        Scan each clause once. Deduplicate a clause satisfying multiple predicates.
        Marker filter consults its verified correspondence, not expression text.
        Return named hits; the caller joins source and independent associations.
        """
        hits = []
        for name, record in self.records.items():
            for clause, fields in record.fields.items():
                matched = [(field, atom) for field, atom in conditions if atom in fields.get(field, ())]
                if not matched:
                    continue
                edges = self.by_target.get((name, None), []) + self.by_target.get((name, clause), [])
                if marker and not any(edge["relation"] == "correspondence"
                                      and self.sources[edge["source"]][0]["marker"] == marker for edge in edges):
                    continue
                hits.append((name, clause, matched))
        return hits

    def render(self, hits, only_edges=None, requested_revision=None):
        """Join named hits to source context and independent verified associations.

        Shared source excerpts and identical context extents are emitted once per
        response. A requested different source revision remains unresolved; only
        the pinned historical bytes are returned as historical. No reattachment.
        """
        matches = []
        sources = {}
        contexts = {}
        edge_index = {}
        for name, clause, matched in hits:
            record = self.records[name]
            node = record.root if clause is None else record.clauses[clause]
            edges = list(self.by_target.get((name, None), []))
            if clause is not None:
                edges.extend(self.by_target.get((name, clause), []))
            if only_edges is not None:
                edges = [edge for edge in edges if edge["id"] in only_edges]
            edge_ids = []
            for edge in edges:
                edge_ids.append(edge["id"])
                item = dict(edge)
                item["status"] = "verified-bytes-and-identities"
                source_id = edge.get("source")
                if source_id is not None:
                    endpoint, excerpt, context = self.sources[source_id]
                    if requested_revision and endpoint["revision"] != requested_revision:
                        item["status"] = "stale-requested-revision; historical-pin-only"
                    context_key = f'{endpoint["revision"]}:{endpoint["path"]}:{endpoint["context"]["start"]}:{endpoint["context"]["end"]}'
                    if endpoint["context"] == endpoint["extent"]:
                        context_key = None
                    else:
                        contexts.setdefault(context_key, context)
                    sources.setdefault(source_id, {
                        **endpoint, "excerpt": excerpt, "context_key": context_key,
                        "interpretive_note_status": "authored explanation; compare original source for semantic fidelity",
                        "git_blob": self.blobs[endpoint["path"]].blob,
                        "source_sha256": next(entry["sha256"] for entry in self.mapping["files"]
                                              if entry["path"] == endpoint["path"]),
                    })
                edge_index[edge["id"]] = item
            matches.append({
                "record": name, "clause": clause, "matched_fields": matched,
                "expression": self.expression_bytes[node.start:node.end].decode("ascii"),
                "extent": {"start": node.start, "end": node.end},
                "association_ids": edge_ids,
            })
        coverage = self.coverage()
        stale = any(edge["status"].startswith("stale") for edge in edge_index.values())
        has_errors = any(coverage[key] for key in ("file_errors", "source_errors", "association_errors", "unmapped_records"))
        status = "unresolved-or-partial" if stale or has_errors else "selected-coverage"
        return {
            "status": status, "coverage": coverage, "matches": matches,
            "associations": edge_index, "sources": sources, "contexts": contexts,
            "work": {
                "expression_bytes_read": len(self.expression_bytes),
                "mapping_bytes_read": self.mapping_bytes,
                "source_bytes_read": sum(len(blob.data) for blob in self.blobs.values()),
                "git_batch_processes": 1,
                "source_files_read": len(self.blobs),
                "clauses_parsed": coverage["clauses_parsed"],
                "associations_checked": coverage["associations_declared"],
                "matches": len(matches),
                "source_excerpt_bytes": sum(len(source["excerpt"].encode()) for source in sources.values()),
                "source_context_bytes": sum(len(value.encode()) for value in contexts.values()),
                "parse_ms": self.parse_ms,
                "mapping_decode_ms": self.mapping_decode_ms,
                "git_read_ms": self.git_read_ms,
                "validation_ms": self.validation_ms,
            },
        }

    def from_source(self, identity, requested_revision=None):
        """Resolve a qualified source identity through reciprocal verified edges."""
        edges = self.by_source.get(identity, [])
        hits = [(edge["target"]["record"], edge["target"].get("clause"), []) for edge in edges]
        # Distinct associations may share a node; render each node only once.
        unique = {(name, clause): (name, clause, matched) for name, clause, matched in hits}
        return self.render(list(unique.values()), {edge["id"] for edge in edges}, requested_revision)

    def from_target(self, identity, clause=None):
        """Retrieve original sources and independent annotations for a named node."""
        record = self.records.get(identity)
        if record is None or (clause is not None and clause not in record.clauses):
            return self.render([])
        return self.render([(identity, clause, [])])


def query_conditions(arguments):
    """Parse user-supplied field/atom predicates as inert literal data."""
    conditions = []
    if arguments.field or arguments.atom:
        if not arguments.field or not arguments.atom:
            raise ValueError("--field and --atom must appear together")
        conditions.append((arguments.field, arguments.atom))
    for match in arguments.match:
        field, separator, atom = match.partition("=")
        if not separator:
            raise ValueError("--match requires field=atom")
        conditions.append((field, atom))
    if (not conditions or len(conditions) > MAX_QUERY_PREDICATES
            or any(field not in FIELDS or not SYMBOL.fullmatch(atom) for field, atom in conditions)):
        raise ValueError("query needs valid named fields and literal atoms")
    return conditions


def main():
    """Read fixed local artifacts and return structured results or honest failure."""
    parser = argparse.ArgumentParser(description=__doc__)
    subcommands = parser.add_subparsers(dest="command", required=True)
    find = subcommands.add_parser("find")
    find.add_argument("--field", choices=sorted(FIELDS))
    find.add_argument("--atom")
    find.add_argument("--match", action="append", default=[])
    find.add_argument("--marker", choices=sorted(MARKERS))
    source = subcommands.add_parser("source")
    source.add_argument("identity")
    source.add_argument("--revision")
    target = subcommands.add_parser("target")
    target.add_argument("identity")
    target.add_argument("--clause")
    arguments = parser.parse_args()
    started = time.perf_counter_ns()
    try:
        expression = read_bounded_file(VERIFICATION_DIR / EXPRESSION_PATH, MAX_EXPRESSION_BYTES)
        mappings = read_bounded_file(VERIFICATION_DIR / MAPPING_PATH, MAX_MAPPING_BYTES)
        discovery = Discovery(expression, mappings)
        match_start = time.perf_counter_ns()
        if arguments.command == "find":
            conditions = query_conditions(arguments)
            hits = discovery.find(conditions, arguments.marker)
            result = discovery.render(hits)
            result["work"]["clauses_visited_for_match"] = sum(len(record.clauses) for record in discovery.records.values())
        elif arguments.command == "source":
            if not SYMBOL.fullmatch(arguments.identity) or (arguments.revision and not COMMIT.fullmatch(arguments.revision)):
                raise ValueError("source lookup requires qualified identity and optional full commit")
            result = discovery.from_source(arguments.identity, arguments.revision)
        else:
            if not SYMBOL.fullmatch(arguments.identity) or (arguments.clause and not SYMBOL.fullmatch(arguments.clause)):
                raise ValueError("target lookup requires literal identity and optional clause")
            result = discovery.from_target(arguments.identity, arguments.clause)
        result["work"]["match_and_join_ms"] = elapsed(match_start)
        result["work"]["total_before_output_ms"] = elapsed(started)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 2 if result["status"] == "unresolved-or-partial" else 0
    except (OSError, ValueError, TypeError, KeyError, ET.ParseError, UnicodeError) as error:
        print(json.dumps({"status": "failed", "reason": str(error), "matches": [],
                          "coverage": {"coverage_complete": False, "reason": "admission or query failed"}}))
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
