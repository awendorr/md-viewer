// "Save to file" support.
// Chromium: File System Access API (showSaveFilePicker). The chosen file handle
// is remembered per document, so later saves write straight to the same file.
// Firefox: no File System Access API; callers fall back to downloads.download
// with a "Save as" dialog.

const memory = new Map();
const DB = 'md-viewer-handles';

export function canPickFiles() {
  return typeof window.showSaveFilePicker === 'function';
}

function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('handles');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  try {
    const db = await idb();
    return await new Promise((resolve) => {
      const r = db.transaction('handles').objectStore('handles').get(key);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbSet(key, value) {
  try {
    const db = await idb();
    db.transaction('handles', 'readwrite').objectStore('handles').put(value, key);
  } catch {
    /* storage not available for this origin: keep in memory only */
  }
}

export function rememberHandle(key, handle) {
  memory.set(key, handle);
  idbSet(key, handle);
}

export async function knownHandle(key) {
  return memory.get(key) || (await idbGet(key));
}

async function writeHandle(handle, text) {
  const w = await handle.createWritable();
  await w.write(new Blob([text], { type: 'text/markdown' }));
  await w.close();
}

/**
 * Save `text` for document `key`. Returns the file name written, or null if the user cancelled.
 * Must be called from a user gesture (click / keydown).
 */
export async function saveWithPicker(key, text, suggestedName, { forcePicker = false } = {}) {
  let handle = forcePicker ? null : await knownHandle(key);
  if (handle) {
    try {
      let perm = await handle.queryPermission?.({ mode: 'readwrite' });
      if (perm !== 'granted') perm = await handle.requestPermission?.({ mode: 'readwrite' });
      if (perm === 'granted' || perm === undefined) {
        await writeHandle(handle, text);
        return handle.name;
      }
    } catch {
      /* fall through to picker */
    }
  }
  try {
    handle = await window.showSaveFilePicker({
      suggestedName,
      types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown'] } }],
    });
  } catch (e) {
    if (e && e.name === 'AbortError') return null;
    throw e;
  }
  await writeHandle(handle, text);
  rememberHandle(key, handle);
  return handle.name;
}

export async function openWithPicker() {
  const [handle] = await window.showOpenFilePicker({
    types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown', '.mdown', '.mkd', '.txt'] } }],
  });
  const file = await handle.getFile();
  return { handle, name: file.name, text: await file.text() };
}
