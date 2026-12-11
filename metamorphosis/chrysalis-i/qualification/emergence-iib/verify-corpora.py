#!/usr/bin/env python3
"""Verify historical namespace bindings from the retained import and working pair.

Glossary. [Property](../../../ontology/glossary.md#term-property) identifies
an authored span in a Document. The witness uses the historical inclusive
coordinates as stored and compares them before any native conversion.
"""
from collections import Counter, defaultdict
from hashlib import sha256
import argparse
import json
from pathlib import Path
import sqlite3


def digest(data):
    return sha256(data).hexdigest()


def reference_tuples(block_id, markings):
    """Return original Property identity, lexical value and coordinate evidence."""
    return [(block_id, row.get('id'), json.dumps(row.get('value'), sort_keys=True),
             row.get('start'), row.get('end'), bool(row.get('zeroPoint')), bool(row.get('isZeroWidth')))
            for row in markings if row.get('type') == 'codex/entity-reference']


def archive_references(node):
    """Read reference tuples from the owned historical Block tree."""
    yield from reference_tuples(node.get('id'), node.get('standoffProperties', []))
    for child in node.get('children', []):
        yield from archive_references(child)


def verify_corpora(root, snapshot):
    """Read a local Cabinet and retained import, returning only evidenced bindings."""
    report = {}
    imported = root / '.mutable' / 'imports' / snapshot
    inventory = json.loads((imported / 'inventory.json').read_bytes())
    run = json.loads((imported / 'run.json').read_bytes())
    if inventory['fingerprint'] != snapshot or run['fingerprint'] != snapshot:
        raise ValueError('Import inventory and run do not identify the requested snapshot')
    recorded = {file['path']: file['hash'] for file in inventory['files']}
    graph_path = 'graph/nodes/agents.json'
    graph_bytes = (imported / 'source' / graph_path).read_bytes()
    graph_hash = digest(graph_bytes)
    if graph_hash != recorded[graph_path]:
        raise ValueError('Retained Agent graph differs from the inventoried source')
    graph = json.loads(graph_bytes)
    by_guid = defaultdict(list)
    for ordinal, row in enumerate(graph):
        if row.get('Guid'):
            by_guid[row['Guid']].append(ordinal)
    destinations = defaultdict(set)
    for mapping in json.loads((imported / 'identity-map.json').read_bytes()):
        target = mapping.get('destination', {})
        ordinal = mapping.get('sourceKey', '').removeprefix(graph_path + '#')
        lexical = mapping.get('legacyGuid')
        if (target.get('recordType') == 'Entity' and ordinal.isdecimal()
                and int(ordinal) in by_guid[lexical]):
            destinations[lexical].add(target['guid'])
    documents, targets = {}, {}
    with sqlite3.connect((root / '.mutable' / 'mutable.db').as_uri() + '?mode=ro', uri=True) as db:
        cabinet = db.execute("SELECT value FROM SchemaInfo WHERE key='vaultGuid'").fetchone()[0]
        entities = {guid: (bool(retired), json.loads(attrs or '{}').get('legacyImport', {}))
                    for guid, retired, attrs in db.execute('SELECT guid,deletedUtc,attributes FROM Entity')}
        for corpus in sorted((root / 'documents').iterdir()):
            count, distinct = Counter(), set()
            for file in sorted(corpus.glob('*.ink')):
                key = file.relative_to(root).as_posix()
                original_key = (Path('data') / corpus.name / file.with_suffix('.json').name).as_posix()
                image = file.read_bytes()
                portable = json.loads(image)['document']
                resource = portable['resourceId']
                marks = [mark for block in portable['blocks'] for mark in reference_tuples(
                    block['id'], block.get('properties', {}).get('standoffProperties', []))]
                count['files'] += 1
                original = imported / 'source' / original_key
                indexed = db.execute('SELECT path,contentHash FROM Resource WHERE guid=?', (resource,)).fetchone()
                verified = False
                if original_key in recorded and original.is_file() and indexed == (key, digest(image)):
                    original_bytes = original.read_bytes()
                    legacy = json.loads(original_bytes)
                    verified = (recorded[original_key] == digest(original_bytes)
                                and legacy.get('id') == resource
                                and Counter(archive_references(legacy)) == Counter(marks))
                if verified:
                    count['verifiedFiles'] += 1
                    documents[key] = [resource, digest(image), recorded[original_key]]
                for _, _, value, *_ in marks:
                    lexical = json.loads(value)
                    count['references'] += 1
                    if not isinstance(lexical, str):
                        count['authoredQualified' if isinstance(lexical, dict) and
                              lexical.get('namespace') == 'mutable/cabinet-knowledge@1' else 'nonLexical'] += 1
                        continue
                    distinct.add(lexical)
                    exact = lexical in entities
                    count['exactGuid'] += exact
                    candidates = destinations[lexical]
                    if len(candidates) > 1:
                        count['ambiguous'] += 1
                        continue
                    target = next(iter(candidates), None)
                    if not target or target not in entities:
                        count['equalWithoutProvenance' if exact else 'missing'] += 1
                        continue
                    retired, provenance = entities[target]
                    verified_target = (provenance.get('snapshot') == snapshot
                        and provenance.get('importRun') == run['id']
                        and any(record.get('file') == graph_path and record.get('sourceHash') == graph_hash
                                and record.get('legacyGuid') == lexical and record.get('ordinal') in by_guid[lexical]
                                and record.get('record') == graph[record['ordinal']]
                                for record in provenance.get('sourceRecords', [])))
                    if verified_target and verified:
                        count['retired' if retired else 'provenanceActive'] += 1
                        targets[lexical] = target
                    else:
                        count['unqualified'] += 1
            report[corpus.name] = {**count, 'distinctLexical': len(distinct)}
    return {'version': 1, 'cabinet': cabinet, 'snapshot': snapshot, 'run': run['id'],
            'graphHash': graph_hash, 'documents': documents, 'targets': targets}, report


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cabinet', type=Path)
    parser.add_argument('snapshot')
    parser.add_argument('--publish', action='store_true')
    args = parser.parse_args()
    manifest, counts = verify_corpora(args.cabinet.resolve(), args.snapshot)
    if args.publish:
        output = args.cabinet / '.mutable' / 'reference-provenance.json'
        with output.open('x') as file:
            json.dump(manifest, file, sort_keys=True, separators=(',', ':'))
            file.write('\n')
    print(json.dumps(counts, indent=2, sort_keys=True))
