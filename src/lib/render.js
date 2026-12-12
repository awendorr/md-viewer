// Markdown -> HTML rendering. The document is lexed once, then every top level
// block is rendered separately so the editor can keep the original Markdown of
// blocks the user did not touch (see serialize.js).
import { Marked } from 'marked';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import katex from 'katex';

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const FRONT_MATTER_RE = /^(---|\+\+\+)[ \t]*\r?\n[\s\S]*?\r?\n\1[ \t]*(?:\r?\n|$)/;

export function splitFrontMatter(src) {
  const m = FRONT_MATTER_RE.exec(src);
  if (!m) return { front: '', body: src };
  return { front: m[0], body: src.slice(m[0].length) };
}

// ---------------------------------------------------------------- slugs
export function createSlugger() {
  const seen = new Map();
  return (text) => {
    let base = String(text)
      .trim()
      .toLowerCase()
      .replace(/<[^>]*>/g, '')
      .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
      .replace(/ /g, '-');
    if (!base) base = 'section';
    const count = seen.get(base);
    if (count === undefined) {
      seen.set(base, 0);
      return base;
    }
    seen.set(base, count + 1);
    return `${base}-${count + 1}`;
  };
}

function plainText(tokens) {
  return (tokens || [])
    .map((t) => (t.tokens ? plainText(t.tokens) : t.text ?? t.raw ?? ''))
    .join('');
}

// ---------------------------------------------------------------- math
const mathBlock = {
  name: 'mathBlock',
  level: 'block',
  start(src) {
    const i = src.indexOf('$$');
    return i < 0 ? undefined : i;
  },
  tokenizer(src) {
    const m = /^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/.exec(src);
    if (m) return { type: 'mathBlock', raw: m[0], text: m[1].trim() };
    return undefined;
  },
  renderer(tok) {
    return `<div class="md-math md-math-block" contenteditable="false" data-display="1" data-tex="${escapeHtml(tok.text)}"></div>\n`;
  },
};

const mathInline = {
  name: 'mathInline',
  level: 'inline',
  start(src) {
    const i = src.indexOf('$');
    return i < 0 ? undefined : i;
  },
  tokenizer(src) {
    let m = /^\$\$((?:\\.|[^\\$])+?)\$\$/.exec(src);
    if (m) return { type: 'mathInline', raw: m[0], text: m[1].trim(), display: true };
    m = /^\$(?![\s$])((?:\\.|[^\\$\n])+?)(?<!\s)\$(?!\d)/.exec(src);
    if (m) return { type: 'mathInline', raw: m[0], text: m[1], display: false };
    return undefined;
  },
  renderer(tok) {
    return `<span class="md-math" contenteditable="false" data-display="${tok.display ? 1 : 0}" data-tex="${escapeHtml(tok.text)}"></span>`;
  },
};

// ---------------------------------------------------------------- alerts
const ALERT_RE = /^<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(?:\n|<br>\n?)?/i;

export function createMarked({ math = true, slugger, alertTitle = (k) => k } = {}) {
  const marked = new Marked({ gfm: true, breaks: false });
  if (math) marked.use({ extensions: [mathBlock, mathInline] });
  marked.use({
    renderer: {
      code({ text, lang }) {
        const l = (lang || '').trim().split(/\s+/)[0].toLowerCase();
        if (l === 'mermaid') {
          return `<div class="md-mermaid" contenteditable="false" data-source="${escapeHtml(text)}"><pre class="md-mermaid-fallback">${escapeHtml(text)}</pre></div>\n`;
        }
        if (l === 'math' && math) {
          return `<div class="md-math md-math-block" contenteditable="false" data-display="1" data-fence="1" data-tex="${escapeHtml(text)}"></div>\n`;
        }
        const cls = l ? ` class="language-${escapeHtml(l)}"` : '';
        return `<pre data-lang="${escapeHtml(l)}"><code${cls}>${escapeHtml(text)}</code></pre>\n`;
      },
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const id = slugger ? slugger(plainText(tokens)) : '';
        return `<h${depth}${id ? ` id="${escapeHtml(id)}"` : ''}>${html}</h${depth}>\n`;
      },
      checkbox({ checked }) {
        return `<input type="checkbox" class="md-task"${checked ? ' checked=""' : ''}> `;
      },
      listitem(item) {
        const cls = item.task ? ' class="task-list-item"' : '';
        return `<li${cls}>${this.parser.parse(item.tokens)}</li>\n`;
      },
      blockquote({ tokens }) {
        let body = this.parser.parse(tokens);
        const m = ALERT_RE.exec(body);
        if (!m) return `<blockquote>\n${body}</blockquote>\n`;
        const kind = m[1].toUpperCase();
        body = body.slice(m[0].length);
        body = body.startsWith('</p>') ? body.slice(4) : `<p>${body}`;
        return `<div class="markdown-alert markdown-alert-${kind.toLowerCase()}" data-alert="${kind}" data-title="${escapeHtml(alertTitle(kind))}">\n${body}</div>\n`;
      },
    },
  });
  return marked;
}

// ---------------------------------------------------------------- sanitizing
const PURIFY_CONFIG = {
  ADD_ATTR: ['contenteditable', 'target', 'align'],
  FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select', 'option', 'iframe', 'object', 'embed', 'link', 'meta', 'base'],
  FORBID_ATTR: ['autofocus'],
  ALLOW_DATA_ATTR: true,
};

// Diagram / formula sources live in data attributes and can legitimately
// contain "-->" (Mermaid arrows), which DOMPurify drops as a possible attribute
// breakout. They are URI-encoded around sanitizing and decoded afterwards.
const WIDGET_ATTRS = ['data-source', 'data-tex'];

function transformAttrs(html, fn) {
  if (!/data-(md-enc-)?(source|tex)=/.test(html)) return html;
  const tpl = document.createElement('template'); // inert: nothing loads or runs
  tpl.innerHTML = html;
  let changed = false;
  for (const el of tpl.content.querySelectorAll('[data-source], [data-tex], [data-md-enc-source], [data-md-enc-tex]')) {
    changed = fn(el) || changed;
  }
  return changed ? tpl.innerHTML : html;
}

function encodeWidgetAttrs(el) {
  let changed = false;
  for (const name of WIDGET_ATTRS) {
    if (el.hasAttribute(name)) {
      el.setAttribute(name.replace('data-', 'data-md-enc-'), encodeURIComponent(el.getAttribute(name)));
      el.removeAttribute(name);
      changed = true;
    }
  }
  return changed;
}

function decodeWidgetAttrs(el) {
  let changed = false;
  for (const name of WIDGET_ATTRS) {
    const enc = name.replace('data-', 'data-md-enc-');
    if (el.hasAttribute(enc)) {
      try {
        el.setAttribute(name, decodeURIComponent(el.getAttribute(enc)));
      } catch { /* malformed: drop */ }
      el.removeAttribute(enc);
      changed = true;
    }
  }
  return changed;
}

export function sanitize(html) {
  const clean = DOMPurify.sanitize(transformAttrs(html, encodeWidgetAttrs), PURIFY_CONFIG);
  return transformAttrs(clean, decodeWidgetAttrs);
}

/**
 * Lex the Markdown into top level blocks.
 * Returns { front, leading, blocks: [{ raw, html, trailingDefs }] }
 * Concatenating front + leading + each (raw) reproduces the source exactly.
 */
const BLOCK_TAGS = 'details|div|section|article|aside|table|center|figure|blockquote|ul|ol|dl|p|nav|header|footer|main';
const OPEN_RE = new RegExp(`<(${BLOCK_TAGS})(?=[\\s>/])[^>]*?(/?)>`, 'gi');
const CLOSE_RE = new RegExp(`</(${BLOCK_TAGS})\\s*>`, 'gi');

function htmlDepth(html) {
  let d = 0;
  for (const m of html.matchAll(OPEN_RE)) if (!m[2]) d += 1;
  for (const _ of html.matchAll(CLOSE_RE)) d -= 1;
  return d;
}

export function renderBlocks(src, opts = {}) {
  const { front, body } = splitFrontMatter(src);
  const slugger = createSlugger();
  const marked = createMarked({ ...opts, slugger });
  const tokens = marked.lexer(body);
  const blocks = [];
  let leading = '';
  // Raw HTML that spans several Markdown blocks (e.g. <details> ... </details>
  // with Markdown inside) must be rendered as one group, otherwise the browser
  // would close the element at the end of the first block.
  const groups = [];
  let open = null;
  for (const tok of tokens) {
    if (open) {
      open.tokens.push(tok);
      if (tok.type === 'html') open.depth += htmlDepth(tok.raw);
      if (open.depth <= 0) open = null;
      continue;
    }
    const g = { tokens: [tok], depth: 0 };
    groups.push(g);
    if (tok.type === 'html') {
      g.depth = htmlDepth(tok.raw);
      if (g.depth > 0) open = g;
    }
  }

  for (const g of groups) {
    const tok = g.tokens[0];
    const last = blocks[blocks.length - 1];
    if (g.tokens.length === 1 && (tok.type === 'space' || tok.type === 'def')) {
      if (last) {
        last.raw += tok.raw;
        if (tok.type === 'def') last.defs += tok.raw.replace(/\n*$/, '\n');
      } else leading += tok.raw;
      continue;
    }
    const list = g.tokens.slice();
    list.links = tokens.links;
    const raw = g.tokens.map((x) => x.raw).join('');
    let html = '';
    try {
      html = marked.parser(list);
    } catch (e) {
      html = `<pre>${escapeHtml(raw)}</pre>`;
    }
    blocks.push({ raw, html: sanitize(html), defs: g.tokens.filter((x) => x.type === 'def').map((x) => x.raw.replace(/\n*$/, '\n')).join('') });
  }
  return { front, leading, blocks, links: tokens.links };
}

/** Render Markdown to sanitized inline/blocks HTML (used for pasting). */
export function renderFragment(src, opts = {}) {
  const marked = createMarked({ ...opts, slugger: createSlugger() });
  const single = !src.includes('\n');
  const html = single ? marked.parseInline(src) : marked.parse(src);
  return { html: sanitize(html), inline: single };
}

// ---------------------------------------------------------------- post processing
export function highlightCode(pre) {
  const code = pre.querySelector('code') || pre;
  const lang = pre.dataset.lang || '';
  const text = code.textContent;
  if (!lang || !hljs.getLanguage(lang)) {
    code.textContent = text;
    return;
  }
  try {
    code.innerHTML = hljs.highlight(text, { language: lang, ignoreIllegals: true }).value;
    code.classList.add('hljs');
  } catch {
    code.textContent = text;
  }
}

export function renderMath(el) {
  const tex = el.dataset.tex || '';
  const display = el.dataset.display === '1';
  try {
    katex.render(tex, el, { displayMode: display, output: 'mathml', throwOnError: false, strict: 'ignore' });
  } catch (e) {
    el.textContent = tex;
    el.classList.add('md-math-error');
  }
}

export function hasLanguage(lang) {
  return !!hljs.getLanguage(lang);
}

export function languageList() {
  return hljs.listLanguages().sort();
}
