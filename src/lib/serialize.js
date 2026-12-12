// HTML (edited DOM) -> Markdown.
//
// The rendered document is a list of `.md-block` wrappers, one per top level
// Markdown block. Blocks the user did not modify are written back using their
// original Markdown text, so editing one paragraph never reformats the rest
// of the file. Modified or new blocks go through Turndown.
import TurndownService from 'turndown';

function fenceFor(text, ch = '`') {
  let max = 2;
  const re = new RegExp(`${ch === '`' ? '`' : '~'}+`, 'g');
  for (const m of text.matchAll(re)) max = Math.max(max, m[0].length);
  return ch.repeat(max + 1);
}

function textWithoutUi(node) {
  const c = node.cloneNode(true);
  c.querySelectorAll?.('.md-ui').forEach((n) => n.remove());
  return c.textContent;
}

function cellText(content) {
  return content
    .trim()
    .replace(/\n+/g, ' ')
    .replace(/\|/g, '\\|');
}

export function createTurndown() {
  const td = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    fence: '```',
    emDelimiter: '*',
    strongDelimiter: '**',
    linkStyle: 'inlined',
    br: '  ',
  });

  td.addRule('mdUi', {
    filter: (n) => n.nodeType === 1 && n.classList.contains('md-ui'),
    replacement: () => '',
  });

  td.addRule('listItem', {
    filter: 'li',
    replacement(content, node, options) {
      let prefix = `${options.bulletListMarker} `;
      const parent = node.parentNode;
      if (parent.nodeName === 'OL') {
        const start = parent.getAttribute('start');
        const index = Array.prototype.indexOf.call(parent.children, node);
        prefix = `${(start ? Number(start) : 1) + index}. `;
      }
      const isParagraph = /\n$/.test(content);
      content = content.replace(/^\n+/, '').replace(/\n+$/, '') + (isParagraph ? '\n' : '');
      content = content.replace(/\n/gm, `\n${' '.repeat(prefix.length)}`);
      return prefix + content + (node.nextSibling ? '\n' : '');
    },
  });

  td.addRule('taskCheckbox', {
    filter: (n) => n.nodeName === 'INPUT' && n.type === 'checkbox',
    replacement(_c, n) {
      const box = n.checked || n.hasAttribute('checked') ? '[x]' : '[ ]';
      const next = n.nextSibling;
      const spaced = next && next.nodeType === 3 && /^\s/.test(next.textContent);
      return spaced ? box : `${box} `;
    },
  });

  td.addRule('strike', {
    filter: ['del', 's', 'strike'],
    replacement: (c) => (c.trim() ? `~~${c}~~` : c),
  });

  td.addRule('mermaid', {
    filter: (n) => n.nodeType === 1 && n.classList.contains('md-mermaid'),
    replacement(_c, n) {
      const src = (n.dataset.source || '').replace(/\n$/, '');
      const f = fenceFor(src);
      return `\n\n${f}mermaid\n${src}\n${f}\n\n`;
    },
  });

  td.addRule('math', {
    filter: (n) => n.nodeType === 1 && n.classList.contains('md-math'),
    replacement(_c, n) {
      const tex = n.dataset.tex || '';
      if (n.dataset.fence === '1') return `\n\n\`\`\`math\n${tex}\n\`\`\`\n\n`;
      if (n.classList.contains('md-math-block')) return `\n\n$$\n${tex}\n$$\n\n`;
      return n.dataset.display === '1' ? `$$${tex}$$` : `$${tex}$`;
    },
  });

  td.addRule('codeBlock', {
    filter: (n) => n.nodeName === 'PRE',
    replacement(_c, n) {
      const code = n.querySelector('code');
      let lang = n.dataset.lang || '';
      if (!lang && code) lang = (/language-(\S+)/.exec(code.className) || [])[1] || '';
      const text = textWithoutUi(n).replace(/\n$/, '');
      const f = fenceFor(text);
      return `\n\n${f}${lang}\n${text}\n${f}\n\n`;
    },
  });

  td.addRule('alert', {
    filter: (n) => n.nodeType === 1 && n.classList.contains('markdown-alert'),
    replacement(content, n) {
      const kind = n.dataset.alert || 'NOTE';
      const body = content.replace(/^\n+|\n+$/g, '');
      const quoted = body ? body.replace(/^/gm, '> ').replace(/^> $/gm, '>') : '';
      return `\n\n> [!${kind}]${quoted ? `\n${quoted}` : ''}\n\n`;
    },
  });

  // ---- GFM tables
  td.addRule('tableSection', {
    filter: ['thead', 'tbody', 'tfoot'],
    replacement: (c) => c,
  });
  td.addRule('tableCell', {
    filter: ['th', 'td'],
    replacement(content, node) {
      const first = node.parentNode.firstElementChild === node;
      return `${first ? '| ' : ' '}${cellText(content)} |`;
    },
  });
  td.addRule('tableRow', {
    filter: 'tr',
    replacement(content, node) {
      const table = node.closest('table');
      const firstRow = table && table.rows[0] === node;
      let out = `\n${content}`;
      if (firstRow) {
        const cells = Array.from(node.cells);
        const sep = cells.map((c) => {
          const a = (c.getAttribute('align') || c.style.textAlign || '').toLowerCase();
          if (a === 'center') return ':---:';
          if (a === 'right') return '---:';
          if (a === 'left') return ':---';
          return '---';
        });
        out += `\n| ${sep.join(' | ')} |`;
      }
      return out;
    },
  });
  td.addRule('table', {
    filter: 'table',
    replacement: (c) => `\n\n${c.replace(/\n+/g, '\n').trim()}\n\n`,
  });

  // ---- HTML that has no Markdown equivalent is kept as HTML.
  td.keep(['details', 'kbd', 'sub', 'sup', 'mark', 'u', 'ins', 'abbr', 'video', 'audio', 'picture']);
  td.addRule('richImage', {
    filter: (n) => n.nodeName === 'IMG' && (n.hasAttribute('width') || n.hasAttribute('height') || n.hasAttribute('align')),
    replacement: (_c, n) => n.outerHTML,
  });
  td.addRule('centeredDiv', {
    filter: (n) => n.nodeName === 'DIV' && n.hasAttribute('align'),
    replacement: (_c, n) => `\n\n${n.outerHTML}\n\n`,
  });

  return td;
}

let shared;
function turndown(node) {
  shared ||= createTurndown();
  return shared.turndown(node);
}

/**
 * Serialize the editor DOM back to Markdown.
 * @param {HTMLElement} root   the contenteditable element holding `.md-block`s
 * @param {object} doc         { front, leading, blocks } from renderBlocks
 * @param {WeakMap} indexOf    element -> block index (for every block element we created)
 * @param {WeakSet} dirty      block elements whose content changed
 */
export function serializeDocument(root, doc, indexOf, dirty) {
  let out = doc.front + doc.leading;
  const bodyStart = doc.front.length;
  const seen = new Set();
  const ensureGap = () => {
    if (out.slice(bodyStart).trim()) out = out.replace(/\n*$/, '\n\n');
  };
  const pushMarkdown = (md) => {
    md = md.replace(/^\n+|\n+$/g, '');
    if (!md.trim()) return;
    ensureGap();
    out += `${md}\n\n`;
  };

  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === 3) {
      pushMarkdown(child.textContent.trim());
      continue;
    }
    if (child.nodeType !== 1 || child.classList.contains('md-ui')) continue;
    const idx = indexOf.get(child);
    const block = idx !== undefined ? doc.blocks[idx] : null;
    if (block && !seen.has(idx) && !dirty.has(child)) {
      seen.add(idx);
      if (out.slice(bodyStart).trim() && !/\n$/.test(out)) out += '\n\n';
      out += block.raw;
      continue;
    }
    pushMarkdown(turndown(child.cloneNode(true)));
    if (block && !seen.has(idx)) {
      seen.add(idx);
      if (block.defs) pushMarkdown(block.defs);
    }
  }
  // keep link reference definitions of blocks that were deleted
  const orphanDefs = doc.blocks
    .filter((b, i) => b.defs && !seen.has(i))
    .map((b) => b.defs)
    .join('');
  if (orphanDefs) pushMarkdown(orphanDefs);

  out = out.replace(/\n{2,}$/, '\n');
  return out;
}

export function htmlToMarkdown(node) {
  return turndown(node).trim();
}
