import en from '../../_locales/en/messages.json';
import tr from '../../_locales/tr/messages.json';
import { api } from './api.js';

const LANGS = { en, tr };
let current = en;
let currentCode = 'en';

export function resolveLanguage(pref) {
  if (pref && pref !== 'auto' && LANGS[pref]) return pref;
  const ui = (api?.i18n?.getUILanguage?.() || navigator.language || 'en').toLowerCase();
  return ui.startsWith('tr') ? 'tr' : 'en';
}

export function setLanguage(pref) {
  currentCode = resolveLanguage(pref);
  current = LANGS[currentCode];
  return currentCode;
}

export function lang() {
  return currentCode;
}

export function t(key, ...subs) {
  const entry = current[key] || en[key];
  if (!entry) return key;
  return entry.message.replace(/\$(\d)/g, (_, i) => (subs[i - 1] ?? ''));
}

/** Replace text of all [data-i18n] / [data-i18n-title] / [data-i18n-placeholder] in a tree. */
export function localize(root) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}
