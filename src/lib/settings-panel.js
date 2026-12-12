// Settings form, shared by the in-page drawer and the options page.
import { h } from './dom.js';
import { t } from './i18n.js';
import { THEME_IDS, THEMES, VAR_GROUPS } from './themes.js';
import { DEFAULTS, FONT_SUGGESTIONS, themeColors } from './settings.js';

function row(label, control, hint) {
  return h('label', { class: 'md-set-row' },
    h('span', { class: 'md-set-label' }, label, hint ? h('small', {}, hint) : null),
    control);
}

function toHex6(color) {
  const m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(color || '');
  if (m) return `#${m[1]}`;
  const s = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color || '');
  if (s) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  return '#000000';
}

/**
 * @param {object} settings current settings (mutated copy kept inside)
 * @param {(s:object)=>void} onChange called with the full new settings object
 * @param {{full?: boolean}} opts full = options page layout (all sections open)
 */
export function buildSettingsPanel(settings, onChange, opts = {}) {
  let s = JSON.parse(JSON.stringify(settings));
  const root = h('div', { class: 'md-settings' });

  const commit = (patch) => {
    s = { ...s, ...patch };
    onChange(JSON.parse(JSON.stringify(s)));
  };

  const fontLists = h('div', { hidden: true },
    h('datalist', { id: 'md-font-sans' }, FONT_SUGGESTIONS.sans.map((f) => h('option', { value: f }))),
    h('datalist', { id: 'md-font-mono' }, FONT_SUGGESTIONS.mono.map((f) => h('option', { value: f }))));

  const select = (key, options, cast = (v) => v) => {
    const el = h('select', { onchange: () => commit({ [key]: cast(el.value) }) },
      options.map(([v, label]) => h('option', { value: v }, label)));
    el.value = String(s[key]);
    return el;
  };
  const checkbox = (key) => {
    const el = h('input', { type: 'checkbox', class: 'md-switch', onchange: () => commit({ [key]: el.checked }) });
    el.checked = !!s[key];
    return el;
  };
  const number = (key, min, max, step) => {
    const out = h('output', {}, String(s[key]));
    const el = h('input', {
      type: 'range', min, max, step,
      oninput: () => {
        out.textContent = el.value;
        commit({ [key]: Number(el.value) });
      },
    });
    el.value = String(s[key]);
    return h('span', { class: 'md-range' }, el, out);
  };
  const text = (key, list, placeholder) => {
    const el = h('input', { type: 'text', list, placeholder: placeholder || '', onchange: () => commit({ [key]: el.value.trim() }) });
    el.value = s[key] || '';
    return el;
  };

  const section = (title, open, ...children) => h('details', { class: 'md-set-section', open: open || opts.full },
    h('summary', {}, title), h('div', { class: 'md-set-body' }, ...children));

  // ---- appearance
  const themeSelect = select('theme', THEME_IDS.map((id) => [id, t(`theme_${id.replace(/-/g, '_')}`)]));
  themeSelect.addEventListener('change', () => renderColors());
  root.append(fontLists, section(t('set_appearance'), true,
    row(t('set_theme'), themeSelect),
    row(t('set_language'), select('language', [['auto', t('lang_auto')], ['tr', 'Türkçe'], ['en', 'English']])),
    row(t('set_fontSize'), number('fontSize', 11, 28, 1)),
    row(t('set_lineHeight'), number('lineHeight', 1.1, 2.4, 0.05)),
    row(t('set_codeFontSize'), number('codeFontSize', 60, 130, 1)),
    row(t('set_contentWidth'), number('contentWidth', 0, 1800, 20), t('set_contentWidthHint'))));

  // ---- fonts
  root.append(section(t('set_fonts'), opts.full,
    row(t('set_fontBody'), text('fontBody', 'md-font-sans')),
    row(t('set_fontHeading'), text('fontHeading', 'md-font-sans', t('set_sameAsBody'))),
    row(t('set_fontMono'), text('fontMono', 'md-font-mono')),
    h('button', {
      type: 'button', class: 'md-btn-text',
      onclick: () => {
        commit({ fontBody: DEFAULTS.fontBody, fontHeading: '', fontMono: DEFAULTS.fontMono });
        rebuild();
      },
    }, t('set_resetFonts'))));

  // ---- colors
  const colorsBody = h('div', { class: 'md-colors' });
  const renderColors = () => {
    colorsBody.replaceChildren();
    const colors = themeColors(s);
    const base = THEMES[s.theme];
    const over = s.overrides?.[s.theme] || {};
    for (const group of VAR_GROUPS) {
      const grid = h('div', { class: 'md-color-grid' });
      for (const key of group.vars) {
        const picker = h('input', { type: 'color' });
        picker.value = toHex6(colors[key]);
        const txt = h('input', { type: 'text', class: 'md-color-text', spellcheck: 'false' });
        txt.value = colors[key];
        const reset = h('button', {
          type: 'button', class: 'md-btn md-color-reset', title: t('reset'), hidden: !over[key],
          html: '↺',
          onclick: () => setColor(key, null),
        });
        const setColor = (k, v) => {
          const overrides = { ...(s.overrides || {}) };
          const cur = { ...(overrides[s.theme] || {}) };
          if (v && v !== base[k]) cur[k] = v;
          else delete cur[k];
          overrides[s.theme] = cur;
          commit({ overrides });
          const now = themeColors(s)[k];
          txt.value = now;
          picker.value = toHex6(now);
          reset.hidden = !cur[k];
        };
        picker.addEventListener('input', () => {
          // keep the alpha channel of the previous value, if any
          const alpha = /^#[0-9a-f]{6}([0-9a-f]{2})$/i.exec(txt.value)?.[1] || '';
          setColor(key, picker.value + alpha);
        });
        txt.addEventListener('change', () => setColor(key, txt.value.trim()));
        grid.append(h('div', { class: 'md-color-item' },
          h('span', { class: 'md-color-name' }, t(`var_${key}`)),
          h('span', { class: 'md-color-ctrl' }, picker, txt, reset)));
      }
      colorsBody.append(h('h4', {}, t(`group_${group.id}`)), grid);
    }
    colorsBody.append(h('button', {
      type: 'button', class: 'md-btn-text',
      onclick: () => {
        const overrides = { ...(s.overrides || {}) };
        delete overrides[s.theme];
        commit({ overrides });
        renderColors();
      },
    }, t('set_resetColors')));
  };
  renderColors();
  root.append(section(t('set_colors'), opts.full, h('p', { class: 'md-set-hint' }, t('set_colorsHint')), colorsBody));

  // ---- editor
  root.append(section(t('set_editor'), opts.full,
    row(t('set_viewMode'), select('viewMode', [['wysiwyg', t('mode_wysiwyg')], ['split', t('mode_split')], ['source', t('mode_source')]])),
    row(t('set_editable'), checkbox('editable')),
    row(t('set_showToc'), checkbox('showToc')),
    row(t('set_autoSaveDraft'), checkbox('autoSaveDraft'), t('set_autoSaveDraftHint')),
    row(t('set_autoRestoreDraft'), checkbox('autoRestoreDraft'))));

  // ---- features
  root.append(section(t('set_features'), opts.full,
    row(t('set_renderFile'), checkbox('renderFile')),
    row(t('set_renderWeb'), checkbox('renderWeb')),
    row(t('set_highlight'), checkbox('highlight')),
    row(t('set_math'), checkbox('math')),
    row(t('set_mermaid'), checkbox('mermaid'))));

  // ---- custom css
  const css = h('textarea', { rows: 8, spellcheck: 'false', class: 'md-code-input', placeholder: '.markdown-body h1 { letter-spacing: -0.02em; }' });
  css.value = s.customCss || '';
  css.addEventListener('change', () => commit({ customCss: css.value }));
  root.append(section(t('set_customCss'), opts.full, h('p', { class: 'md-set-hint' }, t('set_customCssHint')), css));

  function rebuild() {
    const fresh = buildSettingsPanel(s, onChange, opts);
    root.replaceWith(fresh);
  }

  return root;
}
