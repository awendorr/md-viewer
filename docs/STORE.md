# Publishing

## 1. Build the packages

```bash
npm ci
npm run lint:firefox   # optional: AMO validator (expect only warnings)
npm run package
```

`web-ext-artifacts/` then contains:

| File | Use |
| --- | --- |
| `md-viewer-<version>-firefox.zip` | Upload to addons.mozilla.org (AMO) |
| `md-viewer-<version>-chrome.zip` | Upload to the Chrome Web Store (also Edge Add-ons, Opera) |
| `md-viewer-<version>-source.zip` | Source code for AMO review (made from the last git commit) |

Bump `version` in `package.json` for every new upload.

## 2. Firefox Add-ons (AMO) — also used by Zen

1. Sign in at https://addons.mozilla.org/developers/ → **Submit a New Add-on**.
2. Choose **On this site** (public listing) or **On your own** (unlisted: AMO signs the file and you install the `.xpi` yourself).
3. Upload `md-viewer-<version>-firefox.zip`.
4. When asked whether the code is minified/bundled: **Yes**. Upload `md-viewer-<version>-source.zip` and paste these build steps:
   > Requirements: Node.js 20+ and npm, `zip` command. Run `npm ci && npm run build firefox`. The output is `dist/firefox/`. `vendor/mermaid/` is copied unmodified from the `mermaid` npm package (`dist/mermaid.esm.min.mjs` and `dist/chunks/mermaid.esm.min/*.mjs`).
5. Listing: use the texts below, category *Other* or *Appearance*, licence MIT, privacy policy = contents of `PRIVACY.md`.
6. Add-on ID (fixed in the manifest): `md-viewer@awendorr.github.io`.

## 3. Chrome Web Store

1. Register at https://chrome.google.com/webstore/devconsole (one-time fee).
2. **New item** → upload `md-viewer-<version>-chrome.zip`.
3. Store listing: texts below, at least one 1280×800 screenshot (`test/out/*.png` after `npm test` are a starting point), 128×128 icon is in `icons/icon-128.png`.
4. Privacy tab:
   - Single purpose: "Display and edit Markdown files in the browser."
   - Permission justifications:
     - *Host permissions (<all_urls>)*: detect and render Markdown files opened from any website or local path.
     - *scripting*: insert the viewer stylesheet into Markdown pages.
     - *storage / unlimitedStorage*: keep settings and drafts of edited documents locally.
     - *downloads*: Download / Save buttons.
   - Remote code: **No**. Data usage: **does not collect any data**.
   - Privacy policy URL: `https://github.com/awendorr/md-viewer/blob/main/PRIVACY.md`

## Listing texts

**Name:** Markdown Viewer & Editor

**Summary (EN):** Renders .md files beautifully and lets you edit them in place (WYSIWYG or source). Themes, fonts, Mermaid, KaTeX, TOC.

**Summary (TR):** .md dosyalarını güzelce gösterir, yerinde düzenletir (WYSIWYG/kaynak). Temalar, fontlar, Mermaid, KaTeX, içindekiler.

**Description (EN):**

Open any Markdown file in your browser, local or on the web, and it is shown like on GitHub, ready to edit.

• Automatic rendering of .md / .markdown files (file:// and links such as raw.githubusercontent.com)
• Edit directly on the rendered page, or switch to split view / source
• Only the parts you change are rewritten: the rest of your file stays exactly as it was
• Edits are kept in the browser automatically; Save to file (local) or Download (web)
• GitHub Flavored Markdown: tables, task lists, strikethrough, alerts, front matter
• Syntax highlighting, KaTeX math, Mermaid diagrams, table of contents
• GitHub Dark by default, 8 themes, and every color and font customizable, plus custom CSS
• English and Turkish interface
• No tracking, no data collection, no remote code
