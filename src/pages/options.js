import { api, isFirefox } from '../lib/api.js';
import { h, toast, confirmDialog } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { t, setLanguage, lang } from '../lib/i18n.js';
import { loadSettings, saveSettings, onSettingsChanged, applySettingsVars, normalize, DEFAULTS } from '../lib/settings.js';
import { buildSettingsPanel } from '../lib/settings-panel.js';
import { listDrafts, deleteDraft } from '../lib/drafts.js';

let settings;

async function fileAccessStatus() {
  if (isFirefox) {
    const granted = await api.permissions.contains({ origins: ['<all_urls>'] }).catch(() => false);
    return { granted, firefox: true };
  }
  const granted = await new Promise((r) => {
    try {
      api.extension.isAllowedFileSchemeAccess((v) => r(!!v));
    } catch {
      r(false);
    }
  });
  return { granted, firefox: false };
}

function setupSection(status) {
  const items = [];
  if (status.firefox) {
    items.push(h('li', { class: status.granted ? 'md-ok' : 'md-warn' },
      status.granted ? t('opt_permGranted') : t('opt_permMissing'),
      status.granted ? null : h('button', {
        type: 'button', class: 'md-btn-primary',
        onclick: async () => {
          const ok = await api.permissions.request({ origins: ['<all_urls>'] });
          if (ok) render();
        },
      }, t('opt_grant'))));
    items.push(h('li', {}, t('opt_ffFileHelp')));
    items.push(h('li', {}, t('opt_ffSaveHelp')));
  } else {
    items.push(h('li', { class: status.granted ? 'md-ok' : 'md-warn' },
      status.granted ? t('opt_fileGranted') : t('opt_fileMissing'),
      status.granted ? null : h('button', {
        type: 'button', class: 'md-btn-primary',
        onclick: () => api.tabs.create({ url: `chrome://extensions/?id=${api.runtime.id}` }),
      }, t('opt_openExtPage'))));
    items.push(h('li', {}, t('opt_chromeSaveHelp')));
  }
  items.push(h('li', {}, t('opt_webHelp')));
  return h('section', { class: 'md-card' }, h('h2', {}, t('opt_setup')), h('ul', { class: 'md-setup' }, items));
}

async function draftsSection() {
  const drafts = await listDrafts();
  const list = h('ul', { class: 'md-drafts' });
  for (const d of drafts) {
    const label = d.key === 'editor:scratch' ? t('opt_scratch') : d.key;
    const li = h('li', {},
      h('div', { class: 'md-draft-info' },
        d.url ? h('a', { href: d.url, target: '_blank', rel: 'noopener' }, label) : h('span', {}, label),
        h('small', {}, `${new Date(d.updated).toLocaleString(lang())} · ${t('statusChars', (d.text || '').length)}`)),
      h('button', {
        type: 'button', class: 'md-btn-text',
        onclick: async () => {
          await deleteDraft(d.key);
          li.remove();
        },
      }, t('delete')));
    list.append(li);
  }
  return h('section', { class: 'md-card' },
    h('h2', {}, t('opt_drafts')),
    h('p', { class: 'md-set-hint' }, t('opt_draftsHint')),
    drafts.length ? list : h('p', {}, t('opt_noDrafts')),
    drafts.length ? h('button', {
      type: 'button', class: 'md-btn-text',
      onclick: async () => {
        if (!(await confirmDialog(t('opt_deleteAll'), t('opt_deleteAllConfirm'), t('delete')))) return;
        await Promise.all(drafts.map((d) => deleteDraft(d.key)));
        render();
      },
    }, t('opt_deleteAll')) : null);
}

function backupSection() {
  const exportBtn = h('button', {
    type: 'button', class: 'md-btn-text',
    onclick: () => {
      const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: 'md-viewer-settings.json' });
      document.body.append(a);
      a.click();
      a.remove();
    },
  }, t('opt_export'));
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  file.addEventListener('change', async () => {
    try {
      const data = JSON.parse(await file.files[0].text());
      await saveSettings(normalize(data));
      toast(t('opt_imported'), 'success');
      render();
    } catch (e) {
      toast(`${t('opt_importFailed')}: ${e.message}`, 'error');
    }
  });
  const importBtn = h('button', { type: 'button', class: 'md-btn-text', onclick: () => file.click() }, t('opt_import'));
  const resetBtn = h('button', {
    type: 'button', class: 'md-btn-text md-danger',
    onclick: async () => {
      if (!(await confirmDialog(t('opt_reset'), t('opt_resetConfirm'), t('reset')))) return;
      await saveSettings({ ...DEFAULTS });
      render();
    },
  }, t('opt_reset'));
  return h('section', { class: 'md-card' }, h('h2', {}, t('opt_backup')), h('div', { class: 'md-actions' }, exportBtn, importBtn, resetBtn, file));
}

async function render() {
  settings = await loadSettings();
  setLanguage(settings.language);
  document.documentElement.lang = lang();
  applySettingsVars(document.documentElement, settings);
  document.title = t('opt_title');
  const status = await fileAccessStatus();
  const manifest = api.runtime.getManifest();
  const page = h('main', { class: 'md-options-page' },
    h('header', { class: 'md-options-head' },
      h('img', { src: '../icons/icon-128.png', width: 48, height: 48, alt: '' }),
      h('div', {}, h('h1', {}, t('extName')), h('p', {}, t('extDescription'))),
      h('div', { class: 'md-actions' },
        h('a', { class: 'md-btn-primary', href: api.runtime.getURL('pages/editor.html'), target: '_blank', html: `${icon('newDoc')} ${t('newDocument')}` }))),
    setupSection(status),
    h('section', { class: 'md-card' }, h('h2', {}, t('settings')),
      buildSettingsPanel(settings, async (s) => {
        const langChanged = s.language !== settings.language;
        settings = s;
        applySettingsVars(document.documentElement, s);
        await saveSettings(s);
        if (langChanged) render();
      }, { full: true })),
    await draftsSection(),
    backupSection(),
    h('footer', { class: 'md-options-foot' }, `${t('extName')} ${manifest.version}`));
  document.body.replaceChildren(page);
}

onSettingsChanged((s) => {
  if (JSON.stringify(s) !== JSON.stringify(settings)) {
    settings = s;
    applySettingsVars(document.documentElement, s);
  }
});

render();
