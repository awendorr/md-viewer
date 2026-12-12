// Background script (Firefox: event page, Chromium: service worker).
import { api } from './lib/api.js';

const customCssByTab = new Map();

function target(sender) {
  const t = { tabId: sender.tab.id };
  if (typeof sender.frameId === 'number') t.frameIds = [sender.frameId];
  return t;
}

async function download({ content, fileName, saveAs }) {
  const name = (fileName || 'document.md').replace(/[\\/:*?"<>|]+/g, '_');
  let url;
  let revoke = null;
  if (typeof URL.createObjectURL === 'function') {
    url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }));
    revoke = () => URL.revokeObjectURL(url);
  } else {
    // Service workers have no createObjectURL: use a data URL (Chromium supports it in downloads).
    const bytes = new TextEncoder().encode(content);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    url = `data:text/markdown;charset=utf-8;base64,${btoa(bin)}`;
  }
  try {
    const id = await api.downloads.download({ url, filename: name, saveAs: !!saveAs, conflictAction: 'uniquify' });
    return id;
  } finally {
    if (revoke) setTimeout(revoke, 60_000);
  }
}

const handlers = {
  async insertBaseCSS(_msg, sender) {
    await api.scripting.insertCSS({ target: target(sender), files: ['viewer.css'] });
  },
  async setCustomCSS({ css }, sender) {
    const key = `${sender.tab.id}:${sender.frameId || 0}`;
    const old = customCssByTab.get(key);
    if (old) await api.scripting.removeCSS({ target: target(sender), css: old }).catch(() => {});
    if (css && css.trim()) {
      await api.scripting.insertCSS({ target: target(sender), css });
      customCssByTab.set(key, css);
    } else customCssByTab.delete(key);
  },
  download: (msg) => download(msg),
  async openOptions() {
    await api.runtime.openOptionsPage();
  },
};

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const fn = handlers[msg?.type];
  if (!fn) return false;
  Promise.resolve()
    .then(() => fn(msg, sender))
    .then((result) => sendResponse({ ok: true, result }), (e) => sendResponse({ ok: false, error: String(e?.message || e) }));
  return true;
});

api.tabs?.onRemoved?.addListener((tabId) => {
  for (const k of customCssByTab.keys()) if (k.startsWith(`${tabId}:`)) customCssByTab.delete(k);
});

api.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') api.runtime.openOptionsPage();
});
