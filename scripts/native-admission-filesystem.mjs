import ts from 'typescript';
// Diagnostic process only. Count physical API calls (including ENOENT), not OS cache misses.
import { AsyncLocalStorage } from 'node:async_hooks';
import { promises as fs } from 'node:fs';
import path from 'node:path';
export function observeNativeReads(app) {
  const scope = new AsyncLocalStorage(),
    log = [];
  globalThis.nativeAuditStage = (name, ms) => {
    const row = scope.getStore();
    if (row) {
      const s = (row.functions[name] ??= { ms: 0, calls: 0 });
      s.ms += ms;
      s.calls++;
    }
  };
  function track(target, name, filename) {
    const original = target[name];
    target[name] = async function (...args) {
      const row = scope.getStore();
      if (!row) return original.apply(this, args);
      const start = performance.now(),
        file = filename ?? path.basename(String(args[0]));
      const key = name + ' ' + file,
        stat = (row.io[key] ??= { calls: 0, ms: 0, bytes: 0, missing: 0 });
      stat.calls++;
      try {
        const value = await original.apply(this, args);
        if (name === 'open') track(value, 'readFile', file);
        if (name === 'readFile') stat.bytes += Buffer.byteLength(value);
        return value;
      } catch (error) {
        if (error.code === 'ENOENT') stat.missing++;
        throw error;
      } finally {
        stat.ms += performance.now() - start;
      }
    };
  }
  for (const name of ['readdir', 'stat', 'lstat', 'open', 'readFile']) track(fs, name);
  app.use((req, res, next) => {
    const row = { url: req.path, io: {}, functions: {}, ms: 0 },
      start = performance.now();
    if (process.env.NATIVE_ADMISSION_PROTOCOL) {
      const json = res.json;
      res.json = function (...args) {
        const start = performance.now();
        try {
          return json.apply(this, args);
        } finally {
          row.responseJsonMs = performance.now() - start;
        }
      };
    }
    log.push(row);
    res.once('finish', () => {
      row.ms = performance.now() - start;
      row.status = res.statusCode;
    });
    scope.run(row, next);
  });
  return log;
}

export const serverStages = {
  name: 'native-audit-server',
  enforce: 'pre',
  transform(code, id, opts) {
    if (!opts?.ssr) return;
    const stages = {
      '/knowledge/saved-reader.ts': ['prepareLightweightFacts'],
      '/persistence/native-resource.ts': [
        'parseNativeEnvelope',
        'decodeNative',
        'validateNativeOwnership',
      ],
      '/history/stage-c-gates/portable.ts': ['decodeGateDocument'],
      '/history/stage-c-gates/resource.ts': ['validateResource'],
    };
    const names = Object.entries(stages).find(([file]) => id.endsWith(file))?.[1];
    if (!names) return;
    return { code: instrumentFunctions(code, id, names), map: null };
  },
};

// Only server-side declarations in the investigation Vite SSR module graph.
function instrumentFunctions(code, id, names) {
  const tree = ts.createSourceFile(id, code, ts.ScriptTarget.Latest, true),
    edits = [];
  function visit(node) {
    const name = node.name?.getText(tree);
    if (names.includes(name) && node.body && ts.isBlock(node.body)) {
      edits.push(
        [node.body.getStart(tree) + 1, 'const auditStart=performance.now();try{'],
        [
          node.body.end - 1,
          '}finally{globalThis.nativeAuditStage(' +
            JSON.stringify(name) +
            ',performance.now()-auditStart);}',
        ],
      );
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  for (const [at, insert] of edits.sort((a, b) => b[0] - a[0]))
    code = code.slice(0, at) + insert + code.slice(at);
  return code;
}
