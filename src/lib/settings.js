import { api } from './api.js';
import { THEMES, VARS, cssVarName } from './themes.js';

export const GITHUB_SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji"';
export const GITHUB_MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

export const FONT_SUGGESTIONS = {
  sans: [
    GITHUB_SANS,
    'system-ui, sans-serif',
    '"Inter", system-ui, sans-serif',
    '"Noto Sans", sans-serif',
    '"Segoe UI", sans-serif',
    '"Helvetica Neue", Helvetica, Arial, sans-serif',
    '"Ubuntu", sans-serif',
    '"Roboto", sans-serif',
    '"Open Sans", sans-serif',
    'Georgia, "Times New Roman", serif',
    '"Iowan Old Style", "Palatino Linotype", Palatino, serif',
    '"Charter", "Bitstream Charter", serif',
    '"Merriweather", Georgia, serif',
  ],
  mono: [
    GITHUB_MONO,
    '"JetBrains Mono", monospace',
    '"Fira Code", monospace',
    '"Cascadia Code", monospace',
    '"Source Code Pro", monospace',
    '"IBM Plex Mono", monospace',
    '"DejaVu Sans Mono", monospace',
    'Consolas, monospace',
    'monospace',
  ],
};

export const DEFAULTS = {
  version: 1,
  language: 'auto',
  theme: 'github-dark',
  overrides: {}, // { [themeId]: { [varKey]: color } }
  fontBody: GITHUB_SANS,
  fontHeading: '',
  fontMono: GITHUB_MONO,
  fontSize: 16,
  lineHeight: 1.5,
  codeFontSize: 85, // percent of body size
  contentWidth: 980, // px, 0 = full width
  viewMode: 'wysiwyg', // wysiwyg | split | source
  editable: true,
  showToc: true,
  autoSaveDraft: true,
  autoRestoreDraft: true,
  renderFile: true,
  renderWeb: true,
  highlight: true,
  math: true,
  mermaid: true,
  customCss: '',
};

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

export function normalize(raw) {
  const s = { ...clone(DEFAULTS), ...(raw || {}) };
  if (!THEMES[s.theme]) s.theme = DEFAULTS.theme;
  if (!['wysiwyg', 'split', 'source'].includes(s.viewMode)) s.viewMode = 'wysiwyg';
  if (typeof s.overrides !== 'object' || !s.overrides) s.overrides = {};
  return s;
}

export async function loadSettings() {
  const { settings } = await api.storage.local.get('settings');
  return normalize(settings);
}

export async function saveSettings(s) {
  await api.storage.local.set({ settings: normalize(s) });
}

export function onSettingsChanged(cb) {
  const listener = (changes, area) => {
    if (area === 'local' && changes.settings) cb(normalize(changes.settings.newValue));
  };
  api.storage.onChanged.addListener(listener);
  return () => api.storage.onChanged.removeListener(listener);
}

export function themeColors(s) {
  const base = THEMES[s.theme] || THEMES[DEFAULTS.theme];
  const over = s.overrides?.[s.theme] || {};
  const out = {};
  for (const k of VARS) out[k] = over[k] || base[k];
  return out;
}

export function isDark(s) {
  return !!(THEMES[s.theme] || THEMES[DEFAULTS.theme]).dark;
}

/** Apply all CSS variables for the given settings on an element (CSSOM, so it is CSP-safe). */
export function applySettingsVars(el, s) {
  const colors = themeColors(s);
  for (const [k, v] of Object.entries(colors)) el.style.setProperty(cssVarName(k), v);
  el.style.setProperty('--md-font-body', s.fontBody || GITHUB_SANS);
  el.style.setProperty('--md-font-heading', s.fontHeading || s.fontBody || GITHUB_SANS);
  el.style.setProperty('--md-font-mono', s.fontMono || GITHUB_MONO);
  el.style.setProperty('--md-font-size', `${Number(s.fontSize) || 16}px`);
  el.style.setProperty('--md-line-height', String(Number(s.lineHeight) || 1.5));
  el.style.setProperty('--md-code-font-size', `${Number(s.codeFontSize) || 85}%`);
  el.style.setProperty('--md-content-width', Number(s.contentWidth) > 0 ? `${Number(s.contentWidth)}px` : 'none');
  el.style.colorScheme = isDark(s) ? 'dark' : 'light';
  el.dataset.mdTheme = s.theme;
}
