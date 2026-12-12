// Content script: runs on URLs that look like Markdown files. If the document
// is a plain text / markdown document (not an HTML page such as a GitHub file
// view), it is replaced by the viewer/editor.
import { api, send } from './lib/api.js';
import { loadSettings } from './lib/settings.js';
import { basename } from './lib/dom.js';
import { createApp } from './lib/app.js';

const MD_TYPES = /^text\/(plain|markdown|x-markdown|x-web-markdown)$/i;

function isRawTextDocument() {
  if (!MD_TYPES.test(document.contentType || '')) return false;
  const body = document.body;
  if (!body) return false;
  // Plain text documents contain a single <pre> (Chromium and Firefox).
  const els = body.children;
  return els.length === 0 || (els.length === 1 && els[0].tagName === 'PRE');
}

async function main() {
  if (window.top !== window || window.__mdViewerLoaded) return;
  if (!isRawTextDocument()) return;
  window.__mdViewerLoaded = true;

  const settings = await loadSettings();
  const isFile = location.protocol === 'file:';
  if (isFile && !settings.renderFile) return;
  if (!isFile && !settings.renderWeb) return;

  const pre = document.body.querySelector('pre');
  const text = pre ? pre.textContent : document.body.textContent;

  // Base stylesheet is injected by the background script (scripting.insertCSS
  // is not affected by the page's Content-Security-Policy).
  try {
    await send('insertBaseCSS');
  } catch (e) {
    console.warn('[md-viewer] could not insert stylesheet', e);
  }

  const url = location.href.split('#')[0];
  await createApp({
    kind: isFile ? 'file' : 'web',
    url,
    docKey: url,
    fileName: basename(url),
    download: (content, fileName, saveAs) => send('download', { content, fileName, saveAs }),
    loadMermaid: async () => (await import(api.runtime.getURL('vendor/mermaid/mermaid.esm.min.mjs'))).default,
    setCustomCSS: (css) => send('setCustomCSS', { css }).catch(() => {}),
    openOptions: () => send('openOptions'),
  }, text);
}

main().catch((e) => console.error('[md-viewer]', e));
