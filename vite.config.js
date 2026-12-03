import { defineConfig } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  // Markdown's default browser decoder uses DOM. Pin its data-only entry for
  // both the main bundle and the clipboard worker; never parse clipboard via DOM.
  resolve: { alias: {
    'decode-named-character-reference': createRequire(import.meta.url).resolve('decode-named-character-reference'),
    // The Solid source entry re-exports over 6,000 files. Serve Tabler's bundled
    // browser module in development so Chrome can mount the desktop on a cold visit.
    ...(process.env.NODE_ENV === 'development'
      ? { '@tabler/icons-solidjs': fileURLToPath(import.meta.resolve('@tabler/icons-solidjs')) }
      : {}),
  } },
  plugins: [solidPlugin()],
  // Existing browser workers are modules; academic parsers load only for explicit imports.
  worker: { format: 'es' },
  server: {
    port: 3000,
    proxy: {
      // The local credential broker verifies browser Origin against Host.
      '/api/dialectic': { target: `http://127.0.0.1:${process.env.PORT || 3002}`, changeOrigin: false },
      '/api': `http://127.0.0.1:${process.env.PORT || 3002}`,
    },
  },
  build: {
    rollupOptions: { input: { desktop: 'index.html', folio: 'folio/index.html' } },
    target: 'esnext',
    sourcemap: true
  },
});
