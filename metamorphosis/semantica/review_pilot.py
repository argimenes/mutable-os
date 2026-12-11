#!/usr/bin/env python3
"""Report the directly affected Semantica sites and scenarios between Git revisions.

Glossary. [Scenario](../ontology/glossary.md#term-architectural-scenario) — stable
conditions and guarantees linked to behavioural witnesses.
"""
import argparse
from functools import lru_cache
from pathlib import PurePosixPath
import posixpath
import subprocess
import xml.etree.ElementTree as ET
import sys

sys.dont_write_bytecode = True
from generate_pilot import REPO, parse_site

PREFIX = 'metamorphosis/semantica/'


def git(*args, required=True):
    """Read Git state without changing refs, the index or the working tree."""
    result = subprocess.run(['git', *args], cwd=REPO, text=True, capture_output=True, check=required)
    return result.stdout if result.returncode == 0 else None


def revision(treeish):
    return git('rev-parse', '--verify', '--end-of-options', treeish + '^{commit}').strip()


def register(commit, name):
    text = git('show', commit + ':' + PREFIX + name + '.xml', required=False)
    return ET.fromstring(text) if text is not None else ET.Element(name)


def declaration_signature(node):
    """Ignore formatting whitespace while retaining meaningful ordered clauses."""
    if node is None:
        return None
    return (node.tag, tuple(sorted(node.attrib.items())), ' '.join((node.text or '').split()),
            tuple(declaration_signature(child) for child in node))


@lru_cache(maxsize=None)
def snapshot(commit):
    """Read model data and declared source bindings at one immutable revision."""
    data = {name: {node.attrib['id']: node for node in register(commit, name) if node.get('id')}
            for name in ('assertions', 'scenarios', 'evidence')}
    data['edges'] = list(register(commit, 'relationships').findall('relation'))
    sites = {}
    for source in register(commit, 'locations').findall('file'):
        path = posixpath.normpath(str(PurePosixPath('metamorphosis', source.attrib['path'])))
        text = git('show', commit + ':' + path, required=False) or ''
        lines = text.splitlines()
        for locator in source.findall('locator'):
            line = int(locator.attrib['annotationLine'])
            site = parse_site(lines[line - 1]) if 0 < line <= len(lines) else None
            bindings = site.attrib if site is not None else {}
            obligations = set()
            for value in bindings.values():
                obligations.update(ref.removeprefix('assertion:') for ref in value.split() if ref.startswith('assertion:'))
            sites[locator.attrib['ref']] = (
                path, line, locator.get('statementSha256', source.attrib['executableSourceSha256']),
                tuple(sorted(obligations)),
            )
    data['sites'] = sites
    return data


def changed_keys(before, after, signature=lambda value: value):
    return sorted(key for key in before.keys() | after.keys() if signature(before.get(key)) != signature(after.get(key)))


def scenario_inputs(model, scenario_id):
    """Collect the scenario and assertions with their directly bound source digests."""
    scenario = model['scenarios'].get(scenario_id)
    if scenario is None:
        return None
    assertions = {token.removeprefix('assertion:') for token in scenario.attrib['exercises'].split()}
    sources = sorted((ref, site[0], site[1], site[2]) for ref, site in model['sites'].items() if assertions.intersection(site[3]))
    obligations = sorted((name, declaration_signature(model['assertions'].get(name))) for name in assertions)
    return declaration_signature(scenario), obligations, sources


def report(baseline, candidate):
    """Print a bounded review. Evidence labels depend on the tested revision
    and declarations, never on how recently the locator was regenerated."""
    previous, current = snapshot(baseline), snapshot(candidate)
    changed_sites = changed_keys(previous['sites'], current['sites'])
    affected = set(changed_keys(previous['assertions'], current['assertions'], declaration_signature))
    for ref in changed_sites:
        for model in (previous, current):
            if ref in model['sites']:
                affected.update(model['sites'][ref][3])
    scenarios = set(changed_keys(previous['scenarios'], current['scenarios'], declaration_signature))
    for model in (previous, current):
        for identifier, scenario in model['scenarios'].items():
            if any('assertion:' + name in scenario.get('exercises', '').split() for name in affected):
                scenarios.add(identifier)

    print(f'# Semantica change review\n\nBaseline `{baseline}`\n\nCandidate `{candidate}`')
    print('\n## Changed implementation sites\n')
    for ref in changed_sites:
        variants = [model['sites'].get(ref) for model in (previous, current)]
        labels = [f'`{site[0]}:{site[1]}` `{site[2][:12]}`' if site else 'absent' for site in variants]
        print(f'- `{ref}` · {labels[0]} → {labels[1]}')
    if not changed_sites:
        print('No changed declared sites.')

    print('\n## Affected assertions and declared relationships\n')
    relevant = set(changed_sites)
    for name in sorted(affected):
        print(f'- `{name}`')
        assertion = current['assertions'].get(name)
        if assertion is None:
            assertion = previous['assertions'][name]
        relevant.update(assertion.get('concerns', '').split() + assertion.get('bearer', '').split())
        relevant.update(ref for ref, site in current['sites'].items() if name in site[3])
    if not affected:
        print('No directly affected assertions.')
    edges = {
        (edge.attrib['subject'], edge.attrib['predicate'], edge.attrib['object'])
        for model in (previous, current) for edge in model['edges']
        if edge.attrib['subject'] in relevant or edge.attrib['object'] in relevant
    }
    for subject, predicate, obj in sorted(edges):
        print(f'- `{subject}` {predicate} `{obj}`')

    print('\n## Scenario witnesses\n')
    if not scenarios:
        print('No directly affected scenarios.')
    for name in sorted(scenarios):
        scenario = current['scenarios'].get(name)
        if scenario is None:
            print(f'- `{name}` · removed from the candidate register')
            continue
        inputs = scenario_inputs(current, name)
        applicable = []
        retained = []
        for evidence_id, evidence in current['evidence'].items():
            ref = 'scenario:' + name
            supports = any(link.get('ref') == ref for link in evidence.findall('supports'))
            contradicts = any(link.get('ref') == ref for link in evidence.findall('contradicts'))
            if not supports and not contradicts:
                continue
            tested = evidence.attrib['revision']
            commit = git('rev-parse', '--verify', '--end-of-options', tested + '^{commit}', required=False)
            ancestor = commit and git('merge-base', '--is-ancestor', commit.strip(), candidate, required=False) is not None
            current_inputs = ancestor and scenario_inputs(snapshot(commit.strip()), name) == inputs
            label = f'`{evidence_id}` at `{tested[:12]}`'
            if contradicts:
                retained.append(label + ' · contradictory evidence' + ('' if current_inputs else ' from a different or unbound revision'))
            if (supports and current_inputs and evidence.get('result') == 'pass' and
                    evidence.get('kind') in ('reported-execution', 'historical-reported-execution')):
                stamp = int(git('show', '-s', '--format=%ct', commit.strip()).strip())
                applicable.append((stamp, label))
            elif supports:
                retained.append(label + ' · potentially stale or inconclusive support')
        latest = max(applicable)[1] if applicable else 'missing currently applicable passing evidence'
        print(f'- `{name}` ({scenario.attrib["boundary"]}) · {latest}')
        for item in retained:
            print(f'  - {item}')
    print('\n## Discovery and verification limits\n')
    print('The report uses declared sites, SQL statement or host file fingerprints and adjacent registered relationships. '
          'Review indirect dependencies, unannotated code and environmental changes separately. '
          'Structural comparison cannot establish behaviour. Assertion-level evidence is excluded from scenario coverage.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('baseline')
    parser.add_argument('candidate')
    args = parser.parse_args()
    report(revision(args.baseline), revision(args.candidate))
