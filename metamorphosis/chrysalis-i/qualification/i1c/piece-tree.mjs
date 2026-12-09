/** Measure a piece-tree alternative alongside the flat and chunked text sequences. A piece
 * refers to an immutable backing string using scalar boundaries. In-order traversal
 * reconstructs the edited text; cached scalar and UTF-16 subtree lengths support seeking
 * in either coordinate space. The benchmark owns the tree and all retained backing
 * buffers. */

/**
 * Glossary
 * [Piece](../../../ontology/glossary.md#term-piece) — An immutable buffer span identified by its two scalar gaps.
 * [Implicit treap](../../../ontology/glossary.md#term-implicit-treap) — A priority-ordered binary tree whose in-order sequence gives the text
 * order; no absolute position is stored on a node.
 * [Aggregate](../../../ontology/glossary.md#term-aggregate) — Cached length of a subtree, in either Unicode scalars or UTF-16 units.
 * [Compaction](../../../ontology/glossary.md#term-compaction) — Build a fresh buffer from the current text, releasing references to
 * previously retained edits.
 */

import { LeafTextCoordinates } from '../../core/coordinates.ts';
/**
 * @typedef {object} TextPiece
 * @property {{ text: string, coordinates: LeafTextCoordinates }} buffer Immutable backing string and its scalar/UTF-16 index. Multiple pieces can borrow it.
 * @property {number} start Inclusive scalar gap within the backing string.
 * @property {number} end Exclusive scalar gap within the backing string.
 * @property {number} scalarLength Scalar width of this piece alone.
 * @property {number} utf16Length UTF-16 width of this piece alone.
 * @property {number} rank Deterministic heap priority used for tree joins.
 * @property {TextPiece | null} left Preceding subtree, or null when empty.
 * @property {TextPiece | null} right Following subtree, or null when empty.
 * @property {number} [subtreeScalars] Total Unicode scalars beneath and including this node. First installed by refreshSubtreeLengths.
 * @property {number} [subtreeUnits] Total UTF-16 units beneath and including this node. Refreshed after either child changes.
 */
const getSubtreeScalarLength = (node) => node?.subtreeScalars ?? 0;
const getSubtreeUtf16Length = (node) => node?.subtreeUnits ?? 0;
/** An implicit treap orders pieces by their position in the sequence and balances by
 * deterministic pseudo-random rank. Splices mutate links and aggregates, retaining old
 * buffers until explicit compaction. */
export class PieceTree {
  /** Start an independent trial with the same priority seed so fragmentation and tree visit
   * counts remain reproducible across runs. */
  constructor(text) {
    /** Unsigned 32-bit generator state for reproducible piece priority. The initial value is identical for each trial. */
    this.seed = 17;
    /** Backing strings and their coordinate indices retained by this trial until compaction. Multiple pieces can share a buffer. */
    this.buffers = [];
    /** Cumulative counts shared by this model and all its retained backing indices. */
    this.work = {
      /** Binary-search iterations in the backing buffers' supplementary-scalar indices. */
      coordinateSteps: 0,
      /** Supplementary-coordinate entries installed or prepared by the backing indices. */
      pairWrites: 0,
      /** New piece nodes created by construction, interior splits, insertion or compaction. */
      nodesMade: 0,
      /** Nonempty split nodes, joins with two roots, lookup nodes and intersecting nodes visited while reading ranges. */
      visits: 0,
      /** Calls that recompute both scalar and UTF-16 totals on a piece node. */
      aggregates: 0,
    };
    /** Current sequence root. Null denotes empty text; replacement installs a new root while untouched subtrees can be reused. */
    this.root = this.retainBuffer(text);
  }
  /** Create a piece over [start, end) scalar gaps of one backing buffer. Compute its UTF-16
   * width without copying text and assign its next deterministic treap priority. */
  createPiece(buffer, start, end) {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    this.work.nodesMade++;
    return this.refreshSubtreeLengths({
      /** Backing string and coordinate index shared by pieces that refer to this immutable text. */
      buffer,
      /** Inclusive scalar gap relative to this backing buffer, independent of the piece’s eventual tree position. */
      start,
      /** Exclusive scalar gap in this backing buffer. */
      end,
      /** Scalar width of this piece alone; descendants are counted in subtreeScalars. */
      scalarLength: end - start,
      /** UTF-16 code-unit width of this piece alone. */
      utf16Length:
        buffer.coordinates.scalarGapToUtf16Gap(end) - buffer.coordinates.scalarGapToUtf16Gap(start),
      /** Deterministic treap priority used when joining two ordered subtrees. */
      rank: this.seed,
      /** Subtree preceding this piece in sequence order. Null means empty. */
      left: null,
      /** Subtree following this piece in sequence order. Null means empty. */
      right: null,
    });
  }
  /** Refresh both subtree totals after a child link changes. Return the same node so
   * recursive callers can reconnect it without losing identity.
   * @param {TextPiece} node Piece whose links or scalar interval have changed. */
  refreshSubtreeLengths(node) {
    /** Number of Unicode scalars in this piece plus both child subtrees after refreshing their links. */
    node.subtreeScalars =
      getSubtreeScalarLength(node.left) + node.scalarLength + getSubtreeScalarLength(node.right);
    /** Number of UTF-16 code units in the same subtree. A supplementary scalar contributes two. */
    node.subtreeUnits =
      getSubtreeUtf16Length(node.left) + node.utf16Length + getSubtreeUtf16Length(node.right);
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
  joinOrderedSubtrees(leftRoot, rightRoot) {
    if (!leftRoot || !rightRoot) return leftRoot ?? rightRoot;
    this.work.visits++;
    if (leftRoot.rank > rightRoot.rank) {
      leftRoot.right = this.joinOrderedSubtrees(leftRoot.right, rightRoot);
      return this.refreshSubtreeLengths(leftRoot);
    }
    rightRoot.left = this.joinOrderedSubtrees(leftRoot, rightRoot.left);
    return this.refreshSubtreeLengths(rightRoot);
  }
  /** Partition this subtree at a relative scalar gap, returning the prefix and suffix
   * roots. Cutting at a boundary detaches children; an interior cut makes two spans
   * sharing the same backing buffer. */
  splitSubtreeAtScalarGap(node, scalarGap) {
    if (!node) return [null, null];
    this.work.visits++;
    const pieceGap = scalarGap - getSubtreeScalarLength(node.left);
    if (pieceGap < 0) {
      const [beforeCut, afterCut] = this.splitSubtreeAtScalarGap(node.left, scalarGap);
      node.left = null;
      return [beforeCut, this.joinOrderedSubtrees(afterCut, this.refreshSubtreeLengths(node))];
    }
    if (pieceGap > node.scalarLength) {
      const [beforeCut, afterCut] = this.splitSubtreeAtScalarGap(
        node.right,
        pieceGap - node.scalarLength,
      );
      node.right = null;
      return [this.joinOrderedSubtrees(this.refreshSubtreeLengths(node), beforeCut), afterCut];
    }
    if (pieceGap === 0) {
      const leftSubtree = node.left;
      node.left = null;
      return [leftSubtree, this.refreshSubtreeLengths(node)];
    }
    if (pieceGap === node.scalarLength) {
      const rightSubtree = node.right;
      node.right = null;
      return [this.refreshSubtreeLengths(node), rightSubtree];
    }
    const bufferScalarCut = node.start + pieceGap;
    return [
      this.joinOrderedSubtrees(
        node.left,
        this.createPiece(node.buffer, node.start, bufferScalarCut),
      ),
      this.joinOrderedSubtrees(
        this.createPiece(node.buffer, bufferScalarCut, node.end),
        node.right,
      ),
    ];
  }
  /** Count pieces by traversing the complete tree. The comparison requests fragmentation
   * separately from timed coordinate lookups. */
  get pieceCount() {
    const countSubtreePieces = (node) =>
      node ? 1 + countSubtreePieces(node.left) + countSubtreePieces(node.right) : 0;
    return countSubtreePieces(this.root);
  }
  get scalarLength() {
    return getSubtreeScalarLength(this.root);
  }
  /** Translate a whole-sequence gap. inputUsesUtf16 selects UTF-16 as input and scalars as
   * output; otherwise units are reversed. Skip subtrees using both totals, then translate
   * within the selected backing buffer. Invalid gaps, including surrogate interiors, fail. */
  translateGap(inputGap, inputUsesUtf16) {
    const getSubtreeInputLength = inputUsesUtf16 ? getSubtreeUtf16Length : getSubtreeScalarLength;
    if (!Number.isInteger(inputGap) || inputGap < 0 || inputGap > getSubtreeInputLength(this.root))
      throw Error('invalid gap');
    let node = this.root;
    let outputPrefixLength = 0;
    while (node) {
      this.work.visits++;
      const leftSubtreeInputLength = getSubtreeInputLength(node.left);
      const pieceInputLength = inputUsesUtf16 ? node.utf16Length : node.scalarLength;
      if (inputGap < leftSubtreeInputLength) {
        node = node.left;
        continue;
      }
      outputPrefixLength += inputUsesUtf16
        ? getSubtreeScalarLength(node.left)
        : getSubtreeUtf16Length(node.left);
      inputGap -= leftSubtreeInputLength;
      if (inputGap <= pieceInputLength) {
        const coordinates = node.buffer.coordinates;
        const pieceStartUnit = coordinates.scalarGapToUtf16Gap(node.start);
        if (inputUsesUtf16) {
          const bufferScalarGap = coordinates.utf16GapToScalarGap(pieceStartUnit + inputGap);
          return outputPrefixLength + (bufferScalarGap - node.start);
        }
        const bufferUnitGap = coordinates.scalarGapToUtf16Gap(node.start + inputGap);
        return outputPrefixLength + (bufferUnitGap - pieceStartUnit);
      }
      inputGap -= pieceInputLength;
      outputPrefixLength += inputUsesUtf16 ? node.scalarLength : node.utf16Length;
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
      const pos = subtreeScalarStart + getSubtreeScalarLength(node.left);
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
      insertedScalarCount: getSubtreeScalarLength(piece),
      installTextReplacement: () => {
        const [left, rest] = this.splitSubtreeAtScalarGap(this.root, startGap);
        const [, right] = this.splitSubtreeAtScalarGap(rest, endGap - startGap);
        this.root = this.joinOrderedSubtrees(this.joinOrderedSubtrees(left, piece), right);
      },
    };
  }
  /** Materialise the current sequence and rebuild it as one backing buffer for a nonempty
   * tree. The benchmark measures this separately because it traverses the whole document
   * and releases obsolete buffers. */
  compactBackingBuffers() {
    const text = this.readWholeText();
    this.buffers = [];
    this.root = this.retainBuffer(text);
  }
}
