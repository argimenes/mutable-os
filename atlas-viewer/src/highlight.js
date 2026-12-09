/**
 * Lazy syntax-colouring boundary for the source reader.
 * Register only the bundled grammars; source lines without a matching extension use the reader’s ordinary text rendering.
 *
 * Glossary
 * [Grammar](../../metamorphosis/ontology/glossary.md#term-grammar) — A bundled set of language-specific lexical rules used to colour source text.
 * [Cited source](../../metamorphosis/ontology/glossary.md#term-cited-source) — A repository path linked by a catalogue document, inspected through the local source API.
 */
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import csharp from 'highlight.js/lib/languages/csharp';
import sql from 'highlight.js/lib/languages/sql';
import xml from 'highlight.js/lib/languages/xml';
for (const [name, lang] of Object.entries({
  javascript,
  typescript,
  csharp,
  sql,
  xml,
})) {
  hljs.registerLanguage(name, lang);
}
const languageByExtension = {
  js: 'javascript',
  mjs: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  cs: 'csharp',
  sql: 'sql',
  html: 'xml',
  cshtml: 'xml',
};
/**
 * Return highlighted HTML split at newline boundaries for a supported filename.
 * An unknown extension returns null, selecting the plain-text rendering path.
 */
function highlightSourceByLine(file, text) {
  const language = languageByExtension[file.split('.').pop()];
  return language
    ? hljs
        .highlight(text, {
          language,
          ignoreIllegals: true,
        })
        .value.split('\n')
    : null;
}

// Retain the established module names used by external consumers.
export { highlightSourceByLine as highlightLines };
