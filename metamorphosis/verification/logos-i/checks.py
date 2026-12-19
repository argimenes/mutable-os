"""Focused Logos I fidelity/mapping and discovery controls.

All adverse fixtures are in-memory copies. The originals are read once for
comparison; each altered fixture is explicitly labelled as a negative control,
with no semantic authorisation or reattachment.

Glossary: Witness (../../ontology/glossary.md#term-witness) is a scoped
observation; qualification (../../ontology/glossary.md#term-qualification) is
evidence for the bounded experiment.
"""
import copy
import json
from pathlib import Path

from query import Discovery, EXPRESSION_PATH, MAPPING_PATH, parse_records, digest

DIRECTORY = Path(__file__).resolve().parent
EXPRESSION = (DIRECTORY / EXPRESSION_PATH).read_bytes()
MAPPING = (DIRECTORY / MAPPING_PATH).read_bytes()
ORIGINAL = json.loads(MAPPING)


def encoded(sidecar):
    return json.dumps(sidecar).encode()


def observe_rejected_form(data):
    """Return actual failure from the restricted grammar for a negative fixture."""
    try:
        parse_records(data)
    except ValueError as error:
        return str(error)
    raise AssertionError("adverse expression admitted")


def qualify_mapping_and_discovery():
    """Run the approved small controls against the exact executable and artifact."""
    observations = {}
    discovery = Discovery(EXPRESSION, MAPPING)
    coverage = discovery.coverage()
    assert coverage["records_parsed"] == 10 and coverage["source_files_verified"] == 7
    assert coverage["associations_declared"] == coverage["associations_verified"] == 13
    assert not coverage["unmapped_records"] and not coverage["coverage_complete"]
    observations["admission"] = coverage

    # Two independent annotations plus the correspondent of this particular
    # named clause share one target without embedding anything in the expression.
    target = discovery.from_target("logos:is26", "uncertain-retry")
    annotations = [edge for edge in target["associations"].values() if edge["relation"] == "annotation"]
    assert len(annotations) == 2 and annotations[0]["target"] == annotations[1]["target"]
    assert "inline-scry:IS-26" in target["sources"] and "inline-scry-ii:L2-4" in target["sources"]
    reciprocal = discovery.from_source("inline-scry:IS-26")
    assert {(hit["record"], hit["clause"]) for hit in reciprocal["matches"]} == {
        ("logos:is26", None), ("logos:is26", "uncertain-retry")}
    assert all(edge["status"] == "verified-bytes-and-identities" for edge in target["associations"].values())
    observations["reciprocal_and_shared_target"] = {
        "target_associations": list(target["associations"].values()),
        "reciprocal_targets": [(hit["record"], hit["clause"]) for hit in reciprocal["matches"]],
        "source_identities": list(target["sources"]),
        "artifact_digest": digest(EXPRESSION),
    }

    # Independent annotation lifecycle: withdraw one association in a test copy.
    edited = copy.deepcopy(ORIGINAL)
    edited["associations"] = [edge for edge in edited["associations"]
                              if edge["id"] != annotations[0]["id"]]
    independent = Discovery(EXPRESSION, encoded(edited)).from_target("logos:is26", "uncertain-retry")
    assert annotations[1]["id"] in independent["associations"] and annotations[0]["id"] not in independent["associations"]
    assert target["matches"][0]["expression"] == independent["matches"][0]["expression"]
    observations["annotation_withdrawal_copy"] = {
        "remaining": list(independent["associations"]), "artifact_digest_unchanged": digest(EXPRESSION)}

    # A source-revision mismatch must not silently upgrade a historical pin.
    different_revision = "2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85"
    historical = discovery.from_source("inline-scry:IS-26", different_revision)
    assert historical["status"] == "unresolved-or-partial"
    assert all(edge["status"].startswith("stale") for edge in historical["associations"].values())
    observations["source_revision_mismatch"] = {
        "requested": different_revision, "status": historical["status"],
        "association_statuses": {key: edge["status"] for key, edge in historical["associations"].items()}}

    # Legitimate parse at a moved byte position does not repair the pinned mapping.
    moved = Discovery(b"\n" + EXPRESSION, MAPPING)
    moved_coverage = moved.coverage()
    assert moved_coverage["associations_verified"] == 0
    assert len(moved_coverage["association_errors"]) == 13
    observations["moved_artifact_copy"] = {
        "parsed_records": moved_coverage["records_parsed"],
        "verified_associations": moved_coverage["associations_verified"],
        "unresolved": [edge["reason"] for edge in moved_coverage["association_errors"]]}

    # Repeating the full named record creates ambiguity even if text is identical.
    root = discovery.records["logos:is26"].root
    duplicate = EXPRESSION + b"\n" + EXPRESSION[root.start:root.end]
    observations["ambiguous_target_copy"] = observe_rejected_form(duplicate)

    # A source endpoint cannot be reattached to a different unique marker merely
    # by changing a locator and extent. This is a deliberate sidecar copy.
    wrong_source = copy.deepcopy(ORIGINAL)
    source_25 = next(source for source in wrong_source["sources"] if source["identity"] == "inline-scry:IS-25")
    source_26 = next(source for source in wrong_source["sources"] if source["identity"] == "inline-scry:IS-26")
    for key in ("locator", "extent", "context"):
        source_26[key] = source_25[key]
    wrong = Discovery(EXPRESSION, encoded(wrong_source))
    assert "inline-scry:IS-26" in wrong.coverage()["source_errors"]
    assert wrong.coverage()["associations_verified"] == 11
    observations["different_source_marker_copy"] = wrong.coverage()

    # Independent review reproduced an authority substitution with a rehashed
    # bare marker. Check both the categorical classification and the complete
    # original record/context boundaries independently.
    falsified = copy.deepcopy(ORIGINAL)
    source = next(item for item in falsified["sources"] if item["identity"] == "inline-scry:IS-26")
    marker = source["locator"].encode()
    start = source["extent"]["start"]
    bare = {"start": start, "end": start + len(marker), "sha256": digest(marker)}
    source["extent"] = bare
    source["context"] = bare
    narrowed_source = Discovery(EXPRESSION, encoded(falsified))
    assert "complete declared source" in narrowed_source.coverage()["source_errors"]["inline-scry:IS-26"]
    source["authority"] = "Human Approval III of production"
    source["scope"] = "Universal production behaviour"
    source["modality"] = "acceptance"
    source["evidence_status"] = "Fully qualified"
    contradictory = Discovery(EXPRESSION, encoded(falsified))
    assert "classification mismatch" in contradictory.coverage()["source_errors"]["inline-scry:IS-26"]
    assert contradictory.coverage()["associations_verified"] == 11
    observations["independent_source_attack_replay"] = {
        "bare_marker_only": narrowed_source.coverage()["source_errors"],
        "bare_marker_with_falsified_authority": contradictory.coverage()["source_errors"],
        "other_associations_verified": contradictory.coverage()["associations_verified"],
    }

    # The independent rereview showed that any hash appearing in the source
    # could previously pass as a tested executable. Reproduce the wrong-role
    # and missing-role copies, and check acceptance roles and non-witness scope.
    bad_roles = copy.deepcopy(ORIGINAL)
    observation = next(item for item in bad_roles["sources"] if item["identity"] == "inline-scry-ii:L2-4")
    observation["tested_revision"] = "1d03967cfffffe42a3e239a09e279c08615eda1e"
    observation["evidence_revision"] = "4ac946239c7012fe394cf7d38781ef0d2d4982d5"
    wrong_roles = Discovery(EXPRESSION, encoded(bad_roles))
    assert "revision role mismatch" in wrong_roles.coverage()["source_errors"]["inline-scry-ii:L2-4"]
    assert wrong_roles.coverage()["associations_verified"] == 11
    del observation["tested_revision"]
    del observation["evidence_revision"]
    missing_roles = Discovery(EXPRESSION, encoded(bad_roles))
    assert "revision role mismatch" in missing_roles.coverage()["source_errors"]["inline-scry-ii:L2-4"]
    acceptance = next(item for item in bad_roles["sources"] if item["identity"] == "scry-workstation:accepted-scope")
    acceptance["tested_revision"] = "0b6ca561293ace6683e577d035f7dbedfb4fbb25"
    proposal = next(item for item in bad_roles["sources"] if item["identity"] == "semanticon:ContextualDefensiveProportionality")
    proposal["tested_revision"] = "09dbebf2f4002085f0626af4e29ea9e6825316a6"
    incompatible_roles = Discovery(EXPRESSION, encoded(bad_roles))
    assert "revision role mismatch" in incompatible_roles.coverage()["source_errors"]["scry-workstation:accepted-scope"]
    assert "cannot confer runtime evidence roles" in incompatible_roles.coverage()["source_errors"]["semanticon:ContextualDefensiveProportionality"]
    observations["independent_evidence_role_attack_replay"] = {
        "wrong_observation_roles": wrong_roles.coverage()["source_errors"],
        "missing_observation_roles": missing_roles.coverage()["source_errors"],
        "wrong_acceptance_and_proposal_roles": incompatible_roles.coverage()["source_errors"],
    }

    # The observed retry preserved original participation fields. It did not
    # independently verify persisted canonical/audit attribution. Receipt
    # settlement also remains independent of a new native source.
    lost = discovery.records["logos:l2-4"].fields["lost-response"]["observation"]
    assert "same-original-participation" in lost and "retain-original-attribution" not in lost
    assert "guard" not in discovery.records["logos:is26"].fields["source-withdrawal"]
    assert "fresh-explicit-link" in discovery.records["logos:is26"].fields["recovered-link"]["guard"]
    assert "manual-save" not in discovery.records["logos:is26"].fields["native-result"]["outcome"]
    assert discovery.records["logos:is26"].fields["native-persistence"]["guard"] == ("explicit-save-request",)
    observations["separate_outcome_fidelity"] = {
        "retry_observation": lost,
        "receipt_settlement": discovery.records["logos:is26"].fields["source-withdrawal"],
        "fresh_link": discovery.records["logos:is26"].fields["recovered-link"],
        "changed_link": discovery.records["logos:is26"].fields["native-result"],
        "manual_save": discovery.records["logos:is26"].fields["native-persistence"],
    }

    # Byte provenance failure on one source file is isolated from other sources.
    changed_source = copy.deepcopy(ORIGINAL)
    entry = next(file for file in changed_source["files"] if file["path"].endswith("/intent.md"))
    entry["sha256"] = "0" * 64
    rejected_source = Discovery(EXPRESSION, encoded(changed_source))
    assert rejected_source.coverage()["source_files_verified"] == 6
    assert rejected_source.coverage()["associations_verified"] < 13
    assert rejected_source.from_source("assertion:UncertainMutationContinuity")["matches"]
    observations["source_provenance_mismatch_copy"] = rejected_source.coverage()

    # Negative fidelity fixture: silently dropping a native failure clause still
    # parses. The exact source requires preservation of Entity and receipt;
    # the existing pin becomes stale, so parser success cannot certify meaning.
    omitted = discovery.records["logos:is26"].clauses["native-link-failure"]
    narrowed = EXPRESSION[:omitted.start] + EXPRESSION[omitted.end:]
    negative = Discovery(narrowed, MAPPING)
    assert "native-link-failure" not in negative.records["logos:is26"].clauses
    assert "native link failure preserves Entity" in discovery.sources["inline-scry:IS-26"][1]
    assert negative.coverage()["associations_verified"] == 0
    observations["negative_fidelity_fixture"] = {
        "description": "Intentional omitted native-link-failure clause, no reattachment",
        "parser_admitted": True, "source_preservation_clause": "native link failure preserves Entity and confirmed receipt",
        "omitted_raw_bytes": EXPRESSION[omitted.start:omitted.end].decode(),
        "verified_associations": negative.coverage()["associations_verified"],
        "semantic_disposition": "incomplete and stale; source exception not represented"}

    observations["unsafe_and_malformed_forms"] = {
        "reader_dispatch": observe_rejected_form(b"#.(read)"),
        "macro_like_unknown_head": observe_rejected_form(b"(eval arbitrary)"),
        "unclosed": observe_rejected_form(EXPRESSION[:-3]),
        "unknown_value": observe_rejected_form(b"(record logos:unseen (clause x (condition unknown-value)))"),
    }

    query = [("condition", "uncertain-acknowledgement"), ("condition", "source-withdrawn")]
    hits = discovery.find(query)
    assert {name for name, _, _ in hits} == {
        "logos:uncertain-mutation-continuity", "logos:workstation-acceptance", "logos:is26", "logos:l2-4"}
    requirement_hits = discovery.find(query, "requirement")
    assert {name for name, _, _ in requirement_hits} == {"logos:uncertain-mutation-continuity"}
    assert discovery.find([("condition", "uncertain")]) == []
    empty = discovery.render(discovery.find([("condition", "process-restart")]))
    assert not empty["matches"] and not empty["coverage"]["coverage_complete"]
    observations["structural_selection"] = {
        "union": hits, "requirement_only": requirement_hits,
        "substring_not_matched": True, "no_match_partial_coverage": empty["coverage"],
    }
    assert (DIRECTORY / EXPRESSION_PATH).read_bytes() == EXPRESSION
    assert (DIRECTORY / MAPPING_PATH).read_bytes() == MAPPING
    return observations


if __name__ == "__main__":
    print(json.dumps(qualify_mapping_and_discovery(), indent=2, ensure_ascii=False))
