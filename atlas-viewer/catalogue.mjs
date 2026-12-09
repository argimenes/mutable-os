/**
 * Turn repository Markdown into the read-only catalogue consumed by the Atlas HTTP server.
 * A document ID is its repository-relative POSIX path.
 * Rendered links feed both the navigation graph and the set of cited sources that the server will inspect.
 *
 * Glossary
 * [Catalogue](../metamorphosis/ontology/glossary.md#term-catalogue) — A read-only projection of the Markdown documents in the selected checkout, including their headings, links and collections.
 * [File stamp](../metamorphosis/ontology/glossary.md#term-file-stamp) — Modification time plus byte count, used to decide whether a parsed catalogue entry can be reused.
 * [Cited source](../metamorphosis/ontology/glossary.md#term-cited-source) — A repository path linked by a catalogue document, inspected through the local source API.
 * [Anchor](../metamorphosis/ontology/glossary.md#term-document-link-anchor) — A named destination inside a document, such as a heading ID or an explicit reference marker.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import anchor from 'markdown-it-anchor';
import { parse as parseYaml } from 'yaml';
const markdown = new MarkdownIt({
  html: false,
  linkify: false,
});
const escape = markdown.utils.escapeHtml;
const createHeadingSlug = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\s-]/gu, '')
    .replace(/ /g, '-');
markdown.use(anchor, {
  slugify: createHeadingSlug,
  tabIndex: false,
});

// The Atlas uses empty HTML anchors inside paragraphs and table cells.
// Accept that one convention while keeping arbitrary HTML escaped.
markdown.inline.ruler.before('html_inline', 'atlas_anchor', (state, silent) => {
  const hit = state.src.slice(state.pos).match(/^<a\s+id=["']([\w.-]+)["']\s*><\/a>/i);
  if (!hit) {
    return false;
  }
  if (!silent) {
    state.push('atlas_anchor', '', 0).content = hit[1];
  }
  state.pos += hit[0].length;
  return true;
});
markdown.renderer.rules.atlas_anchor = (tokens, i) =>
  '<span data-anchor="' + escape(tokens[i].content) + '"></span>';
/**
 * Check the lexical form of a repository-relative identifier.
 * Filesystem containment and citation membership are checked separately at read time.
 */
function isAllowedCataloguePath(id) {
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    !id.includes('\\') &&
    !path.posix.isAbsolute(id) &&
    id.split('/').every((part) => part && !part.startsWith('.') && part !== 'node_modules')
  );
}
/**
 * Resolve a Markdown href against the citing document, decoding the filename and fragment separately.
 * Return null for external URLs, disallowed paths and malformed escapes.
 */
function resolveCatalogueCitation(from, raw) {
  if (/^([a-z][\w+.-]*:|\/\/)/i.test(raw)) {
    return null;
  }
  try {
    const [part, fragment = ''] = raw.split('#');
    const file = decodeURIComponent(part);
    const id = file ? path.posix.normalize(path.posix.join(path.posix.dirname(from), file)) : from;
    return !file.startsWith('/') && isAllowedCataloguePath(id)
      ? {
          id,
          anchor: decodeURIComponent(fragment),
        }
      : null;
  } catch {
    return null;
  }
}
const defaultLink = markdown.renderer.rules.link_open;
/** Render a citation and record its resolved file in this document’s link set.
 * The renderer annotates internal link tokens with the file, fragment and optional
 * one-based source lines used by the reader and its previews. External HTTP links
 * retain their destination; unsupported schemes are replaced with an inert href. */
markdown.renderer.rules.link_open = (tokens, i, options, env, self) => {
  const token = tokens[i];
  const raw = token.attrGet('href');
  const target = resolveCatalogueCitation(env.id, raw);
  if (target) {
    const close = tokens.findIndex((t, index) => index > i && t.type === 'link_close');
    const label = tokens
      .slice(i + 1, close)
      .map((t) => t.content)
      .join('');
    const citation =
      label + ' ' + (tokens[close + 1]?.type === 'text' ? tokens[close + 1].content : '');
    const line =
      target.anchor.match(/^L(\d+)(?:-L?(\d+))?$/i) ||
      (!env.docs.has(target.id) && citation.match(/\blines?\s+(\d+)(?:[–-](\d+))?/i));
    token.attrSet('data-file', target.id);
    token.attrSet('data-fragment', target.anchor);
    if (line) {
      token.attrSet('data-line', line[1]);
    }
    if (line?.[2]) {
      token.attrSet('data-end', line[2]);
    }
    const params = new URLSearchParams({
      file: target.id,
    });
    if (target.anchor) {
      params.set('anchor', target.anchor);
    }
    if (line) {
      params.set('line', line[1]);
    }
    if (line?.[2]) {
      params.set('end', line[2]);
    }
    token.attrSet('href', '#' + params);
    env.links.add(target.id);
  } else if (/^https?:\/\//i.test(raw)) {
    token.attrSet('target', '_blank');
    token.attrSet('rel', 'noopener noreferrer');
  } else {
    token.attrSet('href', '#');
  }
  return defaultLink
    ? defaultLink(tokens, i, options, env, self)
    : self.renderToken(tokens, i, options);
};
const fence = markdown.renderer.rules.fence;
markdown.renderer.rules.fence = (tokens, i, ...rest) => {
  if (tokens[i].info.trim() !== 'mermaid') {
    return fence(tokens, i, ...rest);
  }
  return (
    '<figure class="diagram"><div class="diagram-output"></div><details open><summary>Diagram source</summary><pre><code>' +
    escape(tokens[i].content) +
    '</code></pre></details></figure>'
  );
};
/**
 * Walk actual directories below the corpus root, skipping dependencies, build output and symbolic links.
 * Sorting yields stable document order across filesystems.
 */
async function listAtlasMarkdown(dir) {
  const files = [];
  for (const entry of await fs.readdir(dir, {
    withFileTypes: true,
  })) {
    if (
      entry.name.startsWith('.') ||
      entry.isSymbolicLink() ||
      entry.name === 'node_modules' ||
      entry.name === 'dist'
    ) {
      continue;
    }
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listAtlasMarkdown(target)));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(target);
    }
  }
  return files.sort();
}
/**
 * Strip a leading YAML mapping when valid.
 * Keep the original body and attach a warning on failure so the document remains readable.
 */
function splitFrontMatter(text) {
  const block = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!block) {
    return {
      body: text,
      metadata: {},
    };
  }
  try {
    const data = parseYaml(block[1], {
      maxAliasCount: 12,
      schema: 'core',
    });
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw Error('Expected a field mapping');
    }
    return {
      body: text.slice(block[0].length),
      metadata: data,
    };
  } catch (e) {
    return {
      body: text,
      metadata: {},
      warning: 'Front matter: ' + e.message,
    };
  }
}
/**
 * Collect visible inline token text without exposing explicit HTML anchors to titles, summaries or table labels.
 */
function inlineLabel(tokens = []) {
  return tokens
    .filter((t) => !['atlas_anchor', 'html_inline'].includes(t.type))
    .map((t) => t.content)
    .join('');
}
/**
 * Parse one document with the current membership set.
 * Capture zero-based heading lines and citation targets during rendering.
 * Only the specification matrix exposes table rows to catalogue clients.
 */
function parseCatalogueDocument(id, text, docs) {
  const { body, metadata, warning } = splitFrontMatter(text);
  const env = {
    id,
    docs,
    links: new Set(),
  };
  const tokens = markdown.parse(body, env);
  const headings = [];
  const tables = [];
  let table;
  let row;
  let cell;
  let summary = '';
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === 'heading_open') {
      headings.push({
        /** Visible heading text; excludes inline HTML and explicit anchor markup. */
        label: inlineLabel(tokens[i + 1].children),
        /** HTML heading rank from one through six. */
        level: +token.tag[1],
        /** Zero-based line in Markdown body after front matter removal. */
        line: token.map[0],
        /** HTML id assigned to this heading by the renderer. */
        anchor: token.attrGet('id'),
      });
    }
    if (!summary && token.type === 'paragraph_open') {
      summary = inlineLabel(tokens[i + 1]?.children).trim();
    }
    if (token.type === 'table_open') {
      table = [];
      tables.push(table);
    }
    if (token.type === 'tr_open') {
      row = [];
      table.push(row);
    }
    if (token.type === 'th_open' || token.type === 'td_open') {
      const inline = tokens[i + 1];
      const link = inline.children?.find((child) => child.type === 'link_open');
      cell = {
        text: inlineLabel(inline.children).trim(),
        target: link ? resolveCatalogueCitation(id, link.attrGet('href')) : null,
      };
      row.push(cell);
    }
  }
  let title =
    typeof metadata.title === 'string' ? metadata.title : headings[0]?.label || path.basename(id);
  if (title === 'Project Metamorphosis' && headings[1]?.level === 2) {
    title = headings[1].label;
  }
  const html = markdown.renderer.render(tokens, markdown.options, env);
  const collection = id.split('/').length <= 2 ? 'workspace' : id.split('/')[1];
  const openingParagraphs = body
    .split(/\n\s*\n/)
    .slice(1, 3)
    .join(' ');
  const model = [...new Set(openingParagraphs.match(/\b(?:AS-IS|TO-BE|TRANSITION)\b/g) || [])];
  return {
    /** Repository-relative path serving as catalogue document identity. */
    id,
    /** Preferred front-matter title, first heading or filename. */
    title,
    /** Directory-derived collection key, or workspace for top-level documents. */
    collection,
    /** First nonempty paragraph extracted from inline Markdown tokens. */
    summary,
    /** Source-order heading targets for reader navigation. */
    headings,
    /** Parsed front-matter fields; empty object if absent or unusable. */
    metadata,
    /** Distinct architecture-stage markers in the opening prose. */
    model,
    /** Message for unusable front matter; absent for clean input. */
    warning,
    /** Rendered document with catalogue citation metadata on its links. */
    html,
    /** Markdown body used by full-text search. */
    text: body,
    /** Unique resolved citation ids collected in first-seen order. */
    links: [...env.links],
    /** Matrix rows and cells for the specification matrix, otherwise empty. */
    tables: id.endsWith('/specification-matrix.md') ? tables : [],
    /** Count of fenced code blocks explicitly labeled mermaid. */
    diagrams: tokens.filter((t) => t.type === 'fence' && t.info.trim() === 'mermaid').length,
  };
}
/**
 * Create a reader with a private parsed-document cache for this repository and Atlas directory.
 * Each call rechecks names and file stamps.
 * A membership change reparses all documents because links distinguish documents from external source references.
 */
function createCatalogueReader(repo, atlas) {
  const documentsById = new Map();
  let catalogue;
  /**
   * Discover membership before reusing entries.
   * Files whose size or modification time changed are reparsed.
   * Publish a new document list and source allowlist together when any entry changes.
   */
  return async function read() {
    const paths = await listAtlasMarkdown(atlas);
    const ids = new Set(paths.map((f) => path.relative(repo, f).split(path.sep).join('/')));
    const membershipChanged =
      !catalogue ||
      paths.length !== documentsById.size ||
      [...ids].some((id) => !documentsById.has(id));
    let changed = membershipChanged;
    const docs = await Promise.all(
      paths.map(async (file) => {
        const id = path.relative(repo, file).split(path.sep).join('/');
        const stat = await fs.stat(file);
        const stamp = stat.mtimeMs + ':' + stat.size;
        if (!membershipChanged && documentsById.get(id)?.stamp === stamp) {
          return documentsById.get(id).doc;
        }
        const doc = parseCatalogueDocument(id, await fs.readFile(file, 'utf8'), ids);
        documentsById.set(id, {
          stamp,
          doc,
        });
        changed = true;
        return doc;
      }),
    );
    if (changed) {
      for (const id of documentsById.keys()) {
        if (!ids.has(id)) {
          documentsById.delete(id);
        }
      }
      const sources = new Set(docs.flatMap((d) => d.links).filter((id) => !ids.has(id)));
      catalogue = {
        docs,
        sources,
      };
    }
    return catalogue;
  };
}

// Retain the established module names used by external consumers.
export {
  isAllowedCataloguePath as allowed,
  resolveCatalogueCitation as resolveLink,
  createCatalogueReader as catalogueReader,
};
