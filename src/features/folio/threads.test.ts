/**
 * Use one synthetic contribution, one mounted passage and one unmounted occurrence to check that SVG projection preserves the logical attribution and clips invisible endpoint pairs.
 *
 * Glossary
 * [Thread](../../../metamorphosis/ontology/glossary.md#term-thread) — A transient SVG connector between mounted endpoints of a logical relationship.
 * [Occurrence](../../../metamorphosis/ontology/glossary.md#term-occurrence) — One mounted presentation of content that can also appear in another place.
 * [Stage](../../../metamorphosis/ontology/glossary.md#term-stage) — The overlay container whose origin defines thread path coordinates in CSS pixels.
 */
import { expect, it } from 'vitest';
import { resolveThreads as projectVisibleThreadPaths, type ThreadLink } from './threads';
it('resolves a synthetic Dialectic contribution and canonical Folio passage without promoting attribution to reviewed evidence', () => {
  const viewportBounds = {
    left: 0,
    top: 0,
    right: 500,
    bottom: 300,
  };
  const passageId = 'fixture-publication/paragraph-12#4-19';
  const contributionId = 'fixture-symposium/contribution-7';
  const endpoints = new Map([
    [
      contributionId,
      [
        {
          occurrence: 'answer',
          rects: [
            {
              left: 15,
              right: 100,
              top: 20,
              bottom: 35,
            },
          ],
          clip: viewportBounds,
        },
      ],
    ],
    [
      passageId,
      [
        {
          occurrence: 'page-3',
          rects: [
            {
              left: 280,
              right: 330,
              top: 80,
              bottom: 100,
            },
          ],
          clip: viewportBounds,
        },
        {
          occurrence: 'unmounted-page',
          rects: [],
          clip: viewportBounds,
        },
      ],
    ],
  ]);
  const link: ThreadLink = {
    id: 'fixture-attribution',
    from: contributionId,
    to: passageId,
    kind: 'evidence',
    origin: 'ai-attributed',
    review: 'unverified',
  };
  expect(projectVisibleThreadPaths([link], endpoints, viewportBounds)).toEqual([
    {
      ...link,
      occurrences: ['answer', 'page-3'],
      path: 'M100 27.5 C190 27.5 190 90 280 90',
    },
  ]);
  expect(
    projectVisibleThreadPaths([link], endpoints, {
      ...viewportBounds,
      right: 200,
    }),
  ).toEqual([]);
});
