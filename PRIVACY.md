# Privacy Policy — Markdown Viewer & Editor

_Last updated: 2026-12-12_

Markdown Viewer & Editor does **not collect, transmit, sell or share any data**.

- **What it reads:** the text of Markdown pages you open (local `.md` files or web pages whose address ends in `.md`), only to display and edit them in that tab.
- **What it stores:** your settings and the drafts of documents you edit, in your browser's local extension storage (`storage.local`). Chromium may also remember the file you chose for "Save to file" (a file handle in the page's local IndexedDB). Nothing leaves your device. You can delete drafts from the options page, and uninstalling the extension removes all of its data.
- **Network:** the extension makes no network requests of its own and loads no remote code. Images referenced by a Markdown document are loaded by the browser from their original location, exactly as when viewing the page without the extension.
- **Permissions:**
  - `<all_urls>` host access and `scripting`: to recognise Markdown files on any site or local path and render them.
  - `storage`, `unlimitedStorage`: to keep settings and drafts locally.
  - `downloads`: for the Download / Save buttons.

Contact: open an issue at https://github.com/awendorr/md-viewer/issues
