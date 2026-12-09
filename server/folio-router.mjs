/**
 * Vault-scoped HTTP boundary for PDF import and Folio entity operations.
 * One importer per router coordinates parser resources, managed assets and a serialized native candidate.
 * The import response leaves document naming and saving to the reader.
 *
 * Glossary
 * [Asset lease](../metamorphosis/ontology/glossary.md#term-asset-lease) — A managed-store transaction used to stage, publish and finish retained bytes or abort on failure.
 * [Cavern identity](../metamorphosis/ontology/glossary.md#term-cavern-identity) — The identifier that scopes managed asset references and the active vault session.
 * [Native wire](../metamorphosis/ontology/glossary.md#term-native-wire) — The serialized document envelope loaded or saved by Mutable’s persistence codec.
 */
import express from 'express';
import sharp from 'sharp';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { acquirePdf } from './asset-remote.mjs';
import {
  publicationParser as createPublicationParser,
  extractPublication as extractPublicationContentAndFrames,
  publicationDocument as createPublicationDocument,
  encodePublication as encodeAndValidatePublication,
} from './folio-publication.mjs';
import { PDF_LIMITS } from '../src/pdf/model';
import { decodeBlockTree } from '../src/block-tree/codecs';
import { captureNative, decodeNative, nativeEnvelope } from '../src/persistence/native-resource';
const codec = {
  captureNative,
  decodeNative,
  nativeEnvelope,
  decodeBlockTree,
};
/** Normalize an uploaded PDF or a remotely acquired PDF into bytes and a suggested
 * filename. Keep the resolved remote endpoint for provenance. Acquisition honors
 * client cancellation; the original filename may contain malformed URI escapes. */
async function readImportSource(req, signal) {
  let bytes;
  let name;
  let url;
  if (req.is('application/pdf') && Buffer.isBuffer(req.body)) {
    bytes = req.body;
    name = typeof req.query.name === 'string' ? req.query.name : 'Publication.pdf';
  } else if (req.is('application/json') && typeof req.body?.url === 'string') {
    const remote = await acquirePdf(req.body.url, signal);
    bytes = Buffer.from(remote.bytes);
    url = remote.endpoint;
    const basename = path.posix.basename(new URL(url).pathname);
    try {
      name = decodeURIComponent(basename);
    } catch {
      name = basename;
    }
  } else {
    throw Error('Choose a PDF file or enter its HTTPS URL.');
  }
  return { bytes, name, url };
}

/**
 * Bind handlers to this Cavern and knowledge scope.
 * Local bytes or a remotely acquired PDF pass through the same parser and native encoder.
 * A concurrent import receives 409; import resources are released when the request finishes.
 */
function createFolioRouter({ cavernId, store, knowledge, scope }) {
  const router = express.Router();
  /**
   * Reuse existing digest-addressed bytes, otherwise stage and publish them under a lease.
   * Abort the lease and propagate failures to the importing request.
   */
  async function storeOrReuseAssetBytes(bytes, mediaType, assetId) {
    const assets = store();
    if (!assets) {
      throw Error('The current vault has no managed asset store.');
    }
    try {
      await assets.get(assetId, cavernId);
      return;
    } catch (e) {
      if (e.code !== 'ENOENT') {
        throw e;
      }
    }
    const lease = await assets.begin();
    try {
      await assets.stage(lease, bytes, {
        mediaType,
      });
      await assets.publish(lease);
      await assets.finish(lease, 'folio-import');
    } catch (e) {
      await assets.abort(lease);
      throw e;
    }
  }
  let importing = false;
  router.post(
    '/import-pdf',
    express.json({
      limit: '16kb',
    }),
    express.raw({
      type: 'application/pdf',
      limit: PDF_LIMITS.bytes,
    }),
    /** Reserve this router’s import slot until completion. Disconnect cancels remote
     * acquisition and checks between asset writes; parser shutdown and slot release
     * happen in finally. Completed asset leases survive later admission errors. */
    async (req, res) => {
      if (importing) {
        return res.status(409).json({
          error: 'Another PDF is importing. Try again when it finishes.',
        });
      }
      importing = true;
      const abort = new AbortController();
      const abortImportOnDisconnect = () => {
        if (!res.writableEnded) {
          abort.abort();
        }
      };
      res.once('close', abortImportOnDisconnect);
      let pdfParser;
      try {
        const { bytes, name, url } = await readImportSource(req, abort.signal);
        if (!bytes.subarray(0, 1024).includes('%PDF-')) {
          throw Error('The selected file is not a PDF.');
        }
        const title =
          path.posix
            .basename(name.replaceAll('\\', '/'))
            .replace(/\.pdf$/i, '')
            .trim() || 'Publication';
        const id = 'folio-' + randomUUID();
        const pdfDigest = createHash('sha256').update(bytes).digest('hex');
        const paper = {
          id,
          title,
          sha256: pdfDigest,
          ...(url
            ? {
                url,
              }
            : {}),
        };
        // Named assets can survive a later document admission failure; their IDs remain content-addressed.
        const storeAndReferenceImportAsset = async (data, type) => {
          abort.signal.throwIfAborted();
          const assetId = 'sha256:' + createHash('sha256').update(data).digest('hex');
          await storeOrReuseAssetBytes(data, type, assetId);
          return {
            /** Managed reference discriminator used by the native asset codec. */
            kind: 'managed',
            /** Identity of the active Cavern that owns this asset. */
            cavernId,
            /** Content address, formatted as sha256 followed by the lowercase hex digest. */
            assetId,
          };
        };
        pdfParser = createPublicationParser({
          /** Single parsing worker per admitted HTTP import. */
          poolSize: 1,
          /** Maximum parser time in milliseconds. */
          parseTimeoutMs: 120000,
          /** Maximum number of pages allowed by the shared PDF policy. */
          maxPages: PDF_LIMITS.pages,
        });
        const { pages, children } = await extractPublicationContentAndFrames(
          pdfParser,
          bytes,
          paper,
          async (image) =>
            storeAndReferenceImportAsset(await sharp(image).png().toBuffer(), 'image/png'),
          id,
        );
        const original = await storeAndReferenceImportAsset(bytes, 'application/pdf');
        const wire = encodeAndValidatePublication(
          createPublicationDocument(id, paper, original, pages, children),
          codec,
        );
        // Apply the native document size policy to UTF-8 bytes, independently of the source PDF budget.
        if (Buffer.byteLength(wire) > 20 * 1024 * 1024) {
          throw Error('This publication exceeds the native document size limit.');
        }
        res.json({
          /** New durable publication identifier carried inside the candidate wire. */
          id,
          /** Display title derived from the PDF filename. */
          title,
          /** Validated serialized native document. The browser admits this candidate before a manual save. */
          wire,
        });
      } catch (error) {
        if (!res.destroyed) {
          res.status(400).json({
            error: error.message,
          });
        }
      } finally {
        pdfParser?.close();
        res.off('close', abortImportOnDisconnect);
        importing = false;
      }
    },
  );
  /** Forward entity reads to the bound vault. A create request instead commits a
   * knowledge mutation using the entity ID as its operation ID for retries. */
  router.post('/entity', express.json(), async (req, res) => {
    try {
      if (req.body?.op === 'create') {
        const { id, name } = req.body;
        return res.json(
          await knowledge.entityMutate({
            vault: scope,
            request: {
              op: 'create',
              id,
              operationId: id,
              name,
            },
          }),
        );
      }
      res.json(
        await knowledge.entityLookup({
          vault: scope,
          request: req.body,
        }),
      );
    } catch (e) {
      res.status(400).json({
        error: e.message,
      });
    }
  });
  return router;
}

// Retain the established module names used by external consumers.
export { createFolioRouter as folioRouter };
