/**
 * Launch the edition I study with a vault seeded from generated native documents.
 * Give the reader the ordinary native store while leaving original study fixtures untouched on subsequent launches.
 *
 * Glossary
 * [Vault](../../metamorphosis/ontology/glossary.md#concept-vault) — The filesystem collection in which the native store opens and explicitly saves documents.
 * [Native .ink file](../../metamorphosis/ontology/glossary.md#term-native-ink-file) — A serialized Mutable document containing canonical blocks and their placements.
 * [Listen port](../../metamorphosis/ontology/glossary.md#term-listen-port) — The local TCP port assigned to the HTTP server. Zero asks the operating system to allocate one.
 */
import { createServer } from 'vite';
import express from 'express';
import { copyFile, mkdir } from 'node:fs/promises';
import { constants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { corpus } from './corpus.mjs';
/**
 * Copy missing documents with exclusive create, mount a vault-scoped native API and listen on loopback.
 * Return the Vite handle to the caller for shutdown.
 */
async function startReconstructionStudyServer({ port = 4174, vault } = {}) {
  if (process.env.FOLIO_EXPERIMENT === '0') {
    throw Error('Folio experiment disabled');
  }
  const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
  const studyDirectory = path.join(repositoryRoot, 'experiments/folio');
  vault ??= path.join(studyDirectory, 'work/demo-vault');
  await mkdir(vault, {
    recursive: true,
  });
  for (const { id } of corpus) {
    try {
      await copyFile(
        path.join(studyDirectory, 'generated', id + '.ink'),
        path.join(vault, id + '.ink'),
        constants.COPYFILE_EXCL,
      );
    } catch (error) {
      if (error.code !== 'EEXIST') {
        throw error;
      }
    }
  }
  const studyApi = express();
  studyApi.get('/experiments/folio/session.json', (_req, res) =>
    res.json({
      folioExperiment: 1,
    }),
  );
  const vite = await createServer({
    root: repositoryRoot,
    configFile: path.join(repositoryRoot, 'vite.config.js'),
    cacheDir: path.join(studyDirectory, 'work/vite'),
    plugins: [
      {
        name: 'folio-local-vault',
        configureServer(server) {
          server.middlewares.use(studyApi);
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
      entries: ['experiments/folio/index.html'],
    },
  });
  const { createNativeDocumentStoreRouter } = await vite.ssrLoadModule(
    '/server/native-document-store.mjs',
  );
  studyApi.use(
    '/api/native',
    createNativeDocumentStoreRouter({
      root: vault,
      defaultVault: '.',
      nativeDiscoveryWorker: false,
    }),
  );
  studyApi.use('/api', (_req, res) =>
    res.status(404).json({
      error: 'Outside Folio experiment',
    }),
  );
  await vite.listen();
  return {
    /** Caller-owned Vite server; its close method ends this study instance. */
    vite,
    /** Loopback URL with the actual port assigned by the listener. */
    url: 'http://127.0.0.1:' + vite.httpServer.address().port + '/experiments/folio/',
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await startReconstructionStudyServer();
  console.log(url);
}

// Retain the established module names used by external consumers.
export { startReconstructionStudyServer as serve };
