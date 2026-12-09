# Reproducing the I5-C observation boundaries

**AS-IS · 9 December 2026 · source 9a498646.** Run the JavaScript block from the repository root under Node 22.12.0 with the root dependencies installed. It uses the two real public registries, live and saved Text views, a Document writer, the actual Minimap and a controlled host clock. The DOM supplies one rectangular text run. Its dimensions are fixture data. This probe tests ordering, ownership and reads. The [native browser oracle](../../chrysalis-i/test/i5c-browser-oracle.mjs) qualifies physical measurements separately.

```sh
awk '/^```js$/{p=1;next} /^```$/{p=0} p' metamorphosis/verification/computational-coherence/probes.md | node --experimental-strip-types --input-type=module
```

```js
import assert from 'node:assert/strict'
import { createRuntime, createRegistry } from './metamorphosis/chrysalis-i/index.ts'
import { installFoundation, refs, trialGraph, types } from './metamorphosis/chrysalis-i/extensions/foundation.ts'
import { JSDOM } from 'jsdom'
import { createViews } from './metamorphosis/chrysalis-i/html/views.ts'
import { mountText } from './metamorphosis/chrysalis-i/html/text-view.ts'
import { mountAnnotationMinimap } from './metamorphosis/chrysalis-i/qualification/i5c/minimap.mjs'

const dom = new JSDOM('<main></main><aside></aside><svg></svg>')
const view = dom.window
const document = view.document
const pending = new Map()
let nextHandle = 0
view.requestAnimationFrame = callback => {
  pending.set(++nextHandle, callback)
  return nextHandle
}
view.cancelAnimationFrame = handle => pending.delete(handle)

// Advance just the host requests outstanding at entry. Work for a later frame stays queued.
function advanceHostFrame() {
  const batch = [...pending.values()]
  pending.clear()
  for (const callback of batch) callback()
}
view.SVGElement.prototype.getScreenCTM = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
view.Range.prototype.getClientRects = function () {
  return [new view.DOMRect(this.startOffset, 0, this.endOffset - this.startOffset, 12)]
}
const snapshot = {
  type: 'probe/text@1', ref: { owner: 'doc', id: 'line' }, settings: {},
  blockPropertiesEnabled: false, blockProperties: [], inheritedBlockProperties: [],
  revision: 7, interval: { start: 0, end: 2 }, text: 'ab',
  segments: [{
    header: { document: 'doc', owner: { kind: 'block', block: 'line' }, id: 'mark',
      type: 'probe/ink@1', value: 'red', order: 0, meta: {} },
    segment: { id: 's', block: 'line', order: 0, anchor: { kind: 'range', start: 0, end: 2 } }
  }]
}

// Each registry owns its renderer and mounts into the same DOM Window.
function mountPassage(host) {
  const registry = createViews()
  let inspection
  registry.registerStandoffRenderer('probe/ink@1', { render() {} })
  registry.register(snapshot.type, port => mountText(port, [], { presentation: value => { inspection = value } }))
  const dispose = registry.mountRetrieved(snapshot, host)
  return { inspection, dispose }
}
const first = mountPassage(document.querySelector('main'))
const second = mountPassage(document.querySelector('aside'))
assert.equal(pending.size, 2)
advanceHostFrame()
assert.equal(first.inspection.slice('s').status, 'exact')
assert.equal('revision' in first.inspection.slice('s'), false)
assert.equal(first.inspection.metrics().laneClaims, 1)

// A late Minimap knows no Segment IDs. A throwing read simulates a failing extension paint.
// Forward registration and frame operations to the real occurrence.
const inspection = first.inspection
const errors = []
const minimap = mountAnnotationMinimap({
  ...inspection,
  frame: { reactions: () => inspection.frame.reactions(reason => errors.push(reason.message)) },
  slice() { throw Error('failed Minimap paint') }
}, document.querySelector('svg'))
assert.equal(minimap.work().notifications, 0)
inspection.invalidateLayout()
const beforeRead = inspection.metrics()
assert.equal(inspection.slice('s'), undefined)
assert.equal(inspection.metrics().invalidations - beforeRead.invalidations, 1)
assert.equal(inspection.metrics().layoutReads, beforeRead.layoutReads)
advanceHostFrame()
assert.deepEqual(errors, ['failed Minimap paint'])
const notificationsAfterFailure = minimap.work().notifications
inspection.invalidateLayout()
inspection.slice('s')
advanceHostFrame()
assert.equal(minimap.work().notifications, notificationsAfterFailure + 1)
assert.equal(minimap.work().paints, 1)
minimap.dispose()

// The async continuation runs after the complete shared phase loop returns.
const phaseTrace = []
const frame = second.inspection.frame
frame.enqueue('layout', {}, async () => {
  phaseTrace.push(frame.phase())
  await Promise.resolve()
  phaseTrace.push(frame.phase())
})
frame.enqueue('measure', {}, () => { phaseTrace.push(frame.phase()) })
advanceHostFrame()
await Promise.resolve()
assert.deepEqual(phaseTrace, ['layout', 'measure', 'idle'])
assert.equal(frame.work().failedReactions, 0)
first.dispose()
second.dispose()

// Install a live reader and commit a header-only change during Measure. Inspect the source
// and the public slice in the next Paint, before the mount can rejoin the new header.
globalThis.document = document
globalThis.Option = view.Option
globalThis.AbortController = view.AbortController
const registry = createRegistry()
installFoundation(registry)
const runtime = createRuntime(registry, trialGraph('ab'))
const owner = runtime.documentAuthority(refs.document)
const { property } = owner.semantics.dispatch({
  kind: 'createProperty', type: types.red, owner: { kind: 'document' }, value: 'red',
  segments: [{ block: refs.text.id, anchor: { kind: 'range', start: 0, end: 2 } }]
}, owner.revision)
const id = owner.semantics.property(property).segments[0].id
const liveViews = createViews()
let livePort
liveViews.registerStandoffRenderer(types.red, { render() {} })
liveViews.register(types.text, port => mountText(port, [], { presentation: p => { livePort = p } }))
const unmountLive = liveViews.mount(runtime, refs.text, document.querySelector('main'))
advanceHostFrame()
const initialGeneration = livePort.slice(id).generation
let observed
livePort.frame.enqueue('measure', {}, () => {
  owner.semantics.dispatch({ kind: 'updateProperty', property, value: 'blue' }, owner.revision)
})
livePort.frame.enqueue('paint', {}, () => {
  const slice = livePort.slice(id)
  observed = [owner.semantics.property(property).value, slice.header.value, slice.status]
})
advanceHostFrame()
assert.deepEqual(observed, ['blue', 'red', 'exact'])
advanceHostFrame()
assert.equal(livePort.slice(id).header.value, 'blue')
assert.equal(livePort.slice(id).generation, initialGeneration)
unmountLive()
runtime.dispose()
console.log('Paint observed [authoritative value, slice value, geometry status]:', observed)
dom.window.close()
assert.equal(pending.size, 0)
console.log('Two registry clock requests. One lane for a no-op renderer. Late subscriber silent. Pending read charged one invalidation and zero layout reads. Failed Minimap received another notification. Async trace:', phaseTrace)
```

For the type boundary, assign an `async () => {}` to `FrameScope.enqueue` in the [frame declaration](../../chrysalis-i/html/frame-coordinator.ts). Its callback returns `void`, which discards the return value. The candidate signature `() => undefined` accepts an inline block with no return on current project TypeScript, and rejects the async function. A predeclared `() => void` also needs migration. The runtime probe above exercises JavaScript directly.

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) means one mounted passage, including its geometry cache.
- [Revision](../../ontology/glossary.md#term-revision) identifies the saved semantic image here. The occurrence generates its own geometry versions.
- [Fragment](../../ontology/glossary.md#term-fragment) is a rectangle in CSS pixels from the occurrence overlay origin, valid for its installed layout.
