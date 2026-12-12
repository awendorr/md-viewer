// End-to-end smoke test in Chromium with the built extension loaded.
// Usage: npm run build:chrome && npm test
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const ext = path.join(here, '..', 'dist', 'chrome');
const outDir = path.join(here, 'out');
mkdirSync(outDir, { recursive: true });
const sample = readFileSync(path.join(here, 'fixtures', 'sample.md'), 'utf8');

const server = http.createServer((req, res) => {
  const p = path.join(here, 'fixtures', decodeURIComponent(req.url.split('?')[0]));
  try {
    const body = readFileSync(p);
    res.writeHead(200, { 'content-type': p.endsWith('.md') ? 'text/plain; charset=utf-8' : 'text/html; charset=utf-8' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const ctx = await chromium.launchPersistentContext(mkdtempSync(path.join(os.tmpdir(), 'mdv-')), {
  channel: 'chromium',
  headless: true,
  args: ['--disable-features=DisableLoadExtensionCommandLineSwitch', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  viewport: { width: 1400, height: 900 },
});

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push(['ok', name]);
    console.log(`ok   ${name}`);
  } catch (e) {
    results.push(['FAIL', name]);
    console.log(`FAIL ${name}\n     ${e.stack || e}`);
  }
}

const errors = [];
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

async function setMode(m) {
  await page.click(`.md-seg-btn[data-mode="${m}"]`);
  await page.waitForTimeout(400);
}
async function sourceText() {
  await setMode('split');
  return page.$eval('.md-source', (t) => t.value);
}

await test('renders markdown page', async () => {
  // close the options tab opened on install
  await page.goto(`${base}/sample.md`);
  await page.waitForSelector('.md-app .markdown-body h1', { timeout: 15000 });
  assert.equal(await page.$eval('.markdown-body h1', (e) => e.textContent), 'Markdown Viewer & Editor');
});

await test('highlight, tables, tasks, alerts, math', async () => {
  assert.ok(await page.$('.markdown-body pre code.hljs .hljs-keyword'));
  assert.equal(await page.$$eval('.markdown-body table th', (e) => e.length), 3);
  assert.equal(await page.$$eval('.markdown-body input[type=checkbox]', (e) => e.length), 3);
  assert.ok(await page.$('.markdown-alert-note'));
  assert.ok(await page.$('.md-math math'));
  assert.ok(await page.$('.md-frontmatter'));
  assert.ok((await page.$$eval('.md-toc li', (e) => e.length)) >= 8);
});

await test('mermaid renders', async () => {
  await page.waitForSelector('.md-mermaid svg', { timeout: 20000 });
});

await page.screenshot({ path: path.join(outDir, 'wysiwyg-dark.png') });

await test('untouched document round-trips exactly', async () => {
  assert.equal(await sourceText(), sample);
  await setMode('wysiwyg');
});

await test('editing a paragraph keeps the rest of the file byte-identical', async () => {
  const p = await page.$('.markdown-body .md-block p');
  await p.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' EDITED');
  await page.waitForTimeout(600);
  const md = await sourceText();
  const firstPara = sample.split('\n').findIndex((l) => l.startsWith('A **feature tour**'));
  const lines = md.split('\n');
  const origLines = sample.split('\n');
  assert.ok(md.includes('EDITED'), 'edit present');
  // everything after the edited paragraph's block is unchanged
  const tail = sample.slice(sample.indexOf('## Lists'));
  assert.ok(md.endsWith(tail), 'tail unchanged');
  assert.equal(lines[0], origLines[0]);
  assert.ok(firstPara > 0);
  assert.ok(md.includes('[gfm]: https://github.github.com/gfm/ "GitHub Flavored Markdown"'), 'reference definition kept');
  await setMode('wysiwyg');
});

await test('toggle task checkbox updates markdown', async () => {
  const boxes = await page.$$('.markdown-body input[type=checkbox]');
  await boxes[1].click();
  await page.waitForTimeout(600);
  const md = await sourceText();
  assert.ok(md.includes('- [x] Edit in place'), md.slice(md.indexOf('### Tasks'), md.indexOf('## Code')));
  await setMode('wysiwyg');
});

await test('source edits re-render preview (split mode)', async () => {
  await setMode('split');
  await page.$eval('.md-source', (t) => {
    t.focus();
    t.setSelectionRange(t.value.length, t.value.length);
  });
  await page.keyboard.type('\n\n## Added from source\n');
  await page.waitForTimeout(700);
  assert.ok(await page.$$eval('.markdown-body h2', (hs) => hs.some((h) => h.textContent === 'Added from source')));
  await setMode('wysiwyg');
});

await test('draft persisted in browser storage and restored on reload', async () => {
  await page.waitForTimeout(1200);
  await page.reload();
  await page.waitForSelector('.md-app .markdown-body h1');
  await page.waitForSelector('.md-banner');
  const md = await sourceText();
  assert.ok(md.includes('EDITED'));
  assert.ok(md.includes('## Added from source'));
  // discard draft
  await page.click('.md-banner .md-btn-text');
  await page.waitForTimeout(400);
  assert.equal(await page.$eval('.md-source', (t) => t.value), sample);
  await setMode('wysiwyg');
});

await test('markdown shortcuts: "## " makes a heading, toolbar bold', async () => {
  const last = await page.$('.markdown-body .md-block:last-child p');
  await last.click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('## Shortcut heading');
  await page.keyboard.press('Enter');
  await page.keyboard.type('bold me');
  await page.keyboard.down('Shift');
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.up('Shift');
  await page.click('.md-tb-format button[title^="Bold"], .md-tb-format button[title^="Kalın"]');
  await page.waitForTimeout(600);
  const md = await sourceText();
  assert.ok(md.includes('## Shortcut heading'), md.slice(-200));
  assert.ok(md.includes('**bold me**'), md.slice(-200));
  await setMode('wysiwyg');
});

await test('settings drawer: switching theme updates colors', async () => {
  await page.click('.md-tb-right button[title="Settings"], .md-tb-right button[title="Ayarlar"]');
  await page.waitForSelector('.md-app.md-drawer-open');
  await page.selectOption('.md-drawer select', 'github-light');
  await page.waitForTimeout(300);
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert.equal(bg, 'rgb(255, 255, 255)');
  await page.screenshot({ path: path.join(outDir, 'settings-light.png') });
  await page.selectOption('.md-drawer select', 'github-dark');
  await page.keyboard.press('Escape');
});

await test('no page errors', async () => {
  assert.deepEqual(errors.filter((e) => !/favicon|Failed to load resource/.test(e)), []);
});

// standalone editor page
await test('editor page loads', async () => {
  const sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker'));
  const id = new URL(sw.url()).host;
  const ed = await ctx.newPage();
  await ed.goto(`chrome-extension://${id}/pages/editor.html`);
  await ed.waitForSelector('.md-app .markdown-body');
  await ed.click('.markdown-body');
  await ed.keyboard.type('# Hello editor');
  await ed.waitForTimeout(500);
  const opt = await ctx.newPage();
  await opt.goto(`chrome-extension://${id}/pages/options.html`);
  await opt.waitForSelector('.md-settings');
  await opt.screenshot({ path: path.join(outDir, 'options.png'), fullPage: false });
  await ed.screenshot({ path: path.join(outDir, 'editor.png') });
});

await ctx.close();
server.close();
const failed = results.filter((r) => r[0] !== 'ok').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
