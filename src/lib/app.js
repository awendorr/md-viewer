// The viewer / editor application. Used by the content script (rendering .md
// files in place) and by the standalone editor page.
import { h, iconButton, toast, dialog, debounce, confirmDialog } from './dom.js';
import { icon } from './icons.js';
import { t, setLanguage, lang } from './i18n.js';
import { renderBlocks, renderFragment, highlightCode, renderMath, escapeHtml, sanitize, languageList } from './render.js';
import { serializeDocument } from './serialize.js';
import { loadSettings, saveSettings, onSettingsChanged, applySettingsVars, isDark } from './settings.js';
import { buildSettingsPanel } from './settings-panel.js';
import { getDraft, setDraft, deleteDraft, hash } from './drafts.js';
import { canPickFiles, saveWithPicker, openWithPicker, rememberHandle } from './filesave.js';

const MERMAID_TEMPLATE = 'flowchart LR\n  A[Start] --> B{Decision}\n  B -->|Yes| C[OK]\n  B -->|No| D[Retry]';

/**
 * @param {object} host
 *   kind: 'file' | 'web' | 'editor'
 *   docKey: storage key for drafts
 *   fileName: suggested file name
 *   download(text, fileName, saveAs): Promise
 *   loadMermaid(): Promise<mermaid>
 *   setCustomCSS(css): Promise
 *   openOptions(): void
 * @param {string} original  original Markdown text (as loaded)
 */
export async function createApp(host, original) {
  let settings = await loadSettings();
  setLanguage(settings.language);

  // ------------------------------------------------------------------ state
  let source = original; // current Markdown (authoritative when !domDirty)
  let savedSource = original; // what is on disk / at the URL
  let doc = { front: '', leading: '', blocks: [] };
  let indexOf = new WeakMap();
  let dirtyBlocks = new WeakSet();
  let processed = new WeakSet();
  let domDirty = false;
  let mode = settings.viewMode;
  let editable = settings.editable;
  let fileName = host.fileName || 'document.md';
  let mermaidCounter = 0;
  let lastCell = null;
  let draftStatus = '';

  // ------------------------------------------------------------------ DOM
  const content = h('article', { class: 'markdown-body', spellcheck: 'false' });
  const frontBox = h('details', { class: 'md-frontmatter md-ui', hidden: true });
  const textarea = h('textarea', { class: 'md-source', spellcheck: 'false', wrap: 'soft', 'aria-label': 'Markdown' });
  const sourcePane = h('div', { class: 'md-source-pane' }, textarea);
  const blockTools = h('div', { class: 'md-blocktools md-ui', hidden: true });
  const previewPane = h('div', { class: 'md-preview-pane' }, h('div', { class: 'md-page' }, frontBox, content), blockTools);
  const toc = h('nav', { class: 'md-toc md-ui' });
  const panes = h('div', { class: 'md-panes' }, sourcePane, previewPane);
  const banners = h('div', { class: 'md-banners md-ui' });
  const status = h('footer', { class: 'md-status md-ui' });
  const drawer = h('aside', { class: 'md-drawer md-ui', 'aria-hidden': 'true' });
  const toolbarHost = h('header', { class: 'md-toolbar md-ui' });
  const app = h('div', { class: 'md-app' }, toolbarHost, banners, h('div', { class: 'md-main' }, toc, panes), status, drawer);

  document.body.replaceChildren(app);
  document.documentElement.lang = lang();
  applySettingsVars(document.documentElement, settings);
  host.setCustomCSS?.(settings.customCss || '');

  try {
    document.execCommand('defaultParagraphSeparator', false, 'p');
  } catch { /* not supported */ }

  // ------------------------------------------------------------------ mutation tracking
  const observer = new MutationObserver((records) => handleRecords(records));
  const observe = () => observer.observe(content, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['checked', 'data-tex', 'data-source', 'data-lang', 'href', 'src', 'alt', 'align'],
  });

  function topBlock(node) {
    while (node && node.parentNode !== content) node = node.parentNode;
    return node;
  }

  function handleRecords(records) {
    let any = false;
    for (const r of records) {
      any = true;
      if (r.target === content) continue; // added nodes are unknown to indexOf => dirty
      const b = topBlock(r.target);
      if (b) dirtyBlocks.add(b);
    }
    if (any) {
      domDirty = true;
      onDomEdited();
    }
  }

  /** Run DOM changes made by us without marking anything as edited. */
  function quietly(fn) {
    handleRecords(observer.takeRecords());
    try {
      return fn();
    } finally {
      observer.takeRecords();
    }
  }

  // ------------------------------------------------------------------ render
  function renderSource(src, { keepScroll = true } = {}) {
    const top = previewPane.scrollTop;
    doc = renderBlocks(src, { math: settings.math, alertTitle: (k) => t(`alert_${k.toLowerCase()}`) });
    quietly(() => {
      indexOf = new WeakMap();
      dirtyBlocks = new WeakSet();
      processed = new WeakSet();
      const frag = document.createDocumentFragment();
      doc.blocks.forEach((b, i) => {
        const w = document.createElement('div');
        w.className = 'md-block';
        w.innerHTML = b.html;
        indexOf.set(w, i);
        frag.append(w);
      });
      content.replaceChildren(frag);
      if (!doc.blocks.length) content.append(h('p', {}, h('br')));
      renderFront();
      postProcess();
    });
    domDirty = false;
    source = src;
    if (keepScroll) previewPane.scrollTop = top;
    buildToc();
    updateStatus();
  }

  function renderFront() {
    frontBox.hidden = !doc.front;
    if (doc.front) {
      frontBox.replaceChildren(h('summary', {}, t('frontMatter')), h('pre', {}, doc.front.trim()));
    }
  }

  function postProcess() {
    content.querySelectorAll('pre').forEach((pre) => {
      if (processed.has(pre) || pre.closest('.md-mermaid')) return;
      processed.add(pre);
      if (settings.highlight) highlightCode(pre);
    });
    content.querySelectorAll('.md-math').forEach((el) => {
      if (processed.has(el)) return;
      processed.add(el);
      if (settings.math) renderMath(el);
      else el.textContent = el.dataset.display === '1' ? `$$${el.dataset.tex}$$` : `$${el.dataset.tex}$`;
    });
    content.querySelectorAll('a[href]').forEach((a) => {
      a.rel = 'noopener noreferrer';
    });
    content.querySelectorAll('img').forEach((img) => {
      img.loading = 'lazy';
    });
    const pending = Array.from(content.querySelectorAll('.md-mermaid')).filter((el) => !processed.has(el));
    pending.forEach((el) => processed.add(el));
    if (pending.length && settings.mermaid) renderMermaid(pending);
  }

  let mermaidReady = null;
  async function getMermaid() {
    if (!mermaidReady) mermaidReady = host.loadMermaid();
    const mermaid = await mermaidReady;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: isDark(settings) ? 'dark' : 'default',
      fontFamily: getComputedStyle(document.documentElement).getPropertyValue('--md-font-body'),
    });
    return mermaid;
  }

  async function mermaidSvg(src) {
    const mermaid = await getMermaid();
    const id = `md-mermaid-${Date.now().toString(36)}-${++mermaidCounter}`;
    try {
      const { svg } = await mermaid.render(id, src);
      return svg;
    } finally {
      document.getElementById(id)?.remove();
      document.getElementById(`d${id}`)?.remove();
    }
  }

  async function renderMermaid(els) {
    for (const el of els) {
      const src = el.dataset.source || '';
      let html;
      try {
        html = await mermaidSvg(src);
        html = `<div class="md-mermaid-svg">${html}</div>`;
      } catch (e) {
        html = `<div class="md-mermaid-error">${escapeHtml(t('mermaidError'))}: ${escapeHtml(e?.message || String(e))}</div><pre class="md-mermaid-fallback">${escapeHtml(src)}</pre>`;
      }
      if (!el.isConnected) continue;
      quietly(() => {
        el.innerHTML = html;
      });
    }
  }

  function rerenderMermaid() {
    const els = Array.from(content.querySelectorAll('.md-mermaid'));
    if (els.length && settings.mermaid) renderMermaid(els);
  }

  // ------------------------------------------------------------------ markdown sync
  function currentMarkdown() {
    if (domDirty) {
      source = serializeDocument(content, doc, indexOf, dirtyBlocks);
      domDirty = false;
    }
    return source;
  }

  const onDomEdited = debounce(() => {
    const md = currentMarkdown();
    if (mode === 'split' && document.activeElement !== textarea) textarea.value = md;
    afterChange();
  }, 250);

  const afterChange = () => {
    scheduleDraft();
    buildTocSoon();
    updateStatus();
  };

  const onSourceInput = debounce(() => {
    renderSource(textarea.value);
    afterChange();
  }, 300);
  textarea.addEventListener('input', () => {
    source = textarea.value;
    domDirty = false;
    onSourceInput();
    updateStatus();
  });

  // ------------------------------------------------------------------ drafts
  const scheduleDraft = debounce(async () => {
    if (!settings.autoSaveDraft || !host.docKey) return;
    const md = currentMarkdown();
    try {
      if (md === savedSource) {
        await deleteDraft(host.docKey);
        draftStatus = '';
      } else {
        await setDraft(host.docKey, { text: md, baseHash: hash(savedSource), url: host.url || '', name: fileName });
        draftStatus = t('draftSavedAt', new Date().toLocaleTimeString(lang(), { hour: '2-digit', minute: '2-digit' }));
      }
    } catch (e) {
      draftStatus = t('draftSaveFailed');
    }
    updateStatus();
  }, 800);

  function banner(text, actions = [], kind = 'info') {
    const el = h('div', { class: `md-banner md-banner-${kind}` },
      h('span', {}, text),
      h('span', { class: 'md-banner-actions' },
        actions.map(([label, fn]) => h('button', { type: 'button', class: 'md-btn-text', onclick: () => { el.remove(); fn?.(); } }, label)),
        iconButton('close', t('dismiss'), () => el.remove())));
    banners.append(el);
    return el;
  }

  async function checkDraft() {
    if (!host.docKey) return original;
    let draft = null;
    try {
      draft = await getDraft(host.docKey);
    } catch { /* ignore */ }
    if (!draft) return original;
    if (draft.text === original) {
      deleteDraft(host.docKey);
      return original;
    }
    const when = new Date(draft.updated || Date.now()).toLocaleString(lang());
    const changed = host.kind !== 'editor' && draft.baseHash && draft.baseHash !== hash(original);
    const useOriginal = async () => {
      await deleteDraft(host.docKey);
      renderSource(original);
      textarea.value = original;
      updateStatus();
    };
    if (settings.autoRestoreDraft || host.kind === 'editor') {
      if (host.kind !== 'editor') {
        banner(t('draftRestored', when), [[t('draftUseOriginal'), useOriginal]], changed ? 'warn' : 'info');
        if (changed) banner(t('draftOriginalChanged'), [], 'warn');
      }
      return draft.text;
    }
    banner(t('draftAvailable', when), [
      [t('draftRestore'), () => {
        renderSource(draft.text);
        textarea.value = draft.text;
        updateStatus();
      }],
      [t('draftDiscard'), () => deleteDraft(host.docKey)],
    ], changed ? 'warn' : 'info');
    return original;
  }

  // ------------------------------------------------------------------ save / download
  async function saveToFile({ forcePicker = false } = {}) {
    const md = currentMarkdown();
    try {
      if (canPickFiles()) {
        const name = await saveWithPicker(host.docKey || 'editor', md, fileName, { forcePicker });
        if (!name) return;
        fileName = name;
      } else {
        await host.download(md, fileName, true);
      }
      savedSource = md;
      if (host.docKey) await deleteDraft(host.docKey).catch(() => {});
      draftStatus = '';
      toast(canPickFiles() ? t('savedTo', fileName) : t('saveDialogDone'), 'success');
    } catch (e) {
      toast(`${t('saveFailed')}: ${e?.message || e}`, 'error', 5000);
    }
    updateStatus();
  }

  async function downloadFile() {
    const md = currentMarkdown();
    try {
      await host.download(md, fileName, false);
      toast(t('downloadStarted', fileName), 'success');
    } catch (e) {
      toast(`${t('downloadFailed')}: ${e?.message || e}`, 'error', 5000);
    }
  }

  async function openFile() {
    try {
      if (window.showOpenFilePicker) {
        const { handle, name, text } = await openWithPicker();
        rememberHandle(host.docKey || 'editor', handle);
        loadNew(text, name);
      } else {
        const input = h('input', { type: 'file', accept: '.md,.markdown,.mdown,.mkd,.txt,text/markdown,text/plain' });
        input.addEventListener('change', async () => {
          const f = input.files?.[0];
          if (f) loadNew(await f.text(), f.name);
        });
        input.click();
      }
    } catch (e) {
      if (e?.name !== 'AbortError') toast(String(e?.message || e), 'error');
    }
  }

  function loadNew(text, name) {
    fileName = name || 'document.md';
    savedSource = text;
    renderSource(text, { keepScroll: false });
    textarea.value = text;
    host.onRename?.(fileName);
    scheduleDraft();
    updateStatus();
  }

  // ------------------------------------------------------------------ toolbar
  const exec = (cmd, val = null) => {
    if (!editable || mode === 'source') return;
    if (!content.contains(document.getSelection()?.anchorNode)) content.focus();
    document.execCommand(cmd, false, val);
  };

  function selectionInContent() {
    const sel = document.getSelection();
    if (!sel || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0);
    return content.contains(r.commonAncestorContainer) ? r : null;
  }

  function closestInContent(node, selector) {
    const el = node?.nodeType === 1 ? node : node?.parentElement;
    const found = el?.closest(selector);
    return found && content.contains(found) ? found : null;
  }

  function insertHtml(html) {
    if (!selectionInContent()) {
      content.focus();
      const r = document.createRange();
      r.selectNodeContents(content);
      r.collapse(false);
      const sel = document.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    }
    document.execCommand('insertHTML', false, html);
    quietly(postProcess);
  }

  function toggleInlineCode() {
    const r = selectionInContent();
    if (!r) return;
    const code = closestInContent(r.startContainer, 'code');
    if (code && !code.closest('pre')) {
      const text = document.createTextNode(code.textContent);
      code.replaceWith(text);
      return;
    }
    const text = r.toString() || 'code';
    exec('insertHTML', `<code>${escapeHtml(text)}</code>`);
  }

  function toggleTask() {
    let r = selectionInContent();
    if (!r) return;
    let li = closestInContent(r.startContainer, 'li');
    if (!li) {
      exec('insertUnorderedList');
      r = selectionInContent();
      li = r && closestInContent(r.startContainer, 'li');
    }
    if (!li) return;
    const existing = li.querySelector(':scope > input[type=checkbox], :scope > p:first-child > input[type=checkbox]');
    if (existing) {
      existing.remove();
      li.classList.remove('task-list-item');
    } else {
      const box = h('input', { type: 'checkbox', class: 'md-task' });
      const target = li.firstElementChild?.tagName === 'P' ? li.firstElementChild : li;
      target.prepend(box, ' ');
      li.classList.add('task-list-item');
    }
  }

  async function editLink() {
    const r = selectionInContent();
    const a = r && closestInContent(r.startContainer, 'a');
    const res = await dialog({
      title: t('insertLink'),
      fields: [
        { name: 'text', label: t('linkText'), value: a ? a.textContent : r?.toString() || '' },
        { name: 'url', label: t('linkUrl'), value: a?.getAttribute('href') || '', placeholder: 'https://' },
      ],
    });
    if (!res) return;
    if (a) {
      if (!res.url) {
        a.replaceWith(document.createTextNode(a.textContent));
        return;
      }
      a.setAttribute('href', res.url);
      if (res.text && res.text !== a.textContent) a.textContent = res.text;
      return;
    }
    if (!res.url) return;
    insertHtml(`<a href="${escapeHtml(res.url)}">${escapeHtml(res.text || res.url)}</a>`);
  }

  async function insertImage() {
    const res = await dialog({
      title: t('insertImage'),
      fields: [
        { name: 'src', label: t('imageUrl'), placeholder: 'https:// or ./image.png' },
        { name: 'alt', label: t('imageAlt') },
      ],
    });
    if (res?.src) insertHtml(`<img src="${escapeHtml(res.src)}" alt="${escapeHtml(res.alt || '')}">`);
  }

  async function insertTable() {
    const res = await dialog({
      title: t('insertTable'),
      fields: [
        { name: 'cols', label: t('tableCols'), type: 'number', value: '3' },
        { name: 'rows', label: t('tableRows'), type: 'number', value: '2' },
      ],
    });
    if (!res) return;
    const cols = Math.min(Math.max(parseInt(res.cols, 10) || 3, 1), 20);
    const rows = Math.min(Math.max(parseInt(res.rows, 10) || 2, 1), 100);
    const head = Array.from({ length: cols }, (_, i) => `<th>${escapeHtml(t('tableHeader'))} ${i + 1}</th>`).join('');
    const body = Array.from({ length: rows }, () => `<tr>${'<td><br></td>'.repeat(cols)}</tr>`).join('');
    insertHtml(`<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table><p><br></p>`);
  }

  async function insertCodeBlock() {
    const res = await dialog({
      title: t('insertCodeBlock'),
      fields: [{ name: 'lang', label: t('codeLanguage'), list: 'md-languages', placeholder: 'javascript, python, bash…' }],
    });
    if (!res) return;
    const l = res.lang.trim().toLowerCase();
    const sel = document.getSelection()?.toString() || '';
    insertHtml(`<pre data-lang="${escapeHtml(l)}"><code${l ? ` class="language-${escapeHtml(l)}"` : ''}>${escapeHtml(sel) || '<br>'}</code></pre><p><br></p>`);
  }

  function mathPreview(values, box) {
    const el = h('div', { class: 'md-math', dataset: { tex: values.tex || '', display: values.display === 'block' ? '1' : '0' } });
    renderMath(el);
    box.replaceChildren(el);
  }

  async function insertMath(existing) {
    const res = await dialog({
      title: existing ? t('editMath') : t('insertMath'),
      fields: [
        { name: 'tex', label: 'LaTeX', type: 'textarea', rows: 5, value: existing?.dataset.tex ?? 'E = mc^2' },
        { name: 'display', label: t('mathDisplay'), type: 'select', value: existing ? (existing.classList.contains('md-math-block') ? 'block' : 'inline') : 'block', options: [{ value: 'block', label: t('mathBlock') }, { value: 'inline', label: t('mathInline') }] },
      ],
      preview: mathPreview,
      wide: true,
    });
    if (!res) return;
    const block = res.display === 'block';
    if (existing) {
      const wasBlock = existing.classList.contains('md-math-block');
      if (wasBlock === block) {
        existing.dataset.tex = res.tex;
        quietly(() => renderMath(existing));
        return;
      }
      existing.remove();
    }
    const html = block
      ? `<div class="md-math md-math-block" contenteditable="false" data-display="1" data-tex="${escapeHtml(res.tex)}"></div><p><br></p>`
      : `<span class="md-math" contenteditable="false" data-display="0" data-tex="${escapeHtml(res.tex)}"></span>&nbsp;`;
    insertHtml(html);
  }

  async function insertDiagram(existing) {
    let seq = 0;
    const res = await dialog({
      title: existing ? t('editDiagram') : t('insertDiagram'),
      fields: [{ name: 'src', label: 'Mermaid', type: 'textarea', rows: 10, value: existing?.dataset.source ?? MERMAID_TEMPLATE }],
      wide: true,
      preview: debounce(async (values, box) => {
        const my = ++seq;
        try {
          const svg = await mermaidSvg(values.src);
          if (my === seq) box.innerHTML = svg;
        } catch (e) {
          if (my === seq) box.textContent = e?.message || String(e);
        }
      }, 300),
    });
    if (!res) return;
    if (existing) {
      existing.dataset.source = res.src;
      renderMermaid([existing]);
      return;
    }
    insertHtml(`<div class="md-mermaid" contenteditable="false" data-source="${escapeHtml(res.src)}"></div><p><br></p>`);
  }

  async function editCodeLanguage(pre) {
    const res = await dialog({
      title: t('codeLanguage'),
      fields: [{ name: 'lang', label: t('codeLanguage'), list: 'md-languages', value: pre.dataset.lang || '' }],
    });
    if (!res) return;
    const l = res.lang.trim().toLowerCase();
    pre.dataset.lang = l;
    const code = pre.querySelector('code');
    if (code) code.className = l ? `language-${l}` : '';
    quietly(() => highlightCode(pre));
  }

  function setHeading(tag) {
    exec('formatBlock', `<${tag}>`);
  }

  function buildToolbar() {
    const headingSelect = h('select', {
      class: 'md-heading-select', title: t('blockType'),
      onchange: () => {
        setHeading(headingSelect.value);
        headingSelect.value = '';
      },
    },
    h('option', { value: '' }, t('blockType')),
    h('option', { value: 'p' }, t('paragraph')),
    [1, 2, 3, 4, 5, 6].map((n) => h('option', { value: `h${n}` }, `${t('heading')} ${n}`)));

    const fmt = h('div', { class: 'md-tb-format' },
      h('div', { class: 'md-tb-group' },
        iconButton('bold', `${t('bold')} (Ctrl+B)`, () => exec('bold')),
        iconButton('italic', `${t('italic')} (Ctrl+I)`, () => exec('italic')),
        iconButton('strike', t('strike'), () => exec('strikeThrough')),
        iconButton('code', t('inlineCode'), toggleInlineCode)),
      h('div', { class: 'md-tb-group' }, headingSelect),
      h('div', { class: 'md-tb-group' },
        iconButton('ul', t('bulletList'), () => exec('insertUnorderedList')),
        iconButton('ol', t('numberedList'), () => exec('insertOrderedList')),
        iconButton('task', t('taskList'), toggleTask),
        iconButton('quote', t('quote'), () => exec('formatBlock', '<blockquote>'))),
      h('div', { class: 'md-tb-group' },
        iconButton('link', `${t('insertLink')} (Ctrl+K)`, editLink),
        iconButton('image', t('insertImage'), insertImage),
        iconButton('table', t('insertTable'), insertTable),
        iconButton('codeBlock', t('insertCodeBlock'), insertCodeBlock),
        iconButton('math', t('insertMath'), () => insertMath()),
        iconButton('diagram', t('insertDiagram'), () => insertDiagram()),
        iconButton('hr', t('insertHr'), () => exec('insertHorizontalRule'))),
      h('div', { class: 'md-tb-group' },
        iconButton('undo', `${t('undo')} (Ctrl+Z)`, () => exec('undo')),
        iconButton('redo', `${t('redo')} (Ctrl+Y)`, () => exec('redo')),
        iconButton('eraser', t('clearFormat'), () => exec('removeFormat'))));
    // keep the editor selection when pressing toolbar buttons
    fmt.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) e.preventDefault();
    });

    const modeBtn = (m, ic, label) => {
      const b = iconButton(ic, label, () => setMode(m), { class: 'md-seg-btn', attrs: { 'data-mode': m } });
      return b;
    };
    const right = h('div', { class: 'md-tb-right' },
      h('div', { class: 'md-seg', role: 'group' },
        modeBtn('wysiwyg', 'eye', t('mode_wysiwyg')),
        modeBtn('split', 'split', t('mode_split')),
        modeBtn('source', 'source', t('mode_source'))),
      iconButton('pencil', t('toggleEdit'), () => setEditable(!editable), { class: 'md-edit-toggle' }),
      host.kind === 'editor' ? iconButton('folder', t('openFile'), openFile) : null,
      host.kind !== 'web' ? iconButton('save', `${t('saveToFile')} (Ctrl+S)`, () => saveToFile(), { class: 'md-btn-save', label: t('save') }) : null,
      iconButton('download', host.kind === 'web' ? `${t('download')} (Ctrl+S)` : `${t('download')} (Ctrl+Shift+S)`, downloadFile, { class: host.kind === 'web' ? 'md-btn-save' : '', label: host.kind === 'web' ? t('download') : null }),
      iconButton('gear', t('settings'), toggleDrawer));

    const left = h('div', { class: 'md-tb-left' },
      iconButton('toc', t('toggleToc'), () => {
        settings.showToc = !settings.showToc;
        saveSettings(settings);
        applyLayout();
      }),
      h('span', { class: 'md-doc-title', title: host.url || fileName },
        h('span', { class: 'md-doc-dot', title: t('unsaved') }),
        h('span', { class: 'md-doc-name' }, fileName)));

    toolbarHost.replaceChildren(left, fmt, right,
      h('datalist', { id: 'md-languages' }, languageList().map((l) => h('option', { value: l }))));
  }

  // ------------------------------------------------------------------ modes & layout
  function setMode(m) {
    if (m === mode) return;
    const md = currentMarkdown();
    if (mode !== 'wysiwyg' && m === 'wysiwyg') onSourceInput.flush?.();
    mode = m;
    if (m !== 'wysiwyg') textarea.value = md;
    settings.viewMode = m;
    saveSettings(settings);
    applyLayout();
    if (m === 'source') textarea.focus();
  }

  function setEditable(v) {
    editable = v;
    settings.editable = v;
    saveSettings(settings);
    applyLayout();
    toast(v ? t('editOn') : t('editOff'));
  }

  function applyLayout() {
    app.dataset.mode = mode;
    app.classList.toggle('md-has-toc', !!settings.showToc);
    app.classList.toggle('md-readonly', !editable);
    content.contentEditable = editable && mode !== 'source' ? 'true' : 'false';
    textarea.readOnly = !editable;
    toolbarHost.querySelectorAll('.md-seg-btn').forEach((b) => b.classList.toggle('md-active', b.dataset.mode === mode));
    toolbarHost.querySelector('.md-edit-toggle')?.classList.toggle('md-active', editable);
  }

  // ------------------------------------------------------------------ TOC
  function buildToc() {
    const heads = Array.from(content.querySelectorAll('h1, h2, h3, h4, h5, h6'));
    const list = h('ul', {});
    const min = Math.min(...heads.map((x) => Number(x.tagName[1])), 6);
    heads.forEach((hd) => {
      const text = hd.textContent.trim();
      if (!text) return;
      const level = Number(hd.tagName[1]) - min;
      list.append(h('li', { class: `md-toc-l${level}` },
        h('a', {
          href: hd.id ? `#${hd.id}` : '#', title: text,
          onclick: (e) => {
            e.preventDefault();
            hd.scrollIntoView({ behavior: 'smooth', block: 'start' });
          },
        }, text)));
      tocTargets.set(list.lastChild, hd);
    });
    toc.replaceChildren(h('div', { class: 'md-toc-title' }, t('toc')), heads.length ? list : h('p', { class: 'md-toc-empty' }, t('tocEmpty')));
    highlightToc();
  }
  const tocTargets = new WeakMap();
  const buildTocSoon = debounce(buildToc, 500);

  function highlightToc() {
    const items = Array.from(toc.querySelectorAll('li'));
    let active = null;
    const top = previewPane.getBoundingClientRect().top + 80;
    for (const li of items) {
      const hd = tocTargets.get(li);
      if (hd && hd.getBoundingClientRect().top <= top) active = li;
    }
    items.forEach((li) => li.classList.toggle('md-active', li === active));
  }
  let tocRaf = 0;
  previewPane.addEventListener('scroll', () => {
    cancelAnimationFrame(tocRaf);
    tocRaf = requestAnimationFrame(highlightToc);
  }, { passive: true });

  // ------------------------------------------------------------------ status bar
  function updateStatus() {
    const md = domDirty ? null : source;
    const modified = (md ?? currentMarkdown()) !== savedSource;
    app.classList.toggle('md-modified', modified);
    document.title = `${modified ? '● ' : ''}${fileName}`;
    const text = content.innerText || '';
    const words = (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
    const minutes = Math.max(1, Math.round(words / 220));
    status.replaceChildren(
      h('span', {}, t('statusWords', words.toLocaleString(lang()))),
      h('span', {}, t('statusChars', (md ?? source).length.toLocaleString(lang()))),
      h('span', {}, t('statusReading', minutes)),
      h('span', { class: 'md-status-spacer' }),
      draftStatus ? h('span', { class: 'md-status-draft' }, draftStatus) : null,
      h('span', {}, modified ? t('statusModified') : t('statusSaved')),
      h('span', { class: 'md-status-kind' }, t(`kind_${host.kind}`)));
  }

  // ------------------------------------------------------------------ settings drawer
  function buildDrawer() {
    drawer.replaceChildren(
      h('div', { class: 'md-drawer-head' },
        h('h2', {}, t('settings')),
        iconButton('close', t('close'), toggleDrawer)),
      buildSettingsPanel(settings, (s) => {
        applySettings(s);
        saveSettings(s);
      }),
      h('div', { class: 'md-drawer-foot' },
        h('button', { type: 'button', class: 'md-btn-text', onclick: () => host.openOptions?.() }, t('allSettings'))));
  }

  function toggleDrawer() {
    const open = !app.classList.contains('md-drawer-open');
    if (open) buildDrawer();
    app.classList.toggle('md-drawer-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
  }

  function applySettings(next) {
    const prev = settings;
    settings = next;
    applySettingsVars(document.documentElement, settings);
    if (prev.customCss !== settings.customCss) host.setCustomCSS?.(settings.customCss || '');
    if (prev.language !== settings.language) {
      setLanguage(settings.language);
      document.documentElement.lang = lang();
      buildToolbar();
      buildToc();
      if (app.classList.contains('md-drawer-open')) buildDrawer();
    }
    if (prev.viewMode !== settings.viewMode && settings.viewMode !== mode) setMode(settings.viewMode);
    if (prev.editable !== settings.editable) editable = settings.editable;
    const rerender = prev.math !== settings.math || prev.highlight !== settings.highlight || prev.mermaid !== settings.mermaid;
    if (rerender) renderSource(currentMarkdown());
    else if (isDark(prev) !== isDark(settings) || prev.fontBody !== settings.fontBody) rerenderMermaid();
    applyLayout();
    updateStatus();
  }

  onSettingsChanged((s) => {
    if (JSON.stringify(s) !== JSON.stringify(settings)) applySettings(s);
  });

  // ------------------------------------------------------------------ block tools (code, tables, widgets)
  let toolTarget = null;
  function showBlockTools(target) {
    if (!target || mode === 'source') {
      blockTools.hidden = true;
      toolTarget = null;
      return;
    }
    if (target === toolTarget && !blockTools.hidden) return positionTools();
    toolTarget = target;
    const btns = [];
    if (target.tagName === 'PRE') {
      btns.push(h('button', { type: 'button', class: 'md-btn md-lang-btn', title: t('codeLanguage'), onclick: () => editable && editCodeLanguage(target) }, target.dataset.lang || t('plainText')));
      btns.push(iconButton('copy', t('copy'), () => copyText(target.textContent)));
    } else if (target.tagName === 'TABLE') {
      if (!editable) return showBlockTools(null);
      btns.push(iconButton('rowAdd', t('rowAdd'), () => tableOp(target, 'rowAdd')));
      btns.push(iconButton('rowDel', t('rowDel'), () => tableOp(target, 'rowDel')));
      btns.push(iconButton('colAdd', t('colAdd'), () => tableOp(target, 'colAdd')));
      btns.push(iconButton('colDel', t('colDel'), () => tableOp(target, 'colDel')));
    } else if (target.classList.contains('md-mermaid')) {
      if (editable) btns.push(iconButton('pencil', t('editDiagram'), () => insertDiagram(target)));
      btns.push(iconButton('copy', t('copySource'), () => copyText(target.dataset.source || '')));
    } else if (target.classList.contains('md-math')) {
      if (editable) btns.push(iconButton('pencil', t('editMath'), () => insertMath(target)));
      btns.push(iconButton('copy', t('copySource'), () => copyText(target.dataset.tex || '')));
    }
    blockTools.replaceChildren(...btns);
    blockTools.hidden = !btns.length;
    positionTools();
  }

  function positionTools() {
    if (!toolTarget || blockTools.hidden) return;
    const pr = previewPane.getBoundingClientRect();
    const r = toolTarget.getBoundingClientRect();
    const inline = toolTarget.tagName === 'SPAN';
    const top = (inline ? r.top - 30 : r.top + 4) - pr.top + previewPane.scrollTop;
    const right = pr.right - (inline ? r.right : r.right - 4);
    blockTools.style.top = `${Math.max(top, previewPane.scrollTop)}px`;
    blockTools.style.right = `${Math.max(right - previewPane.scrollLeft, 4)}px`;
  }

  content.addEventListener('mouseover', (e) => {
    const target = e.target.closest?.('pre, table, .md-mermaid, .md-math');
    if (target && content.contains(target)) showBlockTools(target.closest('.md-mermaid') || target);
  });
  previewPane.addEventListener('mouseleave', () => showBlockTools(null));
  previewPane.addEventListener('scroll', () => positionTools(), { passive: true });

  function copyText(text) {
    navigator.clipboard.writeText(text).then(() => toast(t('copied'), 'success'), () => toast(t('copyFailed'), 'error'));
  }

  function tableOp(table, op) {
    let cell = lastCell && table.contains(lastCell) ? lastCell : null;
    const rows = Array.from(table.rows);
    if (!cell) cell = rows[rows.length - 1]?.cells[rows[rows.length - 1].cells.length - 1];
    if (!cell) return;
    const tr = cell.parentElement;
    const col = cell.cellIndex;
    const ncols = rows[0]?.cells.length || 1;
    if (op === 'rowAdd') {
      const nr = document.createElement('tr');
      for (let i = 0; i < ncols; i++) nr.append(h('td', {}, h('br')));
      if (tr.parentElement.tagName === 'THEAD') {
        let body = table.tBodies[0];
        if (!body) {
          body = document.createElement('tbody');
          table.append(body);
        }
        body.prepend(nr);
      } else tr.after(nr);
      placeCaret(nr.cells[Math.min(col, nr.cells.length - 1)]);
    } else if (op === 'rowDel') {
      if (tr.parentElement.tagName === 'THEAD' || rows.length <= 2) return toast(t('cannotDelete'));
      const next = tr.nextElementSibling || tr.previousElementSibling;
      tr.remove();
      if (next) placeCaret(next.cells[Math.min(col, next.cells.length - 1)]);
    } else if (op === 'colAdd') {
      rows.forEach((row) => {
        const ref = row.cells[col];
        const isHead = row.parentElement.tagName === 'THEAD' || ref?.tagName === 'TH';
        const c = h(isHead ? 'th' : 'td', {}, h('br'));
        if (ref) ref.after(c);
        else row.append(c);
      });
    } else if (op === 'colDel') {
      if (ncols <= 1) return toast(t('cannotDelete'));
      rows.forEach((row) => row.cells[col]?.remove());
    }
    lastCell = null;
    positionTools();
  }

  function placeCaret(el, atEnd = false) {
    if (!el) return;
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(!atEnd);
    const sel = document.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
  }

  document.addEventListener('selectionchange', () => {
    const r = selectionInContent();
    if (!r) return;
    const c = closestInContent(r.startContainer, 'td, th');
    if (c) lastCell = c;
  });

  // re-highlight code blocks when the caret leaves them
  let lastPre = null;
  document.addEventListener('selectionchange', () => {
    const r = selectionInContent();
    const pre = r ? closestInContent(r.startContainer, 'pre') : null;
    if (lastPre && pre !== lastPre && lastPre.isConnected && settings.highlight) {
      const p = lastPre;
      // keep the block's dirty state: re-highlighting does not change its text
      quietly(() => highlightCode(p));
    }
    lastPre = pre;
  });

  // ------------------------------------------------------------------ content events
  content.addEventListener('click', (e) => {
    const box = e.target.closest?.('input[type=checkbox]');
    if (box && content.contains(box)) {
      e.preventDefault();
      if (!editable) return;
      const next = !box.hasAttribute('checked');
      setTimeout(() => {
        box.checked = next;
        box.toggleAttribute('checked', next);
      }, 0);
      return;
    }
    const a = e.target.closest?.('a[href]');
    if (a && content.contains(a)) {
      const href = a.getAttribute('href');
      const follow = !editable || mode === 'source' || e.ctrlKey || e.metaKey;
      if (!follow) return;
      e.preventDefault();
      if (href.startsWith('#')) {
        const id = decodeURIComponent(href.slice(1));
        const target = document.getElementById(id) || content.querySelector(`[id="${CSS.escape(id)}"]`) ||
          Array.from(content.querySelectorAll('h1,h2,h3,h4,h5,h6')).find((x) => x.id === id.toLowerCase());
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (e.shiftKey || (e.button === 1)) {
        window.open(a.href, '_blank', 'noopener');
      } else {
        window.location.href = a.href;
      }
    }
  });
  content.addEventListener('dblclick', (e) => {
    if (!editable) return;
    const w = e.target.closest?.('.md-mermaid, .md-math');
    if (w && content.contains(w)) {
      e.preventDefault();
      if (w.classList.contains('md-mermaid')) insertDiagram(w);
      else insertMath(w);
    }
  });
  content.addEventListener('paste', (e) => {
    if (!editable) return;
    const cd = e.clipboardData;
    if (!cd) return;
    const r = selectionInContent();
    const html = cd.getData('text/html');
    const text = cd.getData('text/plain');
    if (r && closestInContent(r.startContainer, 'pre')) {
      e.preventDefault();
      document.execCommand('insertText', false, text);
      return;
    }
    e.preventDefault();
    if (html) {
      const clean = sanitize(html).replace(/\sstyle="[^"]*"/g, '');
      document.execCommand('insertHTML', false, clean);
    } else if (text) {
      const frag = renderFragment(text, { math: settings.math, alertTitle: (k) => t(`alert_${k.toLowerCase()}`) });
      document.execCommand('insertHTML', false, frag.html);
    }
    quietly(postProcess);
  });

  content.addEventListener('keydown', (e) => {
    if (!editable) return;
    const r = selectionInContent();
    if (!r) return;
    if (e.key === 'Tab') {
      const pre = closestInContent(r.startContainer, 'pre');
      if (pre) {
        e.preventDefault();
        document.execCommand('insertText', false, '  ');
        return;
      }
      if (closestInContent(r.startContainer, 'li')) {
        e.preventDefault();
        document.execCommand(e.shiftKey ? 'outdent' : 'indent');
        return;
      }
      if (closestInContent(r.startContainer, 'td, th')) {
        e.preventDefault();
        const cell = closestInContent(r.startContainer, 'td, th');
        const cells = Array.from(cell.closest('table').querySelectorAll('th, td'));
        const next = cells[cells.indexOf(cell) + (e.shiftKey ? -1 : 1)];
        if (next) placeCaret(next, true);
        return;
      }
    }
    if (e.key === ' ' && !e.ctrlKey && !e.metaKey && r.collapsed) markdownShortcut(e, r);
    if (e.key === 'Enter' && !e.shiftKey && r.collapsed) enterShortcut(e, r);
  });

  function textBefore(block, r) {
    const pre = document.createRange();
    pre.selectNodeContents(block);
    pre.setEnd(r.startContainer, r.startOffset);
    return pre.toString();
  }

  function clearBlock(block) {
    block.replaceChildren(h('br'));
    placeCaret(block);
  }

  function markdownShortcut(e, r) {
    const block = closestInContent(r.startContainer, 'p, li, h1, h2, h3, h4, h5, h6, div.md-block');
    if (!block || closestInContent(r.startContainer, 'pre, code')) return;
    const before = textBefore(block, r);
    const after = block.textContent.slice(before.length);
    if (block.tagName === 'LI') {
      if (/^\[( |x|X)?\]$/.test(before)) {
        e.preventDefault();
        const checked = /x/i.test(before);
        const range = document.createRange();
        range.selectNodeContents(block);
        range.setEnd(r.startContainer, r.startOffset);
        range.deleteContents();
        const box = h('input', { type: 'checkbox', class: 'md-task' });
        if (checked) box.setAttribute('checked', '');
        block.prepend(box, ' ');
        block.classList.add('task-list-item');
        placeCaret(block, true);
      }
      return;
    }
    if (block.tagName !== 'P' && !block.classList.contains('md-block')) return;
    let m;
    const cmd = (fn) => {
      e.preventDefault();
      clearBlock(block);
      if (after) block.replaceChildren(document.createTextNode(after));
      placeCaret(block);
      fn();
    };
    if ((m = /^(#{1,6})$/.exec(before))) cmd(() => setHeading(`h${m[1].length}`));
    else if (/^[-*+]$/.test(before)) cmd(() => exec('insertUnorderedList'));
    else if (/^1[.)]$/.test(before)) cmd(() => exec('insertOrderedList'));
    else if (/^>$/.test(before)) cmd(() => exec('formatBlock', '<blockquote>'));
    else if (/^[-*+] \[( |x|X)?\]$/.test(before)) cmd(() => { exec('insertUnorderedList'); toggleTask(); });
  }

  function enterShortcut(e, r) {
    const block = closestInContent(r.startContainer, 'p');
    if (!block) return;
    const text = block.textContent;
    let m;
    if ((m = /^(```|~~~)\s*([\w+#.-]*)\s*$/.exec(text))) {
      e.preventDefault();
      const l = m[2].toLowerCase();
      const pre = h('pre', { dataset: { lang: l } }, h('code', { class: l ? `language-${l}` : null }, h('br')));
      block.replaceWith(pre);
      placeCaret(pre.firstChild);
    } else if (/^(-{3,}|\*{3,}|_{3,})$/.test(text.trim())) {
      e.preventDefault();
      const p = h('p', {}, h('br'));
      block.replaceWith(h('hr'), p);
      placeCaret(p);
    } else if (/^\$\$$/.test(text.trim()) && settings.math) {
      e.preventDefault();
      clearBlock(block);
      insertMath();
    }
  }

  // ------------------------------------------------------------------ keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) {
      if (e.key === 'Escape' && app.classList.contains('md-drawer-open')) toggleDrawer();
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 's') {
      e.preventDefault();
      if (e.shiftKey || host.kind === 'web') downloadFile();
      else saveToFile();
    } else if (k === 'k' && mode !== 'source' && editable && selectionInContent()) {
      e.preventDefault();
      editLink();
    } else if (k === 'o' && host.kind === 'editor') {
      e.preventDefault();
      openFile();
    }
  });

  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      document.execCommand('insertText', false, '  ');
    }
  });

  // split view scroll sync
  let syncing = false;
  const syncScroll = (from, to) => () => {
    if (mode !== 'split' || syncing) return;
    syncing = true;
    const ratio = from.scrollTop / Math.max(1, from.scrollHeight - from.clientHeight);
    to.scrollTop = ratio * (to.scrollHeight - to.clientHeight);
    requestAnimationFrame(() => { syncing = false; });
  };
  textarea.addEventListener('scroll', syncScroll(textarea, previewPane), { passive: true });
  previewPane.addEventListener('scroll', syncScroll(previewPane, textarea), { passive: true });

  window.addEventListener('beforeunload', (e) => {
    currentMarkdown();
    if (source !== savedSource && !settings.autoSaveDraft) {
      e.preventDefault();
      e.returnValue = '';
    } else if (source !== savedSource) {
      scheduleDraft.flush();
    }
  });

  // ------------------------------------------------------------------ start
  buildToolbar();
  applyLayout();
  const initial = await checkDraft();
  renderSource(initial, { keepScroll: false });
  textarea.value = initial;
  observe();
  if (location.hash) {
    const id = decodeURIComponent(location.hash.slice(1));
    document.getElementById(id)?.scrollIntoView();
  }

  return {
    getMarkdown: currentMarkdown,
    load: loadNew,
    confirm: confirmDialog,
  };
}

export { icon };
