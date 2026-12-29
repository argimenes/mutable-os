# Independent Text · approved occurrence refinements

[Authority](stage-b-design-commission.smp#P1) · [Assets](stage-b-design-commission.smp#P2) · [Prior occurrence](stage-a.alg.md)

~~~algorithmica
acquire one occurrence for a live independent Text
  require real null-owner Text editor, applicable view and Window
  allocate fresh inner host, cleanup scope and frame
  before exposing a port
    manager observes terminal closure through the borrowed editor
    acquire each registered presentation sheet in that host's environment
    record each withdrawal immediately, including partial success
  require live scope, present with actual capability, require live scope again
  static and read-only providers have identical lifetime obligations
  failure at any step -> unwind acquired resources only, report failure

withdraw on release or failure or terminal source closure
  mark expired first, ignore repeated closure
  reject retained dispatch and late registration, release late acquisitions immediately
  withdraw input, effects, assets, registrations and frame, remove owned host
  attempt all releases even on a throwing cleanup
  never release another occurrence or the individual's writer
  failed adoption -> continuous source and views
  successful adoption -> old occurrences expire, receiver remains authoritative

scope and work
  same registered declarations and existing Document-level CSS installation
  distinct inner host per independent occurrence, even for a shared outer surface
  first lease installs, last release removes, unrelated descendants stay outside scope
  one existing Text channel registration per occurrence for its terminal hook
  ordinary delivery does no projection, traversal, storage or style acquisition
  provider observes only its own needs
~~~

## Glossary

An [occurrence](../../ontology/glossary.md#term-occurrence) lasts for one presentation. [Registration](../../ontology/glossary.md#term-registration) identifies one removable interest.
