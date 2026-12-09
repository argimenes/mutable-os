/**
 * Start a loopback study server for the edition II paired study documents and its managed assets.
 * Seeding is separate from reading.
 * Native stores and knowledge services remain scoped to this vault.
 *
 * Glossary
 * [Asset lease](../../../metamorphosis/ontology/glossary.md#term-asset-lease) — A managed-store transaction used to stage, publish and finish retained bytes or abort on failure.
 * [Cavern identity](../../../metamorphosis/ontology/glossary.md#term-cavern-identity) — The identifier that scopes managed asset references and the active vault session.
 * [Vault](../../../metamorphosis/ontology/glossary.md#concept-vault) — The filesystem collection in which the native store opens and explicitly saves documents.
 */
import { createServer } from 'vite';
import express from 'express';
import { mkdir, copyFile, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { corpus } from '../corpus.mjs';
import { cavernId } from './import.mjs';
import { closeFilesystemWorkers } from '../../../scripts/stage-c-gates/filesystem.mjs';
import { createManagedAssetService } from '../../../server/managed-assets-router.mjs';
const studyDirectory = fileURLToPath(new URL('.', import.meta.url));
const root = path.resolve(studyDirectory, '../../..');
/**
 * Prepare the study services before listening.
 * Return the bound URL and a close operation that releases Vite, knowledge, managed assets and filesystem workers.
 * @param {object} [options] Settings for this server instance.
 * @param {number} [options.port] TCP listen port; zero requests a free loopback port.
 * @param {string} [options.vault] Directory used for native documents and managed assets.
 */
async function startSpreadStudyServer({
  port = 4175,
  vault = path.resolve(studyDirectory, '../work/folio-ii'),
} = {}) {
  if (process.env.FOLIO_EXPERIMENT === '0') {
    throw Error('Folio experiment disabled');
  }
  await mkdir(vault, {
    recursive: true,
  });
  const assets = createManagedAssetService({
    root: vault,
    cavernId,
    session: 'folio-ii',
  });
  /**
   * Check the supplied bytes against the expected digest and reuse an existing asset.
   * For missing bytes, publish a store lease and abort that lease when staging or finishing fails.
   */
  async function storeManagedFixtureAsset(bytes, mediaType, expected) {
    const assetDigest = createHash('sha256').update(bytes).digest('hex');
    if (expected && assetDigest !== expected) {
      throw Error('Original hash mismatch');
    }
    try {
      await assets.store.get('sha256:' + assetDigest, cavernId);
      return;
    } catch (e) {
      if (e.code !== 'ENOENT') {
        throw e;
      }
    }
    const lease = await assets.store.begin([]);
    try {
      await assets.store.stage(lease, bytes, {
        mediaType,
      });
      await assets.store.publish(lease);
      await assets.store.finish(lease, 'folio-ii-import');
    } catch (e) {
      await assets.store.abort(lease);
      throw e;
    }
  }
  const api = express();
  const vite = await createServer({
    root,
    configFile: path.join(root, 'vite.config.js'),
    cacheDir: path.resolve(studyDirectory, '../work/vite-ii'),
    plugins: [
      {
        name: 'folio-ii-vault',
        configureServer(server) {
          server.middlewares.use(api);
        },
      },
    ],
    server: {
      host: '127.0.0.1',
      port,
      strictPort: true,
      hmr: false,
    },
    optimizeDeps: {
      entries: ['experiments/folio/ii/index.html'],
    },
  });
  const { SqliteKnowledgeHost } = await vite.ssrLoadModule('/server/sqlite-knowledge-host.ts');
  const knowledge = new SqliteKnowledgeHost({
    root: path.dirname(vault),
    debounceMs: 60000,
  });
  const scope = path.basename(vault);
  await knowledge.establish(scope);
  const id = '8721e7b5-fdd4-4cda-81a3-e065db931869';
  const { entity } = await knowledge.entityMutate({
    vault: scope,
    request: {
      op: 'create',
      id,
      operationId: id,
      name: 'BERT',
    },
  });
  for (const paper of corpus) {
    for (const suffix of ['', '-spread']) {
      const name = paper.id + suffix + '.ink';
      try {
        await copyFile(
          path.join(studyDirectory, 'generated', name),
          path.join(vault, name),
          constants.COPYFILE_EXCL,
        );
      } catch (e) {
        if (e.code !== 'EEXIST') {
          throw e;
        }
      }
    }
    await storeManagedFixtureAsset(
      await readFile(path.resolve(studyDirectory, '../sources', paper.id + '.pdf')),
      'application/pdf',
      paper.sha256,
    );
  }
  await storeManagedFixtureAsset(
    await readFile(path.join(studyDirectory, 'generated/bert-figure-1.png')),
    'image/png',
  );
  api.get('/experiments/folio/ii/session.json', (_req, res) =>
    res.json({
      entity,
      cavernId,
      session: 'folio-ii',
    }),
  );
  const { createNativeDocumentStoreRouter } = await vite.ssrLoadModule(
    '/server/native-document-store.mjs',
  );
  api.use('/api/assets', assets.router);
  api.use(
    '/api/native',
    createNativeDocumentStoreRouter({
      root: vault,
      defaultVault: '.',
      nativeDiscoveryWorker: false,
    }),
  );
  api.use('/api', (_req, res) =>
    res.status(404).json({
      error: 'Outside Folio II study',
    }),
  );
  await vite.listen();
  return {
    /** Loopback URL with the actual port assigned by the listener. */
    url: 'http://127.0.0.1:' + vite.httpServer.address().port + '/experiments/folio/ii/',
    /** Knowledge service owned by this study server. */
    knowledge,
    /** Release Vite, knowledge, asset resources and filesystem workers for this instance. */
    close: async () => {
      await vite.close();
      await knowledge.close();
      await assets.close();
      await closeFilesystemWorkers();
    },
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log((await startSpreadStudyServer()).url);
}

// Retain the established module names used by external consumers.
export { startSpreadStudyServer as serve };
