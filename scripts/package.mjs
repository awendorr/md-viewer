// Creates store-ready archives in web-ext-artifacts/:
//   md-viewer-<version>-firefox.zip  (upload to addons.mozilla.org, or install as .xpi)
//   md-viewer-<version>-chrome.zip   (upload to the Chrome Web Store)
//   md-viewer-<version>-source.zip   (source code for AMO review)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const outDir = path.join(root, 'web-ext-artifacts');
mkdirSync(outDir, { recursive: true });

for (const browser of ['firefox', 'chrome']) {
  const file = path.join(outDir, `md-viewer-${version}-${browser}.zip`);
  rmSync(file, { force: true });
  execFileSync('zip', ['-r', '-X', '-q', file, '.'], { cwd: path.join(root, 'dist', browser) });
  console.log(`created ${path.relative(root, file)}`);
}

const src = path.join(outDir, `md-viewer-${version}-source.zip`);
rmSync(src, { force: true });
execFileSync('git', ['archive', '--format=zip', '-o', src, 'HEAD'], { cwd: root });
console.log(`created ${path.relative(root, src)} (from git HEAD)`);
