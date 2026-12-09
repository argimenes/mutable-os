/** Exercise presentation scheduling through public mounted inspection ports in Chrome.
 * Readers are deliberately independent. Only the test compares their observation trails.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — a surface with independent geometry and reaction lifetime.
 * [Publication](../../ontology/glossary.md#term-publication) — synchronously provided coherent source or derived state.
 */
export async function inspectSharedFrameCadence() {
  const lab = await (await import('/geometry-lab.js')).laboratory;
  const a = lab.ports.get('first'),
    b = lab.ports.get('second');
  const check = (condition, message) => {
    if (!condition) throw Error(message);
  };
  const delta = (after, before) =>
    Object.fromEntries(Object.entries(after).map(([key, value]) => [key, value - before[key]]));
  const trace = [];
  const probe = document.body.appendChild(document.createElement('div'));
  probe.style.cssText = 'position:absolute;left:-9000px;width:5px;height:3px;contain:strict';
  const left = a.frame.reactions(),
    right = b.frame.reactions();
  const key = {},
    failures = [];
  const failed = b.frame.reactions((error) => failures.push(error.message));
  const cancelled = a.frame.reactions();
  const nativeRequest = window.requestAnimationFrame;
  let nativeCallbacks = 0;
  window.requestAnimationFrame = function (receive) {
    nativeCallbacks++;
    return nativeRequest.call(this, receive);
  };
  try {
    const start = left.work();
    const settled = new Promise((resolve) => {
      // Register in deliberately reversed phase order. The shared cadence chooses execution order.
      right.enqueue('paint', key, () => {
        trace.push(right.phase());
        probe.textContent = 'painted';
        resolve();
      });
      right.enqueue('measure', key, () => {
        trace.push(right.phase());
        check(probe.getBoundingClientRect().width === 43, 'Measured before layout');
      });
      for (let i = 0; i < 30; i++)
        left.enqueue('layout', key, () => {
          trace.push(left.phase());
          probe.style.width = 14 + i + 'px';
        });
      failed.enqueue('layout', key, () => {
        throw Error('isolated temporal provider');
      });
      failed.enqueue('paint', key, () => trace.push('failed provider survived'));
      cancelled.enqueue('paint', key, () => trace.push('cancelled provider survived'));
      cancelled.dispose();
    });
    await settled;
    const one = delta(left.work(), start);
    const nativeRequestsForFirstBurst = nativeCallbacks;
    check(trace.join(',') === 'layout,measure,paint', 'Phase/order failure ' + trace);
    check(
      one.framesScheduled === 1 && one.framesFlushed === 1 && nativeCallbacks === 1,
      'Extra environment frame ' + JSON.stringify({ one, nativeCallbacks }),
    );
    check(
      failures.length === 1 && one.reactionsCoalesced >= 29,
      'Missing coalescence or failure containment',
    );
    const nested = [];
    const initial = left.work().framesFlushed;
    function record(label) {
      nested.push([label, left.phase(), left.work().framesFlushed - initial]);
    }
    await new Promise((resolve) => {
      left.enqueue('layout', {}, () => {
        record('prepare');
        left.enqueue('measure', {}, () => {
          record('measure');
          right.enqueue('layout', {}, () => record('late-layout'));
          right.enqueue('paint', {}, () => {
            record('paint');
            left.enqueue('paint', {}, () => {
              record('late-paint');
              resolve();
            });
          });
        });
      });
    });
    check(
      JSON.stringify(nested) ===
        JSON.stringify([
          ['prepare', 'layout', 1],
          ['measure', 'measure', 1],
          ['paint', 'paint', 1],
          ['late-layout', 'layout', 2],
          ['late-paint', 'paint', 2],
        ]),
      'Bad reentrant phase eligibility ' + JSON.stringify(nested),
    );
    // Source events and geometry events come from different owners. Three authored edits
    // occur before the browser is allowed a frame. Consumers accumulate their own damage.
    const mini = lab.deferredConsumers.get('minimap'),
      readout = lab.deferredConsumers.get('readout');
    const prior = {
      mini: mini.work(),
      readout: readout.work(),
      frame: left.work(),
      revision: lab.resource.revision,
    };
    const owner = lab.resource.semantics;
    const property = owner.property(9);
    const [startPoint, secondPoint] = property.segments;
    const changePoint = (segment, gap) =>
      owner.dispatch(
        {
          kind: 'setAnchor',
          property: property.id,
          segment: segment.id,
          block: lab.resource.first.id,
          anchor: { kind: 'point', at: gap, affinity: 'after' },
        },
        lab.resource.revision,
      );
    changePoint(startPoint, 1);
    changePoint(secondPoint, 57);
    changePoint(startPoint, 2);
    check(
      lab.resource.revision === prior.revision + 3 &&
        readout.work().sourceEvents === prior.readout.sourceEvents + 3,
      'CC01 did not publish synchronously',
    );
    check(
      readout.work().paints === prior.readout.paints,
      'Synchronous observer performed premature paint',
    );
    let stable = 0,
      last = '';
    for (let i = 0; i < 30 && stable < 3; i++) {
      await new Promise((resolve) => nativeRequest.call(window, resolve));
      const current = JSON.stringify(left.work());
      stable = current === last ? stable + 1 : 0;
      last = current;
    }
    check(stable === 3, 'Deferred consumers failed to settle');
    const burst = {
      minimap: delta(mini.work(), prior.mini),
      readout: delta(readout.work(), prior.readout),
      frames: delta(left.work(), prior.frame),
    };
    check(
      burst.minimap.paints === 1 && burst.minimap.segmentsRead >= 2,
      'Minimap lost or duplicated damaged Segments ' + JSON.stringify(burst),
    );
    check(
      burst.readout.paints === 1 &&
        burst.readout.sourceEvents === 3 &&
        burst.readout.geometryEvents >= 1,
      'Readout did not coalesce two sources ' + JSON.stringify(burst),
    );
    for (const point of [startPoint, secondPoint]) {
      const row = document.querySelector('#minimap path[data-segment="' + point.id + '"]');
      const x = a.slice(point.id).fragments[0].x;
      check(
        row?.getAttribute('d').startsWith('M' + x + ' '),
        'Missing updated silhouette ' + point.id,
      );
    }
    // A retired Segment must disappear even though it has no current slice.
    owner.dispatch(
      { kind: 'removeSegment', property: property.id, segment: secondPoint.id },
      lab.resource.revision,
    );
    for (let i = 0; i < 4; i++) await new Promise((resolve) => nativeRequest.call(window, resolve));
    check(
      !document.querySelector('#minimap path[data-segment="' + secondPoint.id + '"]'),
      'Retired silhouette survived',
    );
    // A late size change is semantically visible immediately. Its registered DOM write
    // waits for the next layout phase. No observer may consume the superseded layout.
    const lateStyles = [];
    for (const phase of ['measure', 'paint']) {
      const oldStyle = a.surface.style.fontSize;
      const size = phase === 'measure' ? 23 : 27;
      let late = false,
        staleDeliveries = 0;
      const stop = a.observeGeometry((ids) => {
        if (
          late &&
          a.surface.style.fontSize === oldStyle &&
          ids.some((id) => a.slice(id)?.status === 'exact')
        )
          staleDeliveries++;
      });
      const outcome = await new Promise((resolve, reject) => {
        const scope = a.frame.reactions(reject);
        scope.enqueue(phase, {}, () => {
          late = true;
          lab.setSize(size);
          const winner = lab.effectiveFirstSize();
          const immediate = {
            phase: scope.phase(),
            winner: winner.value,
            provenance: winner.provenance.layer,
            style: a.surface.style.fontSize,
            slice: a.slice(5)?.status ?? 'pending',
          };
          scope.enqueue('layout', {}, () =>
            scope.enqueue('paint', {}, () => {
              resolve({ ...immediate, after: a.surface.style.fontSize, staleDeliveries });
              scope.dispose();
            }),
          );
        });
      });
      stop();
      check(
        outcome.style === oldStyle &&
          outcome.winner === size &&
          outcome.provenance === 'occurrence',
        'Late effect lost synchronous meaning or wrote style during ' +
          phase +
          ': ' +
          JSON.stringify(outcome),
      );
      check(
        outcome.slice === 'pending' &&
          outcome.staleDeliveries === 0 &&
          outcome.after === size + 'px',
        'Superseded geometry escaped or layout failed to apply ' + JSON.stringify(outcome),
      );
      lateStyles.push(outcome);
      for (let i = 0; i < 4; i++)
        await new Promise((resolve) => nativeRequest.call(window, resolve));
    }
    const beforeDisposal = mini.work();
    changePoint(startPoint, 3);
    mini.dispose();
    for (let i = 0; i < 4; i++) await new Promise((resolve) => nativeRequest.call(window, resolve));
    check(
      mini.work().paints === beforeDisposal.paints &&
        readout.work().revision === lab.resource.revision,
      'Disposal cancelled another service or left retired paint',
    );
    return {
      phaseTrace: trace,
      nativeRequestsForFirstBurst,
      firstBurst: one,
      reentrancy: nested,
      semanticBurst: burst,
      lateStyles,
      retirementObserved: true,
      independentDisposal: true,
    };
  } finally {
    window.requestAnimationFrame = nativeRequest;
    left.dispose();
    right.dispose();
    failed.dispose();
    cancelled.dispose();
    probe.remove();
  }
}
