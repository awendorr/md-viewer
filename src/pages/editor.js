import { api } from '../lib/api.js';
import { createApp } from '../lib/app.js';

async function download(content, fileName, saveAs) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }));
  try {
    return await api.downloads.download({ url, filename: fileName || 'document.md', saveAs: !!saveAs, conflictAction: 'uniquify' });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

createApp({
  kind: 'editor',
  url: '',
  docKey: 'editor:scratch',
  fileName: 'untitled.md',
  download,
  loadMermaid: async () => (await import(api.runtime.getURL('vendor/mermaid/mermaid.esm.min.mjs'))).default,
  setCustomCSS: async (css) => {
    document.getElementById('md-custom-css').textContent = css;
  },
  openOptions: () => api.runtime.openOptionsPage(),
  onRename: (name) => {
    document.title = name;
  },
}, '').catch((e) => console.error(e));
