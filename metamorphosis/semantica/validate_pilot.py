#!/usr/bin/env python3
"""Check the pilot inventory and its implementation locators for the coordinator.
Glossary: a retirement disposition is a locally scoped choice for acquisition release.
See ../ontology/glossary.md#concept-retirement-disposition.
"""
import hashlib
import re
import xml.etree.ElementTree as ET
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from generate_pilot import generate

ROOT = Path(__file__).resolve().parent
MODEL = ROOT.parent
SITE = re.compile(r'^\s*/\* (<site [^\n]+/>) \*/\s*$', re.MULTILINE)
LINE = re.compile(r'^[ \t]*/\* <site [^\n]+/> \*/\r?\n', re.MULTILINE)
ID = re.compile(r'^[A-Za-z][A-Za-z0-9_.-]*$')
errors = []


def check(ok, message):
    if not ok:
        errors.append(message)


def load(name):
    return ET.parse(ROOT / (name + '.xml')).getroot()


def unique(elements, label):
    result = {}
    for e in elements:
        key = e.get('id', '')
        check(bool(ID.fullmatch(key)), f'Invalid {label} id: {key}')
        check(key not in result, f'Duplicate {label}: {key}')
        result[key] = e
    return result


vocab = load('vocabulary')
concepts = unique(load('entities'), 'concept')
assertions = unique(load('assertions'), 'assertion')
scenarios = unique(load('scenarios'), 'scenario')
for drift in generate(check_only=True):
    check(False, 'Generated register drift: ' + drift)
evidence = unique(load('evidence'), 'evidence')
relationships = load('relationships')
locations = load('locations')
roles = {e.get('name'): e.get('targets').split() for e in vocab.find('siteRoles')}
kinds = {e.get('name') for e in vocab.find('conceptKinds')}
predicates = {e.get('name'): e for e in vocab.find('predicates')}
anchors = {}
for f in locations.findall('file'):
    path = MODEL / f.get('path')
    raw = path.read_bytes().decode('utf-8')
    digest = hashlib.sha256(LINE.sub('', raw).encode('utf-8')).hexdigest()
    check(digest == f.get('executableSourceSha256'), f'Source drift: {path}')
    manifest = {e.get('ref'): int(e.get('annotationLine')) for e in f.findall('locator')}
    seen = {}
    for lineno, line in enumerate(raw.splitlines(), 1):
        if '/* <site ' not in line:
            continue
        m = SITE.fullmatch(line)
        check(m is not None, f'Malformed site: {path}:{lineno}')
        if m is None:
            continue
        e = ET.fromstring(m.group(1))
        key = e.get('id', '')
        check(bool(ID.fullmatch(key)), f'Invalid anchor ID: {key}')
        check(key not in anchors, f'Duplicate anchor: {key}')
        anchors[key] = e
        seen['anchor:' + key] = lineno
    check(seen == manifest, f'Locator drift: {path}')

spaces = {'concept': concepts, 'anchor': anchors, 'assertion': assertions, 'scenario': scenarios, 'evidence': evidence}
refs_checked = 0


def refs(value, allowed, context):
    global refs_checked
    tokens = (value or '').split()
    check(bool(tokens), f'Missing reference: {context}')
    for token in tokens:
        prefix, sep, key = token.partition(':')
        check(bool(sep) and prefix in allowed and key in spaces.get(prefix, {}),
              f'Invalid reference {token} in {context}; allowed {allowed}')
        refs_checked += 1


for id, concept in concepts.items():
    check(concept.tag in kinds, f'Unknown kind: {id}/{concept.tag}')
    check(bool(concept.get('definition')), f'Missing definition: {id}')
    if concept.tag == 'value':
        # Alternative names belong to this value. They do not become global concepts.
        alternatives = concept.findall('alternative')
        check(bool(alternatives), f'Missing alternatives for value: {id}')
        unique(alternatives, f'{id} alternative')
for id, a in anchors.items():
    check(len(a.attrib) > 1, f'Unbound anchor: {id}')
    for k, value in a.attrib.items():
        if k == 'id':
            continue
        check(k in roles, f'Unknown site role: {k} at {id}')
        if k in roles:
            refs(value, roles[k], id + '/' + k)
for id, a in assertions.items():
    refs(a.get('concerns'), ['concept'], id)
    refs(a.get('bearer'), ['concept'], id)
    check(a.get('modality') in ('requirement', 'observation', 'question'), f'Invalid modality: {id}')
    check(bool(a.get('origin')), f'Missing origin: {id}')
    for tag in ('scope', 'when', 'question' if a.get('modality') == 'question' else 'ensures'):
        check(bool(a.findtext(tag)), f'Missing {tag}: {id}')
    for b in a.findall('before'):
        refs(b.get('first'), ['anchor'], id + '/before')
        refs(b.get('second'), ['anchor'], id + '/before')
for id, scenario in scenarios.items():
    refs(scenario.get('exercises'), ['assertion'], id + '/exercises')
    check(scenario.get('boundary') in vocab.find('scenarioSemantics').get('boundaries').split(), f'Invalid scenario boundary: {id}')
    check(bool(scenario.get('origin')), f'Missing scenario origin: {id}')
    for tag in ('given', 'when', 'ensures'):
        check(bool((scenario.findtext(tag) or '').strip()), f'Missing {tag}: {id}')
seen_edges = set()
for edge in relationships.findall('relation'):
    triple = tuple(edge.get(k) for k in ('subject', 'predicate', 'object'))
    check(triple not in seen_edges, f'Duplicate edge: {triple}')
    seen_edges.add(triple)
    subject, predicate, obj = triple
    p = predicates.get(predicate)
    check(p is not None, f'Undeclared predicate: {predicate}')
    if p is not None:
        refs(subject, p.get('subjects').split(), str(triple))
        refs(obj, p.get('objects').split(), str(triple))
for gap in relationships.findall('coverage/unrepresented'):
    refs(gap.get('target'), ['concept', 'assertion'], 'coverage')
for id, e in evidence.items():
    for attr in ('kind', 'revision', 'producer', 'locator', 'result'):
        check(bool(e.get(attr)), f'Missing evidence {attr}: {id}')
    check(e.get('kind') in vocab.find('evidenceSemantics').get('kinds').split(), f'Invalid evidence kind: {id}')
    check(e.get('result') in vocab.find('evidenceSemantics').get('results').split(), f'Invalid evidence result: {id}')
    for tag in ('procedure', 'expected', 'observed', 'limitations'):
        check(bool(e.findtext(tag)), f'Missing evidence {tag}: {id}')
    for tag in ('supports', 'contradicts', 'addresses'):
        for link in e.findall(tag):
            refs(link.get('ref'), ['assertion'] if tag == 'addresses' else ['assertion', 'scenario'], id + '/' + tag)
print(f'{len(concepts)} concepts, {len(assertions)} assertions, {len(anchors)} anchors, {len(scenarios)} scenarios, '
      f'{len(seen_edges)} canonical edges, {len(evidence)} evidence records; {refs_checked} references checked.')
if errors:
    for error in errors:
        print('ERROR:', error)
    raise SystemExit(1)
print('PASS: XML inventory, typed references, canonical edge uniqueness, site locators and source fingerprints.')
print('This check does not validate architectural behaviour, complete coverage or evidence truth.')
