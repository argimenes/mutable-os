/** Adapt one mounted edition to narrow scholarly participation ports. The bridges own
 * source-local subscriptions only for an interested instrument. A reader receives
 * detached hits and scoped methods. Editing reuses the public writer admission path.
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one presentation, with independent focus and coordinates.
 * [Lease](../../ontology/glossary.md#term-lease) — the publishing application's revocable resource access.
 * [Logical character](../../ontology/domain-foundations.md#cell-and-character-positions) — The unit of ordinary Standoff placement in a Block.
 */
import { isNominated } from '../media/entity-qualification.mjs';
import type { Resource } from '../application/public.mts';
import { captureInvocation } from '../application/invocation.mts';
import type { TextSurface, PresentationInspection, createRenderingEnvironments } from '../html.ts';
import {
  editionPorts,
  type Passage,
  type CapturedPropertyEffect,
  type PassageSource,
  type RelationshipWitness,
  type OccurrenceInputMode,
  type MentionSource,
  type OverviewSource,
  type DocumentSummarySource,
} from './edition-ports.mts';
import { createEditionStandoffSource } from './edition-standoff.mts';
import { createMentionProjection, entityTypes } from './edition-mentions.mjs';
import { entityReferenceFromKey, entityReferenceKey, isCabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';
import { consumeCapturedPropertyApproval } from './edition-proposal-authoring.mts';
import { editionProperties } from '../media/vocabulary.mjs';
import { isImportedRelationshipTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { readCharacterStandoff, type Editor, type Ref } from '../sdk.ts';

export interface EditionSource {
  /** Browser owner of canonical resource access, retained for the mounted edition only. */
  lease: Resource;
  /** Mounted surfaces in reading order. Only this adapter and the presenter see editable ports. */
  surfaces: Map<string, TextSurface>;
  /** Enumerate native Text and container identities on an explicit logical
   * query while whole-Block demand is active. Other editions use mounted reads. */
  readLogicalTextTree?(): { text: readonly Ref[]; parents: readonly Ref[] } | undefined;
  /** Read one exact native Text, including offscreen Blocks in a viewport edition. */
  readTextEditor?(id: string): Editor | undefined;
  /** Raise the owning view for an explicit navigation or focus request. */
  revealTextBlock?(id: string): TextSurface | undefined;
  /** Latest registered source-local geometry observation handles. */
  presentations: Map<string, PresentationInspection>;
  /** Enumerate all live surface peers when mention demand first starts. */
  mentionSurfaces?(): Iterable<TextSurface>;
  /** Ordinal within the current mounted edition. */
  order: Map<string, number>;
  /** Return the focused surface or the initial text target. */
  selected(): TextSurface | undefined;
  /** Source reader of the most recently focused bound occurrence, if any. */
  focusedBoundStandoff?(): import('../mutable/standoff-contracts.mts').StandoffEditionSource | undefined;
  /** Mounted borrowers for one exact source Document. */
  boundStandoffFor?(owner: string): Iterable<import('../mutable/standoff-contracts.mts').StandoffEditionSource>;
  /** Enter a scoped input frame through the publisher's existing gateway. */
  borrowInput(mode: OccurrenceInputMode, lifetime: AbortSignal): () => void;
  /** Scroller in the publisher's DOM, never shared with an inspecting application. */
  scroll: HTMLElement;
  /** Authoritative signal for this mount's lifetime. */
  signal: AbortSignal;
  /** Shared Window-frame scheduler. */
  environment: ReturnType<typeof createRenderingEnvironments>;
  /** Readable Document name chosen by its publishing application. */
  title: string;
  /** Publisher-owned saved source image, absent for external or session-only content. */
  savedReferenceSource?: () => { key: string; activation: string; token: string } | undefined;
  /** Session-only knowledge targets are admissible in unpersistable demonstrations. */
  demonstration: boolean;
  /** The source may explicitly withhold collective authoring. */
  authoring: boolean;
  /** Explicit native operations for review authoring, installed by the publisher. */
  approvedCaptureEffects?: readonly CapturedPropertyEffect[];
  /** Pointer inspection preference owned by this occurrence. */
  resonance: boolean;
  /** Borrow the publisher's resonance preference observation. */
  observeResonance?: MentionSource['observeResonance'];
  /** Edition-owned projection shared by local and borrowed consumers. */
  mentions?: ReturnType<typeof createMentionProjection>;
  /** Occurrence-local reading claim. Extension-only, kept across borrow copies. */
  concertina?: ReturnType<typeof import('./edition-concertina.mjs').createConcertina>;
  /** Forward only deltas already delivered under live mention demand. */
  onPlacementDelta?(delta: import('../sdk.ts').Delta): void;
  /** Update a single owner's transient emphasis. */
  emphasise(owner: symbol, properties?: Iterable<number>): void;
}

/** Supply a checked lifetime to an observer and undo each borrower's subscriptions on either end. */
function scopeToOccurrence(source: EditionSource, borrower: AbortSignal) {
  const scope = AbortSignal.any([source.signal, borrower]);
  scope.throwIfAborted();
  return scope;
}

/** Offer mention membership, local excerpts and navigation, without disclosing a mutation port. */
function mentionSource(source: EditionSource): MentionSource {
  const { lease, surfaces } = source;
  const projection = source.mentions ?? createMentionProjection(source);
  const navigation = Symbol('navigated mention');
  // The source can outlive its borrowers. A closed panel must release every tint it
  // requested, including navigation emphasis applied before a subsequent pointer event.
  const emphasisOwners = new Set<symbol>();
  source.signal.addEventListener(
    'abort',
    () => {
      for (const owner of emphasisOwners) source.emphasise(owner);
      emphasisOwners.clear();
    },
    { once: true },
  );
  function applyEmphasis(owner: symbol, properties?: Iterable<number>) {
    if (source.signal.aborted) return;
    if (properties) emphasisOwners.add(owner);
    else emphasisOwners.delete(owner);
    source.emphasise(owner, properties);
  }
  return {
    concertina: source.concertina && ((signal, report, raise) =>
      source.concertina!.borrow(source.signal, scopeToOccurrence(source, signal), report, raise)),
    get resonance() {
      source.signal.throwIfAborted();
      return source.resonance;
    },
    set resonance(value) {
      source.signal.throwIfAborted();
      source.resonance = value;
    },
    observeResonance(changed, signal) {
      const lifetime = scopeToOccurrence(source, signal);
      source.observeResonance?.(changed, lifetime);
    },
    observe(changed, signal, cabinet) {
      const scope = scopeToOccurrence(source, signal);
      return projection.observe((keys: readonly string[]) => {
        source.concertina?.membership(source.signal, keys);
        changed(keys);
      }, scope, cabinet);
    },
    savedReferenceSource() {
      const binding = source.savedReferenceSource?.();
      return binding ? { ...binding, document: lease.owner } : undefined;
    },
    historicalProperty(handle) {
      const property = lease.semantics.property(handle);
      if (!property || !entityTypes.includes(property.type) || !isNominated(property) || typeof property.value !== 'string') return;
      return {
        order: property.order,
        lexical: property.value,
        segments: property.segments.map(({block, anchor}) => ({ block, anchor })),
        revision: lease.revision,
        saved: !lease.dirty,
      };
    },
    rows(ids) {
      source.signal.throwIfAborted();
      const hits = [...ids].flatMap((id) => {
        const hit = lease.semantics.segment(id);
        return hit ? [hit.segment] : [];
      });
      const start = (s: (typeof hits)[number]) =>
        s.anchor.kind === 'range' ? s.anchor.start : s.anchor.at;
      const logical = source.readLogicalTextTree?.();
      const ordinals = logical ? new Map(logical.text.map((ref, i) => [ref.id, i])) : source.order;
      hits.sort(
        (a, b) =>
          (ordinals.get(a.block) ?? 0) - (ordinals.get(b.block) ?? 0) ||
          start(a) - start(b),
      );
      return hits.flatMap(({ id, block, anchor }) => {
        const editor = source.readTextEditor?.(block) ?? surfaces.get(block)?.editor;
        return editor
          ? [
              {
                id,
                block,
                text:
                  anchor.kind === 'range' ? editor.readRange(anchor.start, anchor.end) : 'Point',
              },
            ]
          : [];
      });
    },
    excerpts(block, ids, changed, signal) {
      const scope = scopeToOccurrence(source, signal),
        editor = source.readTextEditor?.(block) ?? surfaces.get(block)?.editor;
      if (!editor) return;
      const stop = editor.subscribe((delta) => {
        const replacements = delta.splices ?? (delta.splice ? [delta.splice] : []);
        if (!replacements.length) return;
        const affected = new Set(
          delta.properties.flatMap((change) =>
            change.kind === 'retired' ? [] : [change.after.segment],
          ),
        );
        replacements.forEach((splice,index) => {
          const later = replacements[index + 1];
          const at = later && later.at < splice.at ? splice.at + later.insertedScalars - later.removedScalars : splice.at;
          for (const h of lease.semantics.query(block, { kind: 'at', at }))
            affected.add(h.segment.id);
          if (splice.insertedScalars)
            for (const mark of editor.intersect(at, at + splice.insertedScalars))
              affected.add(mark.segment);
        });
        for (const id of affected) {
          if (!ids.has(id)) continue;
          const anchor = lease.semantics.segment(id)?.segment.anchor;
          if (anchor?.kind === 'range')
            changed(id, editor.readRange(anchor.start, anchor.end));
        }
      });
      scope.addEventListener('abort', stop, { once: true });
    },
    navigate(id) {
      source.signal.throwIfAborted();
      const hit = lease.semantics.segment(id);
      if (!hit) return;
      const s = source.revealTextBlock?.(hit.segment.block) ?? surfaces.get(hit.segment.block);
      if (!s) return;
      const a = hit.segment.anchor;
      s.element.scrollIntoView({ block: 'center' });
      s.restore(a.kind === 'range' ? a.start : a.at, a.kind === 'range' ? a.end : a.at);
      applyEmphasis(navigation, [hit.header.id]);
    },
    emphasise: applyEmphasis,
  };
}

/** Freeze the source invocation before the query field gains focus. Labels, previews
 * and authoring use the same Block-local scalar units and stale-revision guard. */
export function passageSource(source: EditionSource): PassageSource {
  const { lease, surfaces } = source;
  /** The selected imported association authorises its lexical convention only
   * inside this publishing Edition. Qualified native targets must match all fields. */
  function citesAssociation(value: unknown, target: RelationshipWitness['association']) {
    if (typeof value === 'string') return isImportedRelationshipTarget(target) && value === target.id;
    if (!isCabinetKnowledgeTarget(value, 'relationships') && !isImportedRelationshipTarget(value)) return false;
    const qualified = value as RelationshipWitness['association'];
    return qualified.id === target.id && qualified.namespace === target.namespace && qualified.cabinet === target.cabinet;
  }
  return {
    ...(source.scroll && {
      /* <site id="realignment.read-exact-relationship-witnesses" contributes="assertion:RealignmentAssociationCitationIdentity assertion:RealignmentRelationshipMarkAuthorship"/> */
      relationshipWitnesses(association) {
        source.signal.throwIfAborted();
        const rows: RelationshipWitness[] = [];
        for (const header of lease.semantics.headers(editionProperties.relationshipReference)) {
          if (!citesAssociation(header.value, association)) continue;
          for (const placement of lease.semantics.property(header.id)?.segments ?? []) {
            if (!surfaces.has(placement.block) && !source.readTextEditor?.(placement.block)) continue;
            if (rows.length === 32) return { rows, more: true };
            const { anchor, block } = placement;
            rows.push({ document: lease.owner, association, block, property: header.id, segment: placement.id,
              start: anchor.kind === 'range' ? anchor.start : anchor.at,
              end: anchor.kind === 'range' ? anchor.end : anchor.at });
          }
        }
        return { rows, more: false };
      },
      navigateRelationshipWitness(witness) {
        source.signal.throwIfAborted();
        const found = lease.semantics.segment(witness.segment);
        if (witness.document !== lease.owner || found?.header.id !== witness.property ||
            found.header.type !== editionProperties.relationshipReference ||
            !citesAssociation(found.header.value, witness.association)) throw Error('Relationship citation is no longer present.');
        const surface = source.revealTextBlock?.(found.segment.block) ?? surfaces.get(found.segment.block);
        if (!surface) throw Error('The cited passage is no longer presented.');
        const { anchor } = found.segment;
        surface.restore(anchor.kind === 'range' ? anchor.start : anchor.at, anchor.kind === 'range' ? anchor.end : anchor.at);
      },
    }),
    ...(source.authoring && typeof source.borrowInput === 'function' && {
      borrowInput(mode: OccurrenceInputMode, lifetime: AbortSignal) {
        return source.borrowInput(mode, scopeToOccurrence(source, lifetime));
      },
    }),
    ...(source.authoring && source.scroll && {
      observeSelection(changed: (canLink: boolean) => void, lifetime: AbortSignal) {
        const scope = scopeToOccurrence(source, lifetime);
        let previous: boolean | undefined;
        const update = () => {
          const surface = source.selected();
          const selection = surface?.composing() ? undefined : surface?.selection();
          const ready = !!selection && selection.anchor !== selection.head && !lease.closed;
          if (ready !== previous) { previous = ready; changed(ready); }
        };
        // Listen only while an instrument needs availability. The O(1) source
        // selection check uses native endpoints and cached run addressing.
        source.scroll.ownerDocument.addEventListener('selectionchange', update, { signal: scope });
        source.scroll.addEventListener('focusout', update, { signal: scope });
        update();
      },
    }),
    capture(signal) {
      const surface = source.selected();
      if (!surface) throw Error('Select a text passage');
      const scope = AbortSignal.any([scopeToOccurrence(source, signal), surface.signal]);
      const selection = surface.selection();
      const directed = selection ?? { anchor: 0, head: 0 };
      const invocation = captureInvocation(lease, surface.editor.target, directed, scope);
      const start = Math.min(directed.anchor, directed.head),
        end = Math.max(directed.anchor, directed.head);
      const rev = invocation.expected.revision;
      let restoreRevision = rev;
      function checkCapture() {
        scope.throwIfAborted();
        if (lease.closed || lease.revision !== rev)
          throw Error('Source changed. Select the passage again.');
      }
      const captureIsCurrent = (requireFocus = false) => {
        if (scope.aborted || lease.closed || lease.revision !== rev ||
            source.selected() !== surface || surface.composing() ||
            (requireFocus && source.scroll.ownerDocument.activeElement !== surface.element)) return false;
        const now = surface.selection();
        return now?.anchor === directed.anchor && now?.head === directed.head;
      };
      const selectedText = surface.editor.readRange(start, end);
      const block = surface.editor.target.id;
      /** Translate an explicit new mark's passage against the captured owner revision.
       * Reads, navigation and existing mark updates retain their exact source offsets. */
      function characterPlacement(passage: Passage) {
        const editor = lease.editor({ owner: lease.owner, id: passage.block });
        const characters = readCharacterStandoff(editor, rev);
        const anchor = characters.requireCharacterAnchor({
          kind: 'range', start: passage.start, end: passage.end,
        });
        return { block: passage.block, anchor: characters.toScalarAnchor(anchor) };
      }
      const sourceEvidence = start < end ? Object.freeze({
        identity: Symbol('captured passage'), document: lease.owner, revision: rev,
        extent: Object.freeze({ block, start, end }), quote: selectedText,
      }) : undefined;
      const relationshipMarks = start < end
        ? [...new Map(lease.semantics.query(block, { kind: 'intersect', start, end })
          .filter(hit => hit.header.type === editionProperties.relationshipReference)
          .map(hit => [hit.header.id, { id: hit.header.id, value: hit.header.value }])).values()]
        : [];
      let capturedOrdinals: ReadonlyMap<string, number> | undefined;
      return {
        sourceEvidence,
        savedClaimEvidence: sourceEvidence ? () => {
          const binding = source.savedReferenceSource?.();
          if (!captureIsCurrent() || !binding || lease.dirty)
            throw Error('Save the source Document and capture the passage again.');
          return Object.freeze({
            binding: Object.freeze({ ...binding, document: lease.owner }), block,
            startIndex: surface.editor.unitAt(start), endIndex: surface.editor.unitAt(end), quote: selectedText,
          });
        } : undefined,
        relationshipMarks,
        citeClaim: source.authoring && sourceEvidence ? (target, lifetime) => {
          if (!captureIsCurrent()) throw Error('Source changed. Select the passage again.');
          if (!isCabinetKnowledgeTarget(target, 'claims')) throw Error('Choose a committed Claim.');
          const authoring = AbortSignal.any([scope, lifetime]);
          /* <site id="realignment.cite-independent-claim" contributes="assertion:RealignmentIndependentDomainExistence"/> */
          lease.semantics.dispatch({
            kind: 'createProperty', owner: { kind: 'document' }, type: editionProperties.claimReference,
            value: { ...target }, segments: [characterPlacement({ block, start, end })],
          }, rev, authoring);
          restoreRevision = lease.revision;
        } : undefined,
        citeRelationship: source.authoring && sourceEvidence ? (target, lifetime, property) => {
          if (!captureIsCurrent()) throw Error('Source changed. Select the passage again.');
          if (!isCabinetKnowledgeTarget(target, 'relationships') && !isImportedRelationshipTarget(target))
            throw Error('Choose an identified association.');
          if (property !== undefined && !relationshipMarks.some(mark => mark.id === property))
            throw Error('Choose a relationship mark in the captured passage.');
          const authoring = AbortSignal.any([scope, lifetime]);
          /* <site id="realignment.author-relationship-reference" contributes="assertion:RealignmentRelationshipMarkAuthorship assertion:RealignmentIndependentDomainExistence"/> */
          lease.semantics.dispatch(property === undefined ? {
            kind: 'createProperty', owner: { kind: 'document' }, type: editionProperties.relationshipReference,
            value: { ...target }, segments: [characterPlacement({ block, start, end })],
          } : { kind: 'updateProperty', property, value: { ...target } }, rev, authoring);
          restoreRevision = lease.revision;
        } : undefined,
        installApprovedProperty: source.authoring && sourceEvidence && source.approvedCaptureEffects?.length ? approval => {
          if (!captureIsCurrent()) throw Error('Source changed. Select the passage again.');
          const { effect, value, lifetime } = consumeCapturedPropertyApproval(
            approval, source.approvedCaptureEffects!, sourceEvidence,
          );
          const authoring = AbortSignal.any([scope, lifetime]);
          /* <site id="edition.author-italic-proposal" contributes="assertion:AgentSchemaAdmissionIntegrity assertion:AgentProposalFaithfulAdmission assertion:AgentRegisteredApprovalAuthority"/> */
          lease.semantics.dispatch({
            kind: 'createProperty',
            owner: effect.owner === 'block' ? { kind: 'block', block } : { kind: 'document' },
            type: effect.type,
            value,
            segments: [characterPlacement({ block, start, end })],
          }, rev, authoring);
          restoreRevision = lease.revision;
        } : undefined,
        current: captureIsCurrent,
        initial: selectedText,
        entityReferences() {
          checkCapture();
          const hits = lease.semantics.query(surface.editor.target.id, { kind: 'intersect', start, end });
          return new Set(hits.filter(hit => entityTypes.includes(hit.header.type)).map(hit => hit.header.id)).size;
        },
        selection: start < end ? { block: surface.editor.target.id, start, end } : undefined,
        caret: start === end && selection ? { block, at: start } : undefined,
        find(term) {
          checkCapture();
          const hits: Passage[] = [];
          if (!term) return hits;
          const logical = source.readLogicalTextTree?.();
          const blocks = logical?.text.map(ref => ref.id) ?? [...surfaces.keys()];
          capturedOrdinals = new Map(blocks.map((id, index) => [id, index]));
          for (const block of blocks) {
            const editor = source.readTextEditor?.(block) ?? surfaces.get(block)?.editor;
            if (!editor) continue;
            const text = editor.read();
            let offset = 0;
            for (let at = text.indexOf(term, offset); at >= 0; at = text.indexOf(term, offset)) {
              offset = at + term.length;
              hits.push({ block, start: editor.scalarAt(at), end: editor.scalarAt(offset) });
            }
          }
          return hits;
        },
        label(hit) {
          checkCapture();
          const editor = source.readTextEditor?.(hit.block) ?? surfaces.get(hit.block)?.editor;
          if (!editor) throw Error('Passage is unavailable');
          return (
            '¶ ' +
            (((capturedOrdinals ?? source.order).get(hit.block) ?? 0) + 1) +
            ' · ' +
            editor.readRange(hit.start, hit.end)
          );
        },
        preview(hits) {
          checkCapture();
          const blocks = new Map<string, Passage[]>();
          for (const hit of hits) {
            const group = blocks.get(hit.block) ?? [];
            group.push(hit);
            blocks.set(hit.block, group);
          }
          const releases: (() => void)[] = [];
          function clearPreview() {
            scope.removeEventListener('abort', clearPreview);
            for (const release of releases.splice(0)) release();
          }
          try {
            for (const [id, ranges] of blocks) {
              const s = surfaces.get(id);
              if (s) releases.push(s.preview(ranges));
            }
          } catch (e) {
            clearPreview();
            throw e;
          }
          scope.addEventListener('abort', clearPreview, { once: true });
          return clearPreview;
        },
        restore() {
          if (
            !scope.aborted &&
            !source.signal.aborted &&
            !surface.signal.aborted &&
            !lease.closed &&
            lease.revision === restoreRevision
          )
            surface.restore(directed.anchor, directed.head);
        },
        link: source.authoring
          ? (target, hits, approval) => {
              checkCapture();
              const authoring = approval ? AbortSignal.any([scope, approval]) : scope;
              if (target.temporary && !source.demonstration)
                throw Error('Session-only targets can be linked only in a demonstration Document.');
              if (target.cabinet || target.target) {
                if (!isCabinetKnowledgeTarget(target.target, 'entities') ||
                    target.target?.id !== target.id || (target.cabinet && target.target.cabinet !== target.cabinet))
                  throw Error('A durable Cabinet Knowledge target is required.');
              }
              /* <site id="edition.author-qualified-entity" contributes="assertion:QualifiedKnowledgeReferenceContinuity assertion:LERSelectionAuthoring assertion:FaithfulReferenceAuthorship"/> */
              lease.semantics.dispatch(
                {
                  kind: 'createProperty',
                  owner: { kind: 'document' },
                  type: editionProperties.entityReference,
                  value: target.target ? { ...target.target } : target.id,
                  segments: hits.map(characterPlacement),
                },
                rev,
                authoring,
              );
              restoreRevision = lease.revision;
            }
          : undefined,
      };
    },
  };
}

/** Offer geometry in the publishing occurrence's coordinate space. ResizeObserver
 * supplies changed block extents. Scroll reads only the scroller on the shared frame. */
function overviewSource(source: EditionSource): OverviewSource {
  return {
    blocks() {
      source.signal.throwIfAborted();
      return [...source.surfaces.keys()];
    },
    geometry(id) {
      const signal = source.signal;
      signal.throwIfAborted();
      const p = source.presentations.get(id);
      if (!p) return;
      return {
        frame: {
          reactions(failed) {
            signal.throwIfAborted();
            const frame = p.frame.reactions(failed);
            signal.addEventListener('abort', frame.dispose, { once: true });
            frame.own(() => signal.removeEventListener('abort', frame.dispose));
            return frame;
          },
        },
        observeCurrent(owner, receive) {
          signal.throwIfAborted();
          const stop = p.observeCurrent(owner, receive);
          signal.addEventListener('abort', stop, { once: true });
          return owner.own(() => {
            signal.removeEventListener('abort', stop);
            stop();
          });
        },
        slice(segment) {
          signal.throwIfAborted();
          return p.slice(segment);
        },
      };
    },
    navigate(id) {
      source.signal.throwIfAborted();
      const s = source.revealTextBlock?.(id) ?? source.surfaces.get(id);
      if (!s) return;
      const e = source.scroll,
        box = s.element.getBoundingClientRect();
      e.scrollTop += box.top - e.getBoundingClientRect().top - (e.clientHeight - box.height) / 2;
    },
    observe(changed, signal) {
      const scope = scopeToOccurrence(source, signal),
        e = source.scroll;
      const frame = source.environment.scope(e.ownerDocument.defaultView!, console.error);
      const measure = {},
        paint = {},
        elements = new Map<Element, string>();
      const updateViewport = () =>
        frame.enqueue('measure', measure, () => {
          const full = Math.max(1, e.scrollHeight),
            top = e.scrollTop / full,
            height = Math.min(1, e.clientHeight / full);
          frame.enqueue('paint', paint, () => changed.viewport(top, height));
        });
      const resize = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const id = elements.get(entry.target);
          if (id !== undefined) changed.block(id, entry.contentRect.height);
        }
        updateViewport();
      });
      for (const [id, s] of source.surfaces) {
        elements.set(s.element, id);
        resize.observe(s.element);
        const forget = () => { resize.unobserve(s.element); elements.delete(s.element); };
        s.signal.addEventListener('abort', forget, { signal: scope, once: true });
      }
      resize.observe(e);
      e.addEventListener('scroll', updateViewport, { signal: scope, passive: true });
      updateViewport();
      scope.addEventListener(
        'abort',
        () => {
          resize.disconnect();
          frame.dispose();
        },
        { once: true },
      );
    },
  };
}

/** Publish independent contracts. Cardex reads counts on explicit inspection;
 * it allocates no index or observer during ordinary typing. */
export function editionCapabilities(source: EditionSource): ReadonlyMap<string, unknown> {
  /** The mount keeps its lease through tab changes. Every borrowed operation also
   * checks the particular host generation that issued it. Resonance remains one
   * occurrence preference and survives the inspection panel closing. */
  function borrow(scope: AbortSignal): EditionSource {
    return {
      ...source,
      signal: scopeToOccurrence(source, scope),
      get resonance() {
        return source.resonance;
      },
      set resonance(value) {
        source.resonance = value;
      },
    };
  }
  function readSummary(source: EditionSource): DocumentSummarySource {
    return {
      inspect(cabinet) {
        source.signal.throwIfAborted();
        source.mentions?.establishCabinet(cabinet);
        const groups = source.mentions?.groups;
        const scope = source.mentions?.cabinet ?? cabinet;
        const counts = new Map<string, number>();
        /* <site id="edition.summary-semantic-referents" contributes="assertion:SemanticReferentIdentity assertion:MentionProjectionConsumerIndependence"/> */
        if (groups) {
          for (const [key, properties] of groups) {
            let count = 0;
            for (const segments of properties.values()) count += segments.length;
            counts.set(key, count);
          }
        } else {
          for (const type of entityTypes)
            for (const header of source.lease.semantics.headers(type)) {
              if (!isNominated(header)) continue;
              const key = entityReferenceKey(header.value, scope);
              if (key === undefined) continue;
              counts.set(key, (counts.get(key) ?? 0) +
                (source.lease.semantics.property(header.id)?.segments.length ?? 0));
            }
        }
        return { title: source.title, rows: [...counts].map(([key, count]) => {
          const target = entityReferenceFromKey(key);
          return { id: typeof target === 'string' ? target : target.id + ' · ' + target.cabinet, count };
        }) };
      },
    };
  }
  return new Map<string, unknown>([
    editionPorts.mentions.provide((scope) => mentionSource(borrow(scope)), source.signal),
    editionPorts.passages.provide((scope) => passageSource(borrow(scope)), source.signal),
    editionPorts.standoff.provide((scope) => createEditionStandoffSource(borrow(scope)), source.signal),
    editionPorts.overview.provide((scope) => overviewSource(borrow(scope)), source.signal),
    editionPorts.summary.provide((scope) => readSummary(borrow(scope)), source.signal),
  ]);
}
