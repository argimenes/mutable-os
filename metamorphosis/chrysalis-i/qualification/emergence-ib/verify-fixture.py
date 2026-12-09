"""Check every published identifier, endpoint, qualifier and label against local graph exports.

Glossary
[Provider](../../../ontology/glossary.md#term-provider) — the bounded records used by this Desktop.
"""
import json
import sys
from pathlib import Path

graph = Path(sys.argv[1])
fixture = json.loads((Path(__file__).resolve().parents[2] / "mutable/knowledge-fixture.json").read_text())
def records(name):
    """Read one identified source export without modifying its records."""
    return json.loads((graph / (name + ".json")).read_text())

agents = {r["Guid"]: r for r in records("nodes/agents")}
claims = {r["Guid"]: r for r in records("nodes/claims")}
roles = {(r["Claim"]["Guid"], r["Role"], r["Agent"]["Guid"]) for r in records("edges/acted_in_claim")}
endpoints = {(r["MetaRelation"]["Guid"], r["Relation"]["IsDominant"], r["Agent"]["Guid"]) for r in records("edges/agent_is_related_metarelation")}
types = {(r["MetaRelation"]["Guid"],r["MetaRelationType"]["Name"]) for r in records("edges/type_of_metarelation")}
for r in fixture["entities"]:
    source = agents[r["id"]]
    assert (r["name"],r["type"]) == (source["Name"],source["AgentType"]), r
for r in fixture["relationships"]:
    assert (r["id"], True, r["subject"]) in endpoints and (r["id"],False,r["object"]) in endpoints, r
    assert (r["id"],r["name"]) in types, r
for r in fixture["claims"]:
    assert claims[r["id"]]["Name"] == r["name"] and claims[r["id"]]["Role"] == r["type"], r
    for q in r["qualifiers"]:
        assert (r["id"],q["role"],q["entity"]) in roles, q
print(json.dumps({key:len(fixture[key]) for key in ["entities","relationships","claims"]} | {"qualifiers":sum(len(r["qualifiers"]) for r in fixture["claims"])},indent=2))
