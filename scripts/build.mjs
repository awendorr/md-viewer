// Builds the extension for Firefox and Chromium into dist/<browser>/.
// Usage: node scripts/build.mjs [firefox|chrome]
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const targets = process.argv[2] ? [process.argv[2]] : ['firefox', 'chrome'];

const MD_GLOBS = ['*.md', '*.MD', '*.markdown', '*.mdown', '*.mkd', '*.mkdn', '*.mdwn', '*.mdtxt', '*.mdtext']
  .flatMap((g) => [g, `${g}?*`, `${g}#*`]);

function manifest(browser) {
  const m = {
    manifest_version: 3,
    name: '__MSG_extName__',
    short_name: 'MD Viewer',
    description: '__MSG_extDescription__',
    version: pkg.version,
    default_locale: 'en',
    icons: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png', 96: 'icons/icon-96.png', 128: 'icons/icon-128.png' },
    action: {
      default_title: '__MSG_actionTitle__',
      default_popup: 'pages/popup.html',
      default_icon: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png' },
    },
    options_ui: { page: 'pages/options.html', open_in_tab: true },
    permissions: ['storage', 'unlimitedStorage', 'scripting', 'downloads'],
    host_permissions: ['<all_urls>'],
    content_scripts: [{
      matches: ['<all_urls>'],
      include_globs: MD_GLOBS,
      js: ['content.js'],
      run_at: 'document_end',
    }],
    // Mermaid is loaded with import() from the content script, which requires
    // the module files to be web accessible.
    web_accessible_resources: [{
      resources: ['vendor/mermaid/*', 'vendor/mermaid/chunks/mermaid.esm.min/*'],
      matches: ['<all_urls>'],
    }],
  };
  if (browser === 'firefox') {
    m.background = { scripts: ['background.js'] };
    m.browser_specific_settings = {
      gecko: {
        id: 'md-viewer@awendorr.github.io',
        strict_min_version: '140.0',
        data_collection_permissions: { required: ['none'] },
      },
      gecko_android: { strict_min_version: '142.0' },
    };
  } else {
    m.background = { service_worker: 'background.js' };
    m.minimum_chrome_version = '116';
  }
  return m;
}

async function build(browser) {
  const out = path.join(root, 'dist', browser);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  await esbuild.build({
    entryPoints: {
      content: 'src/content.js',
      background: 'src/background.js',
      'pages/editor': 'src/pages/editor.js',
      'pages/options': 'src/pages/options.js',
      'pages/popup': 'src/pages/popup.js',
    },
    absWorkingDir: root,
    outdir: out,
    bundle: true,
    format: 'iife',
    target: browser === 'firefox' ? ['firefox140'] : ['chrome116'],
    minify: false, // keep the output readable for store reviewers
    legalComments: 'inline',
    // ASCII output: some libraries contain lone surrogates that are not valid UTF-8,
    // and Chromium refuses to load content scripts that are not valid UTF-8.
    charset: 'ascii',
    loader: { '.json': 'json' },
    logLevel: 'warning',
  });

  cpSync(path.join(root, 'src/styles/viewer.css'), path.join(out, 'viewer.css'));
  for (const f of ['editor.html', 'options.html', 'popup.html', 'pages.css']) {
    cpSync(path.join(root, 'src/pages', f), path.join(out, 'pages', f));
  }
  cpSync(path.join(root, '_locales'), path.join(out, '_locales'), { recursive: true });
  mkdirSync(path.join(out, 'icons'));
  for (const s of [16, 32, 48, 96, 128]) cpSync(path.join(root, `icons/icon-${s}.png`), path.join(out, `icons/icon-${s}.png`));
  // Unmodified upstream ESM build of Mermaid (split into chunks, each small
  // enough for store validators), imported only on pages that contain diagrams.
  const mm = path.join(root, 'node_modules/mermaid/dist');
  const mmOut = path.join(out, 'vendor/mermaid');
  mkdirSync(path.join(mmOut, 'chunks/mermaid.esm.min'), { recursive: true });
  cpSync(path.join(mm, 'mermaid.esm.min.mjs'), path.join(mmOut, 'mermaid.esm.min.mjs'));
  for (const f of readdirSync(path.join(mm, 'chunks/mermaid.esm.min'))) {
    if (f.endsWith('.mjs')) cpSync(path.join(mm, 'chunks/mermaid.esm.min', f), path.join(mmOut, 'chunks/mermaid.esm.min', f));
  }
  cpSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), path.join(out, 'THIRD_PARTY_NOTICES.md'));
  if (existsSync(path.join(root, 'LICENSE'))) cpSync(path.join(root, 'LICENSE'), path.join(out, 'LICENSE'));

  writeFileSync(path.join(out, 'manifest.json'), `${JSON.stringify(manifest(browser), null, 2)}\n`);
  console.log(`built dist/${browser}`);
}

for (const b of targets) await build(b);
