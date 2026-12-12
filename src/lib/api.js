// Cross-browser WebExtension API handle. Firefox exposes `browser` (promise based),
// Chromium MV3 exposes `chrome` (promise based for the APIs we use).
export const api = globalThis.browser ?? globalThis.chrome;

export const isFirefox = typeof globalThis.browser !== 'undefined' &&
  typeof api?.runtime?.getURL === 'function' && api.runtime.getURL('').startsWith('moz-extension:');

export function send(type, payload = {}) {
  return api.runtime.sendMessage({ type, ...payload }).then((res) => {
    if (!res) throw new Error('No response from background');
    if (!res.ok) throw new Error(res.error || 'Unknown error');
    return res.result;
  });
}
