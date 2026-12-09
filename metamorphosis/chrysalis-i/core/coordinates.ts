/**
 * Translate gaps between Unicode scalars (the editor's edit coordinates) and
 * gaps between UTF-16 code units (JavaScript string and DOM offsets). Within
 * the block, TextBuffer locates the leaf and adds the preceding leaves' lengths.
 * This index describes only the text inside one leaf. It never retains the text.
 *
 * In "A😀B" the four scalar gaps 0, 1, 2, 3 map to unit gaps 0, 1, 3, 4.
 * Unit gap 2 splits the emoji. Combining marks are separate scalars here.
 *
 * Glossary
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar), [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit)
 * [Text gap](../../ontology/glossary.md#term-text-gap), [Text coordinates](../../ontology/glossary.md#term-coordinates)
 * [Text leaf](../../ontology/glossary.md#term-leaf), [Text splice](../../ontology/glossary.md#term-splice)
 */

/** Diagnostic counters accumulated across the owning buffer's coordinate indexes. */
export interface CoordinateWork {
  coordinateSteps: number; // Binary-search probes, including queries during edit preparation.
  pairWrites: number; // Positions written by scans and by construction of replacement indexes.
}

/**
 * Count supplementary starts strictly before a gap, in the requested space.
 * The supplementary scalar at index i has i earlier surrogate pairs, so its
 * UTF-16 start is its scalar position plus i. Both orderings are monotone.
 * Strict comparison keeps a gap at the start of a pair on its near side.
 */
function countSupplementaryStartsBefore(
  scalarPositions: readonly number[],
  gap: number,
  space: 'scalar' | 'utf16',
  work?: CoordinateWork,
) {
  let lower = 0;
  let upper = scalarPositions.length;
  while (lower < upper) {
    if (work) {
      work.coordinateSteps++;
    }
    const middle = Math.floor((lower + upper) / 2);
    const start = scalarPositions[middle] + (space === 'utf16' ? middle : 0);
    if (start < gap) {
      lower = middle + 1;
    } else {
      upper = middle;
    }
  }
  return lower;
}

/** Validate newly supplied text, then count its scalars and collect the
 * positions of supplementary scalars in ascending order. Isolated surrogates
 * fail before installation. BMP-only input returns an empty position array. */
function indexSupplementaryScalars(text: string) {
  if (typeof text !== 'string' || !text.isWellFormed()) {
    throw Error('invalid Unicode text');
  }
  const positions: number[] = [];
  let scalarLength = 0;
  for (const scalar of text) {
    if (scalar.length === 2) {
      positions.push(scalarLength);
    }
    scalarLength++;
  }
  return { scalarLength, positions };
}

/** Owns the sorted, distinct supplementary positions and scalar length of the
 * installed leaf. Each conversion takes O(log(1 + pair count)) probes and
 * allocates no map. TextBuffer installs the new text and its matching index
 * together before readers can observe a committed edit. */
export class LeafTextCoordinates {
  #supplementaryPositions: number[];
  scalarLength: number;
  #work?: CoordinateWork;

  /** Build the initial index from well-formed leaf text. The optional counters
   * belong to the caller and include the initial supplementary positions. */
  constructor(text: string, work?: CoordinateWork) {
    this.#work = work;
    const { scalarLength, positions } = indexSupplementaryScalars(text);
    this.#supplementaryPositions = positions;
    this.scalarLength = scalarLength;
    if (work) {
      work.pairWrites += positions.length;
    }
  }

  /** Each pair strictly before a valid leaf-local scalar gap contributes one
   * extra unit. Reject fractional or out-of-range gaps. Only diagnostics change. */
  scalarGapToUtf16Gap(scalarGap: number) {
    if (!Number.isSafeInteger(scalarGap) || scalarGap < 0 || scalarGap > this.scalarLength) {
      throw Error('invalid scalar gap');
    }
    return (
      scalarGap +
      countSupplementaryStartsBefore(this.#supplementaryPositions, scalarGap, 'scalar', this.#work)
    );
  }

  /** Invert a leaf-local UTF-16 gap. A preceding pair contributes an extra
   * unit only if the gap clears both halves. Reject a gap inside the pair,
   * a fractional gap or a gap outside the leaf. Only diagnostics change. */
  utf16GapToScalarGap(unitGap: number) {
    const positions = this.#supplementaryPositions;
    const unitLength = this.scalarLength + positions.length;
    if (!Number.isSafeInteger(unitGap) || unitGap < 0 || unitGap > unitLength) {
      throw Error('invalid UTF-16 gap');
    }
    const precedingPairs = countSupplementaryStartsBefore(positions, unitGap, 'utf16', this.#work);
    // The last preceding pair starts at positions[i] + i. One unit later is
    // its interior. Earlier pairs have already ended and cannot straddle the gap.
    if (precedingPairs && positions[precedingPairs - 1] + precedingPairs === unitGap) {
      throw Error('inside surrogate pair');
    }
    return unitGap - precedingPairs;
  }

  /** Prepare an edit over an already validated half-open range of scalar gaps.
   * Scan only the inserted text, then rebuild affected leaf-local positions if
   * necessary. Preparation charges counters but leaves conversions unchanged.
   * The caller must install exactly once against the same generation as the
   * matching text edit, or discard the plan. There is no stale-plan check here.
   * Returns the inserted scalar count and a constant-time installer. Invalid
   * Unicode throws during preparation. Rebuilding may copy every surviving
   * indexed position in this leaf, irrespective of the insertion length. */
  prepareCoordinateReplacement(startScalar: number, endScalar: number, insertedText: string) {
    const inserted = indexSupplementaryScalars(insertedText);
    const scalarDelta = inserted.scalarLength - (endScalar - startScalar);
    const current = this.#supplementaryPositions;
    const firstRemoved = countSupplementaryStartsBefore(current, startScalar, 'scalar', this.#work);
    const firstSurvivor = countSupplementaryStartsBefore(current, endScalar, 'scalar', this.#work);

    // A BMP-only edit after the last pair may change the length without
    // changing a single indexed position. Reuse the installed array then.
    const removedPair = firstRemoved !== firstSurvivor;
    const suffixMoves = scalarDelta !== 0 && firstSurvivor < current.length;
    let replacement = current;
    if (removedPair || inserted.positions.length || suffixMoves) {
      replacement = current.slice(0, firstRemoved);
      for (const position of inserted.positions) {
        replacement.push(startScalar + position);
      }
      for (let index = firstSurvivor; index < current.length; index++) {
        replacement.push(current[index] + scalarDelta);
      }
    }
    if (this.#work) {
      this.#work.pairWrites +=
        inserted.positions.length + (replacement === current ? 0 : replacement.length);
    }
    return {
      insertedScalarCount: inserted.scalarLength,
      // Commit the staged positions and matching length without scanning text
      // or charging counters again. TextBuffer owns the publication boundary.
      installCoordinateReplacement: () => {
        this.#supplementaryPositions = replacement;
        this.scalarLength += scalarDelta;
      },
    };
  }
}
