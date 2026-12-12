import { api } from './api.js';

const PREFIX = 'draft:';

export function hash(str) {
  // FNV-1a 32 bit, good enough to detect that the original changed.
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16) + ':' + str.length;
}

export async function getDraft(key) {
  const k = PREFIX + key;
  const res = await api.storage.local.get(k);
  return res[k] || null;
}

export async function setDraft(key, data) {
  await api.storage.local.set({ [PREFIX + key]: { ...data, updated: Date.now() } });
}

export async function deleteDraft(key) {
  await api.storage.local.remove(PREFIX + key);
}

export async function listDrafts() {
  const all = await api.storage.local.get(null);
  return Object.entries(all)
    .filter(([k]) => k.startsWith(PREFIX))
    .map(([k, v]) => ({ key: k.slice(PREFIX.length), ...v }))
    .sort((a, b) => (b.updated || 0) - (a.updated || 0));
}
