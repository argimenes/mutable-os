/** Studio catalogue. Each composition registers its own deterministic frame clock.
 * Glossary: qualification checks a deliverable against its stated requirements.
 * ../metamorphosis/ontology/glossary.md#term-qualification
 */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {StandoffProperties} from './episodes/001-standoff-properties/scene';
import episode from './episodes/001-standoff-properties/metadata.json';
import {WhenTextChanges} from './episodes/002-when-text-changes/scene';
import changes from './episodes/002-when-text-changes/metadata.json';
import {BeyondTheHierarchy} from './episodes/003-beyond-the-hierarchy/scene';
import hierarchy from './episodes/003-beyond-the-hierarchy/metadata.json';
import {WhenCharactersDisappear} from './episodes/004-when-characters-disappear/scene';
import deletion from './episodes/004-when-characters-disappear/metadata.json';
import {BeyondTheContiguousRange} from './episodes/005-beyond-the-contiguous-range/scene';
import segments from './episodes/005-beyond-the-contiguous-range/metadata.json';
import {WhereTextMeetsTheGraph} from './episodes/006-where-text-meets-the-graph/scene';
import graph from './episodes/006-where-text-meets-the-graph/metadata.json';
import {FindingThingsThroughWords} from './episodes/007-finding-things-through-words/scene';
import discovery from './episodes/007-finding-things-through-words/metadata.json';
import {WhenAnnotationsBecomeQueries} from './episodes/008-when-annotations-become-queries/scene';
import inquiry from './episodes/008-when-annotations-become-queries/metadata.json';
import {WhenARelationshipIsNotEnough} from './episodes/009-when-a-relationship-is-not-enough/scene';
import statement from './episodes/009-when-a-relationship-is-not-enough/metadata.json';
import {TheLanguageOfCharacterisation} from './episodes/010-the-language-of-characterisation/scene';
import traits from './episodes/010-the-language-of-characterisation/metadata.json';
import {RagsToRiches} from './episodes/011-rags-to-riches/scene';
import retrieval from './episodes/011-rags-to-riches/metadata.json';
import {WhatsInAName} from './episodes/012-whats-in-a-name/scene';
import names from './episodes/012-whats-in-a-name/metadata.json';
import {ADocumentInConcert} from './episodes/013-a-document-in-concert/scene';
import concert from './episodes/013-a-document-in-concert/metadata.json';
import {ShapeOfThought} from './episodes/015-the-shape-of-thought/scene';
import shape from './episodes/015-the-shape-of-thought/metadata.json';
import './theme/fonts.css';

import {Mutability} from './episodes/014-mutability/scene';
import mutability from './episodes/014-mutability/metadata.json';

import {SpeculativeInstruments} from './episodes/016-speculative-instruments/scene';
import instruments from './episodes/016-speculative-instruments/metadata.json';

import {Semantica, durationInFrames as semanticaFrames} from './episodes/017-semantica/scene';
import semantica from './episodes/017-semantica/metadata.json';

import {ShapeOfMeaning, durationInFrames as meaningFrames} from './episodes/018-the-shape-of-meaning/scene';
import meaning from './episodes/018-the-shape-of-meaning/metadata.json';

function MutableConcepts() {
  return <>
    <Composition id={episode.id} component={StandoffProperties}
      width={episode.width} height={episode.height} fps={episode.fps}
      durationInFrames={episode.durationSeconds * episode.fps} />
    <Composition id={changes.id} component={WhenTextChanges}
      width={changes.width} height={changes.height} fps={changes.fps}
      durationInFrames={changes.durationSeconds * changes.fps} />
    <Composition id={hierarchy.id} component={BeyondTheHierarchy}
      width={hierarchy.width} height={hierarchy.height} fps={hierarchy.fps}
      durationInFrames={hierarchy.durationSeconds * hierarchy.fps} />
    <Composition id={deletion.id} component={WhenCharactersDisappear}
      width={deletion.width} height={deletion.height} fps={deletion.fps}
      durationInFrames={deletion.durationSeconds * deletion.fps} />
    <Composition id={segments.id} component={BeyondTheContiguousRange}
      width={segments.width} height={segments.height} fps={segments.fps}
      durationInFrames={segments.durationSeconds * segments.fps} />
    <Composition id={graph.id} component={WhereTextMeetsTheGraph}
      width={graph.width} height={graph.height} fps={graph.fps}
      durationInFrames={graph.durationSeconds * graph.fps} />
    <Composition id={discovery.id} component={FindingThingsThroughWords}
      width={discovery.width} height={discovery.height} fps={discovery.fps}
      durationInFrames={discovery.durationSeconds * discovery.fps} />
    <Composition id={inquiry.id} component={WhenAnnotationsBecomeQueries}
      width={inquiry.width} height={inquiry.height} fps={inquiry.fps}
      durationInFrames={inquiry.durationSeconds * inquiry.fps} />
    <Composition id={statement.id} component={WhenARelationshipIsNotEnough}
      width={statement.width} height={statement.height} fps={statement.fps}
      durationInFrames={statement.durationSeconds * statement.fps} />
    <Composition id={traits.id} component={TheLanguageOfCharacterisation}
      width={traits.width} height={traits.height} fps={traits.fps}
      durationInFrames={traits.durationSeconds * traits.fps} />
    <Composition id={retrieval.id} component={RagsToRiches}
      width={retrieval.width} height={retrieval.height} fps={retrieval.fps}
      durationInFrames={retrieval.durationSeconds * retrieval.fps} />
    <Composition id={names.id} component={WhatsInAName}
      width={names.width} height={names.height} fps={names.fps}
      durationInFrames={names.durationSeconds * names.fps} />
    <Composition id={concert.id} component={ADocumentInConcert}
      width={concert.width} height={concert.height} fps={concert.fps}
      durationInFrames={concert.durationSeconds * concert.fps} />
    <Composition id={mutability.id} component={Mutability} width={mutability.width} height={mutability.height} fps={mutability.fps}
      durationInFrames={mutability.durationSeconds * mutability.fps} />
    <Composition id={shape.id} component={ShapeOfThought} width={shape.width} height={shape.height} fps={shape.fps}
      durationInFrames={shape.durationSeconds * shape.fps} />
    <Composition id={instruments.id} component={SpeculativeInstruments} width={instruments.width} height={instruments.height} fps={instruments.fps}
      durationInFrames={instruments.durationSeconds * instruments.fps} />
    <Composition id={semantica.id} component={Semantica} width={semantica.width} height={semantica.height}
      fps={semantica.fps} durationInFrames={semanticaFrames} />
    <Composition id={meaning.id} component={ShapeOfMeaning} width={meaning.width} height={meaning.height}
      fps={meaning.fps} durationInFrames={meaningFrames} />
  </>;
}

registerRoot(MutableConcepts);
