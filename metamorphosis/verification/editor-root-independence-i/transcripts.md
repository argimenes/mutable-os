# Disposable probe transcripts

AS-IS · [Method and interpretation](observations.md). Each log is from the final run of its own input. Random identities and process IDs vary.

## probe

~~~text
(node:61281) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
core/text@1 editor true targets undefined
core/container@1 editor false targets undefined
gloss/container@1 singleton refused missing role: gloss/items@1
core/document@1 singleton refused Expected an ordinary Block typology
first {
  entry: 'A',
  glossEntry: 'T',
  order: 'ABC',
  first: 'A',
  member: [ 'G' ],
  children: [ 'T' ],
  use: [ [ 'G', 'A' ] ]
} saved DABCGT reopened ABC A
second {
  entry: 'A',
  glossEntry: 'T',
  order: 'ABC',
  first: 'C',
  member: [ 'G' ],
  children: [ 'T' ],
  use: [ [ 'G', 'A' ] ]
} saved TCGBDA reopened ABC C
swapped {
  entry: 'C',
  glossEntry: 'T',
  order: 'CBA',
  first: 'A',
  member: [ 'G' ],
  children: [ 'T' ],
  use: [ [ 'G', 'A' ] ]
} saved DABCGT reopened CBA A
tie refusal Duplicate identity or order: ["1c0e9223-ebdb-4105-8f74-105f3917e25c","core/content@1",0]
copy 6 new Blocks, B after replay and Save [ 4, false, 1, 4 ] A unchanged [ 1, true, 1, 1 ] reopened marks 2
~~~

## opaque

~~~text
(node:61328) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
media refusal Missing Block Property provider probe/unknown@1. Restore the provider and reopen the original file.
generic read 0 copy descriptors 0
generic Save descriptors 1
~~~

## incident

~~~text
(node:61088) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
before [ 0, [ 'G', 'H' ], [ 'E' ], [ 'Q' ], 'E' ]
preview [ 'E' ]
confirmed [ 1, [ 'H' ], [], [ 'Q' ], 'E' ]
memory Save acknowledged
persistence refusal unknown block
undo [ 2, [ 'G', 'H' ], [ 'E' ], [ 'Q' ], 'E' ]
~~~

## Glossary

A [Block](../../ontology/glossary.md#concept-block) is one constituent. [Order](../../ontology/glossary.md#term-order) is local to a sibling sequence.
