import { api, isFirefox } from '../lib/api.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { t, setLanguage } from '../lib/i18n.js';
import { loadSettings, saveSettings, applySettingsVars } from '../lib/settings.js';
import { THEME_IDS } from '../lib/themes.js';

async function main() {
  const settings = await loadSettings();
  setLanguage(settings.language);
  applySettingsVars(document.documentElement, settings);

  const item = (ic, label, onclick) => h('button', { type: 'button', class: 'md-popup-item', onclick }, h('span', { class: 'md-popup-icon', html: icon(ic) }), label);

  const theme = h('select', {
    onchange: async () => {
      settings.theme = theme.value;
      await saveSettings(settings);
      applySettingsVars(document.documentElement, settings);
    },
  }, THEME_IDS.map((id) => h('option', { value: id }, t(`theme_${id.replace(/-/g, '_')}`))));
  theme.value = settings.theme;

  let warning = null;
  if (!isFirefox) {
    const allowed = await new Promise((r) => {
      try {
        api.extension.isAllowedFileSchemeAccess((v) => r(!!v));
      } catch {
        r(true);
      }
    });
    if (!allowed) {
      warning = h('div', { class: 'md-popup-warn' }, t('opt_fileMissing'), h('button', {
        type: 'button', class: 'md-btn-text',
        onclick: () => api.tabs.create({ url: `chrome://extensions/?id=${api.runtime.id}` }),
      }, t('opt_openExtPage')));
    }
  } else {
    const granted = await api.permissions.contains({ origins: ['<all_urls>'] }).catch(() => true);
    if (!granted) {
      warning = h('div', { class: 'md-popup-warn' }, t('opt_permMissing'), h('button', {
        type: 'button', class: 'md-btn-text',
        onclick: async () => {
          if (await api.permissions.request({ origins: ['<all_urls>'] })) warning.remove();
        },
      }, t('opt_grant')));
    }
  }

  document.body.replaceChildren(
    h('div', { class: 'md-popup-head' }, h('img', { src: '../icons/icon-32.png', width: 20, height: 20, alt: '' }), h('strong', {}, t('extName'))),
    warning,
    item('newDoc', t('newDocument'), () => {
      api.tabs.create({ url: api.runtime.getURL('pages/editor.html') });
      window.close();
    }),
    item('gear', t('settings'), () => {
      api.runtime.openOptionsPage();
      window.close();
    }),
    h('label', { class: 'md-popup-row' }, h('span', {}, t('set_theme')), theme),
  );
}

main();
