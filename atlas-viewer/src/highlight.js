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
}))
  hljs.registerLanguage(name, lang);
const types = {
  js: 'javascript',
  mjs: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  cs: 'csharp',
  sql: 'sql',
  html: 'xml',
  cshtml: 'xml',
};
export function highlightLines(file, text) {
  const language = types[file.split('.').pop()];
  return language
    ? hljs.highlight(text, { language, ignoreIllegals: true }).value.split('\n')
    : null;
}
