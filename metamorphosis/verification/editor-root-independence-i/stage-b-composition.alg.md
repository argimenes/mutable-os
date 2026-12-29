# B2 · native composition, history and presentation

**Constructed for review.** [Admission](stage-b-admission.alg.md) · [Semantex](stage-b-presentation.stx) · [Approval](stage-b-approval.md) · [Evidence](stage-b-construction-i.md).

## Authority timeline

~~~algorithmica
T0 open view for chosen root
  resolve target in actual live graph, require eligible presentation and read capability
  acquire managed occurrence, terminal hook and registered styles before provider
  expose only real services, observe only demanded native dependencies
  resolve explicit focus first, else native entry by role with existing gates
  valid stop, non-Text or empty K -> no invented caret or Text
  entering a child or changing presentation root creates no history or grant

T1 receive action from native input, toolbar or registered command
  capture issuer, actor, target, live occurrence when applicable, expected revision
  check provider applicability, argument shape, identity and permitted action
  directional DOM UTF-16 gaps -> exact local scalar gaps through native editor
  provisional input and caret movement stay local to the occurrence
  reject read-only, missing capability, unsupported owner or structural escape

T2 prepare inside one revision and reentrancy guard
  native text -> stage affected range, anchors, mark deltas and inverse
  mark -> require Block owner, eligible type, valid half-open range in that Text
  insert -> admit fresh local ID, exact allowed seed, parent and destination slot
  move -> require both movable roles, detach then index from zero in destination
    same final slot -> unchanged, no history entry
  remove -> enumerate selected effect and actual dependencies
    for first slice allow a leaf or an explicitly emptied eligible container
    refuse incomplete or unsupported plan, disclose affected participants
    require existing explicit confirmation where consequential retirement applies
    no silent cascade, root removal or replacement
  structural effect -> stage touched roles, both ends, net counts and active identities
    check affected ancestry, final root, declared references, required peers and marks
  replay -> select next actual writer entry, determine inverse or forward participants
    verify active history side, retained identity and actual effect permissions
    prior permission never substitutes for current authority

T3 validate and install
  revalidate live origin under the writer revision guard after reading arguments
  use installed registration and the actual composition author or observer capability
  require structure on actual jurisdiction for structural change
  require applicable edit authority for authored seeds and changed content
  ordinary author -> whole graph including inverses, no child-specific grant
  read-only or revoked -> refuse mutation and replay, leave journal in place
  no inferred edit permission on unmodified neighbours
  denied, withdrawn, stale, cyclic, conflicting or invalid -> discard candidate
    preserve graph, revision, history sides, selection authority and publication count
  accepted effect -> install data, topology, identity and inverse coherently
    one writer revision and one reversible step per deliberate operation
    respect existing native typing grouping, never group across children or structure
    new branch after Undo -> retire abandoned redo holds under native history law
  unexpected installation fault -> seal affected authority under native failure law
    never claim an ordinary retry or recoverability from a nonexistent file

T4 publish and project
  publish installed result only, affected structural detach before new mounts
  deliver eligible text, mark and role deltas, then writer state
  projection failure -> isolate failed occurrence, preserve installed effect and peers
  return selection only to eligible matching origin, preserve other views' selections
  release stale callbacks and roles, never issue Save, index work or another Open
~~~

Use the native editor for local input and the existing command preparation and final admission discipline for structural commands. A provider sees only applicable read state. The host owns dispatch and writer access. History invoked from a child must be authorised for the graph step it would replay. B lends either observation or ordinary graph-wide authority. It supplies no partial writer or Document gateway. An AbortSignal can withdraw a borrow. A narrower context that cannot authorise the entire replay must withhold it.

## Discriminating journey

~~~algorithmica
admit empty K = core/container@1, without Gloss vocabulary
insert A, B = core/text@1 into K.content
insert N = core/container@1 and C = core/text@1 into N.content
K.content now [A,B,N], N.content [C]
also present A as a child-rooted Editor, open an observer of K
independent K2 reuses local IDs in a separate scope, keep a Document open

from A write "a🙂"                 -> A scalar length 2
from K edit B to "two"             -> B alone changes
from A mark Bold [1,2)             -> only the emoji, same in K
insert X after B                   -> [A,B,X,N]
move B before A                    -> [B,A,X,N]
remove A deliberately              -> [B,X,N], A borrow expires
Undo from K                        -> [B,A,X,N], same A, text and mark
present A anew, Undo from A if authorised -> [A,B,X,N], B moved back
Undo from K                        -> [A,B,N], X inactive
Undo twice                         -> remove Bold, reverse B edit, preserve A text
Undo again                         -> reverse A edit
Redo all six                       -> exact selected final image at a later revision
  compare live IDs, roles, sequences, typed properties, marks and scalar anchors
  old A callback remains expired, other graph and Document histories never move

also move C from N to K then reverse -> restore original parent and slot
reject K under N, N under itself, duplicate placement, invalid slot, stale plan,
  wrong context with same local ID, missing required peer, last authority withdrawal
permute record enumeration -> same order, entry, membership and outcome
close one view -> observers remain, remount retained graph -> same history
dispose K -> all K occurrences expire, K2 and Document remain live
~~~

Two adjacent singleton editors could display the right words. They fail immediately when Undo from the remounted A must restore B’s placement. A wrapper Document would pass that action but fail the initial identity and capability inventory. Inspect the graph, issued capabilities, publication counters and actual writer history together.

## Glossary

A [Text gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars from one Text’s start. [Placement](../../ontology/glossary.md#term-placement) indexes the destination after detachment. [Standoff](../../ontology/glossary.md#term-standoff) stores authored meaning separately from text.
