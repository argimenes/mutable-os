/** Measure a piece-tree alternative alongside the flat and chunked text sequences. A piece
 * refers to an immutable backing string using scalar boundaries. In-order traversal
 * reconstructs the edited text; cached scalar and UTF-16 subtree lengths support seeking
 * in either coordinate space. The benchmark owns the tree and all retained backing
 * buffers. */

/**
 * Glossary
 * Piece — An immutable buffer span identified by its two scalar gaps.
 * Implicit treap — A priority-ordered binary tree whose in-order sequence gives the text
 * order; no absolute position is stored on a node.
 * Aggregate — Cached length of a subtree, in either Unicode scalars or UTF-16 units.
 * Compaction — Build a fresh buffer from the current text, releasing references to
 * previously retained edits.
 */

import { LeafTextCoordinates } from '../../core/coordinates.ts';
const size = (node) => node?.subtreeScalars ?? 0;
const units = (node) => node?.subtreeUnits ?? 0;
/** An implicit treap orders pieces by their position in the sequence and balances by
 * deterministic pseudo-random rank. Splices mutate links and aggregates, retaining old
 * buffers until explicit compaction. */
export class PieceTree {
  /** Start an independent trial with the same priority seed so fragmentation and tree visit
   * counts remain reproducible across runs. */
  constructor(text) {
    this.seed = 17;
    this.buffers = [];
    this.work = { coordinateSteps: 0, pairWrites: 0, nodesMade: 0, visits: 0, aggregates: 0 };
    this.root = this.retainBuffer(text);
  }
  /** Create a piece over [start, end) scalar gaps of one backing buffer. Compute its UTF-16
   * width without copying text and assign its next deterministic treap priority. */
  createPiece(buffer, start, end) {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    this.work.nodesMade++;
    return this.refreshTotals({
      buffer,
      start,
      end,
      scalarLength: end - start,
      utf16Length:
        buffer.coordinates.scalarGapToUtf16Gap(end) - buffer.coordinates.scalarGapToUtf16Gap(start),
      rank: this.seed,
      left: null,
      right: null,
    });
  }
  /** Refresh both subtree totals after a child link changes. Return the same node so
   * recursive callers can reconnect it without losing identity. */
  refreshTotals(node) {
    node.subtreeScalars = size(node.left) + node.scalarLength + size(node.right);
    node.subtreeUnits = units(node.left) + node.utf16Length + units(node.right);
    this.work.aggregates++;
    return node;
  }
  /** Retain the supplied nonempty string and its coordinate index, then create a piece
   * spanning the whole buffer. Empty input needs neither a piece nor storage. */
  retainBuffer(text) {
    if (!text) return null;
    const buffer = { text, coordinates: new LeafTextCoordinates(text, this.work) };
    this.buffers.push(buffer);
    return this.createPiece(buffer, 0, buffer.coordinates.scalarLength);
  }
  /** Consume two ordered piece trees, with every left piece preceding every right piece.
   * The higher rank owns the join; repair each changed ancestor’s aggregates on return. */
  merge(leftRoot, rightRoot) {
    if (!leftRoot || !rightRoot) return leftRoot ?? rightRoot;
    this.work.visits++;
    if (leftRoot.rank > rightRoot.rank) {
      leftRoot.right = this.merge(leftRoot.right, rightRoot);
      return this.refreshTotals(leftRoot);
    }
    rightRoot.left = this.merge(leftRoot, rightRoot.left);
    return this.refreshTotals(rightRoot);
  }
  /** Partition this subtree at a relative scalar gap, returning the prefix and suffix
   * roots. Cutting at a boundary detaches children; an interior cut makes two spans
   * sharing the same backing buffer. */
  split(node, scalarGap) {
    if (!node) return [null, null];
    this.work.visits++;
    const pieceGap = scalarGap - size(node.left);
    if (pieceGap < 0) {
      const [beforeCut, afterCut] = this.split(node.left, scalarGap);
      node.left = null;
      return [beforeCut, this.merge(afterCut, this.refreshTotals(node))];
    }
    if (pieceGap > node.scalarLength) {
      const [beforeCut, afterCut] = this.split(node.right, pieceGap - node.scalarLength);
      node.right = null;
      return [this.merge(this.refreshTotals(node), beforeCut), afterCut];
    }
    if (pieceGap === 0) {
      const leftSubtree = node.left;
      node.left = null;
      return [leftSubtree, this.refreshTotals(node)];
    }
    if (pieceGap === node.scalarLength) {
      const rightSubtree = node.right;
      node.right = null;
      return [this.refreshTotals(node), rightSubtree];
    }
    const bufferScalarCut = node.start + pieceGap;
    return [
      this.merge(node.left, this.createPiece(node.buffer, node.start, bufferScalarCut)),
      this.merge(this.createPiece(node.buffer, bufferScalarCut, node.end), node.right),
    ];
  }
  /** Count pieces by traversing the complete tree. The comparison requests fragmentation
   * separately from timed coordinate lookups. */
  get pieceCount() {
    const count = (node) => (node ? 1 + count(node.left) + count(node.right) : 0);
    return count(this.root);
  }
  get scalarLength() {
    return size(this.root);
  }
  /** Translate a whole-sequence gap. fromUtf16 selects UTF-16 as input and scalars as
   * output; otherwise units are reversed. Skip subtrees using both totals, then translate
   * within the selected backing buffer. Invalid gaps, including surrogate interiors, fail. */
  translateGap(inputGap, fromUtf16) {
    const total = fromUtf16 ? units : size;
    if (!Number.isInteger(inputGap) || inputGap < 0 || inputGap > total(this.root))
      throw Error('invalid gap');
    let node = this.root;
    let outputPrefixLength = 0;
    while (node) {
      this.work.visits++;
      const left = total(node.left);
      const width = fromUtf16 ? node.utf16Length : node.scalarLength;
      if (inputGap < left) {
        node = node.left;
        continue;
      }
      outputPrefixLength += fromUtf16 ? size(node.left) : units(node.left);
      inputGap -= left;
      if (inputGap <= width) {
        const coordinates = node.buffer.coordinates;
        const pieceStartUnit = coordinates.scalarGapToUtf16Gap(node.start);
        if (fromUtf16) {
          const bufferScalarGap = coordinates.utf16GapToScalarGap(pieceStartUnit + inputGap);
          return outputPrefixLength + (bufferScalarGap - node.start);
        }
        const bufferUnitGap = coordinates.scalarGapToUtf16Gap(node.start + inputGap);
        return outputPrefixLength + (bufferUnitGap - pieceStartUnit);
      }
      inputGap -= width;
      outputPrefixLength += fromUtf16 ? node.scalarLength : node.utf16Length;
      node = node.right;
    }
    return outputPrefixLength;
  }
  blockScalarGapToUtf16Gap(scalarGap) {
    return this.translateGap(scalarGap, false);
  }
  blockUtf16GapToScalarGap(utf16Gap) {
    return this.translateGap(utf16Gap, true);
  }
  /** Collect text in a half-open scalar interval. Prune subtrees entirely outside it, then
   * visit intersecting pieces in sequence order. Result construction copies only the
   * selected text. */
  readScalarRange(startGap, endGap) {
    const out = [];
    const visit = (node, subtreeScalarStart) => {
      if (
        !node ||
        subtreeScalarStart >= endGap ||
        subtreeScalarStart + node.subtreeScalars <= startGap
      )
        return;
      this.work.visits++;
      visit(node.left, subtreeScalarStart);
      const pos = subtreeScalarStart + size(node.left);
      const left = Math.max(0, startGap - pos);
      const right = Math.min(node.scalarLength, endGap - pos);
      if (left < right) {
        const startUnit = node.buffer.coordinates.scalarGapToUtf16Gap(node.start + left);
        const endUnit = node.buffer.coordinates.scalarGapToUtf16Gap(node.start + right);
        out.push(node.buffer.text.slice(startUnit, endUnit));
      }
      visit(node.right, pos + node.scalarLength);
    };
    visit(this.root, 0);
    return out.join('');
  }
  readWholeText() {
    return this.readScalarRange(0, this.scalarLength);
  }
  /** Prepare an insertion buffer for replacement over a valid scalar interval. Preparation
   * may retain storage and charge work. Published text changes only when the caller
   * invokes installTextReplacement once against the same tree generation. */
  prepareTextReplacement(startGap, endGap, text) {
    const piece = this.retainBuffer(text);
    return {
      insertedScalarCount: size(piece),
      installTextReplacement: () => {
        const [left, rest] = this.split(this.root, startGap);
        const [, right] = this.split(rest, endGap - startGap);
        this.root = this.merge(this.merge(left, piece), right);
      },
    };
  }
  /** Materialise the current sequence and rebuild it as one backing buffer for a nonempty
   * tree. The benchmark measures this separately because it traverses the whole document
   * and releases obsolete buffers. */
  compact() {
    const text = this.readWholeText();
    this.buffers = [];
    this.root = this.retainBuffer(text);
  }
}
