import fs from 'node:fs/promises';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import anchor from 'markdown-it-anchor';
import { parse as parseYaml } from 'yaml';

const markdown = new MarkdownIt({ html: false, linkify: false });
const escape = markdown.utils.escapeHtml;
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\s-]/gu, '')
    .replace(/ /g, '-');
markdown.use(anchor, { slugify, tabIndex: false });

// The Atlas uses empty HTML anchors inside paragraphs and table cells.
// Accept that one convention while keeping arbitrary HTML escaped.
markdown.inline.ruler.before('html_inline', 'atlas_anchor', (state, silent) => {
  const hit = state.src
    .slice(state.pos)
    .match(/^<a\s+id=["']([\w.-]+)["']\s*><\/a>/i);
  if (!hit) return false;
  if (!silent) state.push('atlas_anchor', '', 0).content = hit[1];
  state.pos += hit[0].length;
  return true;
});
markdown.renderer.rules.atlas_anchor = (tokens, i) =>
  '<span data-anchor="' + escape(tokens[i].content) + '"></span>';

export function allowed(id) {
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    !id.includes('\\') &&
    !path.posix.isAbsolute(id) &&
    id
      .split('/')
      .every((part) => part && !part.startsWith('.') && part !== 'node_modules')
  );
}

export function resolveLink(from, raw) {
  if (/^([a-z][\w+.-]*:|\/\/)/i.test(raw)) return null;
  try {
    const [part, fragment = ''] = raw.split('#');
    const file = decodeURIComponent(part);
    const id = file
      ? path.posix.normalize(path.posix.join(path.posix.dirname(from), file))
      : from;
    return !file.startsWith('/') && allowed(id)
      ? { id, anchor: decodeURIComponent(fragment) }
      : null;
  } catch {
    return null;
  }
}
const defaultLink = markdown.renderer.rules.link_open;
markdown.renderer.rules.link_open = (tokens, i, options, env, self) => {
  const token = tokens[i];
  const raw = token.attrGet('href');
  const target = resolveLink(env.id, raw);
  if (target) {
    const close = tokens.findIndex(
      (t, index) => index > i && t.type === 'link_close'
    );
    const label = tokens
      .slice(i + 1, close)
      .map((t) => t.content)
      .join('');
    const citation =
      label +
      ' ' +
      (tokens[close + 1]?.type === 'text' ? tokens[close + 1].content : '');
    const line =
      target.anchor.match(/^L(\d+)(?:-L?(\d+))?$/i) ||
      (!env.docs.has(target.id) &&
        citation.match(/\blines?\s+(\d+)(?:[–-](\d+))?/i));
    token.attrSet('data-file', target.id);
    token.attrSet('data-fragment', target.anchor);
    if (line) token.attrSet('data-line', line[1]);
    if (line?.[2]) token.attrSet('data-end', line[2]);
    const params = new URLSearchParams({ file: target.id });
    if (target.anchor) params.set('anchor', target.anchor);
    if (line) params.set('line', line[1]);
    if (line?.[2]) params.set('end', line[2]);
    token.attrSet('href', '#' + params);
    env.links.add(target.id);
  } else if (/^https?:\/\//i.test(raw)) {
    token.attrSet('target', '_blank');
    token.attrSet('rel', 'noopener noreferrer');
  } else token.attrSet('href', '#');
  return defaultLink
    ? defaultLink(tokens, i, options, env, self)
    : self.renderToken(tokens, i, options);
};
const fence = markdown.renderer.rules.fence;
markdown.renderer.rules.fence = (tokens, i, ...rest) => {
  if (tokens[i].info.trim() !== 'mermaid') return fence(tokens, i, ...rest);
  return (
    '<figure class="diagram"><div class="diagram-output"></div><details open><summary>Diagram source</summary><pre><code>' +
    escape(tokens[i].content) +
    '</code></pre></details></figure>'
  );
};

async function listMarkdown(dir) {
  const files = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.isSymbolicLink() || entry.name === 'node_modules' || entry.name === 'dist') continue;
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listMarkdown(target)));
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(target);
  }
  return files.sort();
}

function readMetadata(text) {
  const block = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!block) return { body: text, metadata: {} };
  try {
    const data = parseYaml(block[1], { maxAliasCount: 12, schema: 'core' });
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw Error('Expected a field mapping');
    return { body: text.slice(block[0].length), metadata: data };
  } catch (e) {
    return { body: text, metadata: {}, warning: 'Front matter: ' + e.message };
  }
}
function plain(tokens = []) {
  return tokens
    .filter((t) => !['atlas_anchor', 'html_inline'].includes(t.type))
    .map((t) => t.content)
    .join('');
}
function parseDocument(id, text, docs) {
  const { body, metadata, warning } = readMetadata(text);
  const env = { id, docs, links: new Set() };
  const tokens = markdown.parse(body, env);
  const headings = [],
    tables = [];
  let table,
    row,
    cell,
    summary = '';
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'heading_open')
      headings.push({
        label: plain(tokens[i + 1].children),
        level: +t.tag[1],
        line: t.map[0],
        anchor: t.attrGet('id'),
      });
    if (!summary && t.type === 'paragraph_open')
      summary = plain(tokens[i + 1]?.children).trim();
    if (t.type === 'table_open') {
      table = [];
      tables.push(table);
    }
    if (t.type === 'tr_open') {
      row = [];
      table.push(row);
    }
    if (t.type === 'th_open' || t.type === 'td_open') {
      const inline = tokens[i + 1];
      const link = inline.children?.find((child) => child.type === 'link_open');
      cell = {
        text: plain(inline.children).trim(),
        target: link ? resolveLink(id, link.attrGet('href')) : null,
      };
      row.push(cell);
    }
  }
  let title =
    typeof metadata.title === 'string'
      ? metadata.title
      : headings[0]?.label || path.basename(id);
  if (title === 'Project Metamorphosis' && headings[1]?.level === 2)
    title = headings[1].label;
  const html = markdown.renderer.render(tokens, markdown.options, env);
  const collection = id.split('/').length <= 2 ? 'workspace' : id.split('/')[1];
  const first = body
    .split(/\n\s*\n/)
    .slice(1, 3)
    .join(' ');
  const model = [
    ...new Set(first.match(/\b(?:AS-IS|TO-BE|TRANSITION)\b/g) || []),
  ];
  return {
    id,
    title,
    collection,
    summary,
    headings,
    metadata,
    model,
    warning,
    html,
    text: body,
    links: [...env.links],
    tables: id.endsWith('/specification-matrix.md') ? tables : [],
    diagrams: tokens.filter(
      (t) => t.type === 'fence' && t.info.trim() === 'mermaid'
    ).length,
  };
}

export function catalogueReader(repo, atlas) {
  const cached = new Map();
  let catalogue;
  return async function read() {
    const paths = await listMarkdown(atlas);
    const ids = new Set(
      paths.map((f) => path.relative(repo, f).split(path.sep).join('/'))
    );
    const membershipChanged =
      !catalogue ||
      paths.length !== cached.size ||
      [...ids].some((id) => !cached.has(id));
    let changed = membershipChanged;
    const docs = await Promise.all(
      paths.map(async (file) => {
        const id = path.relative(repo, file).split(path.sep).join('/');
        const stat = await fs.stat(file);
        const stamp = stat.mtimeMs + ':' + stat.size;
        if (!membershipChanged && cached.get(id)?.stamp === stamp)
          return cached.get(id).doc;
        const doc = parseDocument(id, await fs.readFile(file, 'utf8'), ids);
        cached.set(id, { stamp, doc });
        changed = true;
        return doc;
      })
    );
    if (changed) {
      for (const id of cached.keys()) if (!ids.has(id)) cached.delete(id);
      const sources = new Set(
        docs.flatMap((d) => d.links).filter((id) => !ids.has(id))
      );
      catalogue = { docs, sources };
    }
    return catalogue;
  };
}
