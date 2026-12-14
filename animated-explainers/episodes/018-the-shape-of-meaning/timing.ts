/** Query the voice-owned cue clock without involving playback state.
 * Glossary: frame here is an output image indexed from zero at the film start.
 * ../../../metamorphosis/ontology/glossary.md#term-animation-frame
 */
import {ease} from '../../shared/motion';
import metadata from './metadata.json';
import timeline from './timeline.json';

export type SceneClock = {
  /** Seconds since the start of the scene, including its quiet lead. */
  seconds: number;
  /** Fraction of the complete scene including the quiet tail, clamped to 0–1. */
  progress: number;
  /** Find the scene-local start in seconds of a spoken phrase. */
  at: (phrase: string) => number;
  /** Sweep a reading change between cue start and an optional later cue. */
  reveal: (from: string, to?: string) => number;
};
export type Beat = typeof timeline[number];

/** Return a clock for the requested scene pose. An unknown cue fails loudly
 * during preview rather than silently disconnecting an illustration from speech.
 */
export function sceneClock(beat: Beat, frame: number): SceneClock {
  const seconds = (frame - beat.firstFrame) / metadata.fps;
  const at = (phrase: string) => {
    const cue = beat.cues.find(item => item.text.includes(phrase));
    if (!cue) throw new Error(`Missing spoken cue in ${beat.id}: ${phrase}`);
    return cue.start - beat.firstFrame / metadata.fps;
  };
  return {
    seconds, at,
    progress: Math.max(0, Math.min(1, (frame - beat.firstFrame) / beat.frames)),
    reveal: (from, to) => ease(seconds, at(from), to ? at(to) : at(from) + .65),
  };
}
