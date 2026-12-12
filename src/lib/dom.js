import { icon } from './icons.js';
import { t } from './i18n.js';

/** Tiny hyperscript helper. */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function iconButton(name, title, onclick, extra = {}) {
  return h('button', { type: 'button', class: `md-btn ${extra.class || ''}`, title, 'aria-label': title, html: icon(name) + (extra.label ? `<span>${extra.label}</span>` : ''), onclick, ...extra.attrs });
}

let toastHost;
export function toast(message, kind = 'info', ms = 2600) {
  if (!toastHost || !toastHost.isConnected) {
    toastHost = h('div', { class: 'md-toasts md-ui' });
    document.body.append(toastHost);
  }
  const el = h('div', { class: `md-toast md-toast-${kind}`, role: 'status' }, message);
  toastHost.append(el);
  setTimeout(() => {
    el.classList.add('md-toast-out');
    setTimeout(() => el.remove(), 300);
  }, ms);
}

/**
 * Modal dialog. fields: [{ name, label, type: 'text'|'textarea'|'select'|'number', value, options, placeholder }]
 * Resolves to an object with the values, or null when cancelled.
 */
export function dialog({ title, fields = [], okLabel, message, preview, wide = false }) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    const sel = window.getSelection();
    const savedRange = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    const inputs = {};
    const previewBox = preview ? h('div', { class: 'md-dialog-preview' }) : null;
    const update = () => {
      if (preview) preview(values(), previewBox);
    };
    const values = () => Object.fromEntries(Object.entries(inputs).map(([k, el]) => [k, el.value]));
    const body = h('div', { class: 'md-dialog-body' },
      message ? h('p', { class: 'md-dialog-message' }, message) : null,
      fields.map((f) => {
        let input;
        if (f.type === 'textarea') {
          input = h('textarea', { rows: f.rows || 8, spellcheck: 'false', placeholder: f.placeholder || '' });
          input.value = f.value ?? '';
        } else if (f.type === 'select') {
          input = h('select', {}, f.options.map((o) => h('option', { value: o.value }, o.label)));
          input.value = f.value ?? f.options[0]?.value;
        } else {
          input = h('input', { type: f.type || 'text', placeholder: f.placeholder || '', list: f.list || null });
          input.value = f.value ?? '';
        }
        input.addEventListener('input', update);
        inputs[f.name] = input;
        return h('label', { class: 'md-field' }, h('span', {}, f.label), input);
      }),
      previewBox,
    );
    const close = (result) => {
      overlay.remove();
      document.removeEventListener('keydown', onKey, true);
      if (savedRange) {
        const s = window.getSelection();
        s.removeAllRanges();
        s.addRange(savedRange);
      }
      prevFocus?.focus?.({ preventScroll: true });
      resolve(result);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(null);
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT')) {
        e.preventDefault();
        close(values());
      }
    };
    const box = h('div', { class: `md-dialog${wide ? ' md-dialog-wide' : ''}`, role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'md-dialog-head' }, h('h2', {}, title),
        iconButton('close', t('cancel'), () => close(null))),
      body,
      h('div', { class: 'md-dialog-foot' },
        h('button', { type: 'button', class: 'md-btn-text', onclick: () => close(null) }, t('cancel')),
        h('button', { type: 'button', class: 'md-btn-primary', onclick: () => close(values()) }, okLabel || t('ok'))));
    const overlay = h('div', { class: 'md-overlay md-ui', onmousedown: (e) => { if (e.target === overlay) close(null); } }, box);
    document.body.append(overlay);
    document.addEventListener('keydown', onKey, true);
    update();
    const first = Object.values(inputs)[0];
    first?.focus();
    first?.select?.();
  });
}

export function confirmDialog(title, message, okLabel) {
  return dialog({ title, message, okLabel }).then((r) => r !== null);
}

export function debounce(fn, ms) {
  let timer;
  const d = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  d.flush = (...args) => {
    clearTimeout(timer);
    fn(...args);
  };
  d.cancel = () => clearTimeout(timer);
  return d;
}

export function basename(url) {
  try {
    const u = new URL(url);
    const name = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    return name || 'document.md';
  } catch {
    return 'document.md';
  }
}
