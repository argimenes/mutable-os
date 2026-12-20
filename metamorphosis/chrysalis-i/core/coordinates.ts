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
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
 * [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
 * [Text coordinates](../../ontology/glossary.md#term-coordinates) — The origin and unit used to interpret an index or gap in text.
 * [Text leaf](../../ontology/glossary.md#term-leaf) — One bounded string in the TextBuffer directory, with its own index of supplementary scalar positions.
 * [Text splice](../../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
 */

/** Diagnostic counters accumulated across the owning buffer's coordinate indexes. */
export interface CoordinateWork {
  /** Cumulative binary-search probes of supplementary positions, including probes made while
   * staging a replacement. Direct checks and UTF-16 scanning add zero. */
  coordinateSteps: number;
  /** Supplementary positions produced by scanning initial or inserted text, plus entries stored
   * when rebuilding the replacement index. Reusing or installing an existing array adds zero. */
  pairWrites: number;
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

interface IndexedText {
  /** Number of Unicode scalars in the entire validated input, including BMP scalars. */
  scalarLength: number;
  /** Ascending, zero-based scalar indices that occupy two UTF-16 code units in this input. */
  positions: number[];
}

interface PreparedCoordinateReplacement {
  /** Scalar length of the incoming text alone, used by the buffer to update its directory. */
  insertedScalarCount: number;
  /** Install the staged positions and scalar length together. The writer calls this once against the original leaf. */
  installCoordinateReplacement(): void;
}

/** Validate newly supplied text, then count its scalars and collect the
 * positions of supplementary scalars in ascending order. Isolated surrogates
 * fail before installation. BMP-only input returns an empty position array. */
function indexSupplementaryScalars(text: string): IndexedText {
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
/* <site id="text.convert-leaf-coordinate" contributes="assertion:CellCoordinateContinuity"/> */
export class LeafTextCoordinates {
  /** Ascending leaf-local scalar indices of supplementary scalars in the installed text. A prepared
   * edit can retain this array or replace it. */
  #supplementaryPositions: number[];
  /** Number of Unicode scalars in the installed leaf, also its last valid scalar gap. Changes only
   * with installation. */
  scalarLength: number;
  /** Optional borrowed counters; preparing an abandoned change still contributes its search and
   * index construction work. */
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

  /** Convert a leaf-local scalar gap into a UTF-16 gap. Each pair strictly before a valid leaf-local scalar gap contributes one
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
   * a fractional gap or a gap outside the leaf. Only diagnostics change.
   *
   * Pseudocode
   * Count the supplementary characters whose UTF-16 pairs begin before this gap.
   * If the gap is between the two units of one pair, refuse it. Otherwise subtract one
   *   extra unit for each complete pair to get the leaf-local scalar gap.
   * Example: after “😀” in “A😀B”, UTF-16 gap 3 is scalar gap 2. UTF-16 gap 2 splits “😀”.
   */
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
  prepareCoordinateReplacement(
    startScalar: number,
    endScalar: number,
    insertedText: string,
  ): PreparedCoordinateReplacement {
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
